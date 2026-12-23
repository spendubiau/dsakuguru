import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  HelpCircle,
  MessageSquare,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  PANCASILA_SILA_OPTIONS,
  ROLEPLAY_PANCASILA_CASES,
  type RoleplayCase,
} from '../data/roleplayCases';

interface RoleplayTheaterPanelProps {
  isOpen: boolean;
  initialGrade: 7 | 8 | 9;
  initialCaseId?: string | null;
  isRobotSpeaking?: boolean;
  onSpeakRoleplayLine: (
    speaker: 'joe' | 'jora',
    roleName: string,
    text: string
  ) => void;
  onStopSpeaking: () => void;
  onRoleplayStarted?: (title: string) => void;
  onClose: () => void;
}

export const RoleplayTheaterPanel: React.FC<RoleplayTheaterPanelProps> = ({
  isOpen,
  initialGrade,
  initialCaseId,
  isRobotSpeaking = false,
  onSpeakRoleplayLine,
  onStopSpeaking,
  onRoleplayStarted,
  onClose,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<7 | 8 | 9>(initialGrade);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    initialCaseId ||
      ROLEPLAY_PANCASILA_CASES.find((c) => c.grade === initialGrade)?.id ||
      ROLEPLAY_PANCASILA_CASES[0].id
  );
  const [activeCustomCase, setActiveCustomCase] = useState<RoleplayCase | null>(null);
  const [showCustomForm, setShowCustomForm] = useState<boolean>(false);
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customSetting, setCustomSetting] = useState<string>('');
  const [customConflict, setCustomConflict] = useState<string>('');

  const [visibleLines, setVisibleLines] = useState<number>(0);
  const [activeSpeakingIdx, setActiveSpeakingIdx] = useState<number | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [selectedSilaNumbers, setSelectedSilaNumbers] = useState<number[]>([]);
  const [silaChecked, setSilaChecked] = useState<boolean>(false);
  const [selectedSolutionId, setSelectedSolutionId] = useState<string | null>(null);
  const [showMoral, setShowMoral] = useState<boolean>(false);

  const playSessionRef = useRef<number>(0);
  const isRobotSpeakingRef = useRef<boolean>(isRobotSpeaking);
  const latestLineElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isRobotSpeakingRef.current = isRobotSpeaking;
  }, [isRobotSpeaking]);

  useEffect(() => {
    if (!isOpen) {
      playSessionRef.current += 1;
      setIsAutoPlaying(false);
      setActiveSpeakingIdx(null);
      return;
    }
    if (initialCaseId) {
      const found = ROLEPLAY_PANCASILA_CASES.find((c) => c.id === initialCaseId);
      if (found) {
        playSessionRef.current += 1;
        setIsAutoPlaying(false);
        setActiveSpeakingIdx(null);
        setVisibleLines(0);
        setSelectedSilaNumbers([]);
        setSilaChecked(false);
        setSelectedSolutionId(null);
        setShowMoral(false);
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

  useEffect(() => {
    if (visibleLines > 0) {
      latestLineElRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [visibleLines]);

  const gradeCases = useMemo(
    () => ROLEPLAY_PANCASILA_CASES.filter((c) => c.grade === selectedGrade),
    [selectedGrade]
  );

  const currentCase: RoleplayCase = useMemo(() => {
    if (activeCustomCase) return activeCustomCase;
    return (
      ROLEPLAY_PANCASILA_CASES.find((c) => c.id === selectedCaseId) ??
      gradeCases[0] ??
      ROLEPLAY_PANCASILA_CASES[0]
    );
  }, [activeCustomCase, selectedCaseId, gradeCases]);

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const waitForRobotTurnToFinish = async (textLength: number, sessionId: number) => {
    // Allow previous turn's speaking flag to clear and Live character switch / TTS to start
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
          if (silentStreakMs >= 950) {
            break;
          }
        }
        await sleep(150);
      }
    } else {
      // Fallback paced reading delay if audio is muted or unavailable
      const fallbackPause = Math.max(2400, Math.min(6000, textLength * 45));
      const endAt = Date.now() + fallbackPause;
      while (Date.now() < endAt) {
        if (playSessionRef.current !== sessionId) return;
        await sleep(150);
      }
    }

    // Brief theatrical beat between JOE & JORA
    await sleep(450);
  };

  const resetTheater = (title?: string) => {
    playSessionRef.current += 1;
    setIsAutoPlaying(false);
    setActiveSpeakingIdx(null);
    setVisibleLines(0);
    setSelectedSilaNumbers([]);
    setSilaChecked(false);
    setSelectedSolutionId(null);
    setShowMoral(false);
    onStopSpeaking();
    if (title) onRoleplayStarted?.(title);
  };

  if (!isOpen) return null;

  const isAtCliffhanger = visibleLines >= currentCase.script.length;
  const chosenSolution =
    currentCase.solutionOptions.find((o) => o.id === selectedSolutionId) ?? null;

  const isSilaGuessExact =
    silaChecked &&
    selectedSilaNumbers.length > 0 &&
    selectedSilaNumbers.every((n) => currentCase.correctSilas.includes(n)) &&
    currentCase.correctSilas.some((n) => selectedSilaNumbers.includes(n));

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      playSessionRef.current += 1;
      setIsAutoPlaying(false);
      setActiveSpeakingIdx(null);
      onStopSpeaking();
      return;
    }

    const scriptLines = currentCase.script;
    const startIdx = visibleLines >= scriptLines.length ? 0 : visibleLines;
    if (startIdx === 0) {
      setVisibleLines(0);
      setSelectedSilaNumbers([]);
      setSilaChecked(false);
      setSelectedSolutionId(null);
      setShowMoral(false);
    }

    const sessionId = playSessionRef.current + 1;
    playSessionRef.current = sessionId;
    setIsAutoPlaying(true);
    onRoleplayStarted?.(currentCase.title);

    void (async () => {
      for (let i = startIdx; i < scriptLines.length; i += 1) {
        if (playSessionRef.current !== sessionId) return;
        const line = scriptLines[i];
        setActiveSpeakingIdx(i);
        setVisibleLines(i + 1);
        onSpeakRoleplayLine(line.speaker, line.roleName, line.text);
        await waitForRobotTurnToFinish(line.text.length, sessionId);
      }
      if (playSessionRef.current === sessionId) {
        setActiveSpeakingIdx(null);
        setIsAutoPlaying(false);
      }
    })();
  };

  const handlePlayNextLine = () => {
    playSessionRef.current += 1;
    setIsAutoPlaying(false);
    if (visibleLines >= currentCase.script.length) {
      resetTheater(currentCase.title);
      return;
    }
    const line = currentCase.script[visibleLines];
    if (line) {
      setActiveSpeakingIdx(visibleLines);
      onSpeakRoleplayLine(line.speaker, line.roleName, line.text);
      setVisibleLines((prev) => prev + 1);
      onRoleplayStarted?.(currentCase.title);
    }
  };

  const handleToggleSilaChoice = (silaNum: number) => {
    setSilaChecked(false);
    setSelectedSilaNumbers((prev) =>
      prev.includes(silaNum) ? prev.filter((n) => n !== silaNum) : [...prev, silaNum]
    );
  };

  const handleSelectSolution = (optionId: string) => {
    setSelectedSolutionId(optionId);
    const opt = currentCase.solutionOptions.find((o) => o.id === optionId);
    if (opt) {
      setShowMoral(true);
      onSpeakRoleplayLine(
        opt.isBestPancasila ? 'jora' : 'joe',
        opt.isBestPancasila ? 'JORA (Evaluasi Sandiwara)' : 'JOE (Evaluasi Sandiwara)',
        opt.feedback
      );
    }
  };

  const handleCreateCustomDrama = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    const conflict = customConflict.trim();
    if (!title || !conflict) return;
    const setting = customSetting.trim() || `Ruang Kelas ${selectedGrade} · SMPN 2 BIAU`;

    const custom: RoleplayCase = {
      id: `rp-custom-${Date.now()}`,
      grade: selectedGrade,
      title,
      setting,
      category: 'Sandiwara Spontan Kelas',
      joeRole: 'Tokoh A (Pihak yang Terbawa Emosi / Terburu-buru)',
      joraRole: 'Tokoh B (Pihak yang Mengajak Dialog Pancasila)',
      premise: conflict,
      script: [
        {
          speaker: 'joe',
          roleName: 'JOE (Tokoh A)',
          stageDirection: 'Berbicara spontan dengan nada tergesa',
          text: `Aduh, dalam kejadian "${title}", menurutku yang penting urusanku beres dulu. Tidak usah terlalu dipikirkan dampak ke teman lain deh!`,
        },
        {
          speaker: 'jora',
          roleName: 'JORA (Tokoh B)',
          stageDirection: 'Menanggapi tenang sambil mengajak berpikir',
          text: 'Tunggu dulu! Kalau kita cuma memikirkan diri sendiri, suasana kelas bisa jadi tidak nyaman dan merugikan teman-teman lain.',
        },
        {
          speaker: 'joe',
          roleName: 'JOE (Tokoh A)',
          stageDirection: 'Berhenti sejenak sambil menoleh ke kelas',
          text: 'Hmm, iya juga sih. Tapi kalau begitu, langkah apa yang paling bijak sekarang? Teman-teman di kelas, coba bantu kami memilih solusi Pancasila!',
        },
      ],
      cliffhangerQuestion: `Berdasarkan adegan "${title}", Sila Pancasila manakah yang paling tepat diterapkan dan bagaimana solusi terbaiknya?`,
      correctSilas: [2, 3, 4],
      silaExplanation:
        'Situasi interaksi di kelas umumnya menguji Sila ke-2 (empati kemanusiaan), Sila ke-3 (persatuan kelas), dan Sila ke-4 (musyawarah untuk mufakat).',
      solutionOptions: [
        {
          id: 'c-best',
          label: 'Berdialog dengan tenang, saling menghargai perasaan teman, lalu menyepakati solusi adil melalui musyawarah kelas.',
          isBestPancasila: true,
          feedback:
            'Tepat sekali! Dialog terbuka, empati, dan musyawarah selalu menghasilkan keputusan yang mencerminkan nilai luhur Pancasila.',
        },
        {
          id: 'c-alt',
          label: 'Membiarkan konflik berlarut-larut dan saling menyalahkan tanpa mencari jalan tengah.',
          isBestPancasila: false,
          feedback:
            'Kurang tepat. Membiarkan masalah tanpa komunikasi dapat merusak kerukunan dan persatuan kelas.',
        },
      ],
      moralLesson:
        'Setiap persoalan di lingkungan sekolah selalu dapat diselesaikan dengan kepala dingin, empati, dan semangat musyawarah Pancasila.',
    };

    setActiveCustomCase(custom);
    setShowCustomForm(false);
    setCustomTitle('');
    setCustomSetting('');
    setCustomConflict('');
    resetTheater(custom.title);
  };

  return (
    <div
      role="dialog"
      aria-label="Panggung Sandiwara Kasus Pancasila JOE dan JORA"
      className="w-full h-full bg-slate-900/94 backdrop-blur-md border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950/90 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Clapperboard className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <span className="truncate">Panggung Sandiwara Pancasila · JOE &amp; JORA</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            JOE &amp; JORA berakting adegan sekolah, lalu berhenti agar siswa menebak sila &amp; solusi bijak.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playSessionRef.current += 1;
            setIsAutoPlaying(false);
            setActiveSpeakingIdx(null);
            onStopSpeaking();
            onClose();
          }}
          aria-label="Tutup panggung sandiwara"
          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grade & Scenario Selector */}
      <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/55 space-y-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
            {([7, 8, 9] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setSelectedGrade(g);
                  setActiveCustomCase(null);
                  const first = ROLEPLAY_PANCASILA_CASES.find((c) => c.grade === g);
                  if (first) {
                    setSelectedCaseId(first.id);
                    resetTheater(first.title);
                  }
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedGrade === g && !activeCustomCase
                    ? 'bg-amber-500 text-slate-950'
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
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {showCustomForm ? 'Batal Naskah Spontan' : '+ Buat Naskah Spontan'}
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
                    resetTheater(c.title);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Naskah {idx + 1}: {c.category}
                </button>
              );
            })}
          </div>
        )}

        {showCustomForm && (
          <form onSubmit={handleCreateCustomDrama} className="space-y-2 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Judul adegan (mis. Meminjam barang tanpa izin)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                value={customSetting}
                onChange={(e) => setCustomSetting(e.target.value)}
                placeholder="Latar tempat (mis. Lapangan Upacara)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <textarea
              value={customConflict}
              onChange={(e) => setCustomConflict(e.target.value)}
              rows={2}
              placeholder="Ceritakan singkat konflik adegan yang akan dimainkan JOE & JORA..."
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Mainkan di Panggung Sandiwara
            </button>
          </form>
        )}
      </div>

      {/* Main Scrollable Stage Area */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
        {/* Scenario Context & Cast */}
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
          <div className="text-xs text-slate-400">
            Kelas {currentCase.grade} · {currentCase.setting} · {currentCase.category}
          </div>
          <h3 className="text-base font-bold text-white leading-snug">{currentCase.title}</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{currentCase.premise}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-lg bg-sky-950/35 border border-sky-500/30 px-3 py-2">
              <div className="text-[11px] font-bold text-sky-300">Peran JOE (Kiri)</div>
              <div className="text-xs text-slate-100 font-semibold mt-0.5">{currentCase.joeRole}</div>
            </div>
            <div className="rounded-lg bg-rose-950/35 border border-rose-500/30 px-3 py-2">
              <div className="text-[11px] font-bold text-rose-300">Peran JORA (Kanan)</div>
              <div className="text-xs text-slate-100 font-semibold mt-0.5">{currentCase.joraRole}</div>
            </div>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAutoPlay}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              isAutoPlaying
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {isAutoPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Hentikan Adegan</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Mulai Sandiwara Otomatis</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePlayNextLine}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>
              {visibleLines < currentCase.script.length
                ? `Dialog ${visibleLines + 1}/${currentCase.script.length}`
                : 'Ulangi Sandiwara'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => resetTheater(currentCase.title)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Script Lines */}
        <div className="space-y-2">
          {currentCase.script.slice(0, visibleLines).map((line, idx) => {
            const isJoe = line.speaker === 'joe';
            const isCurrentlyActing = activeSpeakingIdx === idx;
            const isLatest = idx === visibleLines - 1;
            return (
              <div
                key={idx}
                ref={isLatest ? latestLineElRef : undefined}
                className={`rounded-xl px-4 py-3 border text-xs leading-relaxed transition-colors ${
                  isJoe
                    ? isCurrentlyActing
                      ? 'bg-sky-950/60 border-sky-400 text-slate-50 mr-5 shadow-lg shadow-sky-500/10'
                      : 'bg-sky-950/30 border-sky-500/30 text-slate-100 mr-5'
                    : isCurrentlyActing
                    ? 'bg-rose-950/60 border-rose-400 text-slate-50 ml-5 shadow-lg shadow-rose-500/10'
                    : 'bg-rose-950/30 border-rose-500/30 text-slate-100 ml-5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="min-w-0 flex items-center flex-wrap gap-x-2 gap-y-0.5">
                    <span className={`font-bold ${isJoe ? 'text-sky-300' : 'text-rose-300'}`}>
                      {line.roleName}
                    </span>
                    <span className="text-[11px] text-slate-400 italic">
                      ({line.stageDirection})
                    </span>
                    {isCurrentlyActing && isAutoPlaying && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        · Sedang Berdialog
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSessionRef.current += 1;
                      setIsAutoPlaying(false);
                      setActiveSpeakingIdx(idx);
                      onSpeakRoleplayLine(line.speaker, line.roleName, line.text);
                    }}
                    className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>Ulangi</span>
                  </button>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-100">&ldquo;{line.text}&rdquo;</p>
              </div>
            );
          })}

          {visibleLines === 0 && (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-center text-xs text-slate-400">
              Tekan <strong className="text-amber-300">Mulai Sandiwara Otomatis</strong> atau{' '}
              <strong className="text-slate-200">Dialog 1/{currentCase.script.length}</strong> agar JOE &amp; JORA berakting bergantian satu per satu lalu berhenti tepat di klimaks cerita.
            </div>
          )}
        </div>

        {/* Interactive Cliffhanger Quiz & Student Decision — revealed ONLY after JOE & JORA finish all lines */}
        {isAtCliffhanger && !isAutoPlaying && (
          <div className="rounded-xl bg-slate-950 border border-amber-500/40 p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>Adegan Dijeda · Giliran Siswa Menebak Sila &amp; Solusi</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-white">
                  {currentCase.cliffhangerQuestion}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSpeakRoleplayLine(
                    'jora',
                    'JORA (Pemandu Sandiwara)',
                    currentCase.cliffhangerQuestion
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Bacakan Pertanyaan</span>
              </button>
            </div>

            {/* Step 1: Guess Matching Sila */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">
                1. Pilih Sila Pancasila yang berkaitan (boleh pilih lebih dari satu):
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {PANCASILA_SILA_OPTIONS.map((sila) => {
                  const selected = selectedSilaNumbers.includes(sila.number);
                  const isCorrectSila = currentCase.correctSilas.includes(sila.number);
                  let cls =
                    'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400/50 hover:text-white';
                  if (silaChecked && isCorrectSila) {
                    cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                  } else if (silaChecked && selected && !isCorrectSila) {
                    cls = 'bg-rose-500/20 border-rose-400 text-rose-200';
                  } else if (selected) {
                    cls = 'bg-amber-500/25 border-amber-400 text-amber-200';
                  }
                  return (
                    <button
                      key={sila.number}
                      type="button"
                      onClick={() => handleToggleSilaChoice(sila.number)}
                      title={sila.fullName}
                      className={`py-2 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${cls}`}
                    >
                      <div className="text-xs font-extrabold tabular-nums">{sila.shortName}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-slate-400">
                  {selectedSilaNumbers.length > 0
                    ? `Dipilih: Sila ${selectedSilaNumbers.sort((a, b) => a - b).join(' & ')}`
                    : 'Klik tombol Sila 1–5 sesuai jawaban siswa'}
                </span>
                <button
                  type="button"
                  disabled={selectedSilaNumbers.length === 0}
                  onClick={() => setSilaChecked(true)}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Periksa Tebakan Sila
                </button>
              </div>

              {silaChecked && (
                <div
                  className={`rounded-lg p-3 border text-xs leading-relaxed flex items-start gap-2 ${
                    isSilaGuessExact
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                      : 'bg-amber-950/35 border-amber-500/40 text-amber-100'
                  }`}
                >
                  {isSilaGuessExact ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold mb-0.5">
                      {isSilaGuessExact
                        ? 'Tepat Sekali! Jawaban Kelas Sesuai Nilai Pancasila.'
                        : `Kunci Sila Utama: Sila ke-${currentCase.correctSilas.join(' & ke-')}`}
                    </div>
                    <p>{currentCase.silaExplanation}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Choose Ending Resolution */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400">
                2. Tentukan akhir cerita pilihan kelas:
              </div>
              <div className="space-y-2">
                {currentCase.solutionOptions.map((opt, idx) => {
                  const isPicked = selectedSolutionId === opt.id;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectSolution(opt.id)}
                      className={`w-full text-left rounded-xl p-3 border text-xs leading-relaxed transition-colors cursor-pointer flex items-start gap-2.5 ${
                        isPicked
                          ? opt.isBestPancasila
                            ? 'bg-emerald-500/15 border-emerald-400 text-emerald-50'
                            : 'bg-rose-500/15 border-rose-400 text-rose-50'
                          : 'bg-slate-900/90 hover:bg-slate-800/90 border-slate-800 text-slate-200'
                      }`}
                    >
                      <span className="font-mono font-bold text-amber-300 shrink-0">{letter}.</span>
                      <span className="flex-1">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {chosenSolution && (
                <div
                  className={`rounded-lg p-3 border text-xs leading-relaxed flex items-start gap-2 ${
                    chosenSolution.isBestPancasila
                      ? 'bg-emerald-950/45 border-emerald-500/45 text-emerald-100'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-100'
                  }`}
                >
                  {chosenSolution.isBestPancasila ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <p>{chosenSolution.feedback}</p>
                </div>
              )}
            </div>

            {/* Moral Takeaway & Robot Wrap-Up */}
            {showMoral && (
              <div className="rounded-xl bg-slate-900 border border-slate-700/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold text-amber-300">
                    Pesan Moral Pancasila
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">
                    {currentCase.moralLesson}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSpeakRoleplayLine(
                      'jora',
                      'JORA (Kesimpulan Sandiwara)',
                      `Anak-anak hebat SMPN 2 BIAU, kesimpulan sandiwara hari ini adalah: ${currentCase.moralLesson}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Bacakan Pesan Moral</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
