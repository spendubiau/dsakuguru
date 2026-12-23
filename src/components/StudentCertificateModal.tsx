import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Download,
  Loader2,
  Medal,
  PartyPopper,
  Printer,
  Trophy,
  X,
} from 'lucide-react';
import type { ClassRoster, DailyAttendanceRecord } from '../data/classroomData';
import {
  buildCharacterLeaderboard,
  getCharacterBadgeMeta,
  type StudentPointEvent,
} from '../data/characterPoints';
import type { AdminSchoolSettings } from '../lib/firebase';
import {
  exportStudentCertificatePdf,
  printStudentCertificate,
  type StudentCertificatePayload,
} from '../lib/certificatePdfExport';
import { getWitaClockContext } from '../lib/witaTime';

export interface StageCeremonyRecipient {
  studentName: string;
  className: string;
  awardTitle: string;
  periodLabel: string;
  totalPoints: number;
  badgeLabel: string;
  attendancePct: number | null;
  schoolName: string;
  teacherName: string;
}

interface StudentCertificateModalProps {
  isOpen: boolean;
  rosters: ClassRoster[];
  activeClassId: string;
  characterPointEvents: StudentPointEvent[];
  attendanceMap: Record<string, DailyAttendanceRecord>;
  adminSettings: AdminSchoolSettings;
  onLaunchStageCeremony: (recipient: StageCeremonyRecipient) => void;
  onClose: () => void;
}

