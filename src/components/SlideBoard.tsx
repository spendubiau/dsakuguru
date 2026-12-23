import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Maximize2,
  MessageCircleHeart,
  Minimize2,
  Moon,
  NotebookPen,
  Radio,
  Scale,
  Square,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { ChapterData, ChapterSlide } from '../data/curriculum';
import type { ClassRoster } from '../data/classroomData';
import type { FormativeAssessmentRecord } from '../data/teacherGradebook';
import { CaseStudyBoard } from './CaseStudyBoard';
import { ChapterVideoPlayer } from './ChapterVideoPlayer';
import { JoyfulGameArena } from './JoyfulGameArena';
import type { RobotCostumeMode } from './RobotStage3D';
import { ProjectTaskBoard } from './ProjectTaskBoard';
import { SlideQuizPanel } from './SlideQuizPanel';
import { SlideVisualInfographic } from './SlideVisualInfographic';

interface SlideBoardProps {
  chapter: ChapterData;
  slides: ChapterSlide[];
  activeSlideIndex: number;
  highlightedPointIndex: number | null;
  isLive: boolean;
  isTeachingStandby: boolean;
  isFullscreen: boolean;
  playYouTubeSignal: number;
  requestedVideoIndex: number;
  isVideoFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSetVideoFullscreen: (fs: boolean) => void;
  onOpenSummary: () => void;
  onOpenLkpd?: () => void;
  onOpenExitTicket?: () => void;
  onSelectSlide: (index: number) => void;
  onWakeJoe: () => void;
  onEnterStandby: () => void;
  onClose: () => void;
  isOfflineSpeaking?: boolean;
  onToggleOfflineSpeakSlide?: () => void;
  panelSide?: 'left' | 'right' | 'center';
  assistantName?: 'JOE' | 'JORA' | 'JOE & JORA';
  rosters?: ClassRoster[];
  formativeRecords?: FormativeAssessmentRecord[];
  costumeMode?: RobotCostumeMode;
  onSaveFormativeRecords?: (records: FormativeAssessmentRecord[]) => void;
  onOpenGradebook?: (initialTab?: 'formatif' | 'sumatif') => void;
}

