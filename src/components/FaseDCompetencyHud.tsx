import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CURRICULUM_CHAPTERS,
  type ChapterData,
  type CurriculumElement,
  type GradeLevel,
} from '../data/curriculum';

export interface FaseDCompetencyHudProps {
  activeChapter: ChapterData;
  completedChapterIds: string[];
  onToggleChapterCompleted: (chapterId: string) => void;
  onSelectChapter: (chapter: ChapterData) => void;
  onResetProgress: () => void;
  /** Shifts cleanly below temporary top banners (standby / ice-breaking) to prevent overlap */
  offsetTop?: boolean;
  /** Adaptive horizontal placement: right when JOE is solo (left), left when JORA is solo (right), center when both appear */
  position?: 'left' | 'right' | 'center';
  /** Imperative command from JOE/JORA voice tool to show (and optionally expand) the progress HUD */
  showCommand?: { nonce: number; expanded?: boolean } | null;
  /** Imperative command from JOE/JORA voice tool to hide the progress HUD */
  hideCommandNonce?: number;
}

interface ElementMeta {
  element: CurriculumElement;
  shortLabel: string;
  cpSummary: string;
  barClass: string;
  textClass: string;
  borderClass: string;
  bgActiveClass: string;
}

const FASE_D_ELEMENTS: ElementMeta[] = [
  {
    element: 'Pancasila',
    shortLabel: 'Pancasila',
    cpSummary: 'Memahami sejarah, kedudukan, fungsi, dan pengamalan nilai-nilai Pancasila dalam kehidupan.',
    barClass: 'bg-amber-400',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
    bgActiveClass: 'bg-amber-500/15',
  },
  {
    element: 'UUD NRI Tahun 1945',
    shortLabel: 'UUD 1945',
    cpSummary: 'Memahami norma, konstitusi, tata urutan peraturan, serta hak dan kewajiban warga negara.',
    barClass: 'bg-sky-400',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/50',
    bgActiveClass: 'bg-sky-500/15',
  },
  {
    element: 'Bhinneka Tunggal Ika',
    shortLabel: 'Bhinneka',
    cpSummary: 'Menghargai keberagaman suku, agama, ras, antargolongan, serta tradisi dan budaya Nusantara.',
    barClass: 'bg-emerald-400',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/50',
    bgActiveClass: 'bg-emerald-500/15',
  },
  {
    element: 'NKRI',
    shortLabel: 'NKRI',
    cpSummary: 'Menjaga keutuhan wilayah NKRI, wawasan Nusantara, semangat kebangkitan nasional, dan bela negara.',
    barClass: 'bg-rose-400',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-400/50',
    bgActiveClass: 'bg-rose-500/15',
  },
];

