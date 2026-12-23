import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  Loader2,
  MessageSquareText,
  Printer,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  computeAttendanceCounts,
  getTodayDateKey,
  type ClassRoster,
  type DailyAttendanceRecord,
} from '../data/classroomData';
import type { AdminSchoolSettings } from '../lib/firebase';
import { exportMonthlyAttendancePdf } from '../lib/attendancePdfExport';
import { printOrFallbackPdf } from '../lib/printDocument';
import { PdfExportToast, type PdfToastMessage } from './PdfExportToast';

interface MonthlyAttendanceReportModalProps {
  isOpen: boolean;
  rosters: ClassRoster[];
  initialClassId: string;
  attendanceMap: Record<string, DailyAttendanceRecord>;
  adminSettings: AdminSchoolSettings;
  onClose: () => void;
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

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  return `${MONTH_NAMES_ID[mIdx] || monthStr} ${yearStr || ''}`.trim();
}

function formatShortDay(dateKey: string): string {
  const parts = dateKey.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateKey;
}

interface StudentMonthlyStat {
  id: string;
  number: number;
  name: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  belum: number;
  recordedDays: number;
  attendancePct: number;
  needsAttention: boolean;
  attentionReason: string;
}

export const MonthlyAttendanceReportModal: React.FC<MonthlyAttendanceReportModalProps> = ({
  isOpen,
  rosters,
  initialClassId,
  attendanceMap,
  adminSettings,
  onClose,
}) => {
  const currentMonthKey = useMemo(() => getTodayDateKey().slice(0, 7), []);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || rosters[0]?.id || ''
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);

  useEffect(() => {
    if (isOpen && initialClassId) {
      setSelectedClassId(initialClassId);
    }
  }, [isOpen, initialClassId]);

  const selectedRoster = useMemo(() => {
    return rosters.find((r) => r.id === selectedClassId) ?? rosters[0];
  }, [rosters, selectedClassId]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    Object.values(attendanceMap).forEach((rec) => {
      if (rec?.date && rec.date.length >= 7) {
        set.add(rec.date.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [attendanceMap, currentMonthKey]);

  const monthRecords = useMemo(() => {
    if (!selectedRoster) return [];
    const list: DailyAttendanceRecord[] = [];
    Object.values(attendanceMap).forEach((rec) => {
      if (rec && rec.classId === selectedRoster.id && rec.date?.startsWith(selectedMonth)) {
        const hasAnyMarked = Object.values(rec.statuses ?? {}).some((st) => st !== 'belum');
        if (hasAnyMarked) {
          list.push(rec);
        }
      }
    });
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [attendanceMap, selectedRoster, selectedMonth]);

  const analytics = useMemo(() => {
    if (!selectedRoster) {
      return {
        effectiveDays: 0,
        totalHadir: 0,
        totalIzin: 0,
        totalSakit: 0,
        totalAlpha: 0,
        avgAttendancePct: 0,
        dailyTrend: [] as {
          date: string;
          label: string;
          hadir: number;
          izin: number;
          sakit: number;
          alpha: number;
          pct: number;
        }[],
        studentStats: [] as StudentMonthlyStat[],
        attentionStudents: [] as StudentMonthlyStat[],
      };
    }

    let totalHadir = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    let totalAlpha = 0;

    const dailyTrend = monthRecords.map((rec) => {
      const c = computeAttendanceCounts(selectedRoster, rec.statuses ?? {});
      totalHadir += c.hadir;
      totalIzin += c.izin;
      totalSakit += c.sakit;
      totalAlpha += c.alpha;
      const marked = c.hadir + c.izin + c.sakit + c.alpha;
      const pct = marked > 0 ? Math.round((c.hadir / marked) * 100) : 0;
      return {
        date: rec.date,
        label: formatShortDay(rec.date),
        hadir: c.hadir,
        izin: c.izin,
        sakit: c.sakit,
        alpha: c.alpha,
        pct,
      };
    });

    const totalMarked = totalHadir + totalIzin + totalSakit + totalAlpha;
    const avgAttendancePct = totalMarked > 0 ? Math.round((totalHadir / totalMarked) * 100) : 0;

    const studentStats: StudentMonthlyStat[] = selectedRoster.students.map((student) => {
      let hadir = 0;
      let izin = 0;
      let sakit = 0;
      let alpha = 0;
      let belum = 0;

      monthRecords.forEach((rec) => {
        const st = rec.statuses?.[student.id] ?? 'belum';
        if (st === 'hadir') hadir++;
        else if (st === 'izin') izin++;
        else if (st === 'sakit') sakit++;
        else if (st === 'alpha') alpha++;
        else belum++;
      });

      const recordedDays = hadir + izin + sakit + alpha;
      const attendancePct = recordedDays > 0 ? Math.round((hadir / recordedDays) * 100) : 100;
      const totalAbsent = izin + sakit + alpha;

      const reasons: string[] = [];
      if (alpha >= 1) reasons.push(`${alpha}x Alpha`);
      if (sakit >= 2) reasons.push(`${sakit}x Sakit`);
      if (izin >= 2) reasons.push(`${izin}x Izin`);
      if (recordedDays > 0 && attendancePct < 85 && reasons.length === 0) {
        reasons.push(`Kehadiran ${attendancePct}%`);
      }

      const needsAttention =
        alpha >= 1 || totalAbsent >= 2 || (recordedDays > 0 && attendancePct < 85);

      return {
        id: student.id,
        number: student.number,
        name: student.name,
        hadir,
        izin,
        sakit,
        alpha,
        belum,
        recordedDays,
        attendancePct,
        needsAttention,
        attentionReason: reasons.join(' · ') || (totalAbsent >= 2 ? `${totalAbsent}x Tidak Hadir` : ''),
      };
    });

    const attentionStudents = studentStats
      .filter((s) => s.needsAttention)
      .sort((a, b) => b.alpha - a.alpha || a.attendancePct - b.attendancePct);

    return {
      effectiveDays: monthRecords.length,
      totalHadir,
      totalIzin,
      totalSakit,
      totalAlpha,
      avgAttendancePct,
      dailyTrend,
      studentStats,
      attentionStudents,
    };
  }, [selectedRoster, monthRecords]);

  const waliKelasReportText = useMemo(() => {
    if (!selectedRoster) return '';
    const monthLabel = formatMonthLabel(selectedMonth);
    const lines: string[] = [
      `*LAPORAN REKAP KEHADIRAN BULANAN — PENDIDIKAN PANCASILA*`,
      `Sekolah: ${adminSettings.schoolName}`,
      `Kelas: ${selectedRoster.className} (Fase D · Kelas ${selectedRoster.grade} SMP)`,
      `Periode: ${monthLabel} | Tahun Pelajaran ${adminSettings.academicYear}`,
      `Guru Pengampu: ${adminSettings.teacherName}`,
      '',
      `📊 *RINGKASAN BULAN ${monthLabel.toUpperCase()}*`,
      `• Hari Efektif Tercatat: ${analytics.effectiveDays} pertemuan`,
      `• Jumlah Siswa: ${selectedRoster.students.length} siswa`,
      `• Rata-rata Kehadiran: ${analytics.avgAttendancePct}%`,
      `• Total Hadir: ${analytics.totalHadir} | Izin: ${analytics.totalIzin} | Sakit: ${analytics.totalSakit} | Alpha: ${analytics.totalAlpha}`,
      '',
    ];

    if (analytics.attentionStudents.length > 0) {
      lines.push(`⚠️ *SISWA PERLU PERHATIAN WALI KELAS (${analytics.attentionStudents.length} siswa):*`);
      analytics.attentionStudents.forEach((s, idx) => {
        lines.push(
          `${idx + 1}. ${s.name} (Absen ${s.number}) — Hadir ${s.attendancePct}% (H:${s.hadir}, I:${s.izin}, S:${s.sakit}, A:${s.alpha})`
        );
      });
    } else if (analytics.effectiveDays > 0) {
      lines.push(`✅ *STATUS KELAS:* Seluruh siswa menunjukkan kedisiplinan kehadiran yang baik (tidak ada catatan Alpha atau absen berulang).`);
    } else {
      lines.push(`ℹ️ Belum ada data presensi tercatat pada bulan ${monthLabel}.`);
    }

    lines.push('');
    lines.push(`Terima kasih atas kerja sama Bapak/Ibu Wali Kelas ${selectedRoster.className}.`);
    lines.push(`— ${adminSettings.teacherName} (${adminSettings.schoolName})`);
    return lines.join('\n');
  }, [selectedRoster, selectedMonth, adminSettings, analytics]);

  if (!isOpen || !selectedRoster) return null;

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(waliKelasReportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2400);
    } catch {
      setNotice('Salin otomatis tidak tersedia. Anda dapat menyalin langsung dari kotak pratinjau laporan.');
    }
  };

  const handleDownloadCsv = () => {
    const monthLabel = formatMonthLabel(selectedMonth);
    const header =
      'No,Nama Siswa,Kelas,Periode,Pertemuan Tercatat,Hadir,Izin,Sakit,Alpha,Persentase Hadir,Status Wali Kelas\n';
    const rows = analytics.studentStats
      .map((s) => {
        const safeName = `"${s.name.replace(/"/g, '""')}"`;
        const flag = s.needsAttention ? `"Perlu Perhatian (${s.attentionReason})"` : '"Baik"';
        return `${s.number},${safeName},Kelas ${selectedRoster.className},"${monthLabel}",${s.recordedDays},${s.hadir},${s.izin},${s.sakit},${s.alpha},${s.attendancePct}%,${flag}`;
      })
      .join('\n');

    const blob = new Blob(['\ufeff', header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Bulanan_Kelas_${selectedRoster.className}_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`File CSV Rekap Bulanan Kelas ${selectedRoster.className} (${monthLabel}) berhasil diunduh.`);
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    const monthLabel = formatMonthLabel(selectedMonth);
    setIsExportingPdf(true);
    try {
      const { fileName } = await exportMonthlyAttendancePdf({
        className: selectedRoster.className,
        grade: selectedRoster.grade,
        monthKey: selectedMonth,
        monthLabel,
        schoolSettings: {
          schoolName: adminSettings.schoolName,
          teacherName: adminSettings.teacherName,
          subjectName: adminSettings.subjectName,
          academicYear: adminSettings.academicYear,
          activeSemester: adminSettings.activeSemester,
        },
        summary: {
          effectiveDays: analytics.effectiveDays,
          totalStudents: selectedRoster.students.length,
          avgAttendancePct: analytics.avgAttendancePct,
          totalHadir: analytics.totalHadir,
          totalIzin: analytics.totalIzin,
          totalSakit: analytics.totalSakit,
          totalAlpha: analytics.totalAlpha,
        },
        students: analytics.studentStats,
        attentionStudents: analytics.attentionStudents,
      });
      setPdfToast({
        id: Date.now(),
        type: 'success',
        title: 'PDF Rekap Bulanan Berhasil Diunduh',
        detail: `Kelas ${selectedRoster.className} (${monthLabel}) disimpan sebagai ${fileName}.`,
      });
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Membuat PDF Bulanan',
        detail: 'Terjadi kendala saat menyiapkan dokumen PDF. Silakan coba lagi.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrintReport = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const monthLabel = formatMonthLabel(selectedMonth);
    const tableRowsHtml = analytics.studentStats
      .map(
        (s) => `
      <tr>
        <td style="text-align:center;">${s.number}</td>
        <td>${esc(s.name)}</td>
        <td style="text-align:center;">${s.hadir}</td>
        <td style="text-align:center;">${s.izin}</td>
        <td style="text-align:center;">${s.sakit}</td>
        <td style="text-align:center;">${s.alpha}</td>
        <td style="text-align:center;"><strong>${s.recordedDays > 0 ? `${s.attendancePct}%` : '-'}</strong></td>
        <td>${
          s.recordedDays === 0
            ? 'Belum ada data'
            : s.needsAttention
            ? `Perlu Perhatian (${esc(s.attentionReason)})`
            : 'Baik'
        }</td>
      </tr>`
      )
      .join('');

    const styles = `
      #pak-guru-print-sheet h1, #pak-guru-print-sheet h2 { margin: 0; text-align: center; color: #0f172a; }
      #pak-guru-print-sheet h1 { font-size: 13pt; font-weight: 800; }
      #pak-guru-print-sheet h2 { font-size: 10.5pt; font-weight: 600; color: #334155; margin-top: 2px; }
      #pak-guru-print-sheet .sub { text-align: center; font-size: 9pt; color: #475569; margin: 4px 0 12px; border-bottom: 2px solid #0d2459; padding-bottom: 8px; }
      #pak-guru-print-sheet .kpi { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
      #pak-guru-print-sheet .kpi div { flex: 1; border: 1px solid #94a3b8; border-radius: 4px; padding: 6px; text-align: center; font-size: 8.5pt; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; font-size: 8.8pt; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #64748b; padding: 4.5px 6px; color: #0f172a; }
      #pak-guru-print-sheet th { background: #e2e8f0; font-weight: 700; }
      #pak-guru-print-sheet .sign-grid { display: flex; justify-content: space-between; margin-top: 24px; font-size: 9.5pt; page-break-inside: avoid; }
      #pak-guru-print-sheet .sign-col { width: 42%; text-align: center; }
    `;

    const bodyHtml = `
      <h1>REKAPITULASI KEHADIRAN SISWA BULANAN</h1>
      <h2>${esc(adminSettings.schoolName)} — ${esc(adminSettings.subjectName.toUpperCase())}</h2>
      <div class="sub">Kelas ${esc(selectedRoster.className)} · Periode: ${esc(monthLabel)} · Tahun Pelajaran ${esc(adminSettings.academicYear)} (Semester ${esc(adminSettings.activeSemester)})</div>
      <div class="kpi">
        <div><strong>${analytics.effectiveDays}</strong><br/>Hari Efektif</div>
        <div><strong>${analytics.avgAttendancePct}%</strong><br/>Rata-rata Hadir</div>
        <div><strong>${analytics.totalIzin}</strong><br/>Total Izin</div>
        <div><strong>${analytics.totalSakit}</strong><br/>Total Sakit</div>
        <div><strong>${analytics.totalAlpha}</strong><br/>Total Alpha</div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:6%;">No</th>
            <th style="width:30%;">Nama Siswa</th>
            <th style="width:7%;">H</th>
            <th style="width:7%;">I</th>
            <th style="width:7%;">S</th>
            <th style="width:7%;">A</th>
            <th style="width:10%;">% Hadir</th>
            <th style="width:26%;">Catatan Wali Kelas</th>
          </tr>
        </thead>
        <tbody>${tableRowsHtml}</tbody>
      </table>
      <div class="sign-grid">
        <div class="sign-col">
          <p>Mengetahui,<br/>Wali Kelas ${esc(selectedRoster.className)}</p>
          <div style="height:48px;"></div>
          <p>................................................<br/>NIP. ........................................</p>
        </div>
        <div class="sign-col">
          <p>Guru ${esc(adminSettings.subjectName)},</p>
          <div style="height:56px;"></div>
          <p><strong>${esc(adminSettings.teacherName)}</strong></p>
        </div>
      </div>
    `;

    try {
      const result = await printOrFallbackPdf({
        documentTitle: `Rekap Absensi Bulanan Kelas ${selectedRoster.className} - ${monthLabel}`,
        styles,
        bodyHtml,
        onFallbackPdf: () =>
          exportMonthlyAttendancePdf({
            className: selectedRoster.className,
            grade: selectedRoster.grade,
            monthKey: selectedMonth,
            monthLabel,
            schoolSettings: {
              schoolName: adminSettings.schoolName,
              teacherName: adminSettings.teacherName,
              subjectName: adminSettings.subjectName,
              academicYear: adminSettings.academicYear,
              activeSemester: adminSettings.activeSemester,
            },
            summary: {
              effectiveDays: analytics.effectiveDays,
              totalStudents: selectedRoster.students.length,
              avgAttendancePct: analytics.avgAttendancePct,
              totalHadir: analytics.totalHadir,
              totalIzin: analytics.totalIzin,
              totalSakit: analytics.totalSakit,
              totalAlpha: analytics.totalAlpha,
            },
            students: analytics.studentStats,
            attentionStudents: analytics.attentionStudents,
            autoPrint: true,
          }),
      });

      if (result.mode === 'pdf-fallback') {
        setPdfToast({
          id: Date.now(),
          type: 'success',
          title: 'PDF Siap Cetak Diunduh Otomatis',
          detail: `Dialog cetak langsung dibatasi pada tampilan pratinjau. File ${result.fileName} sudah diunduh dan siap langsung dicetak.`,
        });
      }
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Mencetak Laporan',
        detail: 'Silakan klik tombol "Unduh PDF" untuk mencetak dari file PDF.',
      });
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rekap Kehadiran Bulanan dan Laporan Wali Kelas"
    >
      <div className="w-full max-w-6xl h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Rekap Kehadiran Bulanan &amp; Laporan Wali Kelas
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {adminSettings.schoolName} · Sinkron otomatis dari data presensi JOE &amp; JORA
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
            >
              {copiedReport ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Laporan Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Laporan Wali Kelas</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-65 disabled:cursor-wait text-xs font-bold text-white transition-colors cursor-pointer"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Membuat PDF...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV</span>
            </button>
            <button
              type="button"
              disabled={isPrinting}
              onClick={() => void handlePrintReport()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-65 disabled:cursor-wait border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyiapkan...</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Rekap Bulanan"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
              Kelas:
            </span>
            {rosters.map((r) => {
              const active = r.id === selectedRoster.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedClassId(r.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Kelas {r.className}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CalendarDays className="w-4 h-4 text-sky-400" />
            <label htmlFor="monthly-period-select" className="text-xs font-semibold text-slate-300">
              Periode:
            </label>
            <select
              id="monthly-period-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {notice && (
          <div className="px-4 sm:px-6 py-2 bg-sky-950/70 border-b border-sky-800/60 flex items-center justify-between text-xs text-sky-200 shrink-0">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-semibold text-sky-300 hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 5 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Hari Efektif
              </p>
              <p className="text-2xl font-extrabold text-white tabular-nums mt-1">
                {analytics.effectiveDays}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">pertemuan tercatat</p>
            </div>
            <div className="rounded-xl bg-emerald-950/35 border border-emerald-700/45 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Rata-rata Hadir
              </p>
              <p className="text-2xl font-extrabold text-emerald-300 tabular-nums mt-1">
                {analytics.avgAttendancePct}%
              </p>
              <p className="text-[11px] text-emerald-200/70 tabular-nums mt-0.5">
                {analytics.totalHadir} total hadir
              </p>
            </div>
            <div className="rounded-xl bg-sky-950/35 border border-sky-700/45 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                Total Izin
              </p>
              <p className="text-2xl font-extrabold text-sky-300 tabular-nums mt-1">
                {analytics.totalIzin}
              </p>
              <p className="text-[11px] text-sky-200/70 mt-0.5">bulan ini</p>
            </div>
            <div className="rounded-xl bg-amber-950/35 border border-amber-700/45 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Total Sakit
              </p>
              <p className="text-2xl font-extrabold text-amber-300 tabular-nums mt-1">
                {analytics.totalSakit}
              </p>
              <p className="text-[11px] text-amber-200/70 mt-0.5">bulan ini</p>
            </div>
            <div className="rounded-xl bg-rose-950/35 border border-rose-700/45 p-3.5 col-span-2 sm:col-span-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                Total Alpha
              </p>
              <p className="text-2xl font-extrabold text-rose-300 tabular-nums mt-1">
                {analytics.totalAlpha}
              </p>
              <p className="text-[11px] text-rose-200/70 mt-0.5">tanpa keterangan</p>
            </div>
          </div>

          {/* Trend Chart + Attention Spotlight */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Daily Attendance Trend */}
            <div className="lg:col-span-7 rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  Tren Kehadiran Harian ({formatMonthLabel(selectedMonth)})
                </h3>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {analytics.dailyTrend.length} tanggal
                </span>
              </div>

              {analytics.dailyTrend.length === 0 ? (
                <div className="flex-1 min-h-[150px] flex flex-col items-center justify-center text-center p-4 rounded-lg bg-slate-900/70 border border-dashed border-slate-700">
                  <CalendarDays className="w-7 h-7 text-slate-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-300">
                    Belum ada presensi tercatat pada {formatMonthLabel(selectedMonth)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md">
                    Mulai presensi harian Kelas {selectedRoster.className} bersama JOE/JORA atau melalui papan Absensi agar grafik bulanan terisi otomatis.
                  </p>
                </div>
              ) : (
                <div className="flex items-end gap-2.5 overflow-x-auto pb-1 pt-4 min-h-[170px]">
                  {analytics.dailyTrend.map((day) => {
                    const barColor =
                      day.pct >= 90
                        ? 'bg-emerald-500'
                        : day.pct >= 75
                        ? 'bg-sky-500'
                        : 'bg-amber-500';
                    return (
                      <div
                        key={day.date}
                        className="flex flex-col items-center gap-1.5 min-w-[46px] flex-1"
                        title={`${day.date}: Hadir ${day.hadir}, Izin ${day.izin}, Sakit ${day.sakit}, Alpha ${day.alpha} (${day.pct}%)`}
                      >
                        <span className="text-[11px] font-bold text-slate-200 tabular-nums">
                          {day.pct}%
                        </span>
                        <div className="w-full max-w-[34px] h-28 bg-slate-800 rounded-t-md flex items-end overflow-hidden border border-slate-700/70">
                          <div
                            className={`w-full ${barColor} rounded-t-sm transition-all duration-300`}
                            style={{ height: `${Math.max(8, day.pct)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Wali Kelas Attention Spotlight */}
            <div className="lg:col-span-5 rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Perhatian Khusus Wali Kelas
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
                  {analytics.attentionStudents.length} siswa
                </span>
              </div>

              {analytics.effectiveDays === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center p-4 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
                  Siswa dengan Alpha ≥ 1 atau ketidakhadiran berulang akan muncul otomatis di sini.
                </div>
              ) : analytics.attentionStudents.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 rounded-lg bg-emerald-950/30 border border-emerald-700/40">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
                  <p className="text-sm font-bold text-emerald-200">
                    Semua Siswa Kehadiran Baik
                  </p>
                  <p className="text-xs text-emerald-200/75 mt-1">
                    Tidak ditemukan siswa dengan catatan Alpha atau ketidakhadiran berulang pada{' '}
                    {formatMonthLabel(selectedMonth)}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                  {analytics.attentionStudents.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-lg bg-rose-950/25 border border-rose-700/40 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {s.number}. {s.name}
                        </p>
                        <p className="text-[11px] text-rose-200/85 mt-0.5">{s.attentionReason}</p>
                      </div>
                      <span className="text-xs font-extrabold text-rose-300 tabular-nums shrink-0">
                        {s.attendancePct}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Student Table */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                Daftar Rekap Per Siswa — Kelas {selectedRoster.className}
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {selectedRoster.students.length} siswa
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <th className="px-3 py-2.5 font-bold w-12 text-center">No</th>
                    <th className="px-3 py-2.5 font-bold">Nama Siswa</th>
                    <th className="px-3 py-2.5 font-bold text-center text-emerald-400">Hadir</th>
                    <th className="px-3 py-2.5 font-bold text-center text-sky-400">Izin</th>
                    <th className="px-3 py-2.5 font-bold text-center text-amber-400">Sakit</th>
                    <th className="px-3 py-2.5 font-bold text-center text-rose-400">Alpha</th>
                    <th className="px-3 py-2.5 font-bold w-40">Tingkat Kehadiran</th>
                    <th className="px-3 py-2.5 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {analytics.studentStats.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-900/60">
                      <td className="px-3 py-2 text-center font-mono text-slate-400 tabular-nums">
                        {s.number}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-100">{s.name}</td>
                      <td className="px-3 py-2 text-center font-bold text-emerald-300 tabular-nums">
                        {s.hadir}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-sky-300 tabular-nums">
                        {s.izin}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-amber-300 tabular-nums">
                        {s.sakit}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-rose-300 tabular-nums">
                        {s.alpha}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                s.attendancePct >= 90
                                  ? 'bg-emerald-500'
                                  : s.attendancePct >= 75
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${s.recordedDays > 0 ? s.attendancePct : 0}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-200 tabular-nums w-9 text-right">
                            {s.recordedDays > 0 ? `${s.attendancePct}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        {s.recordedDays === 0 ? (
                          <span className="text-slate-500">Belum ada data</span>
                        ) : s.needsAttention ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 font-semibold">
                            Perlu Perhatian
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold">
                            <ShieldCheck className="w-3 h-3" />
                            Baik
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* WhatsApp-ready Wali Kelas Report Preview */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-emerald-400" />
                Pratinjau Laporan Wali Kelas (Siap Kirim WhatsApp)
              </h3>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/50 text-xs font-bold text-emerald-200 hover:text-white transition-colors cursor-pointer"
              >
                {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReport ? 'Tersalin ke Clipboard' : 'Salin Teks Laporan'}</span>
              </button>
            </div>
            <pre className="w-full p-3.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto">
              {waliKelasReportText}
            </pre>
          </div>
        </div>
      </div>
      <PdfExportToast toast={pdfToast} onDismiss={() => setPdfToast(null)} />
    </div>
  );
};
