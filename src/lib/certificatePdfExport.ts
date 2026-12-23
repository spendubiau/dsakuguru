import { jsPDF } from 'jspdf';
import { printOrFallbackPdf, type PrintDocumentResult } from './printDocument';

export interface StudentCertificatePayload {
  certificateNumber: string;
  studentName: string;
  className: string;
  awardTitle: string;
  awardSubtitle: string;
  periodLabel: string;
  citationText: string;
  totalPoints: number;
  badgeLabel: string;
  attendancePct: number | null;
  schoolName: string;
  teacherName: string;
  principalName?: string;
  subjectName: string;
  academicYear: string;
  activeSemester: string;
  issuedDateLabel: string;
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileSlug(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 42) || 'siswa'
  );
}

/**
 * Generates an official A4 Landscape PDF certificate ("Piagam Penghargaan Siswa Teladan Pancasila")
 * complete with SMPN 2 BIAU crest emblem, gold filigree borders, achievement stats, and signature lines.
 */
export async function exportStudentCertificatePdf(
  payload: StudentCertificatePayload
): Promise<{ fileName: string }> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const w = doc.internal.pageSize.getWidth(); // 297mm
  const h = doc.internal.pageSize.getHeight(); // 210mm

  // Cream parchment-white certificate background
  doc.setFillColor(253, 251, 244);
  doc.rect(0, 0, w, h, 'F');

  // Deep royal navy outer frame
  doc.setDrawColor(15, 36, 74);
  doc.setLineWidth(3.2);
  doc.rect(9, 9, w - 18, h - 18);

  // Metallic gold inner double frame
  doc.setDrawColor(196, 146, 36);
  doc.setLineWidth(1.1);
  doc.rect(13.5, 13.5, w - 27, h - 27);

  doc.setDrawColor(218, 177, 74);
  doc.setLineWidth(0.45);
  doc.rect(16, 16, w - 32, h - 32);

  // Ornamental gold corner accents
  const corners: [number, number, number, number][] = [
    [13.5, 13.5, 1, 1],
    [w - 13.5, 13.5, -1, 1],
    [13.5, h - 13.5, 1, -1],
    [w - 13.5, h - 13.5, -1, -1],
  ];
  doc.setFillColor(196, 146, 36);
  for (const [cx, cy, dx, dy] of corners) {
    doc.triangle(cx, cy, cx + dx * 12, cy, cx, cy + dy * 12, 'F');
    doc.setFillColor(15, 36, 74);
    doc.triangle(cx, cy, cx + dx * 6.5, cy, cx, cy + dy * 6.5, 'F');
    doc.setFillColor(196, 146, 36);
  }

  // Official Crest Emblem (Top Center)
  const centerX = w / 2;
  doc.setFillColor(15, 36, 74);
  doc.circle(centerX, 31, 10.5, 'F');
  doc.setDrawColor(218, 177, 74);
  doc.setLineWidth(0.9);
  doc.circle(centerX, 31, 9.2, 'S');
  // Five-pointed golden star inside emblem
  doc.setFillColor(245, 197, 66);
  doc.circle(centerX, 31, 3.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 36, 74);
  doc.text('5', centerX, 32.3, { align: 'center' });

  // Institutional Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 102);
  doc.text('PEMERINTAH KABUPATEN BUOL · DINAS PENDIDIKAN DAN KEBUDAYAAN', centerX, 46.5, {
    align: 'center',
  });

  doc.setFontSize(13.5);
  doc.setTextColor(15, 36, 74);
  doc.text(payload.schoolName.toUpperCase(), centerX, 52.8, { align: 'center' });

  // Subtle gold divider
  doc.setDrawColor(196, 146, 36);
  doc.setLineWidth(0.7);
  doc.line(centerX - 68, 56, centerX + 68, 56);

  // Certificate Main Title
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(168, 118, 22);
  doc.text('PIAGAM PENGHARGAAN', centerX, 68.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 36, 74);
  doc.text(payload.awardTitle.toUpperCase(), centerX, 75.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Nomor: ${payload.certificateNumber}`, centerX, 81, { align: 'center' });

  // Intro line
  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text('Dengan bangga diberikan kepada:', centerX, 91.5, { align: 'center' });

  // Recipient Name
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.studentName, centerX, 105.5, { align: 'center' });

  // Underline beneath recipient name
  const nameLineHalf = Math.min(92, Math.max(48, payload.studentName.length * 3.1));
  doc.setDrawColor(196, 146, 36);
  doc.setLineWidth(0.8);
  doc.line(centerX - nameLineHalf, 109, centerX + nameLineHalf, 109);

  // Class & Period subline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 64, 118);
  doc.text(
    `Siswa Kelas ${payload.className}  ·  ${payload.periodLabel}  ·  Tahun Ajaran ${payload.academicYear} (${payload.activeSemester})`,
    centerX,
    116,
    { align: 'center' }
  );

  // Citation Paragraph
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  const citationLines = doc.splitTextToSize(payload.citationText, 212);
  doc.text(citationLines, centerX, 124.5, { align: 'center', lineHeightFactor: 1.45 });

  // Compact Achievement Metrics Strip
  const metricY = 141;
  doc.setFillColor(246, 241, 226);
  doc.setDrawColor(218, 177, 74);
  doc.setLineWidth(0.4);
  doc.roundedRect(centerX - 96, metricY - 6, 192, 13, 2.5, 2.5, 'FD');

  const attendanceText =
    payload.attendancePct !== null ? `Kehadiran: ${payload.attendancePct}%` : 'Kehadiran: Aktif';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 36, 74);
  doc.text(
    `Poin Karakter: ${payload.totalPoints} Poin   |   Lencana Utama: ${payload.badgeLabel}   |   ${attendanceText}`,
    centerX,
    metricY + 1.8,
    { align: 'center' }
  );

  // Signature Footer
  const sigY = 159;
  const hasPrincipal = Boolean(payload.principalName && payload.principalName.trim().length > 0);

  if (hasPrincipal) {
    // Left signature: Kepala Sekolah
    const leftX = 76;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text('Mengetahui,', leftX, sigY, { align: 'center' });
    doc.text(`Kepala ${payload.schoolName}`, leftX, sigY + 5, { align: 'center' });
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);
    doc.line(leftX - 34, sigY + 23, leftX + 34, sigY + 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(payload.principalName!.trim(), leftX, sigY + 28, { align: 'center' });
  } else {
    // Left decorative verification stamp when principal name is omitted
    const leftX = 76;
    doc.setDrawColor(196, 146, 36);
    doc.setLineWidth(0.6);
    doc.circle(leftX, sigY + 14, 13, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(168, 118, 22);
    doc.text('PROFIL PELAJAR', leftX, sigY + 11.5, { align: 'center' });
    doc.text('PANCASILA', leftX, sigY + 15.5, { align: 'center' });
    doc.setFontSize(5.8);
    doc.text('SMPN 2 BIAU', leftX, sigY + 19.5, { align: 'center' });
  }

  // Right signature: Guru Pendidikan Pancasila
  const rightX = w - 76;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Buol, ${payload.issuedDateLabel}`, rightX, sigY, { align: 'center' });
  doc.text(`Guru Mata Pelajaran ${payload.subjectName}`, rightX, sigY + 5, { align: 'center' });
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.4);
  doc.line(rightX - 36, sigY + 23, rightX + 36, sigY + 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.teacherName, rightX, sigY + 28, { align: 'center' });

  const fileName = `Piagam-Siswa-Teladan-${sanitizeFileSlug(payload.studentName)}-${sanitizeFileSlug(
    payload.className
  )}.pdf`;
  doc.save(fileName);
  return { fileName };
}

