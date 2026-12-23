import React, { useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Award,
  BarChart3,
  BookMarked,
  Check,
  FileDown,
  FileSpreadsheet,
  Plus,
  Printer,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  computeAttendanceCounts,
  getAttendanceRecordKey,
  getTodayDateKey,
  type ClassRoster,
  type DailyAttendanceRecord,
} from '../data/classroomData';
import type { ChapterData } from '../data/curriculum';
import {
  PANCASILA_CHARACTER_BADGES,
  buildCharacterLeaderboard,
  getCharacterBadgeMeta,
  type CharacterBadgeId,
  type StudentPointEvent,
} from '../data/characterPoints';
import type { TeachingJournalEntry } from '../data/teachingJournal';
import type { AdminSchoolSettings } from '../lib/firebase';
import { formatWitaDateKeyShort, getWitaClockContext } from '../lib/witaTime';
import { printOrFallbackPdf } from '../lib/printDocument';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadExcelCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob(['\ufeff', lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const MONTH_LABELS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatMonthLong(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${MONTH_LABELS_ID[idx] || m} ${y || ''}`.trim();
}

// ============================================================================
// 1. GRAFIK KEHADIRAN BULANAN / SEMESTER + EKSPOR EXCEL & PDF (FEATURE #5)
// ============================================================================

interface AdminAttendanceChartsPanelProps {
  rosters: ClassRoster[];
  attendanceMap: Record<string, DailyAttendanceRecord>;
  adminSettings: AdminSchoolSettings;
}

export const AdminAttendanceChartsPanel: React.FC<AdminAttendanceChartsPanelProps> = ({
  rosters,
  attendanceMap,
  adminSettings,
}) => {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const currentMonth = todayKey.slice(0, 7);
  const [periodMode, setPeriodMode] = useState<'bulanan' | 'semester'>('bulanan');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedSemester, setSelectedSemester] = useState<'Ganjil' | 'Genap'>(
    adminSettings.activeSemester
  );
  const [exportNote, setExportNote] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    Object.values(attendanceMap).forEach((rec) => {
      if (rec?.date && rec.date.length >= 7) {
        set.add(rec.date.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [attendanceMap, currentMonth]);

  const matchingRecords = useMemo(() => {
    return Object.values(attendanceMap).filter((rec) => {
      if (!rec?.date || rec.date.length < 7) return false;
      const hasMarked = Object.values(rec.statuses ?? {}).some((st) => st !== 'belum');
      if (!hasMarked) return false;
      if (periodMode === 'bulanan') {
        return rec.date.startsWith(selectedMonth);
      }
      const monthNum = Number(rec.date.slice(5, 7));
      return selectedSemester === 'Ganjil' ? monthNum >= 7 && monthNum <= 12 : monthNum >= 1 && monthNum <= 6;
    });
  }, [attendanceMap, periodMode, selectedMonth, selectedSemester]);

  const classMetrics = useMemo(() => {
    return rosters.map((roster) => {
      const recs = matchingRecords.filter((r) => r.classId === roster.id);
      let hadir = 0;
      let izin = 0;
      let sakit = 0;
      let alpha = 0;
      recs.forEach((rec) => {
        const c = computeAttendanceCounts(roster, rec.statuses ?? {});
        hadir += c.hadir;
        izin += c.izin;
        sakit += c.sakit;
        alpha += c.alpha;
      });
      const marked = hadir + izin + sakit + alpha;
      const pct = marked > 0 ? Math.round((hadir / marked) * 100) : 0;
      return {
        classId: roster.id,
        className: roster.className,
        grade: roster.grade,
        studentCount: roster.students.length,
        daysRecorded: recs.length,
        hadir,
        izin,
        sakit,
        alpha,
        pct,
      };
    });
  }, [rosters, matchingRecords]);

  const totals = useMemo(() => {
    const hadir = classMetrics.reduce((a, c) => a + c.hadir, 0);
    const izin = classMetrics.reduce((a, c) => a + c.izin, 0);
    const sakit = classMetrics.reduce((a, c) => a + c.sakit, 0);
    const alpha = classMetrics.reduce((a, c) => a + c.alpha, 0);
    const marked = hadir + izin + sakit + alpha;
    const avgPct = marked > 0 ? Math.round((hadir / marked) * 100) : 0;
    return { hadir, izin, sakit, alpha, avgPct };
  }, [classMetrics]);

  const periodLabel =
    periodMode === 'bulanan'
      ? `Bulan ${formatMonthLong(selectedMonth)}`
      : `Semester ${selectedSemester} TA ${adminSettings.academicYear}`;

  const handleExportExcel = () => {
    downloadExcelCsv(
      `Rekap_Kehadiran_${periodMode}_${periodMode === 'bulanan' ? selectedMonth : selectedSemester}_SMPN2Biau.csv`,
      ['Kelas', 'Jenjang', 'Jumlah Siswa', 'Hari Tercatat', 'Hadir', 'Izin', 'Sakit', 'Alpha', 'Persentase Hadir (%)'],
      classMetrics.map((m) => [
        `Kelas ${m.className}`,
        `SMP Kelas ${m.grade}`,
        m.studentCount,
        m.daysRecorded,
        m.hadir,
        m.izin,
        m.sakit,
        m.alpha,
        `${m.pct}%`,
      ])
    );
    setExportNote(`File Excel (CSV) ${periodLabel} berhasil diunduh.`);
    window.setTimeout(() => setExportNote(null), 3000);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`LAPORAN REKAP KEHADIRAN ${periodMode.toUpperCase()}`, 105, 16, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`${adminSettings.schoolName} · ${adminSettings.subjectName}`, 105, 22, { align: 'center' });
    doc.text(`Periode: ${periodLabel} · Guru Pengampu: ${adminSettings.teacherName}`, 105, 28, {
      align: 'center',
    });

    autoTable(doc, {
      startY: 35,
      head: [['Kelas', 'Siswa', 'Hari', 'Hadir', 'Izin', 'Sakit', 'Alpha', 'Kehadiran']],
      body: classMetrics.map((m) => [
        `Kelas ${m.className}`,
        m.studentCount,
        m.daysRecorded,
        m.hadir,
        m.izin,
        m.sakit,
        m.alpha,
        `${m.pct}%`,
      ]),
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;
    const signY = Math.min(265, finalY + 14);
    doc.setFontSize(9);
    doc.text(`Ringkasan Total: Hadir ${totals.hadir} · Izin ${totals.izin} · Sakit ${totals.sakit} · Alpha ${totals.alpha} · Rata-rata ${totals.avgPct}%`, 14, finalY + 7);
    doc.text('Mengetahui,', 14, signY);
    doc.text('Kepala Sekolah / Wali Kelas', 14, signY + 5);
    doc.text('____________________________', 14, signY + 22);
    doc.text(`Biau, ${formatWitaDateKeyShort(todayKey)}`, 140, signY);
    doc.text('Guru Mata Pelajaran,', 140, signY + 5);
    doc.setFont('helvetica', 'bold');
    doc.text(adminSettings.teacherName, 140, signY + 22);

    doc.save(
      `Laporan_Kehadiran_${periodMode}_${periodMode === 'bulanan' ? selectedMonth : selectedSemester}_SMPN2Biau.pdf`
    );
    setExportNote(`Laporan PDF ${periodLabel} siap diserahkan ke Wali Kelas / Kepala Sekolah.`);
    window.setTimeout(() => setExportNote(null), 3200);
  };

  return (
    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span>Grafik Kehadiran Per Kelas ({periodLabel})</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Siap diekspor ke Excel atau PDF resmi untuk laporan Wali Kelas dan Kepala Sekolah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setPeriodMode('bulanan')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                periodMode === 'bulanan' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('semester')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                periodMode === 'semester' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Semester
            </button>
          </div>

          {periodMode === 'bulanan' ? (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLong(ym)}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value === 'Genap' ? 'Genap' : 'Ganjil')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
            >
              <option value="Ganjil">Semester Ganjil (Jul–Des)</option>
              <option value="Genap">Semester Genap (Jan–Jun)</option>
            </select>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Ekspor PDF</span>
          </button>
        </div>
      </div>

      {exportNote && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-medium flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{exportNote}</span>
        </div>
      )}

      {/* Visual Bar Chart Per Class */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {classMetrics.map((m) => (
          <div key={m.classId} className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="font-bold text-white">
                Kelas {m.className}{' '}
                <span className="font-normal text-slate-400">· {m.daysRecorded} hari tercatat</span>
              </div>
              <span
                className={`font-mono font-bold tabular-nums ${
                  m.pct >= 90
                    ? 'text-emerald-300'
                    : m.pct >= 75
                    ? 'text-amber-300'
                    : m.daysRecorded === 0
                    ? 'text-slate-500'
                    : 'text-rose-300'
                }`}
              >
                {m.daysRecorded > 0 ? `${m.pct}%` : 'Belum ada data'}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  m.pct >= 90 ? 'bg-emerald-500' : m.pct >= 75 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${m.daysRecorded > 0 ? Math.max(4, m.pct) : 0}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Hadir: {m.hadir}</span>
              <span>Izin: {m.izin}</span>
              <span>Sakit: {m.sakit}</span>
              <span>Alpha: {m.alpha}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 2. TAB POIN KEAKTIFAN & LENCANA KARAKTER PANCASILA (FEATURE #2 IN ADMIN)
// ============================================================================

interface AdminCharacterTabPanelProps {
  rosters: ClassRoster[];
  events: StudentPointEvent[];
  adminSettings: AdminSchoolSettings;
  onAwardPoints: (payload: {
    classId: string;
    studentId: string;
    studentName: string;
    points: number;
    badgeId: CharacterBadgeId;
    reason: string;
    awardedBy: 'joe' | 'jora' | 'guru';
  }) => void;
  onDeleteEvent: (eventId: string) => void;
}

export const AdminCharacterTabPanel: React.FC<AdminCharacterTabPanelProps> = ({
  rosters,
  events,
  adminSettings,
  onAwardPoints,
  onDeleteEvent,
}) => {
  const [filterClassId, setFilterClassId] = useState<string>('ALL');
  const [quickClassId, setQuickClassId] = useState<string>(rosters[0]?.id || '');
  const [quickStudentId, setQuickStudentId] = useState<string>(rosters[0]?.students[0]?.id || '');
  const [quickBadgeId, setQuickBadgeId] = useState<CharacterBadgeId>('bernalar_kritis');
  const [quickPoints, setQuickPoints] = useState<number>(10);
  const [quickReason, setQuickReason] = useState<string>('Aktif berpartisipasi dalam pembelajaran');
  const [notice, setNotice] = useState<string | null>(null);

  const quickRoster = useMemo(
    () => rosters.find((r) => r.id === quickClassId) ?? rosters[0],
    [rosters, quickClassId]
  );

  const leaderboard = useMemo(
    () => buildCharacterLeaderboard(rosters, events, filterClassId),
    [rosters, events, filterClassId]
  );

  const filteredEvents = useMemo(
    () => (filterClassId === 'ALL' ? events : events.filter((e) => e.classId === filterClassId)),
    [events, filterClassId]
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRoster) return;
    const student =
      quickRoster.students.find((s) => s.id === quickStudentId) ?? quickRoster.students[0];
    if (!student) return;
    onAwardPoints({
      classId: quickRoster.id,
      studentId: student.id,
      studentName: student.name,
      points: quickPoints,
      badgeId: quickBadgeId,
      reason: quickReason.trim() || 'Apresiasi sikap & keaktifan Pancasila',
      awardedBy: 'guru',
    });
    setNotice(`+${quickPoints} poin karakter dicatat untuk ${student.name}.`);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleExportCsv = () => {
    downloadExcelCsv(
      `Rekap_Poin_Karakter_Pancasila_${getTodayDateKey()}.csv`,
      ['Peringkat', 'Kelas', 'Nama Siswa', 'Total Poin', 'Jumlah Apresiasi', 'Lencana Dominan', 'Catatan Terakhir'],
      leaderboard.map((row, idx) => [
        idx + 1,
        `Kelas ${row.className}`,
        row.studentName,
        row.totalPoints,
        row.eventCount,
        row.topBadgeId ? getCharacterBadgeMeta(row.topBadgeId).label : '-',
        row.lastReason || '-',
      ])
    );
  };

  const handlePrintCharacterReport = async () => {
    const classTitle =
      filterClassId === 'ALL'
        ? 'Semua Kelas'
        : `Kelas ${rosters.find((r) => r.id === filterClassId)?.className ?? ''}`;
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = leaderboard
      .filter((r) => r.totalPoints > 0 || filterClassId !== 'ALL')
      .map(
        (r, i) => `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td>Kelas ${esc(r.className)}</td>
          <td>${esc(r.studentName)}</td>
          <td style="text-align:center;font-weight:700;">${r.totalPoints}</td>
          <td style="text-align:center;">${r.eventCount}</td>
          <td>${esc(r.topBadgeId ? getCharacterBadgeMeta(r.topBadgeId).label : '-')}</td>
          <td>${esc(r.lastReason || '-')}</td>
        </tr>`
      )
      .join('');

    const styles = `
      #pak-guru-print-sheet { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; background: #fff; }
      #pak-guru-print-sheet h1 { font-size: 16px; margin: 0 0 4px; text-align: center; }
      #pak-guru-print-sheet p.sub { font-size: 12px; color: #475569; margin: 0 0 16px; text-align: center; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; font-size: 11px; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #cbd5e1; padding: 6px 8px; }
      #pak-guru-print-sheet th { background: #0f172a; color: #fff; }
    `;

    const bodyHtml = `
      <h1>REKAP POIN KEAKTIFAN &amp; LENCANA KARAKTER PANCASILA</h1>
      <p class="sub">${esc(adminSettings.schoolName)} · ${esc(adminSettings.subjectName)} · ${esc(classTitle)} · TA ${esc(adminSettings.academicYear)} (${esc(adminSettings.activeSemester)})</p>
      <table>
        <thead><tr><th>No</th><th>Kelas</th><th>Nama Siswa</th><th>Total Poin</th><th>Apresiasi</th><th>Lencana Dominan</th><th>Catatan Terakhir</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="7" style="text-align:center;">Belum ada catatan poin karakter.</td></tr>'}</tbody>
      </table>
      <div style="margin-top:28px;text-align:right;font-size:12px;">
        <div>Biau, ${esc(formatWitaDateKeyShort(getTodayDateKey()))}</div>
        <div style="margin-top:4px;">Guru Mata Pelajaran,</div>
        <div style="margin-top:48px;font-weight:700;">${esc(adminSettings.teacherName)}</div>
      </div>`;

    await printOrFallbackPdf({
      styles,
      bodyHtml,
      documentTitle: 'Rekap Poin Keaktifan & Karakter Pancasila',
      onFallbackPdf: async () => {
        const doc = new jsPDF();
        doc.setFontSize(13);
        doc.text('REKAP POIN KEAKTIFAN & KARAKTER PANCASILA', 105, 16, { align: 'center' });
        autoTable(doc, {
          startY: 24,
          head: [['No', 'Kelas', 'Nama Siswa', 'Poin', 'Lencana']],
          body: leaderboard.slice(0, 60).map((r, i) => [
            i + 1,
            r.className,
            r.studentName,
            r.totalPoints,
            r.topBadgeId ? getCharacterBadgeMeta(r.topBadgeId).label : '-',
          ]),
        });
        const fileName = `Rekap_Karakter_Pancasila_${getTodayDateKey()}.pdf`;
        doc.save(fileName);
        return { fileName };
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Header & Export Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-slate-950 border border-slate-800 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Award className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-white">
              Rekap Nilai Sikap, Poin Keaktifan &amp; Lencana Karakter Pancasila
            </h3>
            <p className="text-[11px] text-slate-400">
              Terhubung langsung dengan perintah suara JOE &amp; JORA di kelas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
          >
            <option value="ALL">Semua Kelas</option>
            {rosters.map((r) => (
              <option key={r.id} value={r.id}>
                Kelas {r.className}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void handlePrintCharacterReport()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Rapor Sikap</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>
        </div>
      </div>

      {/* Quick Manual Award Form */}
      <form
        onSubmit={handleQuickAdd}
        className="rounded-2xl bg-slate-950 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Kelas</label>
          <select
            value={quickClassId}
            onChange={(e) => {
              setQuickClassId(e.target.value);
              const nextR = rosters.find((r) => r.id === e.target.value);
              if (nextR?.students[0]) setQuickStudentId(nextR.students[0].id);
            }}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            {rosters.map((r) => (
              <option key={r.id} value={r.id}>
                Kelas {r.className}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Nama Siswa</label>
          <select
            value={quickStudentId}
            onChange={(e) => setQuickStudentId(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            {(quickRoster?.students ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.number}. {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Lencana Karakter</label>
          <select
            value={quickBadgeId}
            onChange={(e) => setQuickBadgeId(e.target.value as CharacterBadgeId)}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            {PANCASILA_CHARACTER_BADGES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Poin &amp; Catatan</label>
          <div className="flex gap-1.5">
            <select
              value={quickPoints}
              onChange={(e) => setQuickPoints(Number(e.target.value))}
              className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
            >
              {[5, 10, 15, 20, 25].map((p) => (
                <option key={p} value={p}>
                  +{p}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={quickReason}
              onChange={(e) => setQuickReason(e.target.value)}
              placeholder="Alasan..."
              className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Poin</span>
          </button>
        </div>
      </form>

      {notice && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Leaderboard + Recent Events Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Peringkat Siswa Aktif
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {leaderboard.filter((r) => r.totalPoints > 0).length} siswa memiliki poin
            </span>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800 text-slate-400">
                  <th className="py-2 px-3">No</th>
                  <th className="py-2 px-3">Kelas</th>
                  <th className="py-2 px-3">Siswa</th>
                  <th className="py-2 px-3">Lencana</th>
                  <th className="py-2 px-3 text-right">Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {leaderboard.slice(0, 35).map((r, i) => {
                  const b = r.topBadgeId ? getCharacterBadgeMeta(r.topBadgeId) : null;
                  return (
                    <tr key={`${r.classId}-${r.studentId}`} className="hover:bg-slate-900/50">
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-400">{i + 1}</td>
                      <td className="py-2 px-3 text-sky-300 font-semibold">{r.className}</td>
                      <td className="py-2 px-3 text-white font-medium">{r.studentName}</td>
                      <td className="py-2 px-3 text-slate-300">
                        {b ? <span className={b.accentText}>{b.shortLabel}</span> : '-'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-amber-300">
                        {r.totalPoints}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 text-xs font-bold text-white">
            Riwayat Apresiasi Terbaru ({filteredEvents.length})
          </div>
          <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
            {filteredEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Belum ada catatan poin karakter.
              </div>
            ) : (
              filteredEvents.slice(0, 30).map((ev) => {
                const badge = getCharacterBadgeMeta(ev.badgeId);
                return (
                  <div key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {ev.studentName}{' '}
                        <span className="text-amber-300 font-mono tabular-nums">+{ev.points}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Kelas {ev.className} · {badge.shortLabel} · {ev.reason}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      aria-label="Hapus poin"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. TAB JURNAL MENGAJAR HARIAN OTOMATIS (FEATURE #4 IN ADMIN)
// ============================================================================

interface AdminJournalTabPanelProps {
  rosters: ClassRoster[];
  activeClassId: string;
  activeChapter: ChapterData;
  attendanceMap: Record<string, DailyAttendanceRecord>;
  characterPointEvents: StudentPointEvent[];
  lastDebateTopic: string;
  journals: TeachingJournalEntry[];
  adminSettings: AdminSchoolSettings;
  onSaveJournal: (entry: TeachingJournalEntry) => void;
  onDeleteJournal: (journalId: string) => void;
}

export const AdminJournalTabPanel: React.FC<AdminJournalTabPanelProps> = ({
  rosters,
  activeClassId,
  activeChapter,
  attendanceMap,
  characterPointEvents,
  lastDebateTopic,
  journals,
  adminSettings,
  onSaveJournal,
  onDeleteJournal,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    activeClassId || rosters[0]?.id || ''
  );
  const [teacherNotes, setTeacherNotes] = useState<string>('');
  const [followUpPlan, setFollowUpPlan] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  const selectedRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0],
    [rosters, selectedClassId]
  );

  const handleGenerateTodayJournal = () => {
    if (!selectedRoster) return;
    const wita = getWitaClockContext();
    const recKey = getAttendanceRecordKey(selectedRoster.id, wita.dateKey);
    const attRec = attendanceMap[recKey];
    const counts = computeAttendanceCounts(selectedRoster, attRec?.statuses ?? {});

    const todayEvents = characterPointEvents.filter(
      (ev) => ev.classId === selectedRoster.id && ev.dateKey === wita.dateKey
    );
    const agg = new Map<string, { studentName: string; points: number; badgeLabel: string }>();
    todayEvents.forEach((ev) => {
      const prev = agg.get(ev.studentId);
      const badgeLabel = getCharacterBadgeMeta(ev.badgeId).shortLabel;
      if (prev) prev.points += ev.points;
      else agg.set(ev.studentId, { studentName: ev.studentName, points: ev.points, badgeLabel });
    });

    const entry: TeachingJournalEntry = {
      id: `jrn-${selectedRoster.id}-${wita.dateKey}-${Date.now().toString(36)}`,
      dateKey: wita.dateKey,
      dateLabel: wita.dateLabel,
      classId: selectedRoster.id,
      className: selectedRoster.className,
      grade: selectedRoster.grade,
      chapterId: activeChapter.id,
      chapterNumber: activeChapter.chapterNumber,
      chapterTitle: activeChapter.title,
      element: activeChapter.element,
      attendanceSummary: {
        hadir: counts.hadir,
        izin: counts.izin,
        sakit: counts.sakit,
        alpha: counts.alpha,
        total: counts.total,
      },
      activeStudents: Array.from(agg.values())
        .sort((a, b) => b.points - a.points)
        .slice(0, 12),
      reflectionPulse: { sangatPaham: 0, cukupPaham: 0, perluPendampingan: 0 },
      studentQuotes: [],
      debateTopic: lastDebateTopic,
      teacherNotes:
        teacherNotes.trim() ||
        `Pembelajaran Bab ${activeChapter.chapterNumber} (${activeChapter.title}) berjalan kondusif bersama JOE & JORA.`,
      followUpPlan:
        followUpPlan.trim() ||
        `Lanjutkan pendalaman praktik nilai ${activeChapter.element} pada pertemuan selanjutnya.`,
      createdAt: new Date().toISOString(),
    };
    onSaveJournal(entry);
    setTeacherNotes('');
    setFollowUpPlan('');
    setNotice(`Jurnal Mengajar Kelas ${selectedRoster.className} (${wita.dateLabel}) tersimpan otomatis.`);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleExportJournalCsv = () => {
    downloadExcelCsv(
      `Jurnal_Mengajar_Pak_Guru_Asari_${getTodayDateKey()}.csv`,
      [
        'Tanggal',
        'Kelas',
        'Materi',
        'Elemen',
        'Hadir',
        'Izin',
        'Sakit',
        'Alpha',
        'Siswa Aktif',
        'Topik Debat',
        'Catatan Guru',
        'Tindak Lanjut',
      ],
      journals.map((j) => [
        j.dateLabel,
        `Kelas ${j.className}`,
        `Bab ${j.chapterNumber}: ${j.chapterTitle}`,
        j.element,
        j.attendanceSummary.hadir,
        j.attendanceSummary.izin,
        j.attendanceSummary.sakit,
        j.attendanceSummary.alpha,
        j.activeStudents.map((s) => `${s.studentName} (+${s.points})`).join('; ') || '-',
        j.debateTopic || '-',
        j.teacherNotes,
        j.followUpPlan,
      ])
    );
  };

  const handlePrintJournals = async () => {
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = journals
      .map(
        (j, i) => `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td>${esc(j.dateLabel)}</td>
          <td>Kelas ${esc(j.className)}</td>
          <td><strong>Bab ${j.chapterNumber}: ${esc(j.chapterTitle)}</strong><br/><span style="color:#475569;">${esc(j.element)}</span></td>
          <td>H:${j.attendanceSummary.hadir} I:${j.attendanceSummary.izin} S:${j.attendanceSummary.sakit} A:${j.attendanceSummary.alpha}</td>
          <td>${esc(j.activeStudents.map((s) => `${s.studentName} (+${s.points})`).join(', ') || '-')}</td>
          <td>${esc(j.teacherNotes)}${j.followUpPlan ? `<br/><em>Tindak lanjut: ${esc(j.followUpPlan)}</em>` : ''}</td>
        </tr>`
      )
      .join('');

    const styles = `
      #pak-guru-print-sheet { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; background: #fff; }
      #pak-guru-print-sheet h1 { font-size: 16px; margin: 0 0 4px; text-align: center; }
      #pak-guru-print-sheet p.sub { font-size: 12px; color: #475569; margin: 0 0 16px; text-align: center; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; font-size: 11px; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
      #pak-guru-print-sheet th { background: #0f172a; color: #fff; }
    `;

    const bodyHtml = `
      <h1>JURNAL MENGAJAR HARIAN PENDIDIKAN PANCASILA</h1>
      <p class="sub">${esc(adminSettings.schoolName)} · Guru: ${esc(adminSettings.teacherName)} · TA ${esc(adminSettings.academicYear)} (Semester ${esc(adminSettings.activeSemester)})</p>
      <table>
        <thead><tr><th>No</th><th>Tanggal</th><th>Kelas</th><th>Materi &amp; Elemen</th><th>Presensi</th><th>Siswa Aktif</th><th>Catatan &amp; Tindak Lanjut</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="7" style="text-align:center;">Belum ada jurnal mengajar tersimpan.</td></tr>'}</tbody>
      </table>
      <div style="margin-top:28px;display:flex;justify-content:space-between;font-size:12px;">
        <div><div>Mengetahui,</div><div>Kepala Sekolah ${esc(adminSettings.schoolName)}</div><div style="margin-top:48px;">__________________________</div></div>
        <div style="text-align:right;"><div>Biau, ${esc(formatWitaDateKeyShort(getTodayDateKey()))}</div><div>Guru Mata Pelajaran,</div><div style="margin-top:48px;font-weight:700;">${esc(adminSettings.teacherName)}</div></div>
      </div>`;

    await printOrFallbackPdf({
      styles,
      bodyHtml,
      documentTitle: 'Jurnal Mengajar Harian - Pak Guru Asari',
      onFallbackPdf: async () => {
        const doc = new jsPDF({ orientation: 'landscape' });
        doc.setFontSize(13);
        doc.text(`JURNAL MENGAJAR HARIAN — ${adminSettings.schoolName}`, 148, 15, { align: 'center' });
        autoTable(doc, {
          startY: 22,
          head: [['No', 'Tanggal', 'Kelas', 'Materi', 'Presensi', 'Siswa Aktif', 'Catatan Guru']],
          body: journals.map((j, i) => [
            i + 1,
            j.dateLabel,
            j.className,
            `Bab ${j.chapterNumber}: ${j.chapterTitle}`,
            `H:${j.attendanceSummary.hadir} I:${j.attendanceSummary.izin} S:${j.attendanceSummary.sakit} A:${j.attendanceSummary.alpha}`,
            j.activeStudents.map((s) => s.studentName).join(', ') || '-',
            j.teacherNotes,
          ]),
          styles: { fontSize: 8 },
        });
        const fileName = `Jurnal_Mengajar_SMPN2Biau_${getTodayDateKey()}.pdf`;
        doc.save(fileName);
        return { fileName };
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-slate-950 border border-slate-800 p-4">
        <div className="flex items-center gap-3">
          <BookMarked className="w-5 h-5 text-indigo-400 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-white">Rekap Jurnal Mengajar Harian Otomatis</h3>
            <p className="text-[11px] text-slate-400">
              Terisi otomatis dari Refleksi Akhir 2 Menit, data presensi hari ini, siswa aktif berpoin, dan topik debat.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePrintJournals()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Jurnal PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportJournalCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>
        </div>
      </div>

      {/* 1-Click Auto Journal Composer */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-white">
            Buat Jurnal Hari Ini Otomatis · Bab {activeChapter.chapterNumber}: {activeChapter.title}
          </div>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
          >
            {rosters.map((r) => (
              <option key={r.id} value={r.id}>
                Kelas {r.className}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea
            rows={2}
            value={teacherNotes}
            onChange={(e) => setTeacherNotes(e.target.value)}
            placeholder="Catatan pelaksanaan KBM hari ini (opsional, otomatis terisi jika dikosongkan)..."
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 resize-none"
          />
          <textarea
            rows={2}
            value={followUpPlan}
            onChange={(e) => setFollowUpPlan(e.target.value)}
            placeholder="Rencana tindak lanjut pertemuan berikutnya (opsional)..."
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            Data presensi &amp; siswa aktif hari ini akan otomatis digabungkan ke dalam jurnal.
          </span>
          <button
            type="button"
            onClick={handleGenerateTodayJournal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Simpan Jurnal Hari Ini</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Journal List */}
      <div className="space-y-3">
        {journals.length === 0 ? (
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center text-xs text-slate-400">
            Belum ada jurnal mengajar tersimpan. Klik &ldquo;Simpan Jurnal Hari Ini&rdquo; di atas atau simpan melalui Mode Refleksi Akhir 2 Menit.
          </div>
        ) : (
          journals.map((j) => (
            <div
              key={j.id}
              className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-400">
                    {j.dateLabel} · Kelas {j.className} · {j.element}
                  </div>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    Bab {j.chapterNumber}: {j.chapterTitle}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteJournal(j.id)}
                  aria-label="Hapus jurnal mengajar"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums">
                <span>
                  Presensi: <strong className="text-emerald-300">H {j.attendanceSummary.hadir}</strong> · I {j.attendanceSummary.izin} · S {j.attendanceSummary.sakit} · A {j.attendanceSummary.alpha}
                </span>
                {j.activeStudents.length > 0 && (
                  <span>
                    Siswa Aktif:{' '}
                    <strong className="text-amber-300">
                      {j.activeStudents.map((s) => `${s.studentName} (+${s.points})`).join(', ')}
                    </strong>
                  </span>
                )}
              </div>

              {j.debateTopic && (
                <div className="text-xs text-sky-300">
                  Debat Mini JOE vs JORA: {j.debateTopic}
                </div>
              )}

              <p className="text-xs text-slate-300 leading-relaxed">{j.teacherNotes}</p>
              {j.followUpPlan && (
                <p className="text-[11px] text-slate-400">
                  Tindak lanjut: {j.followUpPlan}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