export const FaseDCompetencyHud: React.FC<FaseDCompetencyHudProps> = ({
  activeChapter,
  completedChapterIds,
  onToggleChapterCompleted,
  onSelectChapter,
  onResetProgress,
  offsetTop = false,
  position = 'right',
  showCommand = null,
  hideCommandNonce = 0,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [isMounted, setIsMounted] = useState<boolean>(true);
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [elementFilter, setElementFilter] = useState<'all' | CurriculumElement>('all');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastShowNonceRef = useRef<number>(0);
  const lastHideNonceRef = useRef<number>(0);

  // Respond when JOE or JORA is instructed to display the Fase D competency progress on screen
  useEffect(() => {
    if (!showCommand || showCommand.nonce === lastShowNonceRef.current) return;
    lastShowNonceRef.current = showCommand.nonce;
    setIsMounted(true);
    setConfirmReset(false);
    // Ensure mount paints before fading in smoothly
    const rafId = window.requestAnimationFrame(() => {
      setIsVisible(true);
      if (typeof showCommand.expanded === 'boolean') {
        setIsExpanded(showCommand.expanded);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [showCommand]);

  // Respond when JOE or JORA is instructed to hide the Fase D competency progress
  useEffect(() => {
    if (!hideCommandNonce || hideCommandNonce === lastHideNonceRef.current) return;
    lastHideNonceRef.current = hideCommandNonce;
    setIsExpanded(false);
    setConfirmReset(false);
    setIsVisible(false);
  }, [hideCommandNonce]);

  // Auto-hide indicator 10 seconds after app opens or after detail panel is closed
  useEffect(() => {
    if (!isVisible || isExpanded) return;
    const hideTimer = window.setTimeout(() => {
      setIsVisible(false);
    }, 10000);
    return () => window.clearTimeout(hideTimer);
  }, [isVisible, isExpanded, showCommand?.nonce]);

  // Unmount cleanly after fade-out transition completes
  useEffect(() => {
    if (isVisible) return;
    const unmountTimer = window.setTimeout(() => {
      setIsMounted(false);
    }, 380);
    return () => window.clearTimeout(unmountTimer);
  }, [isVisible]);

  // Close popover when clicking outside the HUD container
  useEffect(() => {
    if (!isExpanded) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
        setConfirmReset(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isExpanded]);

  const completedSet = useMemo(() => new Set(completedChapterIds), [completedChapterIds]);

  const totalChapters = CURRICULUM_CHAPTERS.length;
  const completedCount = useMemo(
    () => CURRICULUM_CHAPTERS.filter((c) => completedSet.has(c.id)).length,
    [completedSet]
  );
  const overallPercent = totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

  const elementStats = useMemo(() => {
    return FASE_D_ELEMENTS.map((meta) => {
      const chapters = CURRICULUM_CHAPTERS.filter((c) => c.element === meta.element);
      const done = chapters.filter((c) => completedSet.has(c.id)).length;
      const total = chapters.length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      return { meta, done, total, percent };
    });
  }, [completedSet]);

  const filteredChapters = useMemo(() => {
    return CURRICULUM_CHAPTERS.filter((c) => {
      if (gradeFilter !== 'all' && c.grade !== gradeFilter) return false;
      if (elementFilter !== 'all' && c.element !== elementFilter) return false;
      return true;
    });
  }, [gradeFilter, elementFilter]);

  const activeElementMeta = useMemo(
    () => FASE_D_ELEMENTS.find((e) => e.element === activeChapter.element) ?? FASE_D_ELEMENTS[0],
    [activeChapter.element]
  );

  if (!isMounted) return null;

  const horizontalPositionClass =
    position === 'center'
      ? 'left-1/2 -translate-x-1/2 items-center'
      : position === 'right'
      ? 'right-3 sm:right-4 items-end'
      : 'left-3 sm:left-4 items-start';

  return (
    <div
      ref={containerRef}
      className={`absolute z-30 flex flex-col transition-all duration-300 ease-out ${horizontalPositionClass} ${
        offsetTop ? 'top-14 sm:top-15' : 'top-3'
      } ${
        isVisible
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 -translate-y-2 pointer-events-none'
      }`}
    >
      {/* Compact Top-Corner Progress Bar Trigger (non-obstructive, no backdrop-blur over WebGL) */}
      <button
        type="button"
        onClick={() => {
          setIsExpanded((v) => !v);
          setConfirmReset(false);
        }}
        aria-expanded={isExpanded}
        aria-label="Progress Pencapaian Kompetensi Kurikulum Merdeka Fase D"
        className="group w-[236px] sm:w-[264px] rounded-xl bg-slate-950/92 hover:bg-slate-900/95 border border-slate-700/80 hover:border-sky-400/55 px-3 py-2 text-left shadow-xl transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200 truncate">
              Kurikulum Merdeka · Fase D
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-xs font-extrabold tabular-nums text-white">
              {overallPercent}%
            </span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
            )}
          </div>
        </div>

        {/* 4-Element Segmented Competency Bar */}
        <div className="grid grid-cols-4 gap-1.5 mb-1.5">
          {elementStats.map(({ meta, percent }) => (
            <div key={meta.element} className="space-y-0.5">
              <div className="h-1.5 w-full rounded-sm bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-sm transition-[width] duration-300 ${meta.barClass}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[9px] leading-none">
                <span className="text-slate-400 truncate">{meta.shortLabel}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Compact Active Chapter & Count Footer */}
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
          <span className="truncate">
            <span className={`font-semibold ${activeElementMeta.textClass}`}>
              Kls {activeChapter.grade}·B{activeChapter.chapterNumber}
            </span>
            <span className="text-slate-400"> · {activeChapter.element}</span>
          </span>
          <span className="font-semibold tabular-nums text-slate-200 shrink-0">
            {completedCount}/{totalChapters} Bab
          </span>
        </div>
      </button>

      {/* Expanded Fase D Competency Inspector Popover */}
      {isExpanded && (
        <div
          role="dialog"
          aria-label="Detail Pencapaian Kompetensi Kurikulum Merdeka Fase D"
          className="mt-2 w-[min(92vw,376px)] max-h-[72vh] flex flex-col rounded-2xl bg-slate-950/96 border border-slate-700/85 shadow-2xl text-slate-100 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 px-3.5 py-3 border-b border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-xs font-extrabold tracking-wide text-white">
                  Capaian Kompetensi Fase D (SMP Kls 7–9)
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Pendidikan Pancasila · Kurikulum Merdeka
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                setConfirmReset(false);
              }}
              aria-label="Tutup panel progress kompetensi"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Overall Progress Summary */}
          <div className="px-3.5 py-2.5 bg-slate-900/75 border-b border-slate-800/90">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-300">
                Total Ketuntasan Fase D
              </span>
              <span className="text-xs font-extrabold tabular-nums text-white">
                {completedCount} dari {totalChapters} Bab ({overallPercent}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-md bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-md bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 transition-[width] duration-300"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>

          {/* 4 Official Kurikulum Merdeka Fase D Elements */}
          <div className="px-3.5 py-2.5 grid grid-cols-2 gap-2 border-b border-slate-800/90">
            {elementStats.map(({ meta, done, total, percent }) => {
              const isSelected = elementFilter === meta.element;
              return (
                <button
                  key={meta.element}
                  type="button"
                  onClick={() =>
                    setElementFilter((curr) => (curr === meta.element ? 'all' : meta.element))
                  }
                  title={meta.cpSummary}
                  className={`rounded-xl p-2 text-left border transition-colors cursor-pointer ${
                    isSelected
                      ? `${meta.bgActiveClass} ${meta.borderClass}`
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className={`text-[11px] font-bold truncate ${meta.textClass}`}>
                      {meta.shortLabel}
                    </span>
                    <span className="text-[10px] font-bold tabular-nums text-slate-200 shrink-0">
                      {done}/{total}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-sm bg-slate-800 overflow-hidden mb-1">
                    <div
                      className={`h-full rounded-sm transition-[width] duration-300 ${meta.barClass}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="text-[10px] tabular-nums text-slate-400">{percent}% tercapai</div>
                </button>
              );
            })}
          </div>

          {/* Grade Filter Bar */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/90 bg-slate-950">
            <div className="flex items-center gap-1">
              {(['all', 7, 8, 9] as const).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    gradeFilter === g
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {g === 'all' ? 'Semua' : `Kls ${g}`}
                </button>
              ))}
            </div>
            {elementFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setElementFilter('all')}
                className="text-[10px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                Tampilkan 4 Elemen
              </button>
            )}
          </div>

          {/* Chapter Checklist */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-800/75 px-2 py-1">
            {filteredChapters.map((chap) => {
              const isDone = completedSet.has(chap.id);
              const isActive = chap.id === activeChapter.id;
              const elemMeta =
                FASE_D_ELEMENTS.find((e) => e.element === chap.element) ?? FASE_D_ELEMENTS[0];

              return (
                <div
                  key={chap.id}
                  className={`flex items-start gap-2 px-2 py-2 rounded-lg transition-colors ${
                    isActive ? 'bg-sky-950/55' : 'hover:bg-slate-900/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleChapterCompleted(chap.id)}
                    aria-label={
                      isDone
                        ? `Batalkan tuntas ${chap.title}`
                        : `Tandai tuntas ${chap.title}`
                    }
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-300 cursor-pointer"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                      <span className="font-bold tabular-nums text-slate-300">
                        Kls {chap.grade} · Bab {chap.chapterNumber}
                      </span>
                      <span className={`font-semibold ${elemMeta.textClass}`}>
                        {elemMeta.shortLabel}
                      </span>
                      {isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold text-[9px]">
                          Aktif
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs leading-snug mt-0.5 ${
                        isDone ? 'text-slate-200 font-medium' : 'text-slate-300'
                      }`}
                    >
                      {chap.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectChapter(chap);
                      setIsExpanded(false);
                    }}
                    title="Buka materi bab ini"
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white text-[10px] font-semibold transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Buka</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-t border-slate-800 bg-slate-900/75 text-[10px] text-slate-400">
            <span>Tercatat otomatis saat slide bab dibuka</span>
            {confirmReset ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                disabled={completedCount === 0}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed font-semibold cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
