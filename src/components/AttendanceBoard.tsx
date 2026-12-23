import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  Edit3,
  FileCheck2,
  FileDown,
  HeartPulse,
  LayoutList,
  Loader2,
  Mic,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  computeAttendanceCounts,
  getTodayDateKey,
  type AttendanceStatus,
  type ClassRoster,
  type StudentEntry,
} from '../data/classroomData';
import type { AdminSchoolSettings } from '../lib/firebase';
import { exportDailyRollCallPdf } from '../lib/attendancePdfExport';
import { PdfExportToast, type PdfToastMessage } from './PdfExportToast';

export interface LastMarkedStudentInfo {
  id: string;
  number: number;
  name: string;
  status: AttendanceStatus;
}

interface AttendanceBoardProps {
  rosters: ClassRoster[];
  activeRoster: ClassRoster;
  statuses: Record<string, AttendanceStatus>;
  callingStudentId: string | null;
  lastMarkedStudent?: LastMarkedStudentInfo | null;
  isAwaitingRecapConfirm?: boolean;
  isClosingRecap?: boolean;
  dateLabel: string;
  dateKey?: string;
  adminSettings?: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >;
  isLive: boolean;
  onSelectClass: (classId: string) => void;
  onSelectCallingStudent?: (studentId: string) => void;
  onSetStatus: (studentId: string, status: AttendanceStatus) => void;
  onResetToday: () => void;
  onStartVoiceRollCall: (className: string) => void;
  onPickRandomStudent: (className: string) => void;
  onOpenRosterManager: () => void;
  onOpenMonthlyReport?: () => void;
  onConfirmRecapClose?: () => void;
  onClose: () => void;
  panelSide?: 'left' | 'right' | 'center';
  assistantName?: 'JOE' | 'JORA';
}

const STATUS_OPTIONS: {
  key: AttendanceStatus;
  short: string;
  label: string;
  activeClass: string;
  spotlightClass: string;
  badgeClass: string;
}[] = [
  {
    key: 'hadir',
    short: 'H',
    label: 'Hadir',
    activeClass: 'bg-emerald-600 text-white border-emerald-400',
    spotlightClass:
      'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border-emerald-500/50',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  {
    key: 'izin',
    short: 'I',
    label: 'Izin',
    activeClass: 'bg-sky-600 text-white border-sky-400',
    spotlightClass:
      'bg-sky-600/20 hover:bg-sky-600 text-sky-200 hover:text-white border-sky-500/50',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  {
    key: 'sakit',
    short: 'S',
    label: 'Sakit',
    activeClass: 'bg-amber-600 text-white border-amber-400',
    spotlightClass:
      'bg-amber-600/20 hover:bg-amber-600 text-amber-200 hover:text-white border-amber-500/50',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  {
    key: 'alpha',
    short: 'A',
    label: 'Alpha',
    activeClass: 'bg-rose-600 text-white border-rose-400',
    spotlightClass:
      'bg-rose-600/20 hover:bg-rose-600 text-rose-200 hover:text-white border-rose-500/50',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
];

// Smooth spring physics presets for student nameplate enter/exit transitions
const NAMEPLATE_SPRING = {
  type: 'spring' as const,
  stiffness: 330,
  damping: 26,
  mass: 0.85,
};

const NAMEPLATE_BADGE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 24,
  mass: 0.65,
};

const RECAP_SPRING = {
  type: 'spring' as const,
  stiffness: 290,
  damping: 26,
  mass: 0.9,
};

const nameplateCardVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 68,
    y: 12,
    scale: 0.93,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -64,
    y: -10,
    scale: 0.93,
  }),
};

function getStatusMeta(status: AttendanceStatus) {
  return STATUS_OPTIONS.find((opt) => opt.key === status);
}

function getStatusIcon(status: AttendanceStatus, className = 'w-4 h-4') {
  switch (status) {
    case 'hadir':
      return <CheckCircle2 className={className} />;
    case 'izin':
      return <FileCheck2 className={className} />;
    case 'sakit':
      return <HeartPulse className={className} />;
    case 'alpha':
      return <XCircle className={className} />;
    default:
      return <UserCheck className={className} />;
  }
}

