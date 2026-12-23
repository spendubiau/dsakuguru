import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  NotebookPen,
  Printer,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import type { ChapterData } from '../data/curriculum';
import {
  getChapterEnrichment,
  loadGradeEnrichment,
  subscribeChapterEnrichment,
} from '../data/chapterEnrichment';
import { exportSummaryNotePdf } from '../lib/attendancePdfExport';
import { printOrFallbackPdf } from '../lib/printDocument';
import { PdfExportToast, type PdfToastMessage } from './PdfExportToast';

interface SummaryNoteModalProps {
  isOpen: boolean;
  chapter: ChapterData;
  onClose: () => void;
}

type FontScale = 'normal' | 'large' | 'xlarge';

export const SummaryNoteModal: React.FC<SummaryNoteModalProps> = ({
  isOpen,
  chapter,
  onClose,
}) => {
  const [fontScale, setFontScale] = useState<FontScale>('large');
  const [copied, setCopied] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);
  const [, setEnrichmentVersion] = useState(0);

  useEffect(() => {
    const unsub = subscribeChapterEnrichment(() => setEnrichmentVersion((v) => v + 1));
    void loadGradeEnrichment(chapter.grade);
    return unsub;
  }, [chapter.grade]);

  const enrichment = getChapterEnrichment(chapter.id);
  const summary = enrichment?.rangkuman;

  const textSizeClass =
    fontScale === 'xlarge'
      ? 'text-base sm:text-lg lg:text-xl'
      : fontScale === 'large'
        ? 'text-sm sm:text-base lg:text-[17px]'
        : 'text-xs sm:text-sm lg:text-[15px]';

  const headingSizeClass =
    fontScale === 'xlarge'
      ? 'text-lg sm:text-xl lg:text-2xl'
      : fontScale === 'large'
        ? 'text-base sm:text-lg lg:text-xl'
        : 'text-sm sm:text-base lg:text-lg';

  const handleCopySummary = async () => {
    if (!summary) return;
    const lines: string[] = [
      `RANGKUMAN MATERI PENDIDIKAN PANCASILA (CATATAN SISWA)`,
      `Kelas ${chapter.grade} SMP · Semester ${chapter.semester} · Bab ${chapter.chapterNumber}: ${chapter.title}`,
      `Elemen: ${chapter.element} | SMPN 2 BIAU — Pak Guru Asari`,
      ``,
      `A. POIN-POIN INTI MATERI`,
      ...summary.catatanInti.map((item) => `${item.judul}\n${item.isi}`),
      ``,
      `B. ISTILAH & KONSEP KUNCI`,
      ...summary.istilahKunci.map((k) => `- ${k.istilah}: ${k.arti}`),
      ``,
      `C. CONTOH PENERAPAN NYATA`,
      ...summary.contohPenerapanSingkat.map((c, i) => `${i + 1}. ${c}`),
      ``,
      `PESAN KUNCI:`,
      summary.pesanKunci,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const catatanInti =
      summary?.catatanInti ??
      chapter.inti.materiPoin.map((p) => ({ judul: p.judul, isi: p.uraian }));
    const istilahKunci = summary?.istilahKunci ?? [];
    const contohPenerapanSingkat = summary?.contohPenerapanSingkat ?? [];
    const pesanKunci = summary?.pesanKunci ?? chapter.penutup.kesimpulan;
    const judulRangkuman = summary?.judulRangkuman ?? `Rangkuman Materi: ${chapter.title}`;

    const styles = `
      #pak-guru-print-sheet h1 { margin: 0; font-size: 13pt; text-align: center; color: #0d2459; }
      #pak-guru-print-sheet .sub { text-align: center; font-size: 9pt; color: #475569; margin: 4px 0 12px; border-bottom: 2px solid #0d2459; padding-bottom: 8px; }
      #pak-guru-print-sheet h3 { font-size: 10pt; color: #0d2459; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin: 12px 0 6px; }
      #pak-guru-print-sheet .item { margin-bottom: 7px; }
      #pak-guru-print-sheet .item p { margin: 2px 0 0; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; font-size: 9pt; margin-top: 4px; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #94a3b8; padding: 5px 6px; text-align: left; }
      #pak-guru-print-sheet th { background: #e2e8f0; }
      #pak-guru-print-sheet .key-msg { margin-top: 12px; border: 1.5px solid #0284c7; background: #f0f9ff; border-radius: 6px; padding: 8px 10px; }
    `;

    const bodyHtml = `
      <h1>${esc(judulRangkuman.toUpperCase())}</h1>
      <div class="sub">SMPN 2 BIAU · Pendidikan Pancasila Kelas ${chapter.grade} SMP (Semester ${chapter.semester}) · Bab ${chapter.chapterNumber}: ${esc(chapter.title)}</div>
      <h3>A. POIN-POIN INTI MATERI</h3>
      ${catatanInti
        .map(
          (item, i) =>
            `<div class="item"><strong>${i + 1}. ${esc(item.judul)}</strong><p>${esc(item.isi)}</p></div>`
        )
        .join('')}
      ${
        istilahKunci.length > 0
          ? `<h3>B. ISTILAH &amp; KONSEP KUNCI</h3>
             <table><thead><tr><th style="width:28%;">Istilah</th><th>Arti / Penjelasan</th></tr></thead>
             <tbody>${istilahKunci
               .map((k) => `<tr><td><strong>${esc(k.istilah)}</strong></td><td>${esc(k.arti)}</td></tr>`)
               .join('')}</tbody></table>`
          : ''
      }
      ${
        contohPenerapanSingkat.length > 0
          ? `<h3>C. CONTOH PENERAPAN NYATA SEHARI-HARI</h3>
             <ol>${contohPenerapanSingkat.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>`
          : ''
      }
      <div class="key-msg"><strong>PESAN KUNCI:</strong><br/>&ldquo;${esc(pesanKunci)}&rdquo;</div>
    `;

    try {
      const result = await printOrFallbackPdf({
        documentTitle: `Rangkuman Bab ${chapter.chapterNumber} - ${chapter.title}`,
        styles,
        bodyHtml,
        onFallbackPdf: () =>
          exportSummaryNotePdf({
            schoolSettings: {
              schoolName: 'SMPN 2 BIAU',
              teacherName: 'Pak Guru Asari',
              subjectName: 'Pendidikan Pancasila',
              academicYear: '2025/2026',
              activeSemester: chapter.semester === 1 ? 'Ganjil' : 'Genap',
            },
            grade: chapter.grade,
            semester: chapter.semester,
            chapterNumber: chapter.chapterNumber,
            chapterTitle: chapter.title,
            element: chapter.element,
            judulRangkuman,
            catatanInti,
            istilahKunci,
            contohPenerapanSingkat,
            pesanKunci,
            autoPrint: true,
          }),
      });

      if (result.mode === 'pdf-fallback') {
        setPdfToast({
          id: Date.now(),
          type: 'success',
          title: 'PDF Rangkuman Siap Cetak Diunduh',
          detail: `Dialog cetak langsung dibatasi pada tampilan pratinjau. File ${result.fileName} sudah diunduh dan siap langsung dicetak.`,
        });
      }
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Mencetak Rangkuman',
        detail: 'Silakan coba lagi atau gunakan tombol Salin Teks.',
      });
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 lg:p-6 overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Rangkuman Materi ${chapter.title}`}
            className="w-full max-w-5xl max-h-full rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Top Toolbar */}
            <div className="px-4 sm:px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                  <NotebookPen className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Catatan Belajar Siswa · Siap Dicatat di Buku
                  </p>
                  <h2 className="text-sm sm:text-base font-bold text-white leading-snug break-words">
                    Rangkuman Bab {chapter.chapterNumber}: {chapter.title}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {/* Font Size Switcher for Back-Row Readability */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-800 border border-slate-700"
                  title="Atur ukuran huruf agar siswa di bangku belakang mudah mencatat"
                >
                  <Type className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5 shrink-0" />
                  {(
                    [
                      { id: 'normal', label: 'A' },
                      { id: 'large', label: 'A+' },
                      { id: 'xlarge', label: 'A++' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontScale(opt.id)}
                      className={`px-2 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        fontScale === opt.id
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Salin Teks</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isPrinting}
                  onClick={() => void handlePrint()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-65 disabled:cursor-wait border border-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                  title="Cetak atau simpan rangkuman sebagai PDF"
                >
                  {isPrinting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Menyiapkan...</span>
                    </>
                  ) : (
                    <>
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>Cetak</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup Rangkuman Materi"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable White Student Notebook Canvas */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 bg-slate-950">
              <div className="rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-xl overflow-hidden">
                {/* Notebook Paper Header */}
                <div className="px-5 sm:px-7 py-4 sm:py-5 bg-gradient-to-r from-[#0d2459] via-[#14357c] to-[#0f4c5c] text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-200 font-medium mb-1">
                    <span>Pendidikan Pancasila · Kelas {chapter.grade} SMP (Semester {chapter.semester})</span>
                    <span>Elemen {chapter.element}</span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-bold leading-snug break-words">
                    {summary?.judulRangkuman ?? `Rangkuman Materi: ${chapter.title}`}
                  </h3>
                  <p className="text-xs sm:text-sm text-sky-100/90 mt-1 break-words">
                    Silakan catat poin-poin inti di bawah ini dengan rapi ke buku catatan kalian sebagai bahan belajar dan persiapan ujian.
                  </p>
                </div>

                {/* Notebook Body */}
                <div className="p-4 sm:p-6 lg:p-7 space-y-6">
                  {summary ? (
                    <>
                      {/* Section A: Poin-Poin Inti */}
                      <section className="space-y-3">
                        <div className="flex items-center gap-2 text-sky-900 border-b border-slate-200 pb-2">
                          <BookOpenCheck className="w-5 h-5 text-sky-700 shrink-0" />
                          <h4 className="text-sm sm:text-base font-bold uppercase tracking-wide">
                            A. Poin-Poin Inti Materi (Wajib Dicatat)
                          </h4>
                        </div>

                        <div className="space-y-3">
                          {summary.catatanInti.map((item, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl bg-slate-50 border border-slate-200/90 p-3.5 sm:p-4 space-y-1"
                            >
                              <h5
                                className={`font-bold text-slate-950 leading-snug break-words ${headingSizeClass}`}
                              >
                                {item.judul}
                              </h5>
                              <p
                                className={`text-slate-700 leading-relaxed break-words ${textSizeClass}`}
                              >
                                {item.isi}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Section B: Istilah & Konsep Kunci */}
                      <section className="space-y-3">
                        <div className="flex items-center gap-2 text-amber-900 border-b border-slate-200 pb-2">
                          <BookMarked className="w-5 h-5 text-amber-600 shrink-0" />
                          <h4 className="text-sm sm:text-base font-bold uppercase tracking-wide">
                            B. Istilah &amp; Konsep Kunci
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {summary.istilahKunci.map((term) => (
                            <div
                              key={term.istilah}
                              className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1 min-w-0"
                            >
                              <p
                                className={`font-bold text-amber-950 leading-snug break-words ${headingSizeClass}`}
                              >
                                {term.istilah}
                              </p>
                              <p
                                className={`text-slate-700 leading-relaxed break-words ${textSizeClass}`}
                              >
                                {term.arti}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Section C: Contoh Penerapan Singkat */}
                      <section className="space-y-3">
                        <div className="flex items-center gap-2 text-emerald-900 border-b border-slate-200 pb-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          <h4 className="text-sm sm:text-base font-bold uppercase tracking-wide">
                            C. Contoh Penerapan Nyata Sehari-hari
                          </h4>
                        </div>

                        <ul className="space-y-2">
                          {summary.contohPenerapanSingkat.map((ex, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200/80 p-3"
                            >
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span
                                className={`text-slate-800 leading-relaxed break-words flex-1 ${textSizeClass}`}
                              >
                                {ex}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>

                      {/* Section D: Pesan Kunci / Kesimpulan */}
                      <section className="rounded-xl bg-sky-50 border-2 border-sky-300 p-4 sm:p-5 space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800">
                          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                          <span>Pesan Kunci yang Harus Diingat</span>
                        </div>
                        <p
                          className={`font-semibold text-slate-950 leading-relaxed break-words ${headingSizeClass}`}
                        >
                          &ldquo;{summary.pesanKunci}&rdquo;
                        </p>
                      </section>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <p className={`text-slate-800 leading-relaxed ${textSizeClass}`}>
                        {chapter.summary}
                      </p>
                      <p className={`text-slate-700 leading-relaxed ${textSizeClass}`}>
                        {chapter.penutup.kesimpulan}
                      </p>
                    </div>
                  )}
                </div>

                {/* Notebook Footer */}
                <div className="px-5 sm:px-7 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Pak Guru Asari · SMPN 2 BIAU</span>
                  <span>Bahan Catatan Belajar Siswa · Kurikulum Merdeka</span>
                </div>
              </div>
            </div>
          </motion.div>
          <PdfExportToast toast={pdfToast} onDismiss={() => setPdfToast(null)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