export const SlideBoard: React.FC<SlideBoardProps> = ({
  chapter,
  slides,
  activeSlideIndex,
  highlightedPointIndex,
  isLive,
  isTeachingStandby,
  isFullscreen,
  playYouTubeSignal,
  requestedVideoIndex,
  isVideoFullscreen,
  onToggleFullscreen,
  onSetVideoFullscreen,
  onOpenSummary,
  onOpenLkpd,
  onOpenExitTicket,
  onSelectSlide,
  onWakeJoe,
  onEnterStandby,
  onClose,
  isOfflineSpeaking = false,
  onToggleOfflineSpeakSlide,
  panelSide = 'right',
  assistantName = 'JOE',
  rosters = [],
  formativeRecords = [],
  costumeMode = 'adat_buol',
  onSaveFormativeRecords,
  onOpenGradebook,
}) => {
  const slide = slides[activeSlideIndex] ?? slides[0];
  const assistantWakeLabel =
    assistantName === 'JOE & JORA'
      ? 'Halo JOE / Halo JORA'
      : assistantName === 'JORA'
      ? 'Halo JORA'
      : 'Halo JOE';
  const [isQuizOpen, setIsQuizOpen] = useState<boolean>(false);
  const [meaningfulTab, setMeaningfulTab] = useState<'contoh' | 'kasus'>('contoh');
  const [joyfulTab, setJoyfulTab] = useState<'game' | 'panduan'>('game');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const prevNavRef = useRef<{ chapterId: string; index: number }>({
    chapterId: chapter.id,
    index: activeSlideIndex,
  });

  // Compute directional slide vector synchronously (+1 forward / -1 backward)
  let slideDirection: 1 | -1 = 1;
  if (
    prevNavRef.current.chapterId === chapter.id &&
    activeSlideIndex < prevNavRef.current.index
  ) {
    slideDirection = -1;
  }

  useEffect(() => {
    prevNavRef.current = { chapterId: chapter.id, index: activeSlideIndex };
    setIsQuizOpen(false);
    setMeaningfulTab('contoh');
    setJoyfulTab('game');
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [chapter.id, activeSlideIndex]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isQuizOpen]);

  const slideEase: [number, number, number, number] = [0.22, 1, 0.36, 1];
  const slideBodyVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: dir * 42,
      scale: 0.988,
    }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir * -32,
      scale: 0.988,
    }),
  };

  const slideHeaderVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: dir * 24,
    }),
    center: {
      opacity: 1,
      x: 0,
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir * -18,
    }),
  };

  const progressPct = slides.length > 0 ? ((activeSlideIndex + 1) / slides.length) * 100 : 100;

  const handlePrev = () => {
    if (isQuizOpen) {
      setIsQuizOpen(false);
      return;
    }
    if (activeSlideIndex > 0) {
      onSelectSlide(activeSlideIndex - 1);
    }
  };

  const handleNext = () => {
    if (activeSlideIndex < slides.length - 1) {
      setIsQuizOpen(false);
      onSelectSlide(activeSlideIndex + 1);
    } else if (!isQuizOpen) {
      setIsQuizOpen(true);
    }
  };

  return (
    <aside
      aria-label="Slide Materi Presentasi"
      className={`flex flex-col h-full w-full min-h-0 min-w-0 overflow-hidden bg-slate-950 text-slate-100 select-none ${
        isFullscreen
          ? ''
          : `border-t lg:border-t-0 ${
              panelSide === 'center'
                ? 'lg:border lg:rounded-2xl lg:shadow-2xl'
                : panelSide === 'left'
                ? 'lg:border-r'
                : 'lg:border-l'
            } border-slate-800`
      }`}
    >
      {/* Top Bezel Bar */}
      <div className="px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 bg-slate-900 border-b border-slate-800 shrink-0">
        <div
          className={`flex flex-wrap items-start sm:items-center justify-between gap-2.5 ${
            isFullscreen ? 'max-w-6xl mx-auto w-full' : ''
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-sky-400 font-medium">
              <span className="font-mono tabular-nums shrink-0">
                Slide {slide.slideNumber} / {slides.length}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="break-words leading-snug">{slide.shortTitle}</span>
            </div>
            <p className="text-xs text-slate-400 leading-snug break-words mt-0.5">
              Kelas {chapter.grade} SMP · Bab {chapter.chapterNumber}: {chapter.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap shrink-0">
            {onToggleOfflineSpeakSlide && !isLive && (
              <button
                type="button"
                onClick={onToggleOfflineSpeakSlide}
                title={
                  isOfflineSpeaking
                    ? 'Hentikan pembacaan slide suara offline'
                    : 'Bacakan isi slide ini dengan suara robot offline (tanpa internet)'
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                  isOfflineSpeaking
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                {isOfflineSpeaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>Hentikan Suara</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Bacakan Slide</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsQuizOpen((prev) => !prev)}
              title="Buka kuis pilihan ganda interaktif untuk menguji pemahaman siswa"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                isQuizOpen
                  ? 'bg-sky-600 hover:bg-sky-500 text-white ring-1 ring-sky-300/60'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>{isQuizOpen ? 'Kembali ke Slide' : 'Kuis Pemahaman'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSummary}
              title="Buka rangkuman materi agar siswa dapat mencatat di buku"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <NotebookPen className="w-3.5 h-3.5 shrink-0" />
              <span>Rangkuman</span>
            </button>

            {onOpenLkpd && (
              <button
                type="button"
                onClick={onOpenLkpd}
                title="Buka Generator LKPD & Rubrik Kurikulum Merdeka siap cetak untuk bab ini"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>LKPD</span>
              </button>
            )}

            {onOpenExitTicket && (
              <button
                type="button"
                onClick={onOpenExitTicket}
                title="Mulai Mode Refleksi Akhir Kelas (Exit Ticket 1 Menit)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-indigo-400/50 text-indigo-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageCircleHeart className="w-3.5 h-3.5 shrink-0 text-indigo-300" />
                <span>Refleksi</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Keluar dari layar penuh (Esc)' : 'Perbesar slide menjadi layar penuh'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isFullscreen
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Kecilkan</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Slide Materi"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Asisten Slide & JOE Teaching Standby Bar */}
      <div className="px-3 sm:px-4 lg:px-5 py-2 bg-slate-900/75 border-b border-slate-800 shrink-0">
        <div
          className={`flex items-center justify-between gap-2 flex-wrap ${
            isFullscreen ? 'max-w-6xl mx-auto w-full' : ''
          }`}
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 min-w-0 leading-snug">
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">Mode Asisten Slide · Pak Guru Asari Mengajar</span>
          </div>

          {isLive ? (
            isTeachingStandby ? (
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 min-w-0 leading-snug">
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span className="break-words">
                    {assistantName} Standby · Sapa &ldquo;{assistantWakeLabel}&rdquo; untuk memanggil
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onWakeJoe}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Radio className="w-3 h-3 shrink-0" />
                  <span>Panggil {assistantName}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 leading-snug">
                  <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{assistantName} Aktif Menyimak</span>
                </span>
                <button
                  type="button"
                  onClick={onEnterStandby}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Moon className="w-3 h-3 shrink-0" />
                  <span>Mode Standby</span>
                </button>
              </div>
            )
          ) : (
            <span className="text-[11px] text-slate-400 leading-snug break-words">
              {assistantName} standby menampilkan materi — Pak Guru Asari yang menjelaskan
            </span>
          )}
        </div>
      </div>

      {/* Projector-Ready White Presentation Canvas */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2.5 sm:p-4 lg:p-5 bg-slate-950"
      >
        <div
          className={`w-full ${
            isFullscreen ? 'max-w-6xl mx-auto' : ''
          } min-h-full rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden flex flex-col`}
        >
          {/* Slide Header Band with Smooth Fade + Directional Slide & Progress Strip */}
          <div
            className={`relative bg-gradient-to-r from-[#0d2459] to-[#173b8f] text-white overflow-hidden ${
              isFullscreen ? 'px-4 sm:px-6 lg:px-8 py-4 sm:py-5' : 'px-4 sm:px-6 py-3.5 sm:py-4'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] sm:text-xs text-sky-200 font-medium mb-1.5">
              <span className="break-words">
                {isQuizOpen
                  ? 'Pendidikan Pancasila · Kurikulum Merdeka Fase D'
                  : slide.stageTag || 'Pendidikan Pancasila · Kurikulum Merdeka Fase D'}
              </span>
              <span className="font-mono tabular-nums shrink-0">
                {isQuizOpen ? 'Kuis Evaluasi Bab' : `Tahap ${slide.slideNumber} dari ${slides.length}`}
              </span>
            </div>
            <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
              <motion.div
                key={
                  isQuizOpen
                    ? `${chapter.id}-header-quiz`
                    : `${chapter.id}-header-${slide.slideNumber}`
                }
                custom={slideDirection}
                variants={slideHeaderVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: slideEase }}
              >
                <h2
                  className={`font-bold tracking-tight leading-snug break-words ${
                    isFullscreen
                      ? 'text-lg sm:text-2xl lg:text-[28px]'
                      : 'text-base sm:text-lg lg:text-xl'
                  }`}
                >
                  {isQuizOpen
                    ? `Kuis Pemahaman: ${chapter.title}`
                    : slide.heading}
                </h2>
                <p
                  className={`text-sky-100/90 mt-1 leading-relaxed break-words ${
                    isFullscreen ? 'text-xs sm:text-sm lg:text-base' : 'text-xs lg:text-sm'
                  }`}
                >
                  {isQuizOpen
                    ? `Uji pemahaman siswa Kelas ${chapter.grade} SMP melalui soal pilihan ganda interaktif lengkap dengan pembahasan.`
                    : slide.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Smooth Animated Slide Progress Bar */}
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
              <motion.div
                className="h-full bg-gradient-to-r from-sky-300 via-amber-300 to-amber-400"
                initial={false}
                animate={{ width: `${isQuizOpen ? 100 : progressPct}%` }}
                transition={{ duration: 0.38, ease: slideEase }}
              />
            </div>
          </div>

          {/* Animated Slide Visual Infographic + Structured Points, Video Player, or Interactive Quiz */}
          <div
            className={`flex-1 min-w-0 overflow-hidden ${
              isFullscreen ? 'px-4 sm:px-6 lg:px-8 py-4 sm:py-6' : 'px-3.5 sm:px-5 lg:px-6 py-4'
            }`}
          >
            <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
              <motion.div
                key={
                  isQuizOpen
                    ? `${chapter.id}-quiz-panel`
                    : `${chapter.id}-slide-${slide.slideNumber}`
                }
                custom={slideDirection}
                variants={slideBodyVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.34, ease: slideEase }}
                className={isFullscreen ? 'space-y-5' : 'space-y-4'}
              >
                {isQuizOpen ? (
                  <SlideQuizPanel
                    chapter={chapter}
                    isFullscreen={isFullscreen}
                    onBackToSlides={() => setIsQuizOpen(false)}
                  />
                ) : slide.isVideoSlide && slide.videoMeta ? (
                  <ChapterVideoPlayer
                    chapter={chapter}
                    videoMeta={slide.videoMeta}
                    playYouTubeSignal={playYouTubeSignal}
                    requestedVideoIndex={requestedVideoIndex}
                    isVideoFullscreen={isVideoFullscreen}
                    onSetVideoFullscreen={onSetVideoFullscreen}
                  />
                ) : slide.isProjectSlide && slide.projectTasks ? (
                  <ProjectTaskBoard
                    chapter={chapter}
                    projectTasks={slide.projectTasks}
                    highlightedPointIndex={highlightedPointIndex}
                    isFullscreen={isFullscreen}
                  />
                ) : slide.isCaseStudySlide && slide.caseStudies ? (
                  <CaseStudyBoard
                    chapter={chapter}
                    caseStudies={slide.caseStudies}
                    isFullscreen={isFullscreen}
                  />
                ) : slide.isJoyfulSlide && joyfulTab === 'game' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">
                        Tahap Menggembirakan (Joyful): 10 Lomba Formatif 3D JOE &amp; JORA (Tarik Tambang, Panjat Pinang, Makan Kerupuk, Balap Karung, Gebuk Bantal, Dayung Perahu, Egrang, Kelereng Sendok, Paku Botol, Bakiak)
                      </p>
                      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setJoyfulTab('game')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white shadow-sm cursor-pointer"
                        >
                          Permainan Formatif 3D (10 Game)
                        </button>
                        <button
                          type="button"
                          onClick={() => setJoyfulTab('panduan')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Panduan Diskusi &amp; Praktik
                        </button>
                      </div>
                    </div>
                    <JoyfulGameArena
                      chapter={chapter}
                      isFullscreen={isFullscreen}
                      rosters={rosters}
                      formativeRecords={formativeRecords}
                      costumeMode={costumeMode}
                      onSaveFormativeRecords={onSaveFormativeRecords}
                      onOpenGradebook={onOpenGradebook}
                    />
                  </div>
                ) : slide.isMeaningfulSlide && slide.caseStudies && slide.caseStudies.length > 0 && meaningfulTab === 'kasus' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">
                        Tahap Bermakna (Meaningful): Pilih contoh nyata harian atau 10 studi kasus kontekstual
                      </p>
                      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setMeaningfulTab('contoh')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Contoh Nyata ({slide.points.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setMeaningfulTab('kasus')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white shadow-sm cursor-pointer"
                        >
                          Studi Kasus ({slide.caseStudies.length} Soal)
                        </button>
                      </div>
                    </div>
                    <CaseStudyBoard
                      chapter={chapter}
                      caseStudies={slide.caseStudies}
                      isFullscreen={isFullscreen}
                    />
                  </div>
                ) : (
                  <>
                    {slide.isJoyfulSlide && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                        <p className="text-xs sm:text-sm font-semibold text-slate-700">
                          Tahap Menggembirakan (Joyful): Panduan aktivitas interaktif, diskusi &amp; praktik kelas
                        </p>
                        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setJoyfulTab('game')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          >
                            Permainan Formatif 3D (10 Game)
                          </button>
                          <button
                            type="button"
                            onClick={() => setJoyfulTab('panduan')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white shadow-sm cursor-pointer"
                          >
                            Panduan Diskusi &amp; Praktik
                          </button>
                        </div>
                      </div>
                    )}

                    {slide.isMeaningfulSlide && slide.caseStudies && slide.caseStudies.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                        <p className="text-xs sm:text-sm font-semibold text-slate-700">
                          Tahap Bermakna (Meaningful): Pilih contoh nyata harian atau 10 studi kasus kontekstual
                        </p>
                        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setMeaningfulTab('contoh')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white shadow-sm cursor-pointer"
                          >
                            Contoh Nyata ({slide.points.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setMeaningfulTab('kasus')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          >
                            Studi Kasus ({slide.caseStudies.length} Soal)
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Animated Infographic & Educational Illustration Visual */}
                    <SlideVisualInfographic
                      chapter={chapter}
                      slide={slide}
                      highlightedPointIndex={highlightedPointIndex}
                      isFullscreen={isFullscreen}
                    />

                    {/* Structured Points with Staggered Entrance & Real-Time Voice Sync Highlight */}
                    <div
                      className={
                        isFullscreen && slide.points.length >= 2
                          ? 'grid grid-cols-1 xl:grid-cols-2 gap-3.5 sm:gap-4'
                          : 'space-y-3'
                      }
                    >
                      {slide.points.map((point, idx) => {
                        const isHighlighted = highlightedPointIndex === point.index;
                        const isOddLastInFullscreen =
                          isFullscreen &&
                          slide.points.length % 2 === 1 &&
                          idx === slide.points.length - 1;
                        return (
                          <motion.div
                            key={point.index}
                            initial={{ opacity: 0, x: slideDirection * 18, y: 8 }}
                            animate={{ opacity: 1, x: 0, y: 0 }}
                            transition={{
                              delay: 0.08 + idx * 0.065,
                              duration: 0.34,
                              ease: slideEase,
                            }}
                            className={`rounded-xl transition-all duration-200 border min-w-0 flex flex-col justify-between gap-2.5 ${
                              isFullscreen ? 'p-4 sm:p-5' : 'p-3.5 sm:p-4'
                            } ${isOddLastInFullscreen ? 'xl:col-span-2' : ''} ${
                              isHighlighted
                                ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/30 shadow-sm'
                                : 'bg-slate-50/75 border-slate-200/90'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span
                                    className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold font-mono tabular-nums shrink-0 ${
                                      isHighlighted
                                        ? 'bg-sky-600 text-white'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {point.index}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-500 leading-snug break-words">
                                    {point.label}
                                  </span>
                                </div>

                                {isHighlighted && (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                                    Sedang dibahas
                                  </span>
                                )}
                              </div>

                              <h3
                                className={`font-bold leading-snug break-words mb-1.5 ${
                                  isFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                                } ${isHighlighted ? 'text-slate-950' : 'text-slate-800'}`}
                              >
                                {point.title}
                              </h3>
                              <p
                                className={`text-slate-700 leading-relaxed break-words ${
                                  isFullscreen
                                    ? 'text-sm sm:text-base lg:text-[17px]'
                                    : 'text-xs sm:text-sm lg:text-[15px]'
                                }`}
                              >
                                {point.content}
                              </p>

                              {point.detailPoints && point.detailPoints.length > 0 && (
                                <ul className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-1.5">
                                  {point.detailPoints.map((dp, dpIdx) => (
                                    <li
                                      key={dpIdx}
                                      className={`flex items-start gap-2 text-slate-700 leading-snug break-words ${
                                        isFullscreen ? 'text-xs sm:text-sm lg:text-[15px]' : 'text-xs sm:text-sm'
                                      }`}
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                                      <span className="min-w-0 flex-1">{dp}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {point.legalOrValueBasis && (
                              <div className="pt-2 border-t border-slate-200/70 flex items-start gap-1.5 text-[11px] sm:text-xs font-semibold text-sky-900">
                                <Scale className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <span className="break-words leading-snug">
                                  Landasan: {point.legalOrValueBasis}
                                </span>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Natural Post-Explanation Quiz Callout on the final slide (works for any slide type) */}
                {!isQuizOpen && activeSlideIndex === slides.length - 1 && (
                  <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                        Uji Pemahaman Setelah Materi
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
                        Selesai menjelaskan Bab {chapter.chapterNumber}? Ajak siswa menjawab kuis pilihan ganda interaktif bersama di layar.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsQuizOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shrink-0 transition-colors cursor-pointer shadow-sm"
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>Mulai Kuis Pemahaman</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slide Footer Strip */}
          <div
            className={`bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500 ${
              isFullscreen ? 'px-4 sm:px-6 lg:px-8 py-3' : 'px-4 sm:px-6 py-2.5 sm:py-3'
            }`}
          >
            <span className="break-words">Pak Guru Asari · SMPN 2 BIAU</span>
            <span className="break-words">Elemen {chapter.element}</span>
          </div>
        </div>
      </div>

      {/* Bottom Projector Navigation & Voice Sync Controls */}
      <div className="px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 bg-slate-900 border-t border-slate-800 shrink-0">
        <div className={`space-y-2.5 ${isFullscreen ? 'max-w-6xl mx-auto w-full' : ''}`}>
          {/* Direct 6-Stage Kurikulum Merdeka Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {slides.map((s, idx) => {
              const active = !isQuizOpen && idx === activeSlideIndex;
              return (
                <button
                  key={s.slideNumber}
                  type="button"
                  onClick={() => {
                    setIsQuizOpen(false);
                    onSelectSlide(idx);
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium leading-tight transition-colors text-left sm:text-center break-words whitespace-normal cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                  title={`Slide ${s.slideNumber}: ${s.shortTitle}`}
                >
                  <span className="font-mono tabular-nums mr-1 font-bold">{s.slideNumber}.</span>
                  <span>{s.shortTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Prev / Slide Info / Next Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={!isQuizOpen && activeSlideIndex === 0}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>{isQuizOpen ? 'Ke Slide Terakhir' : 'Sebelumnya'}</span>
            </button>

            <div className="flex-1 min-w-0 text-center text-xs text-slate-300 leading-snug break-words px-1">
              {isQuizOpen ? (
                <>
                  <span className="font-mono text-indigo-300 font-semibold">Kuis Interaktif</span>
                  <span className="mx-1.5 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-slate-200">Bab {chapter.chapterNumber}</span>
                </>
              ) : (
                <>
                  <span className="font-mono tabular-nums text-sky-400 font-semibold">
                    Slide {slide.slideNumber} / {slides.length}
                  </span>
                  <span className="mx-1.5 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-slate-200">{slide.shortTitle}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={isQuizOpen}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                !isQuizOpen && activeSlideIndex === slides.length - 1
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white font-semibold'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <span>
                {!isQuizOpen && activeSlideIndex === slides.length - 1
                  ? 'Kuis Pemahaman'
                  : 'Berikutnya'}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
