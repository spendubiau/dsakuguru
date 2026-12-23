import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { ChapterData } from '../data/curriculum';
import { getChapterQuizQuestions } from '../data/chapterQuizzes';

interface SlideQuizPanelProps {
  chapter: ChapterData;
  isFullscreen: boolean;
  onBackToSlides: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const QUIZ_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 26,
  mass: 0.85,
};

const quizQuestionVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 52,
    scale: 0.97,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -44,
    scale: 0.97,
  }),
};

export const SlideQuizPanel: React.FC<SlideQuizPanelProps> = ({
  chapter,
  isFullscreen,
  onBackToSlides,
}) => {
  const questions = useMemo(() => getChapterQuizQuestions(chapter), [chapter]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState<boolean>(false);

  // Track directional transition (+1 forward / -1 backward)
  const prevIdxRef = useRef<number>(0);
  const direction: 1 | -1 = currentIdx < prevIdxRef.current ? -1 : 1;

  useEffect(() => {
    prevIdxRef.current = currentIdx;
  }, [currentIdx]);

  // Reset quiz whenever the active chapter changes
  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setShowResult(false);
    prevIdxRef.current = 0;
  }, [chapter.id]);

  const currentQuestion = questions[currentIdx] ?? questions[0];
  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);
  const scorePercent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;
  const isCurrentCorrect =
    hasAnsweredCurrent && currentQuestion && selectedOption === currentQuestion.correctIndex;

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || answers[currentQuestion.id] !== undefined) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIdx,
    }));
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setShowResult(false);
    prevIdxRef.current = 0;
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((idx) => idx + 1);
    } else {
      setShowResult(true);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx((idx) => idx - 1);
    }
  };

  const predicate =
    scorePercent >= 85
      ? {
          label: 'Sangat Memahami Materi',
          tone: 'bg-emerald-50 border-emerald-300 text-emerald-800',
          accent: 'text-emerald-600',
        }
      : scorePercent >= 60
      ? {
          label: 'Pemahaman Baik',
          tone: 'bg-sky-50 border-sky-300 text-sky-800',
          accent: 'text-sky-600',
        }
      : {
          label: 'Perlu Penguatan Konsep',
          tone: 'bg-amber-50 border-amber-300 text-amber-800',
          accent: 'text-amber-600',
        };

  return (
    <div className="space-y-4">
      {/* Top Quiz Status & Question Stepper Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0d2459] text-white text-xs font-bold">
            <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
            <span>Kuis Pilihan Ganda</span>
          </span>
          {!showResult && currentQuestion && (
            <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold">
              {currentQuestion.competencyTag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Numbered Quick-Jump Pills */}
          <div className="flex items-center gap-1">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const isActive = !showResult && idx === currentIdx;
              const pillStyle = isActive
                ? 'bg-[#173b8f] text-white border-[#173b8f] ring-2 ring-sky-300'
                : ans === undefined
                ? 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                : ans === q.correctIndex
                ? 'bg-emerald-100 text-emerald-800 border-emerald-400'
                : 'bg-rose-100 text-rose-800 border-rose-400';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setShowResult(false);
                    setCurrentIdx(idx);
                  }}
                  title={`Soal ${idx + 1}`}
                  className={`w-7 h-7 rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${pillStyle}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 tabular-nums">
            Benar: {correctCount}/{questions.length}
          </span>
        </div>
      </div>

      {/* Main Animated Quiz Body */}
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        {showResult ? (
          /* ===================== QUIZ SUMMARY SCORECARD ===================== */
          <motion.div
            key="quiz-result"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={QUIZ_SPRING}
            className="space-y-4"
          >
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Hasil Evaluasi Pemahaman Kelas</span>
                </div>
                <h3
                  className={`font-black text-slate-900 tracking-tight ${
                    isFullscreen ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                  }`}
                >
                  Bab {chapter.chapterNumber}: {chapter.title}
                </h3>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-lg border text-xs font-bold ${predicate.tone}`}
                >
                  {predicate.label}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="rounded-2xl bg-white border border-slate-200 px-5 py-3 text-center shadow-sm">
                  <div
                    className={`text-3xl sm:text-4xl font-black tabular-nums leading-none ${predicate.accent}`}
                  >
                    {scorePercent}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                    Skor Akhir
                  </div>
                </div>
                <div className="space-y-1 text-xs font-semibold tabular-nums">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{correctCount} Benar</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-rose-700">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>{questions.length - correctCount} Belum Tepat</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Concise Review of All Questions */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ringkasan Pembahasan Soal
              </div>
              {questions.map((q, idx) => {
                const chosen = answers[q.id];
                const isRight = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3.5 ${
                      isRight
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 w-6 h-6 rounded-md text-xs font-bold tabular-nums flex items-center justify-center shrink-0 ${
                          isRight
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {q.question}
                        </p>
                        <p className="text-xs font-semibold text-emerald-800">
                          Kunci ({OPTION_LETTERS[q.correctIndex]}): {q.options[q.correctIndex]}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">{q.explanation}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Result Footer Actions */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={onBackToSlides}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Slide Materi</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#173b8f] hover:bg-[#0d2459] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ulangi Kuis</span>
              </button>
            </div>
          </motion.div>
        ) : currentQuestion ? (
          /* ===================== ACTIVE MULTIPLE-CHOICE QUESTION ===================== */
          <motion.div
            key={currentQuestion.id}
            custom={direction}
            variants={quizQuestionVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={QUIZ_SPRING}
            className="space-y-4"
          >
            {/* Question Prompt Card */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1.5 tabular-nums">
                Pertanyaan {currentIdx + 1} dari {questions.length}
              </div>
              <h3
                className={`font-bold text-slate-900 leading-snug break-words ${
                  isFullscreen ? 'text-lg sm:text-xl lg:text-2xl' : 'text-base sm:text-lg'
                }`}
              >
                {currentQuestion.question}
              </h3>
            </div>

            {/* 4 Interactive Multiple-Choice Options */}
            <div
              className={
                isFullscreen
                  ? 'grid grid-cols-1 lg:grid-cols-2 gap-3'
                  : 'space-y-2.5'
              }
            >
              {currentQuestion.options.map((optText, optIdx) => {
                const isSelected = selectedOption === optIdx;
                const isCorrectOption = optIdx === currentQuestion.correctIndex;

                let cardStyle =
                  'bg-white hover:bg-sky-50/70 border-slate-200 hover:border-sky-400 text-slate-800';
                let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-300';

                if (hasAnsweredCurrent) {
                  if (isCorrectOption) {
                    cardStyle =
                      'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/25 text-emerald-950';
                    badgeStyle = 'bg-emerald-600 text-white border-emerald-600';
                  } else if (isSelected && !isCorrectOption) {
                    cardStyle =
                      'bg-rose-50 border-rose-500 ring-2 ring-rose-500/20 text-rose-950';
                    badgeStyle = 'bg-rose-600 text-white border-rose-600';
                  } else {
                    cardStyle = 'bg-slate-50/70 border-slate-200 text-slate-500 opacity-75';
                    badgeStyle = 'bg-slate-200 text-slate-500 border-slate-300';
                  }
                }

                return (
                  <motion.button
                    key={optIdx}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    whileHover={hasAnsweredCurrent ? undefined : { y: -1, scale: 1.005 }}
                    whileTap={hasAnsweredCurrent ? undefined : { scale: 0.985 }}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left rounded-xl border-2 px-3.5 sm:px-4 py-3 sm:py-3.5 transition-colors flex items-start gap-3 ${
                      hasAnsweredCurrent ? 'cursor-default' : 'cursor-pointer'
                    } ${cardStyle}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg border text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span
                      className={`flex-1 min-w-0 font-semibold leading-snug break-words ${
                        isFullscreen ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                      }`}
                    >
                      {optText}
                    </span>
                    {hasAnsweredCurrent && isCorrectOption && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {hasAnsweredCurrent && isSelected && !isCorrectOption && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Instant Spring-Animated Pedagogical Explanation after Answering */}
            <AnimatePresence>
              {hasAnsweredCurrent && (
                <motion.div
                  key={`exp-${currentQuestion.id}`}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={QUIZ_SPRING}
                  className={`rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 ${
                    isCurrentCorrect
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <Lightbulb
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      isCurrentCorrect ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold">
                      {isCurrentCorrect
                        ? 'Tepat sekali! Pemahaman siswa sudah benar.'
                        : `Belum tepat — jawaban yang benar adalah ${OPTION_LETTERS[currentQuestion.correctIndex]}.`}
                    </div>
                    <p
                      className={`leading-relaxed text-slate-700 ${
                        isFullscreen ? 'text-xs sm:text-sm lg:text-base' : 'text-xs sm:text-sm'
                      }`}
                    >
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quiz Navigation Controls */}
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Soal Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSlides}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Slide</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {answeredCount === questions.length && currentIdx < questions.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setShowResult(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    <span>Lihat Hasil</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173b8f] hover:bg-[#0d2459] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>
                    {currentIdx === questions.length - 1
                      ? 'Selesai & Lihat Skor'
                      : 'Soal Berikutnya'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
