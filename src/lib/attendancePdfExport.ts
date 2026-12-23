import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AttendanceStatus } from '../data/classroomData';
import type { AdminSchoolSettings } from './firebase';
import { getWitaClockContext } from './witaTime';

type AutoTableDoc = jsPDF & {
  lastAutoTable?: { finalY: number };
};

export interface MonthlyStudentPdfRow {
  number: number;
  name: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  recordedDays: number;
  attendancePct: number;
  needsAttention: boolean;
  attentionReason: string;
}

export interface MonthlyAttendancePdfInput {
  className: string;
  grade: number;
  monthKey: string;
  monthLabel: string;
  schoolSettings: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >;
  summary: {
    effectiveDays: number;
    totalStudents: number;
    avgAttendancePct: number;
    totalHadir: number;
    totalIzin: number;
    totalSakit: number;
    totalAlpha: number;
  };
  students: MonthlyStudentPdfRow[];
  attentionStudents: MonthlyStudentPdfRow[];
  autoPrint?: boolean;
}

export interface DailyAttendancePdfRow {
  className?: string;
  studentNumber: number;
  studentName: string;
  status: AttendanceStatus;
}

export interface DailyRollCallPdfInput {
  scopeLabel: string;
  classSlug: string;
  dateKey: string;
  dateLabel: string;
  includeClassColumn?: boolean;
  schoolSettings: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >;
  summary: {
    total: number;
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
    belum: number;
    attendancePct: number;
  };
  rows: DailyAttendancePdfRow[];
  autoPrint?: boolean;
}

const STATUS_LABELS_ID: Record<AttendanceStatus, string> = {
  hadir: 'Hadir',
  izin: 'Izin',
  sakit: 'Sakit',
  alpha: 'Alpha',
  belum: 'Belum Diabsen',
};

const STATUS_COLORS_RGB: Record<AttendanceStatus, [number, number, number]> = {
  hadir: [5, 122, 85],
  izin: [3, 105, 161],
  sakit: [180, 83, 9],
  alpha: [190, 18, 60],
  belum: [100, 116, 139],
};

function yieldForSpinner(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      window.setTimeout(resolve, 220);
    });
  });
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40) || 'kelas';
}

