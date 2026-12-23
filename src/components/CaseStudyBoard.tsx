import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Layers,
  ListChecks,
} from 'lucide-react';
import type { ChapterData } from '../data/curriculum';
import type { CaseStudyQuestion } from '../data/chapterEnrichment';

interface CaseStudyBoardProps {
  chapter: ChapterData;
  caseStudies: CaseStudyQuestion[];
  isFullscreen?: boolean;
}

const CONTEXT_BADGE_STYLES: Record<string, string> = {
  Sekolah: 'bg-sky-100 text-sky-800 border-sky-200',
  Keluarga: 'bg-amber-100 text-amber-800 border-amber-200',
  Masyarakat: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Ruang Digital': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Berbangsa & Bernegara': 'bg-rose-100 text-rose-800 border-rose-200',
};

export const CaseStudyBoard: React.FC<CaseStudyBoardProps> = ({
  chapter,
  caseStudies,
  isFullscreen = false,
}) => {
  const [viewMode, setViewMode] = useState<'all' | 'focus'>('all');
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFocusedIndex(0);
    setShowAllAnswers(false);
    setRevealedIds({});
  }, [chapter.id]);

  const toggleSingleAnswer = (nomor: number) => {
    setRevealedIds((prev) => ({ ...prev, [nomor]: !prev[nomor] }));
  };

  const handleCopyAll = async () => {
    const header = `TUGAS 10 SOAL STUDI KASUS — PENDIDIKAN PANCASILA\nKelas ${chapter.grade} SMP · Bab ${chapter.chapterNumber}: ${chapter.title}\nSMPN 2 BIAU — Pak Guru Asari\n\n`;
    const body = caseStudies
      .map(
        (cs) =>
          `${cs.nomor}. [${cs.konteks}] ${cs.judulKasus}\nKasus: ${cs.skenario}\nPertanyaan: ${cs.pertanyaan}\n`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(header + body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard restrictions in sandboxed iframes
    }
  };

  const currentFocusCase = caseStudies[focusedIndex] ?? caseStudies[0];

  if (!caseStudies.length) {
    return (
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-sm text-slate-600">
        Soal studi kasus untuk bab ini belum tersedia.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Banner + Classroom Controls */}
      <div className="rounded-xl bg-gradient-to-br from-[#0d2459] via-[#13367d] to-[#0f3c5c] text-white p-4 sm:p-5 border border-slate-800 shadow-md space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words">
                Tahapan Belajar 7 · Tugas 10 Soal Studi Kasus (HOTS)
              </span>
            </div>
            <p className="text-xs sm:text-sm text-sky-100 leading-relaxed break-words">
              Bacalah setiap kasus nyata di bawah ini dengan saksama, lalu tulis analisis dan solusi terbaikmu di buku tugas Pendidikan Pancasila.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {/* Mode Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-950/60 border border-white/15">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'all'
                    ? 'bg-sky-500 text-white'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5 shrink-0" />
                <span>Semua (10)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('focus')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'focus'
                    ? 'bg-sky-500 text-white'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Fokus 1 Soal</span>
              </button>
            </div>

            {/* Teacher Answer Guide Toggle */}
            <button
              type="button"
              onClick={() => setShowAllAnswers((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                showAllAnswers
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950/60 text-sky-100 border-white/20 hover:bg-slate-900'
              }`}
            >
              {showAllAnswers ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Sembunyikan Kunci</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Panduan Guru</span>
                </>
              )}
            </button>

            {/* Copy All 10 Questions */}
            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
              title="Salin seluruh 10 soal studi kasus untuk dibagikan ke siswa"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>Salin 10 Soal</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mode Fokus 1 per 1 (Large Projector Classroom Mode) */}
      {viewMode === 'focus' && currentFocusCase ? (
        <div className="space-y-3">
          {/* Quick Selector 1-10 */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {caseStudies.map((cs, idx) => (
              <button
                key={cs.nomor}
                type="button"
                onClick={() => setFocusedIndex(idx)}
                className={`py-1.5 rounded-lg text-xs font-bold font-mono tabular-nums border transition-colors cursor-pointer ${
                  idx === focusedIndex
                    ? 'bg-sky-700 text-white border-sky-700 shadow-sm'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {cs.nomor}
              </button>
            ))}
          </div>

          <div
            className={`rounded-xl bg-slate-50 border-2 border-sky-200 space-y-4 ${
              isFullscreen ? 'p-5 sm:p-7' : 'p-4 sm:p-5'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-sky-700 text-white text-xs font-bold font-mono">
                  SOAL {currentFocusCase.nomor} / {caseStudies.length}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${
                    CONTEXT_BADGE_STYLES[currentFocusCase.konteks] ??
                    'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Konteks: {currentFocusCase.konteks}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleSingleAnswer(currentFocusCase.nomor)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                {showAllAnswers || revealedIds[currentFocusCase.nomor] ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Tutup Panduan</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Panduan Jawaban</span>
                  </>
                )}
              </button>
            </div>

            <h3
              className={`font-bold text-slate-900 leading-snug break-words ${
                isFullscreen ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
              }`}
            >
              {currentFocusCase.judulKasus}
            </h3>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Uraian Kasus
              </p>
              <p
                className={`text-slate-800 leading-relaxed break-words ${
                  isFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
              >
                {currentFocusCase.skenario}
              </p>
            </div>

            <div className="rounded-xl bg-sky-50 border border-sky-200 p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                Pertanyaan Analisis Siswa
              </p>
              <p
                className={`font-semibold text-slate-950 leading-relaxed break-words ${
                  isFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
              >
                {currentFocusCase.pertanyaan}
              </p>
            </div>

            {(showAllAnswers || revealedIds[currentFocusCase.nomor]) && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Panduan Pembahasan Pak Guru Asari
                </p>
                <p
                  className={`text-emerald-950 leading-relaxed break-words ${
                    isFullscreen ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                  }`}
                >
                  {currentFocusCase.panduanJawaban}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setFocusedIndex((i) => Math.max(0, i - 1))}
                disabled={focusedIndex === 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Soal Sebelumnya</span>
              </button>
              <button
                type="button"
                onClick={() => setFocusedIndex((i) => Math.min(caseStudies.length - 1, i + 1))}
                disabled={focusedIndex === caseStudies.length - 1}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                <span>Soal Berikutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Mode Daftar Semua 10 Soal Studi Kasus (Responsive 1-col / 2-col Fullscreen) */
        <div
          className={
            isFullscreen
              ? 'grid grid-cols-1 xl:grid-cols-2 gap-3.5 sm:gap-4'
              : 'space-y-3'
          }
        >
          {caseStudies.map((cs) => {
            const isAnswerVisible = showAllAnswers || Boolean(revealedIds[cs.nomor]);
            return (
              <div
                key={cs.nomor}
                className={`rounded-xl bg-slate-50/90 border border-slate-200/90 flex flex-col justify-between gap-3 min-w-0 ${
                  isFullscreen ? 'p-4 sm:p-5' : 'p-3.5 sm:p-4'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-700 text-white text-xs font-bold font-mono tabular-nums shrink-0">
                        {cs.nomor}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                          CONTEXT_BADGE_STYLES[cs.konteks] ??
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {cs.konteks}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSingleAnswer(cs.nomor)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap cursor-pointer"
                    >
                      {isAnswerVisible ? (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Tutup Kunci</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Panduan</span>
                        </>
                      )}
                    </button>
                  </div>

                  <h3
                    className={`font-bold text-slate-900 leading-snug break-words ${
                      isFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                    }`}
                  >
                    {cs.judulKasus}
                  </h3>

                  <p
                    className={`text-slate-700 leading-relaxed break-words ${
                      isFullscreen ? 'text-sm sm:text-[15px]' : 'text-xs sm:text-sm'
                    }`}
                  >
                    <span className="font-semibold text-slate-900">Kasus: </span>
                    {cs.skenario}
                  </p>

                  <div className="rounded-lg bg-sky-50 border border-sky-200/80 p-3">
                    <p
                      className={`text-slate-900 font-medium leading-relaxed break-words ${
                        isFullscreen ? 'text-sm sm:text-[15px]' : 'text-xs sm:text-sm'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-bold text-sky-800 mr-1">
                        <FileText className="w-3.5 h-3.5 inline shrink-0" />
                        Tugas:
                      </span>
                      {cs.pertanyaan}
                    </p>
                  </div>

                  {isAnswerVisible && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-0.5">
                        Panduan Pembahasan Guru
                      </p>
                      <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed break-words">
                        {cs.panduanJawaban}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