interface RankedCertificateCandidate {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  totalPoints: number;
  eventCount: number;
  badgeLabel: string;
  attendancePct: number | null;
  presentDays: number;
  recordedDays: number;
  compositeScore: number;
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

export const StudentCertificateModal: React.FC<StudentCertificateModalProps> = ({
  isOpen,
  rosters,
  activeClassId,
  characterPointEvents,
  attendanceMap,
  adminSettings,
  onLaunchStageCeremony,
  onClose,
}) => {
  const witaClock = useMemo(() => getWitaClockContext(), []);
  const currentMonthIndex = Math.max(0, Math.min(11, Number(witaClock.dateKey.slice(5, 7)) - 1));
  const currentYear = witaClock.dateKey.slice(0, 4);
  const defaultPeriod = `Bulan ${MONTH_NAMES_ID[currentMonthIndex]} ${currentYear}`;
  const defaultIssuedDate = `${Number(witaClock.dateKey.slice(8, 10))} ${
    MONTH_NAMES_ID[currentMonthIndex]
  } ${currentYear}`;

  const [classFilter, setClassFilter] = useState<string>(activeClassId || 'ALL');
  const [selectedStudentKey, setSelectedStudentKey] = useState<string>('');
  const [periodLabel, setPeriodLabel] = useState<string>(defaultPeriod);
  const [awardTitle, setAwardTitle] = useState<string>('Siswa Teladan Profil Pelajar Pancasila');
  const [certificateNumber, setCertificateNumber] = useState<string>(
    `421.3 / 01 / SMPN2-BIAU / ${ROMAN_MONTHS[currentMonthIndex]} / ${currentYear}`
  );
  const [principalName, setPrincipalName] = useState<string>('');
  const [customCitation, setCustomCitation] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && activeClassId) {
      setClassFilter(activeClassId);
    }
  }, [isOpen, activeClassId]);

  // Compute attendance percentage per student across all recorded dates
  const attendanceStatsByStudent = useMemo(() => {
    const map = new Map<string, { present: number; recorded: number }>();
    for (const record of Object.values(attendanceMap)) {
      const statuses = record.statuses || {};
      for (const [studentId, status] of Object.entries(statuses)) {
        if (status === 'belum') continue;
        const key = `${record.classId}::${studentId}`;
        const prev = map.get(key) ?? { present: 0, recorded: 0 };
        prev.recorded += 1;
        if (status === 'hadir') prev.present += 1;
        map.set(key, prev);
      }
    }
    return map;
  }, [attendanceMap]);

  // Build ranked candidate list combining Character Points + Attendance discipline
  const candidates = useMemo<RankedCertificateCandidate[]>(() => {
    const leaderboard = buildCharacterLeaderboard(rosters, characterPointEvents, classFilter);
    const list: RankedCertificateCandidate[] = leaderboard.map((row) => {
      const att = attendanceStatsByStudent.get(`${row.classId}::${row.studentId}`);
      const attendancePct =
        att && att.recorded > 0 ? Math.round((att.present / att.recorded) * 100) : null;
      const badge = row.topBadgeId ? getCharacterBadgeMeta(row.topBadgeId) : null;
      const compositeScore = row.totalPoints * 10 + (attendancePct ?? 0);
      return {
        studentId: row.studentId,
        studentName: row.studentName,
        classId: row.classId,
        className: row.className,
        totalPoints: row.totalPoints,
        eventCount: row.eventCount,
        badgeLabel: badge ? badge.label : 'Pelajar Pancasila Aktif',
        attendancePct,
        presentDays: att?.present ?? 0,
        recordedDays: att?.recorded ?? 0,
        compositeScore,
      };
    });

    return list.sort(
      (a, b) =>
        b.totalPoints - a.totalPoints ||
        (b.attendancePct ?? -1) - (a.attendancePct ?? -1) ||
        a.studentName.localeCompare(b.studentName, 'id')
    );
  }, [rosters, characterPointEvents, classFilter, attendanceStatsByStudent]);

  useEffect(() => {
    if (candidates.length === 0) return;
    const exists = candidates.some(
      (c) => `${c.classId}::${c.studentId}` === selectedStudentKey
    );
    if (!exists) {
      setSelectedStudentKey(`${candidates[0].classId}::${candidates[0].studentId}`);
    }
  }, [candidates, selectedStudentKey]);

  const selectedCandidate = useMemo(() => {
    return (
      candidates.find((c) => `${c.classId}::${c.studentId}` === selectedStudentKey) ??
      candidates[0] ??
      null
    );
  }, [candidates, selectedStudentKey]);

  const defaultCitationText = useMemo(() => {
    if (!selectedCandidate) return '';
    return `Atas keteladanan sikap, keaktifan berdiskusi, kedisiplinan, dan pengamalan nilai-nilai luhur Pancasila (dimensi ${selectedCandidate.badgeLabel}) dalam pembelajaran ${adminSettings.subjectName} di ${adminSettings.schoolName}.`;
  }, [selectedCandidate, adminSettings.subjectName, adminSettings.schoolName]);

  if (!isOpen) return null;

  const buildPayload = (): StudentCertificatePayload | null => {
    if (!selectedCandidate) return null;
    return {
      certificateNumber: certificateNumber.trim() || `421.3 / 01 / SMPN2-BIAU / ${currentYear}`,
      studentName: selectedCandidate.studentName,
      className: selectedCandidate.className,
      awardTitle: awardTitle.trim() || 'Siswa Teladan Profil Pelajar Pancasila',
      awardSubtitle: selectedCandidate.badgeLabel,
      periodLabel: periodLabel.trim() || defaultPeriod,
      citationText: customCitation.trim() || defaultCitationText,
      totalPoints: selectedCandidate.totalPoints,
      badgeLabel: selectedCandidate.badgeLabel,
      attendancePct: selectedCandidate.attendancePct,
      schoolName: adminSettings.schoolName,
      teacherName: adminSettings.teacherName,
      principalName: principalName.trim() || undefined,
      subjectName: adminSettings.subjectName,
      academicYear: adminSettings.academicYear,
      activeSemester: adminSettings.activeSemester,
      issuedDateLabel: defaultIssuedDate,
    };
  };

  const handleDownloadPdf = async () => {
    const payload = buildPayload();
    if (!payload) return;
    setIsExporting(true);
    try {
      const { fileName } = await exportStudentCertificatePdf(payload);
      setFeedback(`Piagam PDF berhasil diunduh: ${fileName}`);
      window.setTimeout(() => setFeedback(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = async () => {
    const payload = buildPayload();
    if (!payload) return;
    setIsExporting(true);
    try {
      const result = await printStudentCertificate(payload);
      setFeedback(
        result.mode === 'native'
          ? 'Dialog cetak piagam A4 Landscape dibuka.'
          : `Diunduh sebagai PDF siap cetak: ${result.fileName}`
      );
      window.setTimeout(() => setFeedback(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleStartCeremony = () => {
    if (!selectedCandidate) return;
    onLaunchStageCeremony({
      studentName: selectedCandidate.studentName,
      className: selectedCandidate.className,
      awardTitle: awardTitle.trim() || 'Siswa Teladan Profil Pelajar Pancasila',
      periodLabel: periodLabel.trim() || defaultPeriod,
      totalPoints: selectedCandidate.totalPoints,
      badgeLabel: selectedCandidate.badgeLabel,
      attendancePct: selectedCandidate.attendancePct,
      schoolName: adminSettings.schoolName,
      teacherName: adminSettings.teacherName,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div
        role="dialog"
        aria-label="Sertifikat dan Piagam Siswa Teladan Pancasila"
        className="w-full max-w-6xl max-h-[93vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="truncate">
                Sertifikat &amp; Piagam Siswa Teladan Pancasila · {adminSettings.schoolName}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Otomatis merangkum Poin Karakter Pancasila &amp; kehadiran siswa menjadi piagam resmi siap cetak atau diumumkan di panggung oleh JOE &amp; JORA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup generator sertifikat"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {feedback && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Ranked Student Picker & Customization */}
            <div className="lg:col-span-5 space-y-4">
              {/* Class Filter */}
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="cert-class-filter" className="text-xs font-semibold text-slate-300">
                  Pilih Kelas Penerima
                </label>
                <select
                  id="cert-class-filter"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="ALL">Semua Kelas ({rosters.length} kelas)</option>
                  {rosters.map((r) => (
                    <option key={r.id} value={r.id}>
                      Kelas {r.className} ({r.students.length} siswa)
                    </option>
                  ))}
                </select>
              </div>

              {/* Ranked Student List */}
              <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>Peringkat Teladan (Poin &amp; Kehadiran)</span>
                  <span className="tabular-nums">{candidates.length} siswa</span>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-800/70">
                  {candidates.map((cand, idx) => {
                    const key = `${cand.classId}::${cand.studentId}`;
                    const active = key === `${selectedCandidate?.classId}::${selectedCandidate?.studentId}`;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedStudentKey(key)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                          active ? 'bg-amber-500/20 text-white' : 'hover:bg-slate-900 text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            className={`text-xs font-mono font-bold tabular-nums w-5 text-right shrink-0 ${
                              idx === 0
                                ? 'text-amber-300'
                                : idx === 1
                                ? 'text-slate-200'
                                : idx === 2
                                ? 'text-amber-600'
                                : 'text-slate-500'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{cand.studentName}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Kelas {cand.className} · {cand.badgeLabel}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-amber-300 tabular-nums">
                            {cand.totalPoints} pt
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            {cand.attendancePct !== null ? `Hadir ${cand.attendancePct}%` : 'Aktif'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {candidates.length === 0 && (
                    <div className="p-5 text-center text-xs text-slate-400">
                      Belum ada daftar siswa di kelas terpilih.
                    </div>
                  )}
                </div>
              </div>

              {/* Certificate Fields */}
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                <div className="text-xs font-bold text-slate-200">Rincian Teks Piagam</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="cert-period"
                      className="block text-[11px] font-semibold text-slate-400 mb-1"
                    >
                      Periode Penghargaan
                    </label>
                    <input
                      id="cert-period"
                      type="text"
                      value={periodLabel}
                      onChange={(e) => setPeriodLabel(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cert-number"
                      className="block text-[11px] font-semibold text-slate-400 mb-1"
                    >
                      Nomor Piagam
                    </label>
                    <input
                      id="cert-number"
                      type="text"
                      value={certificateNumber}
                      onChange={(e) => setCertificateNumber(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cert-title"
                    className="block text-[11px] font-semibold text-slate-400 mb-1"
                  >
                    Kategori Gelar Teladan
                  </label>
                  <input
                    id="cert-title"
                    type="text"
                    value={awardTitle}
                    onChange={(e) => setAwardTitle(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cert-principal"
                    className="block text-[11px] font-semibold text-slate-400 mb-1"
                  >
                    Nama Kepala Sekolah (Opsional, kosongkan untuk stempel Pancasila)
                  </label>
                  <input
                    id="cert-principal"
                    type="text"
                    value={principalName}
                    onChange={(e) => setPrincipalName(e.target.value)}
                    placeholder="Mis. Kepala SMPN 2 BIAU"
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cert-citation"
                    className="block text-[11px] font-semibold text-slate-400 mb-1"
                  >
                    Kalimat Apresiasi (Kosongkan untuk teks otomatis)
                  </label>
                  <textarea
                    id="cert-citation"
                    rows={2}
                    value={customCitation}
                    onChange={(e) => setCustomCitation(e.target.value)}
                    placeholder={defaultCitationText}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Live Certificate Preview + Actions */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* Realistic A4 Landscape Parchment Preview */}
              <div className="rounded-xl bg-[#fdfbf4] text-slate-900 p-3 sm:p-4 shadow-xl border border-amber-500/50">
                <div className="border-[3px] border-[#0f244a] p-2">
                  <div className="border-2 border-[#c49224] px-4 py-5 sm:px-7 sm:py-6 text-center space-y-3 relative">
                    {/* Top School Crest SVG */}
                    <div className="flex flex-col items-center">
                      <svg
                        viewBox="0 0 64 64"
                        className="w-11 h-11 mb-1.5"
                        aria-hidden="true"
                      >
                        <circle cx="32" cy="32" r="30" fill="#0f244a" stroke="#c49224" strokeWidth="3" />
                        <polygon
                          points="32,12 37.5,24.5 51,25.8 40.8,34.8 43.8,48 32,41 20.2,48 23.2,34.8 13,25.8 26.5,24.5"
                          fill="#f5c542"
                        />
                      </svg>
                      <div className="text-[9px] sm:text-[10px] font-bold tracking-widest text-[#1e3a66] uppercase">
                        Pemerintah Kabupaten Buol · Dinas Pendidikan dan Kebudayaan
                      </div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#0f244a] tracking-wide uppercase">
                        {adminSettings.schoolName}
                      </div>
                    </div>

                    <div className="h-px w-44 mx-auto bg-[#c49224]/70" />

                    <div>
                      <div
                        className="text-xl sm:text-2xl font-bold text-[#a87616] tracking-wider"
                        style={{ fontFamily: 'Georgia, serif' }}
                      >
                        PIAGAM PENGHARGAAN
                      </div>
                      <div className="text-[11px] sm:text-xs font-extrabold text-[#0f244a] uppercase tracking-wider mt-0.5">
                        {awardTitle || 'Siswa Teladan Profil Pelajar Pancasila'}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                        Nomor: {certificateNumber}
                      </div>
                    </div>

                    <div className="py-1">
                      <div className="text-[11px] italic text-slate-600">
                        Dengan bangga diberikan kepada:
                      </div>
                      <div
                        className="text-xl sm:text-2xl font-bold text-slate-900 border-b-2 border-[#c49224] inline-block px-6 pb-0.5 mt-1"
                        style={{ fontFamily: 'Georgia, serif' }}
                      >
                        {selectedCandidate?.studentName ?? 'Pilih Siswa'}
                      </div>
                      <div className="text-[11px] font-bold text-[#1e4076] mt-1.5">
                        Siswa Kelas {selectedCandidate?.className ?? '-'} · {periodLabel} · TA{' '}
                        {adminSettings.academicYear} ({adminSettings.activeSemester})
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-relaxed max-w-lg mx-auto">
                      {customCitation.trim() || defaultCitationText}
                    </p>

                    <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 rounded-md bg-[#f6f1e2] border border-[#dab14a] text-[10px] sm:text-[11px] font-bold text-[#0f244a] tabular-nums">
                      <span>Poin Karakter: {selectedCandidate?.totalPoints ?? 0} Poin</span>
                      <span>·</span>
                      <span>Lencana: {selectedCandidate?.badgeLabel ?? '-'}</span>
                      <span>·</span>
                      <span>
                        {selectedCandidate?.attendancePct !== null &&
                        selectedCandidate?.attendancePct !== undefined
                          ? `Kehadiran: ${selectedCandidate.attendancePct}%`
                          : 'Kehadiran: Aktif'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-3 text-[10px] sm:text-[11px] text-slate-700">
                      <div className="flex flex-col items-center justify-end">
                        {principalName.trim() ? (
                          <>
                            <div>Mengetahui,</div>
                            <div>Kepala {adminSettings.schoolName}</div>
                            <div className="mt-8 pt-1 border-t border-slate-400 font-bold text-slate-900 min-w-[130px]">
                              {principalName.trim()}
                            </div>
                          </>
                        ) : (
                          <div className="w-16 h-16 rounded-full border-2 border-[#c49224] flex flex-col items-center justify-center text-[7px] font-extrabold text-[#a87616] leading-tight">
                            <span>PROFIL PELAJAR</span>
                            <span>PANCASILA</span>
                            <span>SMPN 2 BIAU</span>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-center justify-end">
                        <div>Buol, {defaultIssuedDate}</div>
                        <div>Guru {adminSettings.subjectName}</div>
                        <div className="mt-8 pt-1 border-t border-slate-400 font-bold text-slate-900 min-w-[130px]">
                          {adminSettings.teacherName}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={!selectedCandidate || isExporting}
                  onClick={() => void handleDownloadPdf()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isExporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Unduh PDF A4</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedCandidate || isExporting}
                  onClick={() => void handlePrint()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-slate-100 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Piagam</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedCandidate}
                  onClick={handleStartCeremony}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <PartyPopper className="w-4 h-4" />
                  <span>Penganugerahan JOE &amp; JORA</span>
                </button>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Medal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Tombol <strong className="text-amber-300">Penganugerahan JOE &amp; JORA</strong> menampilkan panggung penghargaan di layar proyektor sambil JOE &amp; JORA berjoget merayakan dan mengumumkan nama siswa teladan.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StageAwardCeremonyOverlayProps {
  recipient: StageCeremonyRecipient | null;
  onDownloadPdf: () => void;
  onClose: () => void;
}

export const StageAwardCeremonyOverlay: React.FC<StageAwardCeremonyOverlayProps> = ({
  recipient,
  onDownloadPdf,
  onClose,
}) => {
  if (!recipient) return null;

  return (
    <div className="w-full h-full bg-slate-950/92 backdrop-blur-md border border-amber-400/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto">
      <div className="px-4 py-3 border-b border-amber-500/30 bg-gradient-to-r from-amber-950/55 via-slate-950 to-amber-950/55 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Award className="w-5 h-5 text-amber-400 shrink-0" />
          <h2 className="text-sm sm:text-base font-extrabold text-amber-200 truncate">
            Penganugerahan Siswa Teladan Pancasila
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panggung penganugerahan"
          className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-amber-300" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-bold tracking-widest uppercase text-amber-300">
            {recipient.awardTitle} · {recipient.periodLabel}
          </div>
          <h3
            className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
            style={{ fontFamily: 'Georgia, serif' }}
          >
            {recipient.studentName}
          </h3>
          <p className="text-sm font-semibold text-sky-300">
            Kelas {recipient.className} · {recipient.schoolName}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full max-w-md pt-1">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Poin Karakter</div>
            <div className="text-lg font-extrabold text-amber-300 tabular-nums mt-0.5">
              {recipient.totalPoints}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Kehadiran</div>
            <div className="text-lg font-extrabold text-emerald-300 tabular-nums mt-0.5">
              {recipient.attendancePct !== null ? `${recipient.attendancePct}%` : 'Aktif'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">Lencana Utama</div>
            <div className="text-xs font-bold text-white mt-1 line-clamp-2">
              {recipient.badgeLabel}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-300 max-w-md leading-relaxed">
          Selamat dan teruslah menjadi inspirasi pengamalan nilai-nilai Pancasila di{' '}
          {recipient.schoolName}! — {recipient.teacherName}, JOE &amp; JORA.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh PDF Piagam</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Selesai Penganugerahan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