function drawSchoolHeader(
  doc: jsPDF,
  schoolSettings: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >,
  documentTitle: string,
  subtitleLine: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;

  // Top navy accent bar
  doc.setFillColor(13, 36, 89);
  doc.rect(0, 0, pageWidth, 6, 'F');

  // School Name & Subject
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(schoolSettings.schoolName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `${schoolSettings.subjectName.toUpperCase()} · KURIKULUM MERDEKA FASE D · KABUPATEN BUOL`,
    pageWidth / 2,
    20.5,
    { align: 'center' }
  );

  // Official double horizontal rule
  doc.setDrawColor(13, 36, 89);
  doc.setLineWidth(0.9);
  doc.line(marginX, 24, pageWidth - marginX, 24);
  doc.setLineWidth(0.3);
  doc.line(marginX, 25.3, pageWidth - marginX, 25.3);

  // Report Title
  doc.setTextColor(13, 36, 89);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(documentTitle, pageWidth / 2, 32, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(subtitleLine, pageWidth / 2, 37.2, { align: 'center' });

  return 42;
}

function drawKpiRow(
  doc: jsPDF,
  startY: number,
  cards: { label: string; value: string; accent: [number, number, number] }[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const gap = 3;
  const usableW = pageWidth - marginX * 2;
  const cardW = (usableW - gap * (cards.length - 1)) / cards.length;
  const cardH = 16;

  cards.forEach((card, idx) => {
    const x = marginX + idx * (cardW + gap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, startY, cardW, cardH, 2, 2, 'FD');

    // Left colored accent stripe
    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.rect(x, startY + 2, 1.4, cardH - 4, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.text(card.value, x + cardW / 2 + 0.5, startY + 8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(card.label, x + cardW / 2 + 0.5, startY + 13.5, { align: 'center' });
  });

  return startY + cardH + 5;
}

function drawSignatureBlock(
  doc: jsPDF,
  startY: number,
  schoolSettings: Pick<AdminSchoolSettings, 'teacherName' | 'subjectName'>,
  includeWaliKelasColumn: boolean
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const witaNow = getWitaClockContext();

  let y = startY + 8;
  if (y + 34 > pageHeight - 14) {
    doc.addPage();
    y = 20;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);

  if (includeWaliKelasColumn) {
    const leftX = marginX + 34;
    doc.text('Mengetahui,', leftX, y, { align: 'center' });
    doc.text('Wali Kelas', leftX, y + 4.8, { align: 'center' });
    doc.setDrawColor(148, 163, 184);
    doc.line(leftX - 24, y + 23, leftX + 24, y + 23);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('NIP. ....................................', leftX, y + 27.5, { align: 'center' });
  }

  const rightX = pageWidth - marginX - 36;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`Buol, ${witaNow.dateLabel}`, rightX, y, { align: 'center' });
  doc.text(`Guru ${schoolSettings.subjectName},`, rightX, y + 4.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(schoolSettings.teacherName, rightX, y + 23, { align: 'center' });
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(rightX - 26, y + 24.2, rightX + 26, y + 24.2);
}

function addPageFooters(doc: jsPDF, schoolName: string): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const witaNow = getWitaClockContext();

  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 11, pageWidth - 14, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak otomatis · ${schoolName} · ${witaNow.dateLabel} ${witaNow.timeLabel}`,
      14,
      pageHeight - 6.5
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 6.5, {
      align: 'right',
    });
  }
}

export async function exportMonthlyAttendancePdf(
  input: MonthlyAttendancePdfInput
): Promise<{ fileName: string }> {
  await yieldForSpinner();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as AutoTableDoc;

  const subtitle = `Kelas ${input.className} (Fase D · Kelas ${input.grade} SMP)  |  Periode: ${input.monthLabel}  |  TA ${input.schoolSettings.academicYear} (Semester ${input.schoolSettings.activeSemester})`;
  let cursorY = drawSchoolHeader(
    doc,
    input.schoolSettings,
    'REKAPITULASI KEHADIRAN SISWA BULANAN',
    subtitle
  );

  cursorY = drawKpiRow(doc, cursorY, [
    {
      label: 'Hari Efektif',
      value: `${input.summary.effectiveDays}`,
      accent: [15, 23, 42],
    },
    {
      label: 'Rata-rata Hadir',
      value: `${input.summary.avgAttendancePct}%`,
      accent: [5, 122, 85],
    },
    {
      label: 'Total Izin',
      value: `${input.summary.totalIzin}`,
      accent: [3, 105, 161],
    },
    {
      label: 'Total Sakit',
      value: `${input.summary.totalSakit}`,
      accent: [180, 83, 9],
    },
    {
      label: 'Total Alpha',
      value: `${input.summary.totalAlpha}`,
      accent: [190, 18, 60],
    },
  ]);

  const tableBody = input.students.map((s) => [
    String(s.number),
    s.name,
    String(s.hadir),
    String(s.izin),
    String(s.sakit),
    String(s.alpha),
    s.recordedDays > 0 ? `${s.attendancePct}%` : '-',
    s.recordedDays === 0
      ? 'Belum ada data'
      : s.needsAttention
      ? `Perlu Perhatian (${s.attentionReason})`
      : 'Baik',
  ]);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14, bottom: 16 },
    head: [['No', 'Nama Siswa', 'H', 'I', 'S', 'A', '% Hadir', 'Catatan Wali Kelas']],
    body: tableBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [13, 36, 89],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 54 },
      2: { halign: 'center', cellWidth: 11, fontStyle: 'bold', textColor: [5, 122, 85] },
      3: { halign: 'center', cellWidth: 11, textColor: [3, 105, 161] },
      4: { halign: 'center', cellWidth: 11, textColor: [180, 83, 9] },
      5: { halign: 'center', cellWidth: 11, fontStyle: 'bold', textColor: [190, 18, 60] },
      6: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      7: { cellWidth: 'auto' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 7) {
        const student = input.students[hookData.row.index];
        if (student?.needsAttention) {
          hookData.cell.styles.textColor = [190, 18, 60];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (student && student.recordedDays > 0) {
          hookData.cell.styles.textColor = [5, 122, 85];
        }
      }
    },
  });

  let nextY = (doc.lastAutoTable?.finalY ?? cursorY) + 6;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Wali Kelas Attention Box
  if (nextY + 26 > pageHeight - 16) {
    doc.addPage();
    nextY = 18;
  }

  const boxWidth = pageWidth - 28;
  if (input.attentionStudents.length > 0) {
    const lines = input.attentionStudents.map(
      (s, idx) =>
        `${idx + 1}. ${s.name} (Absen ${s.number}) — Hadir ${s.attendancePct}% · ${s.attentionReason}`
    );
    const wrapped = doc.splitTextToSize(lines.join('\n'), boxWidth - 8);
    const boxHeight = Math.max(18, 10 + wrapped.length * 4.2);

    if (nextY + boxHeight > pageHeight - 16) {
      doc.addPage();
      nextY = 18;
    }

    doc.setFillColor(255, 241, 242);
    doc.setDrawColor(244, 63, 94);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, nextY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(159, 18, 57);
    doc.text(
      `CATATAN PERHATIAN KHUSUS WALI KELAS (${input.attentionStudents.length} SISWA):`,
      18,
      nextY + 6
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(76, 5, 25);
    doc.text(wrapped, 18, nextY + 11.2);
    nextY += boxHeight;
  } else {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, nextY, boxWidth, 14, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(6, 95, 70);
    doc.text('STATUS KEDISIPLINAN KELAS: BAIK', 18, nextY + 5.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.text(
      input.summary.effectiveDays > 0
        ? `Seluruh siswa Kelas ${input.className} menunjukkan kedisiplinan kehadiran baik pada ${input.monthLabel}.`
        : `Belum ada data presensi tercatat pada periode ${input.monthLabel}.`,
      18,
      nextY + 10.6
    );
    nextY += 14;
  }

  drawSignatureBlock(doc, nextY, input.schoolSettings, true);
  addPageFooters(doc, input.schoolSettings.schoolName);

  const fileName = `Rekap_Bulanan_Kelas_${sanitizeFileSegment(input.className)}_${input.monthKey}.pdf`;
  if (input.autoPrint) {
    doc.autoPrint();
  }
  doc.save(fileName);
  return { fileName };
}

export async function exportDailyRollCallPdf(
  input: DailyRollCallPdfInput
): Promise<{ fileName: string }> {
  await yieldForSpinner();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as AutoTableDoc;

  const subtitle = `${input.scopeLabel}  |  Tanggal: ${input.dateLabel}  |  TA ${input.schoolSettings.academicYear} (Semester ${input.schoolSettings.activeSemester})`;
  let cursorY = drawSchoolHeader(
    doc,
    input.schoolSettings,
    'REKAPITULASI PRESENSI HARIAN SISWA',
    subtitle
  );

  cursorY = drawKpiRow(doc, cursorY, [
    {
      label: 'Total Siswa',
      value: `${input.summary.total}`,
      accent: [15, 23, 42],
    },
    {
      label: `Hadir (${input.summary.attendancePct}%)`,
      value: `${input.summary.hadir}`,
      accent: [5, 122, 85],
    },
    {
      label: 'Izin',
      value: `${input.summary.izin}`,
      accent: [3, 105, 161],
    },
    {
      label: 'Sakit',
      value: `${input.summary.sakit}`,
      accent: [180, 83, 9],
    },
    {
      label: 'Alpha',
      value: `${input.summary.alpha}`,
      accent: [190, 18, 60],
    },
  ]);

  const head = input.includeClassColumn
    ? [['Kelas', 'No', 'Nama Siswa', 'Status Kehadiran', 'Keterangan']]
    : [['No', 'Nama Siswa', 'Status Kehadiran', 'Keterangan']];

  const body = input.rows.map((row) => {
    const statusLabel = STATUS_LABELS_ID[row.status];
    const note =
      row.status === 'hadir'
        ? 'Mengikuti pembelajaran'
        : row.status === 'belum'
        ? 'Belum tercatat'
        : `Tidak hadir (${statusLabel})`;
    return input.includeClassColumn
      ? [row.className || '-', String(row.studentNumber), row.studentName, statusLabel, note]
      : [String(row.studentNumber), row.studentName, statusLabel, note];
  });

  const statusColIdx = input.includeClassColumn ? 3 : 2;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14, bottom: 16 },
    head,
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [13, 36, 89],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: input.includeClassColumn
      ? {
          0: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
          1: { halign: 'center', cellWidth: 12 },
          2: { cellWidth: 66 },
          3: { halign: 'center', cellWidth: 32, fontStyle: 'bold' },
          4: { cellWidth: 'auto' },
        }
      : {
          0: { halign: 'center', cellWidth: 14 },
          1: { cellWidth: 78 },
          2: { halign: 'center', cellWidth: 36, fontStyle: 'bold' },
          3: { cellWidth: 'auto' },
        },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === statusColIdx) {
        const row = input.rows[hookData.row.index];
        if (row) {
          hookData.cell.styles.textColor = STATUS_COLORS_RGB[row.status];
        }
      }
    },
  });

  let nextY = (doc.lastAutoTable?.finalY ?? cursorY) + 6;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const boxWidth = pageWidth - 28;

  const absentRows = input.rows.filter(
    (r) => r.status === 'izin' || r.status === 'sakit' || r.status === 'alpha'
  );

  if (absentRows.length > 0) {
    const lines = absentRows.map((r, idx) => {
      const clsPrefix = input.includeClassColumn && r.className ? `Kelas ${r.className} · ` : '';
      return `${idx + 1}. ${clsPrefix}${r.studentName} (Absen ${r.studentNumber}) — ${STATUS_LABELS_ID[r.status]}`;
    });
    const wrapped = doc.splitTextToSize(lines.join('\n'), boxWidth - 8);
    const boxHeight = Math.max(18, 10 + wrapped.length * 4.2);

    if (nextY + boxHeight > pageHeight - 16) {
      doc.addPage();
      nextY = 18;
    }

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(245, 158, 11);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, nextY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(146, 64, 14);
    doc.text(`CATATAN SISWA TIDAK HADIR (${absentRows.length} SISWA):`, 18, nextY + 5.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(120, 53, 15);
    doc.text(wrapped, 18, nextY + 11);
    nextY += boxHeight;
  } else {
    if (nextY + 16 > pageHeight - 16) {
      doc.addPage();
      nextY = 18;
    }
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, nextY, boxWidth, 13, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(6, 95, 70);
    doc.text(
      input.summary.belum > 0
        ? `CATATAN: ${input.summary.hadir} siswa hadir (${input.summary.belum} siswa belum tercatat).`
        : 'CATATAN: Seluruh siswa yang dipresensi hadir lengkap hari ini.',
      18,
      nextY + 8
    );
    nextY += 13;
  }

  drawSignatureBlock(doc, nextY, input.schoolSettings, false);
  addPageFooters(doc, input.schoolSettings.schoolName);

  const fileName = `Rekap_Presensi_Harian_${sanitizeFileSegment(input.classSlug)}_${input.dateKey}.pdf`;
  if (input.autoPrint) {
    doc.autoPrint();
  }
  doc.save(fileName);
  return { fileName };
}

export interface LkpdPdfInput {
  schoolSettings: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >;
  className: string;
  grade: number;
  semester: number;
  chapterNumber: number;
  chapterTitle: string;
  element: string;
  workMode: 'kelompok' | 'mandiri';
  timeAllocation: string;
  includeAnswerKey: boolean;
  summaryPoints: { judul: string; isi: string }[];
  caseStudies: {
    judulKasus: string;
    konteks: string;
    skenario: string;
    pertanyaan: string;
    panduanJawaban: string;
  }[];
  quizQuestions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  rubricRows: {
    aspek: string;
    perluBimbingan: string;
    cukup: string;
    baik: string;
    sangatBaik: string;
  }[];
  autoPrint?: boolean;
}

export async function exportLkpdPdf(input: LkpdPdfInput): Promise<{ fileName: string }> {
  await yieldForSpinner();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const maxW = pageWidth - marginX * 2;
  const semesterLabel = input.semester === 1 ? '1 (Ganjil)' : '2 (Genap)';

  let cursorY = drawSchoolHeader(
    doc,
    input.schoolSettings,
    'LEMBAR KERJA PESERTA DIDIK (LKPD)',
    `Bab ${input.chapterNumber}: ${input.chapterTitle}  |  Kelas ${input.className} (Fase D · Sem. ${semesterLabel})`
  );

  // Identity & Metadata Table
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 16 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.3,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    body: [
      [
        `Elemen: ${input.element}`,
        `Model: ${input.workMode === 'kelompok' ? 'Diskusi Kelompok' : 'Kerja Mandiri'}`,
      ],
      [
        `Alokasi Waktu: ${input.timeAllocation}`,
        `Guru Pengampu: ${input.schoolSettings.teacherName}`,
      ],
      [
        input.workMode === 'kelompok'
          ? 'Nama Kelompok / Anggota: ..................................................'
          : 'Nama Peserta Didik: ...........................................................',
        `Kelas: ${input.className}   |   Tanggal: ..........................`,
      ],
    ],
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 6;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - 16) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // Section A: Ringkasan Materi Inti
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(13, 36, 89);
  doc.text('A. RINGKASAN MATERI INTI', marginX, cursorY);
  cursorY += 4.5;

  input.summaryPoints.forEach((pt, idx) => {
    const titleLines = doc.splitTextToSize(`${idx + 1}. ${pt.judul}`, maxW - 4);
    const bodyLines = doc.splitTextToSize(pt.isi, maxW - 6);
    ensureSpace(titleLines.length * 4 + bodyLines.length * 3.8 + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, marginX + 2, cursorY);
    cursorY += titleLines.length * 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(bodyLines, marginX + 4, cursorY);
    cursorY += bodyLines.length * 3.8 + 2.2;
  });

  // Section B: Studi Kasus
  if (input.caseStudies.length > 0) {
    ensureSpace(16);
    cursorY += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(13, 36, 89);
    doc.text('B. ANALISIS STUDI KASUS KONTEKSTUAL', marginX, cursorY);
    cursorY += 4.5;

    input.caseStudies.forEach((cs, idx) => {
      const scenLines = doc.splitTextToSize(cs.skenario, maxW - 6);
      const qLines = doc.splitTextToSize(`Pertanyaan: ${cs.pertanyaan}`, maxW - 6);
      ensureSpace(18 + scenLines.length * 3.8 + qLines.length * 3.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(15, 23, 42);
      doc.text(`Kasus ${idx + 1}: ${cs.judulKasus} (${cs.konteks})`, marginX + 2, cursorY);
      cursorY += 4.2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(51, 65, 85);
      doc.text(scenLines, marginX + 3, cursorY);
      cursorY += scenLines.length * 3.8 + 1.5;

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(qLines, marginX + 3, cursorY);
      cursorY += qLines.length * 3.8 + 2.5;

      // Writing lines
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.25);
      for (let l = 0; l < 3; l += 1) {
        ensureSpace(7);
        doc.line(marginX + 3, cursorY + 4, pageWidth - marginX - 3, cursorY + 4);
        cursorY += 6;
      }

      if (input.includeAnswerKey) {
        const keyLines = doc.splitTextToSize(`Panduan Jawaban Guru: ${cs.panduanJawaban}`, maxW - 8);
        ensureSpace(keyLines.length * 3.8 + 5);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(5, 122, 85);
        doc.text(keyLines, marginX + 4, cursorY + 1);
        cursorY += keyLines.length * 3.8 + 3;
      }
      cursorY += 2;
    });
  }

  // Section C: Evaluasi Pilihan Ganda
  if (input.quizQuestions.length > 0) {
    ensureSpace(16);
    cursorY += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(13, 36, 89);
    doc.text('C. UJI PEMAHAMAN (PILIHAN GANDA)', marginX, cursorY);
    cursorY += 4.5;

    const letters = ['A', 'B', 'C', 'D'];
    input.quizQuestions.forEach((q, idx) => {
      const qLines = doc.splitTextToSize(`${idx + 1}. ${q.question}`, maxW - 4);
      ensureSpace(qLines.length * 4 + q.options.length * 3.8 + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(15, 23, 42);
      doc.text(qLines, marginX + 2, cursorY);
      cursorY += qLines.length * 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.1);
      doc.setTextColor(51, 65, 85);
      q.options.forEach((opt, oi) => {
        const optLines = doc.splitTextToSize(`${letters[oi] || ''}. ${opt}`, maxW - 8);
        ensureSpace(optLines.length * 3.7 + 1);
        doc.text(optLines, marginX + 6, cursorY);
        cursorY += optLines.length * 3.7;
      });

      if (input.includeAnswerKey) {
        const ansLines = doc.splitTextToSize(
          `Kunci: ${letters[q.correctIndex] || '-'} — ${q.explanation}`,
          maxW - 8
        );
        ensureSpace(ansLines.length * 3.6 + 2);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.8);
        doc.setTextColor(5, 122, 85);
        doc.text(ansLines, marginX + 6, cursorY + 0.8);
        cursorY += ansLines.length * 3.6 + 1.5;
      }
      cursorY += 2;
    });
  }

  // Section D: Rubrik Penilaian Kurikulum Merdeka
  ensureSpace(26);
  cursorY += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(13, 36, 89);
  doc.text('D. RUBRIK PENILAIAN KURIKULUM MERDEKA', marginX, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 16 },
    head: [['Aspek Penilaian', 'Perlu Bimbingan (1)', 'Cukup (2)', 'Baik (3)', 'Sangat Baik (4)']],
    body: input.rubricRows.map((r) => [
      r.aspek,
      r.perluBimbingan,
      r.cukup,
      r.baik,
      r.sangatBaik,
    ]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: 2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [13, 36, 89],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
  });

  const finalY = (doc.lastAutoTable?.finalY ?? cursorY) + 4;
  drawSignatureBlock(doc, finalY, input.schoolSettings, false);
  addPageFooters(doc, input.schoolSettings.schoolName);

  const fileName = `LKPD_Bab${input.chapterNumber}_Kelas_${sanitizeFileSegment(input.className)}.pdf`;
  if (input.autoPrint) {
    doc.autoPrint();
  }
  doc.save(fileName);
  return { fileName };
}

export interface SummaryNotePdfInput {
  schoolSettings: Pick<
    AdminSchoolSettings,
    'schoolName' | 'teacherName' | 'subjectName' | 'academicYear' | 'activeSemester'
  >;
  grade: number;
  semester: number;
  chapterNumber: number;
  chapterTitle: string;
  element: string;
  judulRangkuman: string;
  catatanInti: { judul: string; isi: string }[];
  istilahKunci: { istilah: string; arti: string }[];
  contohPenerapanSingkat: string[];
  pesanKunci: string;
  autoPrint?: boolean;
}

export async function exportSummaryNotePdf(
  input: SummaryNotePdfInput
): Promise<{ fileName: string }> {
  await yieldForSpinner();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as AutoTableDoc;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const maxW = pageWidth - marginX * 2;

  let cursorY = drawSchoolHeader(
    doc,
    input.schoolSettings,
    'RANGKUMAN MATERI CATATAN SISWA',
    `Bab ${input.chapterNumber}: ${input.chapterTitle}  |  Kelas ${input.grade} SMP (Semester ${input.semester})  |  Elemen: ${input.element}`
  );

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - 16) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // A. Poin-Poin Inti
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(13, 36, 89);
  doc.text('A. POIN-POIN INTI MATERI (WAJIB DICATAT)', marginX, cursorY);
  cursorY += 5;

  input.catatanInti.forEach((item, idx) => {
    const titleLines = doc.splitTextToSize(`${idx + 1}. ${item.judul}`, maxW - 4);
    const bodyLines = doc.splitTextToSize(item.isi, maxW - 6);
    ensureSpace(titleLines.length * 4.2 + bodyLines.length * 4 + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, marginX + 2, cursorY);
    cursorY += titleLines.length * 4.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(51, 65, 85);
    doc.text(bodyLines, marginX + 4, cursorY);
    cursorY += bodyLines.length * 4 + 2.5;
  });

  // B. Istilah Kunci
  if (input.istilahKunci.length > 0) {
    ensureSpace(22);
    cursorY += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(13, 36, 89);
    doc.text('B. ISTILAH & KONSEP KUNCI', marginX, cursorY);
    cursorY += 3;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX, bottom: 16 },
      head: [['Istilah', 'Pengertian / Makna']],
      body: input.istilahKunci.map((t) => [t.istilah, t.arti]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.3,
        cellPadding: 2.3,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [13, 36, 89],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 46, fontStyle: 'bold' },
        1: { cellWidth: 'auto' },
      },
    });
    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 6;
  }

  // C. Contoh Penerapan
  if (input.contohPenerapanSingkat.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(13, 36, 89);
    doc.text('C. CONTOH PENERAPAN NYATA SEHARI-HARI', marginX, cursorY);
    cursorY += 5;

    input.contohPenerapanSingkat.forEach((ex, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. ${ex}`, maxW - 4);
      ensureSpace(lines.length * 4 + 2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(30, 41, 59);
      doc.text(lines, marginX + 2, cursorY);
      cursorY += lines.length * 4 + 1.5;
    });
  }

  // D. Pesan Kunci
  if (input.pesanKunci) {
    const msgLines = doc.splitTextToSize(`"${input.pesanKunci}"`, maxW - 10);
    const boxH = Math.max(15, 9 + msgLines.length * 4.2);
    ensureSpace(boxH + 6);
    cursorY += 3;
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(14, 165, 233);
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, cursorY, maxW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(3, 105, 161);
    doc.text('PESAN KUNCI YANG HARUS DIINGAT:', marginX + 4, cursorY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    doc.text(msgLines, marginX + 4, cursorY + 10.5);
    cursorY += boxH;
  }

  drawSignatureBlock(doc, cursorY, input.schoolSettings, false);
  addPageFooters(doc, input.schoolSettings.schoolName);

  const fileName = `Rangkuman_Bab${input.chapterNumber}_Kelas${input.grade}.pdf`;
  if (input.autoPrint) {
    doc.autoPrint();
  }
  doc.save(fileName);
  return { fileName };
}

