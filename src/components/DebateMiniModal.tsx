import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  MessageSquare,
  Play,
  RotateCcw,
  Scale,
  Square,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { DEBATE_MINI_CASES, type DebateMiniCase } from '../data/debateCases';

interface DebateMiniModalProps {
  isOpen: boolean;
  initialGrade: 7 | 8 | 9;
  initialCaseId?: string | null;
  isRobotSpeaking?: boolean;
  onSpeakDebateTurn: (speaker: 'joe' | 'jora', text: string) => void;
  onStopSpeaking: () => void;
  onDebateStarted?: (topicTitle: string) => void;
  onClose: () => void;
}

export const DebateMiniModal: React.FC<DebateMiniModalProps> = ({
  isOpen,
  initialGrade,
  initialCaseId,
  isRobotSpeaking = false,
  onSpeakDebateTurn,
  onStopSpeaking,
  onDebateStarted,
  onClose,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<7 | 8 | 9>(initialGrade);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    initialCaseId ||
      DEBATE_MINI_CASES.find((c) => c.grade === initialGrade)?.id ||
      DEBATE_MINI_CASES[0].id
  );
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customDilemma, setCustomDilemma] = useState<string>('');
  const [activeCustomCase, setActiveCustomCase] = useState<DebateMiniCase | null>(null);
  const [showCustomForm, setShowCustomForm] = useState<boolean>(false);

  const [visibleLines, setVisibleLines] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [showResolution, setShowResolution] = useState<boolean>(false);

  // Class voting tally ("Suara Kelas")
  const [votesJoe, setVotesJoe] = useState<number>(0);
  const [votesJora, setVotesJora] = useState<number>(0);
  const [votesMiddle, setVotesMiddle] = useState<number>(0);

  const playSessionRef = useRef<number>(0);
  const isRobotSpeakingRef = useRef<boolean>(isRobotSpeaking);

  useEffect(() => {
    isRobotSpeakingRef.current = isRobotSpeaking;
  }, [isRobotSpeaking]);

  useEffect(() => {
    if (!isOpen) {
      playSessionRef.current += 1;
      setIsAutoPlaying(false);
      return;
    }
    if (initialCaseId) {
      const found = DEBATE_MINI_CASES.find((c) => c.id === initialCaseId);
      if (found) {
        playSessionRef.current += 1;
        setIsAutoPlaying(false);
        setVisibleLines(0);
        setShowResolution(false);
        setActiveCustomCase(null);
        setSelectedGrade(found.grade);
        setSelectedCaseId(found.id);
      }
    }
  }, [isOpen, initialCaseId]);

  useEffect(() => {
    return () => {
      playSessionRef.current += 1;
    };
  }, []);

  const gradeCases = useMemo(
    () => DEBATE_MINI_CASES.filter((c) => c.grade === selectedGrade),
    [selectedGrade]
  );

  const currentCase: DebateMiniCase = useMemo(() => {
    if (activeCustomCase) return activeCustomCase;
    return (
      DEBATE_MINI_CASES.find((c) => c.id === selectedCaseId) ??
      gradeCases[0] ??
      DEBATE_MINI_CASES[0]
    );
  }, [activeCustomCase, selectedCaseId, gradeCases]);

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const waitForRobotTurnToFinish = async (textLength: number, sessionId: number) => {
    await sleep(650);
    if (playSessionRef.current !== sessionId) return;

    const startDeadline = Date.now() + 6200;
    let sawSpeaking = false;
    while (Date.now() < startDeadline) {
      if (playSessionRef.current !== sessionId) return;
      if (isRobotSpeakingRef.current) {
        sawSpeaking = true;
        break;
      }
      await sleep(120);
    }

    if (sawSpeaking) {
      const finishDeadline = Date.now() + Math.max(12000, Math.min(26000, textLength * 115 + 5500));
      let silentStreakMs = 0;
      while (Date.now() < finishDeadline) {
        if (playSessionRef.current !== sessionId) return;
        if (isRobotSpeakingRef.current) {
          silentStreakMs = 0;
        } else {
          silentStreakMs += 150;
          if (silentStreakMs >= 950) break;
        }
        await sleep(150);
      }
    } else {
      const fallbackPause = Math.max(2400, Math.min(6000, textLength * 45));
      const endAt = Date.now() + fallbackPause;
      while (Date.now() < endAt) {
        if (playSessionRef.current !== sessionId) return;
        await sleep(150);
      }
    }

    await sleep(450);
  };

  const resetStageForCase = (topicTitle: string) => {
    playSessionRef.current += 1;
    setIsAutoPlaying(false);
    setVisibleLines(0);
    setShowResolution(false);
    setVotesJoe(0);
    setVotesJora(0);
    setVotesMiddle(0);
    onStopSpeaking();
    onDebateStarted?.(topicTitle);
  };

  if (!isOpen) return null;

  const handlePlayNextLine = () => {
    playSessionRef.current += 1;
    setIsAutoPlaying(false);
    if (visibleLines >= currentCase.dialogue.length) {
      setVisibleLines(0);
      return;
    }
    const line = currentCase.dialogue[visibleLines];
    if (line) {
      onSpeakDebateTurn(line.speaker, line.text);
      setVisibleLines((prev) => prev + 1);
      onDebateStarted?.(currentCase.title);
    }
  };

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      playSessionRef.current += 1;
      setIsAutoPlaying(false);
      onStopSpeaking();
      return;
    }

    const dialogueLines = currentCase.dialogue;
    const startIdx = visibleLines >= dialogueLines.length ? 0 : visibleLines;
    if (startIdx === 0) {
      setVisibleLines(0);
    }

    const sessionId = playSessionRef.current + 1;
    playSessionRef.current = sessionId;
    setIsAutoPlaying(true);
    onDebateStarted?.(currentCase.title);

    void (async () => {
      for (let i = startIdx; i < dialogueLines.length; i += 1) {
        if (playSessionRef.current !== sessionId) return;
        const line = dialogueLines[i];
        setVisibleLines(i + 1);
        onSpeakDebateTurn(line.speaker, line.text);
        await waitForRobotTurnToFinish(line.text.length, sessionId);
      }
      if (playSessionRef.current === sessionId) {
        setIsAutoPlaying(false);
      }
    })();
  };

  const handleCreateCustomCase = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    const dilemma = customDilemma.trim();
    if (!title || !dilemma) return;

    const custom: DebateMiniCase = {
      id: `custom-${Date.now()}`,
      grade: selectedGrade,
      title,
      category: 'Studi Kasus Spontan Kelas',
      silaLabel: 'Nilai Pancasila',
      dilemma,
      joeStanceTitle: 'Sudut Pandang Tegas & Aturan',
      joeStanceSummary: 'Menekankan kedisiplinan, keadilan aturan, dan tanggung jawab nyata.',
      joraStanceTitle: 'Sudut Pandang Empati & Musyawarah',
      joraStanceSummary: 'Menekankan dialog kekeluargaan, pemahaman kondisi teman, dan solusi kreatif.',
      dialogue: [
        {
          speaker: 'joe',
          text: `Anak-anak, dalam kasus "${title}", Joe melihat pentingnya aturan yang tegas dan adil supaya semua pihak bertanggung jawab.`,
        },
        {
          speaker: 'jora',
          text: `Betul Joe, tapi Jora juga mengajak kita mendengar alasan semua pihak dulu dengan empati agar keputusan kita tetap menjaga persatuan kelas.`,
        },
        {
          speaker: 'joe',
          text: 'Nah, kalau disiplin dan empati dipadukan, tentu solusinya jadi lebih bijak. Bagaimana pendapat kalian di kelas?',
        },
      ],
      studentQuestion: `Menurut kalian, solusi apa yang paling mencerminkan nilai Pancasila untuk kasus "${title}"?`,
      pancasilaResolution:
        'Keputusan terbaik memadukan kejujuran, empati kemanusiaan, musyawarah mufakat, serta keadilan bagi seluruh warga sekolah.',
    };
    setActiveCustomCase(custom);
    setShowCustomForm(false);
    resetStageForCase(custom.title);
  };

  const totalVotes = votesJoe + votesJora + votesMiddle;
  const pctJoe = totalVotes > 0 ? Math.round((votesJoe / totalVotes) * 100) : 0;
  const pctJora = totalVotes > 0 ? Math.round((votesJora / totalVotes) * 100) : 0;
  const pctMiddle = totalVotes > 0 ? Math.round((votesMiddle / totalVotes) * 100) : 0;

  return (
    <div className="w-full h-full bg-slate-900/92 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950/85">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Scale className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 shrink-0" />
            <span className="truncate">Mode Debat &amp; Studi Kasus Mini · JOE vs JORA</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            JOE (kiri) &amp; JORA (kanan) beradu argumen, lalu siswa menentukan solusi Pancasila.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsAutoPlaying(false);
            onStopSpeaking();
            onClose();
          }}
          aria-label="Tutup mode debat"
          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grade & Case Selector */}
      <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/45 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
              {([7, 8, 9] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setSelectedGrade(g);
                    setActiveCustomCase(null);
                    const first = DEBATE_MINI_CASES.find((c) => c.grade === g);
                    if (first) {
                      setSelectedCaseId(first.id);
                      resetStageForCase(first.title);
                    }
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    selectedGrade === g && !activeCustomCase
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Kelas {g}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomForm((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              {showCustomForm ? 'Batal Kasus Sendiri' : '+ Buat Kasus Spontan'}
            </button>
          </div>

          {!showCustomForm && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {gradeCases.map((c, idx) => {
                const active = !activeCustomCase && c.id === currentCase.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCustomCase(null);
                      setSelectedCaseId(c.id);
                      resetStageForCase(c.title);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Kasus {idx + 1}: {c.category}
                  </button>
                );
              })}
            </div>
          )}

          {showCustomForm && (
            <form onSubmit={handleCreateCustomCase} className="space-y-2 pt-1">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Judul dilema kelas (mis. Jadwal kerja kelompok di hari Minggu)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
              <textarea
                value={customDilemma}
                onChange={(e) => setCustomDilemma(e.target.value)}
                rows={2}
                placeholder="Ceritakan singkat situasi dilemanya..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 resize-none"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
              >
                Terapkan ke Panggung Debat
              </button>
            </form>
          )}
        </div>

        {/* Main Scrollable Debate Arena */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Case Context */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
            <div className="text-xs text-slate-400">
              Kelas {currentCase.grade} · {currentCase.category} ·{' '}
              <span className="text-amber-300 font-semibold">{currentCase.silaLabel}</span>
            </div>
            <h3 className="text-base font-bold text-white leading-snug">{currentCase.title}</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {currentCase.dilemma}
            </p>
          </div>

          {/* Two Stances Side-by-Side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/35 p-3.5 space-y-1">
              <div className="text-xs font-bold text-sky-300">Sudut Pandang JOE</div>
              <div className="text-sm font-bold text-white">{currentCase.joeStanceTitle}</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentCase.joeStanceSummary}
              </p>
            </div>
            <div className="rounded-xl bg-rose-950/35 border border-rose-500/35 p-3.5 space-y-1">
              <div className="text-xs font-bold text-rose-300">Sudut Pandang JORA</div>
              <div className="text-sm font-bold text-white">{currentCase.joraStanceTitle}</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentCase.joraStanceSummary}
              </p>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                isAutoPlaying
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Hentikan Dialog</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Putar Debat JOE vs JORA</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePlayNextLine}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>
                {visibleLines < currentCase.dialogue.length
                  ? `Bacakan Giliran ${visibleLines + 1}/${currentCase.dialogue.length}`
                  : 'Ulang dari Awal'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => resetStageForCase(currentCase.title)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Dialogue Script Transcript */}
          <div className="space-y-2">
            {currentCase.dialogue.slice(0, Math.max(visibleLines, 0)).map((line, idx) => {
              const isJoe = line.speaker === 'joe';
              return (
                <div
                  key={idx}
                  className={`rounded-xl px-4 py-3 border text-xs leading-relaxed ${
                    isJoe
                      ? 'bg-sky-950/30 border-sky-500/30 text-slate-100 mr-6'
                      : 'bg-rose-950/30 border-rose-500/30 text-slate-100 ml-6'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`font-bold ${isJoe ? 'text-sky-300' : 'text-rose-300'}`}>
                      {isJoe ? 'JOE' : 'JORA'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSpeakDebateTurn(line.speaker, line.text)}
                      className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Ulangi</span>
                    </button>
                  </div>
                  <p>{line.text}</p>
                </div>
              );
            })}
            {visibleLines === 0 && (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-center text-xs text-slate-400">
                Tekan &ldquo;Putar Debat JOE vs JORA&rdquo; atau &ldquo;Bacakan Giliran&rdquo; agar kedua robot mulai berdialog bergantian di depan kelas.
              </div>
            )}
          </div>

          {/* Student Decision Prompt + Class Vote Tally */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>Keputusan Siswa &amp; Polling Suara Kelas</span>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">
                Total suara: {totalVotes}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-white">
              {currentCase.studentQuestion}
            </p>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setVotesJoe((v) => v + 1)}
                className="p-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-center transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-sky-300 flex items-center justify-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Tim JOE</span>
                </div>
                <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                  {votesJoe}
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">{pctJoe}%</div>
              </button>

              <button
                type="button"
                onClick={() => setVotesJora((v) => v + 1)}
                className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-center transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-rose-300 flex items-center justify-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Tim JORA</span>
                </div>
                <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                  {votesJora}
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">{pctJora}%</div>
              </button>

              <button
                type="button"
                onClick={() => setVotesMiddle((v) => v + 1)}
                className="p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-center transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-300 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Jalan Tengah</span>
                </div>
                <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                  {votesMiddle}
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">{pctMiddle}%</div>
              </button>
            </div>

            {totalVotes > 0 && (
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                {pctJoe > 0 && (
                  <div className="bg-sky-500 h-full" style={{ width: `${pctJoe}%` }} />
                )}
                {pctJora > 0 && (
                  <div className="bg-rose-500 h-full" style={{ width: `${pctJora}%` }} />
                )}
                {pctMiddle > 0 && (
                  <div className="bg-emerald-500 h-full" style={{ width: `${pctMiddle}%` }} />
                )}
              </div>
            )}
          </div>

          {/* Pancasila Resolution Toggle */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-300">
                Kesimpulan Solusi Nilai Pancasila
              </span>
              <button
                type="button"
                onClick={() => setShowResolution((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {showResolution ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Sembunyikan</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Tampilkan Solusi</span>
                  </>
                )}
              </button>
            </div>
            {showResolution && (
              <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                {currentCase.pancasilaResolution}
              </p>
            )}
          </div>
        </div>
    </div>
  );
};