export const AttendanceBoard: React.FC<AttendanceBoardProps> = ({
  rosters,
  activeRoster,
  statuses,
  callingStudentId,
  lastMarkedStudent = null,
  isAwaitingRecapConfirm = false,
  isClosingRecap = false,
  dateLabel,
  dateKey,
  adminSettings,
  isLive,
  onSelectClass,
  onSelectCallingStudent,
  onSetStatus,
  onResetToday,
  onStartVoiceRollCall,
  onPickRandomStudent,
  onOpenRosterManager,
  onOpenMonthlyReport,
  onConfirmRecapClose,
  onClose,
  panelSide = 'right',
  assistantName = 'JOE',
}) => {
  const [viewMode, setViewMode] = useState<'spotlight' | 'list'>('spotlight');
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);
  const counts = computeAttendanceCounts(activeRoster, statuses);
  const allDone = counts.belum === 0 && counts.total > 0;
  const markedCount = counts.total - counts.belum;
  const progressPct = counts.total > 0 ? Math.round((markedCount / counts.total) * 100) : 0;
  const hadirPct = counts.total > 0 ? Math.round((counts.hadir / counts.total) * 100) : 0;

  // Determine active student currently shown on the interactive spotlight nameplate card
  const spotlightStudent: StudentEntry | null = useMemo(() => {
    if (activeRoster.students.length === 0) return null;
    if (callingStudentId) {
      const explicit = activeRoster.students.find((s) => s.id === callingStudentId);
      if (explicit) return explicit;
    }
    const firstUnmarked = activeRoster.students.find(
      (s) => (statuses[s.id] ?? 'belum') === 'belum'
    );
    return firstUnmarked ?? activeRoster.students[0] ?? null;
  }, [activeRoster.students, callingStudentId, statuses]);

  const spotlightIndex = useMemo(() => {
    if (!spotlightStudent) return -1;
    return activeRoster.students.findIndex((s) => s.id === spotlightStudent.id);
  }, [activeRoster.students, spotlightStudent]);

  // Track directional vector (+1 next student / -1 previous student) for physics-based spring transitions
  const prevSpotlightRef = useRef<{ rosterId: string; index: number }>({
    rosterId: activeRoster.id,
    index: spotlightIndex,
  });
  let cardDirection: 1 | -1 = 1;
  if (
    prevSpotlightRef.current.rosterId === activeRoster.id &&
    spotlightIndex >= 0 &&
    prevSpotlightRef.current.index >= 0 &&
    spotlightIndex < prevSpotlightRef.current.index
  ) {
    cardDirection = -1;
  }

  useEffect(() => {
    prevSpotlightRef.current = { rosterId: activeRoster.id, index: spotlightIndex };
  }, [activeRoster.id, spotlightIndex]);

  // Preview the next unmarked student in queue right after the current spotlight student
  const nextQueuedStudent: StudentEntry | null = useMemo(() => {
    if (!spotlightStudent || activeRoster.students.length <= 1) return null;
    const afterCurrent = activeRoster.students
      .slice(spotlightIndex + 1)
      .find((s) => (statuses[s.id] ?? 'belum') === 'belum');
    if (afterCurrent) return afterCurrent;
    const beforeCurrent = activeRoster.students
      .slice(0, Math.max(0, spotlightIndex))
      .find((s) => (statuses[s.id] ?? 'belum') === 'belum');
    return beforeCurrent ?? null;
  }, [activeRoster.students, spotlightIndex, spotlightStudent, statuses]);

  const absenceGroups = useMemo(() => {
    const izin = activeRoster.students.filter((s) => statuses[s.id] === 'izin');
    const sakit = activeRoster.students.filter((s) => statuses[s.id] === 'sakit');
    const alpha = activeRoster.students.filter((s) => statuses[s.id] === 'alpha');
    return { izin, sakit, alpha };
  }, [activeRoster.students, statuses]);

  const handleStepStudent = (delta: -1 | 1) => {
    if (activeRoster.students.length === 0 || !onSelectCallingStudent) return;
    const baseIdx = spotlightIndex >= 0 ? spotlightIndex : 0;
    const nextIdx =
      (baseIdx + delta + activeRoster.students.length) % activeRoster.students.length;
    const target = activeRoster.students[nextIdx];
    if (target) {
      onSelectCallingStudent(target.id);
    }
  };

  const handleDownloadCsv = () => {
    const header = 'No,Nama Siswa,Kelas,Tanggal,Status\n';
    const rows = activeRoster.students
      .map((s) => {
        const st = statuses[s.id] ?? 'belum';
        const safeName = `"${s.name.replace(/"/g, '""')}"`;
        return `${s.number},${safeName},Kelas ${activeRoster.className},"${dateLabel}",${st.toUpperCase()}`;
      })
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Absensi_Kelas_${activeRoster.className}_SMPN2Biau.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const resolvedDateKey = dateKey || getTodayDateKey();
      const recorded = counts.total - counts.belum;
      const attendancePct = recorded > 0 ? Math.round((counts.hadir / recorded) * 100) : 0;
      const { fileName } = await exportDailyRollCallPdf({
        scopeLabel: `Kelas ${activeRoster.className} (Fase D · Kelas ${activeRoster.grade} SMP)`,
        classSlug: `Kelas_${activeRoster.className}`,
        dateKey: resolvedDateKey,
        dateLabel,
        includeClassColumn: false,
        schoolSettings: {
          schoolName: adminSettings?.schoolName || 'SMPN 2 BIAU',
          teacherName: adminSettings?.teacherName || 'Pak Guru Asari',
          subjectName: adminSettings?.subjectName || 'Pendidikan Pancasila',
          academicYear: adminSettings?.academicYear || '2025/2026',
          activeSemester: adminSettings?.activeSemester || 'Genap',
        },
        summary: {
          total: counts.total,
          hadir: counts.hadir,
          izin: counts.izin,
          sakit: counts.sakit,
          alpha: counts.alpha,
          belum: counts.belum,
          attendancePct,
        },
        rows: activeRoster.students.map((s) => ({
          studentNumber: s.number,
          studentName: s.name,
          status: statuses[s.id] ?? 'belum',
        })),
      });
      setPdfToast({
        id: Date.now(),
        type: 'success',
        title: 'PDF Presensi Harian Berhasil Diunduh',
        detail: `Rekap harian Kelas ${activeRoster.className} disimpan sebagai ${fileName}.`,
      });
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Membuat PDF Harian',
        detail: 'Terjadi kendala saat menyiapkan dokumen PDF. Silakan coba lagi.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const showRecapView = allDone;
  const showSpotlightView = !showRecapView && viewMode === 'spotlight';

  return (
    <aside
      aria-label={`Papan Presensi Interaktif ${assistantName}`}
      className={`h-full w-full bg-slate-950 border-t lg:border-t-0 ${
        panelSide === 'center'
          ? 'lg:border lg:rounded-2xl lg:shadow-2xl'
          : panelSide === 'left'
          ? 'lg:border-r'
          : 'lg:border-l'
      } border-slate-800 flex flex-col overflow-hidden`}
    >
      {/* Top Header */}
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2 className="text-sm font-extrabold text-white tracking-tight truncate">
              {showRecapView
                ? `Rekap Presensi Kelas ${activeRoster.className}`
                : `Presensi Interaktif Kelas ${activeRoster.className}`}
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            {dateLabel} · {counts.total} siswa · SMPN 2 BIAU
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!showRecapView && activeRoster.students.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === 'spotlight' ? 'list' : 'spotlight'))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
              title={
                viewMode === 'spotlight'
                  ? 'Lihat daftar lengkap semua siswa'
                  : 'Kembali ke form papan nama panggilan interaktif'
              }
            >
              {viewMode === 'spotlight' ? (
                <>
                  <LayoutList className="w-3.5 h-3.5 text-sky-400" />
                  <span>Daftar</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Panggilan</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup papan absensi"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Class Switcher Tabs */}
      <div className="px-4 py-2 bg-slate-900/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {rosters.map((r) => {
          const active = r.id === activeRoster.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectClass(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
              }`}
            >
              Kelas {r.className}
            </button>
          );
        })}
      </div>

      {/* Live Attendance Progress Bar + Compact KPI Strip */}
      <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950 shrink-0 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-slate-300">
            {showRecapView
              ? `Presensi selesai lengkap (${counts.total}/${counts.total} siswa)`
              : `Progres Presensi: ${markedCount} dari ${counts.total} siswa`}
          </span>
          <span className="text-sky-300 font-bold tabular-nums">{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${showRecapView ? 'bg-emerald-500' : 'bg-sky-500'}`}
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          />
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          <div className="rounded-lg bg-emerald-950/70 border border-emerald-800/60 px-2 py-1 text-center">
            <div className="text-sm font-extrabold text-emerald-300 tabular-nums">
              {counts.hadir}
            </div>
            <div className="text-[10px] font-semibold text-emerald-200/80">Hadir</div>
          </div>
          <div className="rounded-lg bg-sky-950/70 border border-sky-800/60 px-2 py-1 text-center">
            <div className="text-sm font-extrabold text-sky-300 tabular-nums">{counts.izin}</div>
            <div className="text-[10px] font-semibold text-sky-200/80">Izin</div>
          </div>
          <div className="rounded-lg bg-amber-950/70 border border-amber-800/60 px-2 py-1 text-center">
            <div className="text-sm font-extrabold text-amber-300 tabular-nums">
              {counts.sakit}
            </div>
            <div className="text-[10px] font-semibold text-amber-200/80">Sakit</div>
          </div>
          <div className="rounded-lg bg-rose-950/70 border border-rose-800/60 px-2 py-1 text-center">
            <div className="text-sm font-extrabold text-rose-300 tabular-nums">
              {counts.alpha}
            </div>
            <div className="text-[10px] font-semibold text-rose-200/80">Alpha</div>
          </div>
          <div className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-center">
            <div className="text-sm font-extrabold text-slate-200 tabular-nums">
              {counts.belum}
            </div>
            <div className="text-[10px] font-semibold text-slate-400">Belum</div>
          </div>
        </div>
      </div>

      {/* Main Dynamic Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-3.5">
        {activeRoster.students.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <Users className="w-8 h-8 mb-2 text-slate-600" />
            <p className="text-sm font-semibold text-slate-200">
              Belum ada siswa di Kelas {activeRoster.className}
            </p>
            <button
              type="button"
              onClick={onOpenRosterManager}
              className="mt-3 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
            >
              Input Daftar Siswa
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {showRecapView ? (
              /* ===================== DAILY RECAP + CONFIRMATION VIEW ===================== */
              <motion.div
                key={`recap-${activeRoster.id}`}
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -18, scale: 0.96 }}
                transition={RECAP_SPRING}
                className="space-y-3.5"
              >
                {/* Recap Summary Hero */}
                <div className="rounded-2xl bg-slate-900 border border-emerald-500/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Rekap Presensi Hari Ini</span>
                      </div>
                      <h3 className="text-xl font-black text-white tracking-tight mt-1">
                        Kelas {activeRoster.className} · {dateLabel}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Seluruh {counts.total} siswa telah selesai dicatat oleh {assistantName}{' '}
                        &amp; Pak Guru Asari.
                      </p>
                    </div>
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ ...NAMEPLATE_BADGE_SPRING, delay: 0.08 }}
                      className="rounded-xl bg-emerald-950 border border-emerald-500/40 px-3 py-2 text-right shrink-0"
                    >
                      <div className="text-2xl font-black text-emerald-300 tabular-nums leading-none">
                        {hadirPct}%
                      </div>
                      <div className="text-[10px] font-bold text-emerald-200/80 uppercase tracking-wider mt-1">
                        Kehadiran
                      </div>
                    </motion.div>
                  </div>

                  {/* Confirmation Bar before Auto-Close */}
                  <div
                    className={`mt-3.5 rounded-xl px-3.5 py-3 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${
                      isClosingRecap
                        ? 'bg-emerald-950/75 border-emerald-500/50'
                        : 'bg-sky-950/70 border-sky-500/45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-extrabold ${
                          isClosingRecap ? 'text-emerald-300' : 'text-sky-200'
                        }`}
                      >
                        {isClosingRecap
                          ? 'Konfirmasi diterima · Menutup papan rekapan otomatis...'
                          : `Menunggu Konfirmasi Pak Guru Asari`}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {isClosingRecap
                          ? `Data presensi Kelas ${activeRoster.className} hari ini telah final dan tersimpan.`
                          : `Ucapkan "tidak ada perubahan / tutup" kepada ${assistantName}, ubah status di bawah jika perlu, atau klik tombol konfirmasi.`}
                      </p>
                    </div>
                    {!isClosingRecap && (isAwaitingRecapConfirm || onConfirmRecapClose) && (
                      <button
                        type="button"
                        onClick={() => onConfirmRecapClose?.()}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shrink-0 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Konfirmasi &amp; Tutup</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Absence Breakdown */}
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5">
                  <div className="text-xs font-extrabold text-slate-200 uppercase tracking-wider mb-2">
                    Ringkasan Ketidakhadiran
                  </div>
                  {absenceGroups.izin.length === 0 &&
                  absenceGroups.sakit.length === 0 &&
                  absenceGroups.alpha.length === 0 ? (
                    <div className="rounded-lg bg-emerald-950/50 border border-emerald-800/50 px-3 py-2.5 text-xs font-semibold text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Semua {counts.total} siswa Kelas {activeRoster.className} hadir lengkap hari
                        ini.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {absenceGroups.izin.length > 0 && (
                        <div className="rounded-lg bg-sky-950/50 border border-sky-800/50 px-3 py-2">
                          <span className="font-extrabold text-sky-300">
                            Izin ({absenceGroups.izin.length}):{' '}
                          </span>
                          <span className="text-slate-200">
                            {absenceGroups.izin.map((s) => `${s.number}. ${s.name}`).join(', ')}
                          </span>
                        </div>
                      )}
                      {absenceGroups.sakit.length > 0 && (
                        <div className="rounded-lg bg-amber-950/50 border border-amber-800/50 px-3 py-2">
                          <span className="font-extrabold text-amber-300">
                            Sakit ({absenceGroups.sakit.length}):{' '}
                          </span>
                          <span className="text-slate-200">
                            {absenceGroups.sakit.map((s) => `${s.number}. ${s.name}`).join(', ')}
                          </span>
                        </div>
                      )}
                      {absenceGroups.alpha.length > 0 && (
                        <div className="rounded-lg bg-rose-950/50 border border-rose-800/50 px-3 py-2">
                          <span className="font-extrabold text-rose-300">
                            Alpha ({absenceGroups.alpha.length}):{' '}
                          </span>
                          <span className="text-slate-200">
                            {absenceGroups.alpha.map((s) => `${s.number}. ${s.name}`).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Editable Student List Inside Recap (allows last-second corrections before closing) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Periksa atau Ubah Status Siswa Sebelum Ditutup
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {activeRoster.students.length} siswa
                    </span>
                  </div>
                  {activeRoster.students.map((student) => {
                    const currentStatus = statuses[student.id] ?? 'belum';
                    return (
                      <div
                        key={student.id}
                        className="rounded-xl px-3 py-2 bg-slate-900 border border-slate-800 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-200 text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                            {student.number}
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            {student.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {STATUS_OPTIONS.map((opt) => {
                            const selected = currentStatus === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                title={opt.label}
                                onClick={() => onSetStatus(student.id, opt.key)}
                                className={`w-7 h-7 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                                  selected
                                    ? opt.activeClass
                                    : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border-slate-800'
                                }`}
                              >
                                {opt.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : showSpotlightView && spotlightStudent ? (
              /* ===================== INTERACTIVE SPRING NAMEPLATE SPOTLIGHT VIEW ===================== */
              <motion.div
                key={`spotlight-container-${activeRoster.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-3.5"
              >
                {/* Physics-Based Spring Enter & Exit Student Nameplate Card */}
                <div className="relative overflow-hidden rounded-2xl">
                  <AnimatePresence mode="wait" custom={cardDirection} initial={false}>
                    <motion.div
                      key={`${activeRoster.id}-${spotlightStudent.id}`}
                      custom={cardDirection}
                      variants={nameplateCardVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={NAMEPLATE_SPRING}
                      className="rounded-2xl bg-slate-900 border-2 border-sky-500/75 p-4 sm:p-5 shadow-xl shadow-sky-950/40"
                    >
                      {/* Top Meta Strip */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <motion.span
                            initial={{ scale: 0.72, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ ...NAMEPLATE_BADGE_SPRING, delay: 0.04 }}
                            className="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-xs font-black tracking-wide tabular-nums"
                          >
                            NO. {spotlightStudent.number}
                          </motion.span>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                            Kelas {activeRoster.className}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                          {callingStudentId === spotlightStudent.id
                            ? `${assistantName} Memanggil`
                            : `Giliran Presensi`}
                        </span>
                      </div>

                      {/* Giant Student Nameplate with Spring Pop */}
                      <motion.div
                        initial={{ opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ ...NAMEPLATE_SPRING, delay: 0.05 }}
                        className="mt-4 mb-4 py-4 px-4 rounded-xl bg-slate-950 border border-slate-800 text-center"
                      >
                        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          Nama Siswa Dipanggil
                        </div>
                        <div className="mt-1.5 text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug break-words">
                          {spotlightStudent.name}
                        </div>
                        <div className="mt-2 text-xs font-semibold text-slate-400">
                          {(() => {
                            const st = statuses[spotlightStudent.id] ?? 'belum';
                            if (st === 'belum') {
                              return 'Menunggu jawaban siswa atau pilihan status Pak Guru...';
                            }
                            const meta = getStatusMeta(st);
                            return `Status saat ini: ${meta?.label ?? st}`;
                          })()}
                        </div>
                      </motion.div>

                      {/* 4 Large Interactive 1-Tap Status Buttons with Tactile Spring Press */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {STATUS_OPTIONS.map((opt, idx) => {
                          const selected =
                            (statuses[spotlightStudent.id] ?? 'belum') === opt.key;
                          return (
                            <motion.button
                              key={opt.key}
                              type="button"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ ...NAMEPLATE_BADGE_SPRING, delay: 0.06 + idx * 0.025 }}
                              whileHover={{ y: -2, scale: 1.02 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => onSetStatus(spotlightStudent.id, opt.key)}
                              className={`py-3 px-2.5 rounded-xl border text-xs font-extrabold flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                                selected ? opt.activeClass : opt.spotlightClass
                              }`}
                            >
                              {getStatusIcon(opt.key, 'w-5 h-5')}
                              <span>{opt.label}</span>
                            </motion.button>
                          );
                        })}
                      </div>

                      {/* Previous / Next Student Manual Stepper */}
                      <div className="mt-3.5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleStepStudent(-1)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Sebelumnya</span>
                        </button>
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                          Siswa {spotlightIndex + 1} / {activeRoster.students.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepStudent(1)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
                        >
                          <span>Berikutnya</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Transition Context Strip: Recently Marked (spring-animated) + Next Up */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2.5 overflow-hidden">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Baru Dicatat
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      {lastMarkedStudent ? (
                        <motion.div
                          key={`${lastMarkedStudent.id}-${lastMarkedStudent.status}`}
                          initial={{ opacity: 0, y: 10, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.96 }}
                          transition={NAMEPLATE_BADGE_SPRING}
                          className="mt-1 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-bold text-white truncate">
                            {lastMarkedStudent.number}. {lastMarkedStudent.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase shrink-0 ${
                              getStatusMeta(lastMarkedStudent.status)?.badgeClass ??
                              'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {getStatusMeta(lastMarkedStudent.status)?.label ??
                              lastMarkedStudent.status}
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="empty-marked"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="mt-1 text-xs text-slate-500"
                        >
                          Belum ada yang dicatat
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2.5 overflow-hidden">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Antrean Berikutnya
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      {nextQueuedStudent ? (
                        <motion.button
                          key={nextQueuedStudent.id}
                          type="button"
                          initial={{ opacity: 0, x: 14 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -14 }}
                          transition={NAMEPLATE_BADGE_SPRING}
                          onClick={() => onSelectCallingStudent?.(nextQueuedStudent.id)}
                          className="mt-1 w-full text-left flex items-center justify-between gap-2 group cursor-pointer"
                        >
                          <span className="text-xs font-bold text-sky-200 group-hover:text-white truncate">
                            {nextQueuedStudent.number}. {nextQueuedStudent.name}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 shrink-0 tabular-nums">
                            Sisa {counts.belum}
                          </span>
                        </motion.button>
                      ) : (
                        <motion.div
                          key="last-student-before-recap"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="mt-1 text-xs font-semibold text-emerald-300"
                        >
                          Siswa terakhir sebelum rekap harian
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Compact Interactive Number Grid for Quick Jump */}
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Peta Nomor Absen (Klik untuk lompat)
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                      {markedCount}/{counts.total} selesai
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRoster.students.map((student) => {
                      const st = statuses[student.id] ?? 'belum';
                      const isCurrent = spotlightStudent.id === student.id;
                      const tileColor = isCurrent
                        ? 'bg-sky-500 text-white border-sky-300 ring-2 ring-sky-400/50'
                        : st === 'hadir'
                        ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50'
                        : st === 'izin'
                        ? 'bg-sky-600/25 text-sky-300 border-sky-500/50'
                        : st === 'sakit'
                        ? 'bg-amber-600/25 text-amber-300 border-amber-500/50'
                        : st === 'alpha'
                        ? 'bg-rose-600/25 text-rose-300 border-rose-500/50'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600';

                      return (
                        <motion.button
                          key={student.id}
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          title={`${student.number}. ${student.name} (${st.toUpperCase()})`}
                          onClick={() => onSelectCallingStudent?.(student.id)}
                          className={`w-8 h-8 rounded-lg border text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${tileColor}`}
                        >
                          {student.number}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              /* ===================== FULL ROSTER LIST VIEW ===================== */
              <motion.div
                key={`list-${activeRoster.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-2"
              >
                {activeRoster.students.map((student) => {
                  const currentStatus = statuses[student.id] ?? 'belum';
                  const isCalling = callingStudentId === student.id;
                  return (
                    <div
                      key={student.id}
                      onClick={() => onSelectCallingStudent?.(student.id)}
                      className={`rounded-xl px-3 py-2.5 border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isCalling
                          ? 'bg-sky-950/80 border-sky-400 shadow-lg shadow-sky-500/15'
                          : currentStatus === 'hadir'
                          ? 'bg-slate-900 border-emerald-800/50'
                          : currentStatus === 'belum'
                          ? 'bg-slate-900/60 border-slate-800'
                          : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                            isCalling
                              ? 'bg-sky-500 text-white'
                              : currentStatus === 'hadir'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {student.number}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate flex items-center gap-2">
                            <span className="truncate">{student.name}</span>
                            {isCalling && (
                              <span className="text-[10px] font-bold text-sky-300 uppercase tracking-wider shrink-0">
                                Dipanggil {assistantName}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {currentStatus === 'belum'
                              ? 'Menunggu panggilan'
                              : currentStatus === 'hadir'
                              ? 'Tercatat Hadir'
                              : currentStatus === 'izin'
                              ? 'Tercatat Izin'
                              : currentStatus === 'sakit'
                              ? 'Tercatat Sakit'
                              : 'Tercatat Alpha'}
                          </div>
                        </div>
                      </div>

                      {/* Quick 1-Tap Status Buttons */}
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {STATUS_OPTIONS.map((opt) => {
                          const selected = currentStatus === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              title={opt.label}
                              onClick={() =>
                                onSetStatus(student.id, selected ? 'belum' : opt.key)
                              }
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                                selected
                                  ? opt.activeClass
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border-slate-800'
                              }`}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-2">
          {showRecapView ? (
            <button
              type="button"
              onClick={() => onConfirmRecapClose?.()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Konfirmasi &amp; Tutup Rekap</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStartVoiceRollCall(activeRoster.className)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>
                {isLive
                  ? `Minta ${assistantName} Absen ${activeRoster.className}`
                  : `Mulai Absen Suara ${activeRoster.className}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onPickRandomStudent(activeRoster.className)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-semibold cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Acak Siswa</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={() => void handleDownloadPdf()}
            title="Unduh rekap presensi harian PDF"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-65 disabled:cursor-wait text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {isExportingPdf ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>PDF...</span>
              </>
            ) : (
              <>
                <FileDown className="w-3.5 h-3.5" />
                <span>PDF</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            title="Unduh rekap absensi CSV"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={onResetToday}
            title="Reset status absensi hari ini"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
      <PdfExportToast toast={pdfToast} onDismiss={() => setPdfToast(null)} />
    </aside>
  );
};
