import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckSquare,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Loader2,
  Printer,
  Scale,
  Users,
  X,
} from 'lucide-react';
import {
  CURRICULUM_CHAPTERS,
  type ChapterData,
  type GradeLevel,
} from '../data/curriculum';
import {
  getChapterEnrichment,
  loadGradeEnrichment,
  subscribeChapterEnrichment,
} from '../data/chapterEnrichment';
import { getChapterQuizQuestions } from '../data/chapterQuizzes';
import type { ClassRoster } from '../data/classroomData';
import type { AdminSchoolSettings } from '../lib/firebase';
import { getWitaClockContext } from '../lib/witaTime';
import { exportLkpdPdf } from '../lib/attendancePdfExport';
import { printOrFallbackPdf } from '../lib/printDocument';
import { PdfExportToast, type PdfToastMessage } from './PdfExportToast';

interface LkpdGeneratorModalProps {
  isOpen: boolean;
  initialChapter: ChapterData;
  rosters: ClassRoster[];
  activeClassName?: string;
  adminSettings: AdminSchoolSettings;
  onClose: () => void;
}

type WorkMode = 'kelompok' | 'mandiri';

interface RubricRow {
  aspek: string;
  perluBimbingan: string;
  cukup: string;
  baik: string;
  sangatBaik: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildRubricRows(chapter: ChapterData, workMode: WorkMode): RubricRow[] {
  return [
    {
      aspek: `Pemahaman Konsep (${chapter.element})`,
      perluBimbingan:
        'Belum mampu menjelaskan konsep inti materi secara tepat dan masih memerlukan arahan penuh guru.',
      cukup:
        'Mampu menyebutkan sebagian konsep inti materi namun penjelasan masih singkat dan belum runtut.',
      baik:
        'Mampu menjelaskan konsep inti Bab ' +
        chapter.chapterNumber +
        ' dengan bahasa sendiri secara jelas dan runtut.',
      sangatBaik:
        'Mampu menjelaskan konsep inti secara mendalam, sistematis, dan mengaitkannya dengan dasar nilai Pancasila/hukum.',
    },
    {
      aspek: 'Analisis Studi Kasus & Penalaran Kritis',
      perluBimbingan:
        'Belum dapat mengidentifikasi masalah utama pada studi kasus maupun mengusulkan solusi.',
      cukup:
        'Dapat mengenali masalah pada studi kasus, tetapi alasan dan solusi masih bersifat umum.',
      baik:
        'Mampu menganalisis penyebab masalah serta memberikan solusi yang logis dan sesuai norma.',
      sangatBaik:
        'Mampu menganalisis kasus secara tajam dari berbagai sudut pandang dan merumuskan solusi kreatif berbasis nilai Pancasila.',
    },
    {
      aspek:
        workMode === 'kelompok'
          ? 'Kolaborasi Kelompok & Komunikasi'
          : 'Kemandirian & Ketepatan Pengerjaan',
      perluBimbingan:
        workMode === 'kelompok'
          ? 'Pasif dalam diskusi kelompok dan belum berkontribusi pada hasil kerja bersama.'
          : 'Memerlukan pengingat berulang untuk menyelesaikan tugas dan jawaban belum lengkap.',
      cukup:
        workMode === 'kelompok'
          ? 'Ikut berpartisipasi dalam kelompok namun masih jarang menyampaikan pendapat.'
          : 'Menyelesaikan sebagian besar tugas secara mandiri dengan ketelitian cukup.',
      baik:
        workMode === 'kelompok'
          ? 'Aktif berdiskusi, menghargai pendapat teman, dan berkontribusi jelas saat presentasi.'
          : 'Menyelesaikan seluruh tugas secara mandiri, rapi, dan tepat waktu.',
      sangatBaik:
        workMode === 'kelompok'
          ? 'Menjadi penggerak diskusi yang inklusif, santun, dan memaparkan hasil kelompok secara meyakinkan.'
          : 'Menunjukkan inisiatif tinggi, jawaban sangat rapi, reflektif, dan melampaui ekspektasi dasar.',
    },
    {
      aspek: 'Sikap & Penerapan Nilai Pancasila',
      perluBimbingan:
        'Belum menunjukkan komitmen konkret untuk menerapkan nilai materi dalam keseharian.',
      cukup:
        'Menyebutkan contoh penerapan nilai secara umum namun belum spesifik pada lingkungan sekolah/rumah.',
      baik:
        'Menunjukkan sikap santun selama pembelajaran dan menuliskan contoh penerapan nyata yang relevan.',
      sangatBaik:
        'Menjadi teladan sikap gotong royong/toleransi di kelas serta merancang aksi nyata yang terukur dan menginspirasi.',
    },
  ];
}

export const LkpdGeneratorModal: React.FC<LkpdGeneratorModalProps> = ({
  isOpen,
  initialChapter,
  rosters,
  activeClassName,
  adminSettings,
  onClose,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(initialChapter.grade);
  const [selectedChapterId, setSelectedChapterId] = useState<string>(initialChapter.id);
  const [selectedClassName, setSelectedClassName] = useState<string>(
    activeClassName || rosters[0]?.className || `${initialChapter.grade}A`
  );
  const [workMode, setWorkMode] = useState<WorkMode>('kelompok');
  const [timeAllocation, setTimeAllocation] = useState<string>('2 × 40 Menit (1 Pertemuan)');
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedGrade(initialChapter.grade);
      setSelectedChapterId(initialChapter.id);
      if (activeClassName) {
        setSelectedClassName(activeClassName);
      }
    }
  }, [isOpen, initialChapter.grade, initialChapter.id, activeClassName]);

  const gradeChapters = useMemo(
    () => CURRICULUM_CHAPTERS.filter((c) => c.grade === selectedGrade),
    [selectedGrade]
  );

  const activeChapter = useMemo(() => {
    return (
      CURRICULUM_CHAPTERS.find((c) => c.id === selectedChapterId) ??
      gradeChapters[0] ??
      initialChapter
    );
  }, [selectedChapterId, gradeChapters, initialChapter]);

  const [enrichmentVersion, setEnrichmentVersion] = useState(0);

  useEffect(() => {
    const unsub = subscribeChapterEnrichment(() => setEnrichmentVersion((v) => v + 1));
    void loadGradeEnrichment(activeChapter.grade);
    return unsub;
  }, [activeChapter.grade]);

  const enrichment = useMemo(
    () => getChapterEnrichment(activeChapter.id),
    [activeChapter.id, enrichmentVersion]
  );

  const quizQuestions = useMemo(
    () => getChapterQuizQuestions(activeChapter),
    [activeChapter]
  );

  const rubricRows = useMemo(
    () => buildRubricRows(activeChapter, workMode),
    [activeChapter, workMode]
  );

  const caseStudies = useMemo(
    () => (enrichment?.soalStudiKasus ?? []).slice(0, 2),
    [enrichment]
  );

  const witaDateLabel = useMemo(() => getWitaClockContext().dateLabel, []);

  if (!isOpen) return null;

  const handleGradeChange = (grade: GradeLevel) => {
    setSelectedGrade(grade);
    const first = CURRICULUM_CHAPTERS.find((c) => c.grade === grade);
    if (first) setSelectedChapterId(first.id);
    const matchingRoster = rosters.find((r) => r.grade === grade);
    if (matchingRoster) setSelectedClassName(matchingRoster.className);
  };

  const buildStandaloneHtml = (): string => {
    const semesterLabel = activeChapter.semester === 1 ? '1 (Ganjil)' : '2 (Genap)';
    const summaryPointsHtml = enrichment
      ? enrichment.rangkuman.catatanInti
          .map(
            (item, idx) =>
              `<div class="box-item"><strong>${idx + 1}. ${escapeHtml(item.judul)}</strong><p>${escapeHtml(item.isi)}</p></div>`
          )
          .join('')
      : activeChapter.inti.materiPoin
          .map(
            (p, idx) =>
              `<div class="box-item"><strong>${idx + 1}. ${escapeHtml(p.judul)}</strong><p>${escapeHtml(p.uraian)}</p></div>`
          )
          .join('');

    const keyTermsHtml = enrichment?.rangkuman.istilahKunci.length
      ? `<div class="terms"><strong>Istilah Kunci:</strong> ${enrichment.rangkuman.istilahKunci
          .map((t) => `<span><b>${escapeHtml(t.istilah)}</b> (${escapeHtml(t.arti)})</span>`)
          .join(' • ')}</div>`
      : '';

    const caseStudyHtml = caseStudies
      .map(
        (cs, idx) => `
      <div class="case-card">
        <div class="case-head">Kasus ${idx + 1}: ${escapeHtml(cs.judulKasus)} <span class="badge">${escapeHtml(cs.konteks)}</span></div>
        <p class="scenario">${escapeHtml(cs.skenario)}</p>
        <p class="question"><strong>Pertanyaan Analisis:</strong> ${escapeHtml(cs.pertanyaan)}</p>
        <div class="answer-lines">
          <div class="line"></div>
          <div class="line"></div>
          <div class="line"></div>
        </div>
        ${
          includeAnswerKey
            ? `<div class="key-box"><strong>Panduan Jawaban Guru:</strong> ${escapeHtml(cs.panduanJawaban)}</div>`
            : ''
        }
      </div>`
      )
      .join('');

    const mcqHtml = quizQuestions
      .map((q, idx) => {
        const letters = ['A', 'B', 'C', 'D'];
        const opts = q.options
          .map((opt, oi) => `<li><strong>${letters[oi]}.</strong> ${escapeHtml(opt)}</li>`)
          .join('');
        return `
        <div class="mcq-item">
          <p><strong>${idx + 1}.</strong> ${escapeHtml(q.question)}</p>
          <ul class="mcq-opts">${opts}</ul>
          ${
            includeAnswerKey
              ? `<div class="key-box"><strong>Kunci: ${letters[q.correctIndex]}</strong> — ${escapeHtml(q.explanation)}</div>`
              : ''
          }
        </div>`;
      })
      .join('');

    const essayHtml = activeChapter.penutup.evaluasiLisan
      .map(
        (q, idx) => `
      <div class="essay-item">
        <p><strong>${idx + 1}.</strong> ${escapeHtml(q)}</p>
        <div class="answer-lines"><div class="line"></div><div class="line"></div></div>
      </div>`
      )
      .join('');

    const rubricHtml = rubricRows
      .map(
        (r, idx) => `
      <tr>
        <td><strong>${idx + 1}. ${escapeHtml(r.aspek)}</strong></td>
        <td>${escapeHtml(r.perluBimbingan)}</td>
        <td>${escapeHtml(r.cukup)}</td>
        <td>${escapeHtml(r.baik)}</td>
        <td>${escapeHtml(r.sangatBaik)}</td>
      </tr>`
      )
      .join('');

    const identityRows =
      workMode === 'kelompok'
        ? `
        <tr>
          <td><strong>Nama Kelompok</strong></td><td>: ________________________</td>
          <td><strong>Kelas / Rombel</strong></td><td>: Kelas ${escapeHtml(selectedClassName)}</td>
        </tr>
        <tr>
          <td><strong>Anggota 1 &amp; 2</strong></td><td>: 1) _________________ 2) _________________</td>
          <td><strong>Hari / Tanggal</strong></td><td>: ________________________</td>
        </tr>
        <tr>
          <td><strong>Anggota 3 &amp; 4</strong></td><td>: 3) _________________ 4) _________________</td>
          <td><strong>Guru Pengampu</strong></td><td>: ${escapeHtml(adminSettings.teacherName)}</td>
        </tr>`
        : `
        <tr>
          <td><strong>Nama Lengkap</strong></td><td>: ________________________</td>
          <td><strong>Kelas / Rombel</strong></td><td>: Kelas ${escapeHtml(selectedClassName)}</td>
        </tr>
        <tr>
          <td><strong>Nomor Absen</strong></td><td>: ________________________</td>
          <td><strong>Hari / Tanggal</strong></td><td>: ________________________</td>
        </tr>
        <tr>
          <td><strong>Mata Pelajaran</strong></td><td>: Pendidikan Pancasila</td>
          <td><strong>Guru Pengampu</strong></td><td>: ${escapeHtml(adminSettings.teacherName)}</td>
        </tr>`;

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>LKPD Bab ${activeChapter.chapterNumber} Kelas ${activeChapter.grade} - ${escapeHtml(adminSettings.schoolName)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10.5pt; line-height: 1.48; margin: 0; padding: 0; }
    .kop { border-bottom: 3px double #0f172a; padding-bottom: 10px; margin-bottom: 14px; text-align: center; }
    .kop h1 { margin: 0; font-size: 14pt; letter-spacing: 0.4px; text-transform: uppercase; }
    .kop h2 { margin: 2px 0; font-size: 12pt; color: #1e293b; }
    .kop p { margin: 2px 0 0; font-size: 9pt; color: #475569; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 9.5pt; }
    .meta-table td { border: 1px solid #94a3b8; padding: 5px 8px; vertical-align: top; }
    .section { margin-bottom: 14px; page-break-inside: avoid; }
    .section-title { background: #0f172a; color: #ffffff; padding: 5px 10px; font-weight: 700; font-size: 10pt; margin: 0 0 8px; border-radius: 3px; }
    .box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 9px 11px; background: #f8fafc; }
    .box-item { margin-bottom: 6px; }
    .box-item p { margin: 2px 0 0; }
    .terms { margin-top: 8px; font-size: 9pt; color: #334155; border-top: 1px dashed #cbd5e1; padding-top: 6px; }
    .case-card { border: 1px solid #94a3b8; border-radius: 4px; padding: 9px 11px; margin-bottom: 10px; page-break-inside: avoid; }
    .case-head { font-weight: 700; margin-bottom: 4px; }
    .badge { font-size: 8.5pt; background: #e2e8f0; color: #1e293b; padding: 1px 6px; border-radius: 3px; margin-left: 6px; font-weight: 600; }
    .scenario { margin: 4px 0 6px; text-align: justify; }
    .question { margin: 4px 0 8px; }
    .answer-lines { margin-top: 4px; }
    .line { border-bottom: 1px dotted #64748b; height: 22px; }
    .mcq-item { margin-bottom: 9px; page-break-inside: avoid; }
    .mcq-item p { margin: 0 0 4px; }
    .mcq-opts { list-style: none; padding-left: 14px; margin: 0; }
    .mcq-opts li { margin-bottom: 2px; }
    .essay-item { margin-bottom: 10px; page-break-inside: avoid; }
    .essay-item p { margin: 0 0 4px; }
    .key-box { margin-top: 6px; background: #ecfdf5; border: 1px solid #6ee7b7; color: #065f46; padding: 5px 8px; border-radius: 3px; font-size: 9pt; }
    table.rubric { width: 100%; border-collapse: collapse; font-size: 8.8pt; margin-top: 6px; }
    table.rubric th, table.rubric td { border: 1px solid #64748b; padding: 6px; vertical-align: top; text-align: left; }
    table.rubric th { background: #e2e8f0; font-weight: 700; }
    .sign-row { display: flex; justify-content: space-between; margin-top: 18px; font-size: 9.5pt; page-break-inside: avoid; }
    .sign-col { width: 42%; text-align: center; }
    .sign-space { height: 52px; }
    .page-break { page-break-before: always; }
  </style>
</head>
<body>
  <div class="kop">
    <h1>LEMBAR KERJA PESERTA DIDIK (LKPD)</h1>
    <h2>${escapeHtml(adminSettings.schoolName)} — KURIKULUM MERDEKA FASE D</h2>
    <p>Mata Pelajaran: Pendidikan Pancasila • Kelas ${activeChapter.grade} SMP • Semester ${semesterLabel} • Tahun Pelajaran ${escapeHtml(adminSettings.academicYear)}</p>
    <p><strong>Bab ${activeChapter.chapterNumber}: ${escapeHtml(activeChapter.title)}</strong> (Elemen: ${escapeHtml(activeChapter.element)} • Alokasi Waktu: ${escapeHtml(timeAllocation)})</p>
  </div>

  <table class="meta-table">
    <tbody>${identityRows}</tbody>
  </table>

  <div class="section">
    <div class="section-title">A. TUJUAN PEMBELAJARAN &amp; PEMAHAMAN BERMAKNA</div>
    <div class="box">
      <p style="margin:0 0 6px;"><strong>Tujuan Pembelajaran:</strong> ${escapeHtml(activeChapter.pendahuluan.tujuan)}</p>
      <p style="margin:0;"><strong>Pemahaman Bermakna:</strong> ${escapeHtml(activeChapter.inti.intiPemahaman)}</p>
    </div>
  </div>

  <div class="section">
    <div class="section-title">B. STIMULUS &amp; RINGKASAN MATERI INTI</div>
    <div class="box">
      ${summaryPointsHtml}
      ${keyTermsHtml}
    </div>
  </div>

  <div class="section">
    <div class="section-title">C. AKTIVITAS 1 — ANALISIS STUDI KASUS KONTEKSTUAL (${workMode === 'kelompok' ? 'DISKUSI KELOMPOK' : 'KERJA MANDIRI'})</div>
    ${caseStudyHtml}
  </div>

  <div class="section">
    <div class="section-title">D. AKTIVITAS 2 — DISKUSI SOKRATIK &amp; PRAKTIK NYATA</div>
    <div class="box">
      <p style="margin:0 0 6px;"><strong>1. Pertanyaan Pemantik Diskusi:</strong> ${escapeHtml(activeChapter.inti.diskusiSokratik)}</p>
      <p style="margin:0 0 6px;"><strong>2. Tugas Praktik Singkat:</strong> ${escapeHtml(activeChapter.inti.praktikSingkat)}</p>
      <p style="margin:0;"><strong>3. Arahan Presentasi:</strong> ${escapeHtml(activeChapter.inti.presentasiKelompok)}</p>
      <div class="answer-lines">
        <div class="line"></div>
        <div class="line"></div>
        <div class="line"></div>
      </div>
    </div>
  </div>

  <div class="section page-break">
    <div class="section-title">E. EVALUASI PEMAHAMAN (PILIHAN GANDA &amp; URAIAN)</div>
    <p style="margin:0 0 8px;"><em>Bagian 1 — Pilihlah salah satu jawaban (A, B, C, atau D) yang paling tepat!</em></p>
    ${mcqHtml}
    <p style="margin:12px 0 6px;"><em>Bagian 2 — Jawablah pertanyaan uraian berikut dengan singkat dan jelas!</em></p>
    ${essayHtml}
  </div>

  <div class="section">
    <div class="section-title">F. REFLEKSI DIRI PESERTA DIDIK</div>
    <div class="box">
      <p style="margin:0 0 6px;"><strong>Pertanyaan Refleksi:</strong> ${escapeHtml(activeChapter.penutup.refleksi)}</p>
      <p style="margin:0 0 4px;"><strong>Komitmen Aksi Nyata Nilai Pancasila Saya Hari Ini:</strong></p>
      <div class="answer-lines"><div class="line"></div><div class="line"></div></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">G. RUBRIK PENILAIAN KURIKULUM MERDEKA (FASE D)</div>
    <table class="rubric">
      <thead>
        <tr>
          <th style="width:18%;">Aspek Penilaian</th>
          <th style="width:20.5%;">Perlu Bimbingan (Skor 1)</th>
          <th style="width:20.5%;">Cukup (Skor 2)</th>
          <th style="width:20.5%;">Baik (Skor 3)</th>
          <th style="width:20.5%;">Sangat Baik (Skor 4)</th>
        </tr>
      </thead>
      <tbody>${rubricHtml}</tbody>
    </table>
    <p style="font-size:9pt; margin:6px 0 0;"><strong>Pedoman Nilai Akhir:</strong> Nilai = (Total Skor Diperoleh ÷ 16) × 100 • Kriteria Ketercapaian Tujuan Pembelajaran (KKTP): ≥ 75 (Tuntas / Berkembang Sesuai Harapan).</p>
  </div>

  <div class="sign-row">
    <div class="sign-col">
      <p>Mengetahui,<br/>Peserta Didik / Ketua Kelompok</p>
      <div class="sign-space"></div>
      <p>( ___________________________ )</p>
    </div>
    <div class="sign-col">
      <p>Buol, ${escapeHtml(witaDateLabel)}<br/>Guru Pendidikan Pancasila</p>
      <div class="sign-space"></div>
      <p><strong>${escapeHtml(adminSettings.teacherName)}</strong><br/>${escapeHtml(adminSettings.schoolName)}</p>
    </div>
  </div>
</body>
</html>`;
  };

  const buildLkpdPdfPayload = (autoPrint = false) => ({
    schoolSettings: {
      schoolName: adminSettings.schoolName,
      teacherName: adminSettings.teacherName,
      subjectName: adminSettings.subjectName,
      academicYear: adminSettings.academicYear,
      activeSemester: adminSettings.activeSemester,
    },
    className: selectedClassName,
    grade: activeChapter.grade,
    semester: activeChapter.semester,
    chapterNumber: activeChapter.chapterNumber,
    chapterTitle: activeChapter.title,
    element: activeChapter.element,
    workMode,
    timeAllocation,
    includeAnswerKey,
    summaryPoints: enrichment
      ? enrichment.rangkuman.catatanInti
      : activeChapter.inti.materiPoin.map((p) => ({ judul: p.judul, isi: p.uraian })),
    caseStudies,
    quizQuestions,
    rubricRows,
    autoPrint,
  });

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const { fileName } = await exportLkpdPdf(buildLkpdPdfPayload(false));
      setPdfToast({
        id: Date.now(),
        type: 'success',
        title: 'PDF LKPD & Rubrik Berhasil Diunduh',
        detail: `Bab ${activeChapter.chapterNumber} Kelas ${selectedClassName} disimpan sebagai ${fileName}.`,
      });
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Membuat PDF LKPD',
        detail: 'Terjadi kendala saat menyiapkan dokumen PDF. Silakan coba lagi.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrintIframe = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const html = buildStandaloneHtml();
      const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
      const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const rawStyles = styleMatch ? styleMatch[1] : '';
      const scopedStyles = rawStyles.replace(/(^|\n)\s*body\b/g, '$1#pak-guru-print-sheet');
      const bodyHtml = bodyMatch ? bodyMatch[1] : html;

      const result = await printOrFallbackPdf({
        documentTitle: `LKPD Bab ${activeChapter.chapterNumber} - Kelas ${selectedClassName}`,
        styles: scopedStyles,
        bodyHtml,
        onFallbackPdf: () => exportLkpdPdf(buildLkpdPdfPayload(true)),
      });

      if (result.mode === 'pdf-fallback') {
        setPdfToast({
          id: Date.now(),
          type: 'success',
          title: 'PDF LKPD Siap Cetak Diunduh Otomatis',
          detail: `Dialog cetak langsung dibatasi pada tampilan pratinjau. File ${result.fileName} sudah diunduh dan siap langsung dicetak.`,
        });
      }
    } catch {
      setPrintNotice('Gagal membuka dialog cetak. Silakan klik "Unduh PDF" atau "Unduh Word (.doc)".');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownloadWord = () => {
    const html = buildStandaloneHtml();
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeClass = selectedClassName.replace(/[^a-zA-Z0-9]/g, '');
    a.href = url;
    a.download = `LKPD_Kelas${safeClass}_Bab${activeChapter.chapterNumber}_${includeAnswerKey ? 'KunciGuru' : 'Siswa'}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    setPrintNotice('File LKPD Word (.doc) berhasil diunduh dan siap dibuka di MS Word / Google Docs.');
  };

  const handleCopyPlainText = async () => {
    const letters = ['A', 'B', 'C', 'D'];
    const lines: string[] = [
      `LEMBAR KERJA PESERTA DIDIK (LKPD) — KURIKULUM MERDEKA FASE D`,
      `${adminSettings.schoolName} | Tahun Pelajaran ${adminSettings.academicYear}`,
      `Mata Pelajaran: Pendidikan Pancasila | Kelas ${selectedClassName} | Bab ${activeChapter.chapterNumber}: ${activeChapter.title}`,
      `Elemen: ${activeChapter.element} | Mode: ${workMode === 'kelompok' ? 'Kelompok' : 'Mandiri'} | Alokasi: ${timeAllocation}`,
      `Guru Pengampu: ${adminSettings.teacherName}`,
      '',
      'A. TUJUAN PEMBELAJARAN',
      activeChapter.pendahuluan.tujuan,
      '',
      'B. RINGKASAN MATERI INTI',
      ...(enrichment
        ? enrichment.rangkuman.catatanInti.map((c, i) => `${i + 1}. ${c.judul}: ${c.isi}`)
        : activeChapter.inti.materiPoin.map((p, i) => `${i + 1}. ${p.judul}: ${p.uraian}`)),
      '',
      'C. ANALISIS STUDI KASUS',
      ...caseStudies.flatMap((cs, i) => [
        `Kasus ${i + 1} (${cs.konteks}) - ${cs.judulKasus}`,
        cs.skenario,
        `Pertanyaan: ${cs.pertanyaan}`,
        ...(includeAnswerKey ? [`Panduan Jawaban: ${cs.panduanJawaban}`] : []),
        '',
      ]),
      'D. DISKUSI & PRAKTIK NYATA',
      `- Diskusi: ${activeChapter.inti.diskusiSokratik}`,
      `- Praktik: ${activeChapter.inti.praktikSingkat}`,
      '',
      'E. SOAL EVALUASI PILIHAN GANDA',
      ...quizQuestions.flatMap((q, i) => [
        `${i + 1}. ${q.question}`,
        ...q.options.map((o, oi) => `   ${letters[oi]}. ${o}`),
        ...(includeAnswerKey ? [`   [Kunci: ${letters[q.correctIndex]} — ${q.explanation}]`] : []),
      ]),
      '',
      'F. SOAL URAIAN',
      ...activeChapter.penutup.evaluasiLisan.map((q, i) => `${i + 1}. ${q}`),
      '',
      'G. REFLEKSI PESERTA DIDIK',
      activeChapter.penutup.refleksi,
      '',
      'H. RUBRIK PENILAIAN (SKOR 1–4)',
      ...rubricRows.map(
        (r, i) =>
          `${i + 1}. ${r.aspek}\n   - Perlu Bimbingan (1): ${r.perluBimbingan}\n   - Cukup (2): ${r.cukup}\n   - Baik (3): ${r.baik}\n   - Sangat Baik (4): ${r.sangatBaik}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2400);
    } catch {
      setPrintNotice('Salin otomatis tidak tersedia di browser ini. Gunakan "Unduh Word (.doc)".');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Generator LKPD dan Rubrik Kurikulum Merdeka"
    >
      <div className="w-full max-w-6xl h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Generator LKPD &amp; Rubrik Kurikulum Merdeka Siap Cetak
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Otomatis tersusun dari Kurikulum Fase D · {adminSettings.schoolName} · {adminSettings.teacherName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyPlainText}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Teks</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-65 disabled:cursor-wait text-xs font-bold text-white cursor-pointer"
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
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Word (.doc)</span>
            </button>
            <button
              type="button"
              disabled={isPrinting}
              onClick={() => void handlePrintIframe()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-65 disabled:cursor-wait text-xs font-bold text-white cursor-pointer"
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
              aria-label="Tutup Generator LKPD"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Configuration Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 shrink-0">
          {/* Grade Selector */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Jenjang Kelas
            </label>
            <div className="grid grid-cols-3 gap-1">
              {([7, 8, 9] as GradeLevel[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGradeChange(g)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedGrade === g
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Kls {g}
                </button>
              ))}
            </div>
          </div>

          {/* Chapter Selector */}
          <div className="lg:col-span-2">
            <label
              htmlFor="lkpd-chapter-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
            >
              Pilih Bab Kurikulum Merdeka
            </label>
            <select
              id="lkpd-chapter-select"
              value={activeChapter.id}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
            >
              {gradeChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Bab {ch.chapterNumber}: {ch.title} ({ch.element})
                </option>
              ))}
            </select>
          </div>

          {/* Class & Mode */}
          <div>
            <label
              htmlFor="lkpd-class-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
            >
              Rombel &amp; Alokasi
            </label>
            <div className="flex gap-1.5">
              <select
                id="lkpd-class-select"
                value={selectedClassName}
                onChange={(e) => setSelectedClassName(e.target.value)}
                className="w-24 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white"
              >
                {rosters.map((r) => (
                  <option key={r.id} value={r.className}>
                    Kls {r.className}
                  </option>
                ))}
                {!rosters.some((r) => r.className === selectedClassName) && (
                  <option value={selectedClassName}>Kls {selectedClassName}</option>
                )}
              </select>
              <select
                aria-label="Alokasi Waktu"
                value={timeAllocation}
                onChange={(e) => setTimeAllocation(e.target.value)}
                className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200"
              >
                <option value="2 × 40 Menit (1 Pertemuan)">2 × 40 Mnt</option>
                <option value="3 × 40 Menit (1 Pertemuan)">3 × 40 Mnt</option>
                <option value="4 × 40 Menit (2 Pertemuan)">4 × 40 Mnt</option>
              </select>
            </div>
          </div>

          {/* Work Mode & Answer Key */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Mode &amp; Kunci Guru
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setWorkMode((prev) => (prev === 'kelompok' ? 'mandiri' : 'kelompok'))
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                title="Ubah mode pengerjaan kelompok atau mandiri"
              >
                <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{workMode === 'kelompok' ? 'Kelompok' : 'Mandiri'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIncludeAnswerKey((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  includeAnswerKey
                    ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                title="Tampilkan atau sembunyikan kunci jawaban & panduan guru saat dicetak"
              >
                {includeAnswerKey ? (
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>Kunci</span>
              </button>
            </div>
          </div>
        </div>

        {printNotice && (
          <div className="px-4 sm:px-6 py-2 bg-emerald-950/70 border-b border-emerald-800/60 flex items-center justify-between gap-2 text-xs text-emerald-200 shrink-0">
            <span>{printNotice}</span>
            <button
              type="button"
              onClick={() => setPrintNotice(null)}
              className="text-emerald-300 hover:text-white font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* White-Paper Printable A4 Preview */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-800/70 p-3 sm:p-6">
          <article className="max-w-4xl mx-auto bg-white text-slate-900 rounded-xl shadow-xl border border-slate-300 p-5 sm:p-8 space-y-6">
            {/* Kop Sekolah */}
            <header className="border-b-4 border-double border-slate-900 pb-4 text-center">
              <p className="text-[11px] font-bold tracking-widest uppercase text-slate-600">
                Kurikulum Merdeka · Fase D · Pendidikan Pancasila
              </p>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight mt-0.5">
                LEMBAR KERJA PESERTA DIDIK (LKPD)
              </h3>
              <p className="text-sm font-bold text-slate-800 mt-0.5">
                {adminSettings.schoolName} — Kabupaten Buol, Sulawesi Tengah
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span>Kelas {selectedClassName}</span>
                <span>·</span>
                <span>Semester {activeChapter.semester === 1 ? '1 (Ganjil)' : '2 (Genap)'}</span>
                <span>·</span>
                <span>TP {adminSettings.academicYear}</span>
                <span>·</span>
                <span>Elemen: {activeChapter.element}</span>
                <span>·</span>
                <span>{timeAllocation}</span>
              </div>
              <p className="mt-2 inline-block px-3 py-1 rounded-md bg-slate-900 text-white text-xs font-bold">
                Bab {activeChapter.chapterNumber}: {activeChapter.title}
              </p>
            </header>

            {/* Identitas Peserta Didik */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg p-3.5">
              <div className="space-y-1.5">
                <p>
                  <span className="font-bold text-slate-800">
                    {workMode === 'kelompok' ? 'Nama Kelompok :' : 'Nama Siswa :'}
                  </span>{' '}
                  <span className="text-slate-400">____________________________</span>
                </p>
                {workMode === 'kelompok' ? (
                  <p>
                    <span className="font-bold text-slate-800">Anggota :</span>{' '}
                    <span className="text-slate-400">1) ________ 2) ________ 3) ________ 4) ________</span>
                  </p>
                ) : (
                  <p>
                    <span className="font-bold text-slate-800">No. Absen :</span>{' '}
                    <span className="text-slate-400">____________________________</span>
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <p>
                  <span className="font-bold text-slate-800">Kelas / Tanggal :</span> Kelas{' '}
                  {selectedClassName} / <span className="text-slate-400">____ / ____ / 20__</span>
                </p>
                <p>
                  <span className="font-bold text-slate-800">Guru Pengampu :</span>{' '}
                  {adminSettings.teacherName}
                </p>
              </div>
            </section>

            {/* A. Tujuan Pembelajaran */}
            <section className="space-y-2">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                A. TUJUAN PEMBELAJARAN &amp; PEMAHAMAN BERMAKNA
              </h4>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 text-sm leading-relaxed">
                <p>
                  <strong className="text-slate-900">Tujuan Pembelajaran:</strong>{' '}
                  {activeChapter.pendahuluan.tujuan}
                </p>
                <p>
                  <strong className="text-slate-900">Pemahaman Bermakna:</strong>{' '}
                  {activeChapter.inti.intiPemahaman}
                </p>
              </div>
            </section>

            {/* B. Stimulus & Ringkasan Materi */}
            <section className="space-y-2">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide">
                B. STIMULUS &amp; RINGKASAN MATERI INTI
              </h4>
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-sm">
                {(enrichment
                  ? enrichment.rangkuman.catatanInti.map((c) => ({
                      title: c.judul,
                      body: c.isi,
                    }))
                  : activeChapter.inti.materiPoin.map((p) => ({
                      title: p.judul,
                      body: p.uraian,
                    }))
                ).map((item, idx) => (
                  <div key={idx} className="leading-relaxed">
                    <p className="font-bold text-slate-900">
                      {idx + 1}. {item.title}
                    </p>
                    <p className="text-slate-700">{item.body}</p>
                  </div>
                ))}
                {enrichment && enrichment.rangkuman.istilahKunci.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-slate-300 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">Istilah Kunci: </span>
                    {enrichment.rangkuman.istilahKunci.map((t, i) => (
                      <span key={i}>
                        <strong>{t.istilah}</strong> ({t.arti})
                        {i < enrichment.rangkuman.istilahKunci.length - 1 ? ' • ' : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* C. Aktivitas 1 — Analisis Studi Kasus */}
            <section className="space-y-2.5">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide">
                C. AKTIVITAS 1 — ANALISIS STUDI KASUS KONTEKSTUAL (
                {workMode === 'kelompok' ? 'DISKUSI KELOMPOK' : 'KERJA MANDIRI'})
              </h4>
              {caseStudies.map((cs, idx) => (
                <div
                  key={cs.nomor}
                  className="border border-slate-300 rounded-lg p-3.5 space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      Kasus {idx + 1}: {cs.judulKasus}
                    </p>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[11px] font-bold">
                      Konteks: {cs.konteks}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{cs.skenario}</p>
                  <p className="font-semibold text-slate-900">
                    Pertanyaan Analisis: <span className="font-normal">{cs.pertanyaan}</span>
                  </p>
                  <div className="space-y-3 pt-1">
                    <div className="border-b border-dotted border-slate-400 h-4" />
                    <div className="border-b border-dotted border-slate-400 h-4" />
                    <div className="border-b border-dotted border-slate-400 h-4" />
                  </div>
                  {includeAnswerKey && (
                    <div className="mt-2 p-2.5 rounded-md bg-emerald-50 border border-emerald-300 text-xs text-emerald-900">
                      <strong>Panduan Jawaban Guru:</strong> {cs.panduanJawaban}
                    </div>
                  )}
                </div>
              ))}
            </section>

            {/* D. Aktivitas 2 — Diskusi & Praktik */}
            <section className="space-y-2">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide">
                D. AKTIVITAS 2 — DISKUSI SOKRATIK &amp; PRAKTIK NYATA
              </h4>
              <div className="border border-slate-300 rounded-lg p-3.5 space-y-2 text-sm">
                <p>
                  <strong>1. Pertanyaan Pemantik:</strong> {activeChapter.inti.diskusiSokratik}
                </p>
                <p>
                  <strong>2. Praktik Singkat:</strong> {activeChapter.inti.praktikSingkat}
                </p>
                <p>
                  <strong>3. Presentasi:</strong> {activeChapter.inti.presentasiKelompok}
                </p>
                <div className="space-y-3 pt-1">
                  <div className="border-b border-dotted border-slate-400 h-4" />
                  <div className="border-b border-dotted border-slate-400 h-4" />
                </div>
              </div>
            </section>

            {/* E. Evaluasi Pilihan Ganda & Uraian */}
            <section className="space-y-3">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide flex items-center gap-2">
                <CheckSquare className="w-3.5 h-3.5 text-emerald-300" />
                E. EVALUASI PEMAHAMAN (PILIHAN GANDA &amp; URAIAN)
              </h4>

              <div className="space-y-3 text-sm">
                <p className="text-xs italic text-slate-600">
                  Bagian 1 — Pilihlah satu jawaban (A, B, C, atau D) yang paling tepat!
                </p>
                {quizQuestions.map((q, idx) => {
                  const letters = ['A', 'B', 'C', 'D'];
                  return (
                    <div key={q.id} className="space-y-1">
                      <p className="font-semibold text-slate-900">
                        {idx + 1}. {q.question}
                      </p>
                      <ul className="pl-5 space-y-0.5 text-slate-700">
                        {q.options.map((opt, oi) => (
                          <li key={oi}>
                            <span className="font-bold">{letters[oi]}.</span> {opt}
                          </li>
                        ))}
                      </ul>
                      {includeAnswerKey && (
                        <div className="ml-5 p-2 rounded bg-emerald-50 border border-emerald-300 text-xs text-emerald-900">
                          <strong>Kunci: {letters[q.correctIndex]}</strong> — {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-200 text-sm">
                <p className="text-xs italic text-slate-600">
                  Bagian 2 — Jawablah pertanyaan uraian berikut secara jelas dan runtut!
                </p>
                {activeChapter.penutup.evaluasiLisan.map((q, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <p className="font-semibold text-slate-900">
                      {idx + 1}. {q}
                    </p>
                    <div className="border-b border-dotted border-slate-400 h-4" />
                    <div className="border-b border-dotted border-slate-400 h-4" />
                  </div>
                ))}
              </div>
            </section>

            {/* F. Refleksi */}
            <section className="space-y-2">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide">
                F. REFLEKSI DIRI PESERTA DIDIK
              </h4>
              <div className="bg-slate-50 border border-slate-300 rounded-lg p-3.5 text-sm space-y-2">
                <p>
                  <strong>Pertanyaan Refleksi:</strong> {activeChapter.penutup.refleksi}
                </p>
                <p className="font-semibold text-slate-800">
                  Satu nilai Pancasila yang akan saya praktikkan hari ini:
                </p>
                <div className="border-b border-dotted border-slate-400 h-4" />
              </div>
            </section>

            {/* G. Rubrik Penilaian Kurikulum Merdeka */}
            <section className="space-y-2">
              <h4 className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-extrabold tracking-wide flex items-center gap-2">
                <Scale className="w-3.5 h-3.5 text-sky-300" />
                G. RUBRIK PENILAIAN KURIKULUM MERDEKA FASE D
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900">
                      <th className="border border-slate-400 p-2 text-left w-[18%]">Aspek Penilaian</th>
                      <th className="border border-slate-400 p-2 text-left w-[20.5%]">
                        Perlu Bimbingan (1)
                      </th>
                      <th className="border border-slate-400 p-2 text-left w-[20.5%]">Cukup (2)</th>
                      <th className="border border-slate-400 p-2 text-left w-[20.5%]">Baik (3)</th>
                      <th className="border border-slate-400 p-2 text-left w-[20.5%]">
                        Sangat Baik (4)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rubricRows.map((row, idx) => (
                      <tr key={idx} className="align-top odd:bg-white even:bg-slate-50">
                        <td className="border border-slate-400 p-2 font-bold text-slate-900">
                          {idx + 1}. {row.aspek}
                        </td>
                        <td className="border border-slate-400 p-2 text-slate-700">
                          {row.perluBimbingan}
                        </td>
                        <td className="border border-slate-400 p-2 text-slate-700">{row.cukup}</td>
                        <td className="border border-slate-400 p-2 text-slate-700">{row.baik}</td>
                        <td className="border border-slate-400 p-2 text-slate-700">
                          {row.sangatBaik}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-600">
                <strong>Pedoman Skor:</strong> Nilai Akhir = (Total Skor ÷ 16) × 100 · KKTP: ≥ 75 (Tuntas /
                Berkembang Sesuai Harapan).
              </p>
            </section>

            {/* Tanda Tangan */}
            <footer className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-center text-xs text-slate-700">
              <div>
                <p>Mengetahui,</p>
                <p>Peserta Didik / Ketua Kelompok</p>
                <div className="h-14" />
                <p className="font-semibold">( __________________________ )</p>
              </div>
              <div>
                <p>Buol, {witaDateLabel}</p>
                <p>Guru Pendidikan Pancasila</p>
                <div className="h-14" />
                <p className="font-bold text-slate-950">{adminSettings.teacherName}</p>
                <p className="text-[11px] text-slate-500">{adminSettings.schoolName}</p>
              </div>
            </footer>
          </article>
        </div>
      </div>
      <PdfExportToast toast={pdfToast} onDismiss={() => setPdfToast(null)} />
    </div>
  );
};