/**
 * Prints the certificate using `@media print` A4 Landscape or seamlessly falls back to PDF download
 * if `window.print()` is blocked in an embedded preview iframe.
 */
export async function printStudentCertificate(
  payload: StudentCertificatePayload
): Promise<PrintDocumentResult> {
  const attendanceText =
    payload.attendancePct !== null ? `Kehadiran: ${payload.attendancePct}%` : 'Kehadiran: Aktif';

  const styles = `
    @media screen {
      #pak-guru-print-sheet { display: none; }
    }
    @media print {
      @page { size: A4 landscape; margin: 0; }
      body.pak-guru-printing > *:not(#pak-guru-print-sheet) { display: none !important; }
      #pak-guru-print-sheet {
        display: flex !important;
        align-items: center;
        justify-content: center;
        width: 297mm;
        height: 210mm;
        padding: 10mm;
        box-sizing: border-box;
        background: #fdfbf4;
        color: #0f172a;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .cert-outer {
        width: 100%;
        height: 100%;
        border: 4px solid #0f244a;
        padding: 4mm;
        box-sizing: border-box;
        background: #fdfbf4;
      }
      .cert-inner {
        width: 100%;
        height: 100%;
        border: 2px solid #c49224;
        padding: 10mm 16mm;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        text-align: center;
      }
      .cert-school { font-size: 13pt; font-weight: 800; color: #0f244a; letter-spacing: 0.04em; margin-top: 2mm; }
      .cert-dept { font-size: 9pt; font-weight: 700; color: #1e3a66; letter-spacing: 0.08em; }
      .cert-title { font-family: Georgia, serif; font-size: 27pt; font-weight: 700; color: #a87616; letter-spacing: 0.08em; margin: 3mm 0 1mm; }
      .cert-award { font-size: 11pt; font-weight: 800; color: #0f244a; letter-spacing: 0.06em; }
      .cert-num { font-size: 8.5pt; color: #64748b; margin-top: 1mm; }
      .cert-name { font-family: Georgia, serif; font-size: 27pt; font-weight: 700; color: #0f172a; border-bottom: 2px solid #c49224; display: inline-block; padding: 0 14mm 1.5mm; margin: 2mm 0; }
      .cert-meta { font-size: 10.5pt; font-weight: 700; color: #1e4076; }
      .cert-cite { font-size: 10.5pt; color: #334155; max-width: 210mm; margin: 3mm auto; line-height: 1.5; }
      .cert-strip { background: #f6f1e2; border: 1px solid #dab14a; border-radius: 6px; padding: 2.5mm 6mm; font-size: 9.5pt; font-weight: 700; color: #0f244a; display: inline-block; margin: 2mm auto; }
      .cert-sigs { display: flex; justify-content: space-between; align-items: flex-end; padding: 0 12mm; margin-top: 4mm; font-size: 9.5pt; color: #334155; }
      .cert-sig-box { width: 78mm; text-align: center; }
      .cert-sig-line { border-top: 1px solid #64748b; margin-top: 16mm; padding-top: 1.5mm; font-weight: 800; color: #0f172a; font-size: 10.5pt; }
    }
  `;

  const bodyHtml = `
    <div class="cert-outer">
      <div class="cert-inner">
        <div>
          <div class="cert-dept">PEMERINTAH KABUPATEN BUOL · DINAS PENDIDIKAN DAN KEBUDAYAAN</div>
          <div class="cert-school">${escapeHtml(payload.schoolName.toUpperCase())}</div>
          <div class="cert-title">PIAGAM PENGHARGAAN</div>
          <div class="cert-award">${escapeHtml(payload.awardTitle.toUpperCase())}</div>
          <div class="cert-num">Nomor: ${escapeHtml(payload.certificateNumber)}</div>
        </div>
        <div>
          <div style="font-style:italic;color:#475569;font-size:11pt;">Dengan bangga diberikan kepada:</div>
          <div class="cert-name">${escapeHtml(payload.studentName)}</div>
          <div class="cert-meta">Siswa Kelas ${escapeHtml(payload.className)} · ${escapeHtml(payload.periodLabel)} · Tahun Ajaran ${escapeHtml(payload.academicYear)} (${escapeHtml(payload.activeSemester)})</div>
          <div class="cert-cite">${escapeHtml(payload.citationText)}</div>
          <div class="cert-strip">Poin Karakter: ${payload.totalPoints} Poin &nbsp;|&nbsp; Lencana Utama: ${escapeHtml(payload.badgeLabel)} &nbsp;|&nbsp; ${escapeHtml(attendanceText)}</div>
        </div>
        <div class="cert-sigs">
          <div class="cert-sig-box">
            ${
              payload.principalName && payload.principalName.trim()
                ? `<div>Mengetahui,</div><div>Kepala ${escapeHtml(payload.schoolName)}</div><div class="cert-sig-line">${escapeHtml(payload.principalName.trim())}</div>`
                : `<div style="border:1.5px solid #c49224;border-radius:999px;width:28mm;height:28mm;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto;color:#a87616;font-size:7pt;font-weight:800;line-height:1.3;"><span>PROFIL PELAJAR</span><span>PANCASILA</span><span>SMPN 2 BIAU</span></div>`
            }
          </div>
          <div class="cert-sig-box">
            <div>Buol, ${escapeHtml(payload.issuedDateLabel)}</div>
            <div>Guru Mata Pelajaran ${escapeHtml(payload.subjectName)}</div>
            <div class="cert-sig-line">${escapeHtml(payload.teacherName)}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  return printOrFallbackPdf({
    styles,
    bodyHtml,
    documentTitle: `Piagam Siswa Teladan — ${payload.studentName}`,
    onFallbackPdf: () => exportStudentCertificatePdf(payload),
  });
}
