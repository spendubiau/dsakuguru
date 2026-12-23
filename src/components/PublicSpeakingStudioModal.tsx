import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Columns2,
  Image as ImageIcon,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Users,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  FILLER_WORD_REGEX,
  ONE_MINUTE_TOPICS,
  PRACTICE_SCRIPTS,
  REFLECTION_QUESTIONS,
  SPEAKING_RUBRIC_CRITERIA,
  TONGUE_TWISTER_DRILLS,
  VOCAL_EMOTION_MODES,
  WARMUP_EXPRESSION_MODES,
  WARMUP_SENTENCE,
} from '../data/publicSpeakingData';
import {
  LDK_PUBLIC_SPEAKING_SLIDES,
  LDK_TOTAL_SLIDES,
  type LdkSlideData,
} from '../data/publicSpeakingSlides';
import { PublicSpeakingMotionCanvas } from './PublicSpeakingMotionCanvas';

export type RobotTeachSpeaker = 'joe' | 'jora' | 'both';

interface PublicSpeakingStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  schoolName?: string;
  isLive?: boolean;
  /** True when opened from the main 3D Classroom so teacher can dock beside JOE & JORA */
  canDockBesideRobots?: boolean;
  /** Optional external slide number (0=Sampul, 1..19=Slide 1..19, 20=Penutup) controlled by JOE/JORA voice commands */
  externalSlideNumber?: number | null;
  /** Optional callback whenever docked split-stage mode toggles */
  onDockChange?: (docked: boolean) => void;
  /** Sends a live teaching directive to JOE / JORA (summons & activates live session if needed) */
  onTeachWithRobot?: (params: {
    speaker: RobotTeachSpeaker;
    slideNumber: number;
    moduleTitle: string;
    directive: string;
  }) => void;
}

type StudioTab = 'materi' | 'latihan' | 'artikulasi' | 'rubrik';
type SlideVisualMode = 'slide_graphic' | 'graphic_motion' | 'slide_only';

interface BrowserSpeechRecEvent {
  results: {
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
    length: number;
  };
}

interface BrowserSpeechRec {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const ACCENT_BADGE_MAP: Record<LdkSlideData['accentTone'], string> = {
  sky: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  amber: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  teal: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
  emerald: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  indigo: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
  rose: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
};

const ACCENT_CALLOUT_MAP: Record<LdkSlideData['accentTone'], string> = {
  sky: 'bg-sky-950/60 border-sky-500/40 text-sky-100',
  amber: 'bg-amber-950/50 border-amber-500/40 text-amber-100',
  teal: 'bg-teal-950/60 border-teal-500/40 text-teal-100',
  emerald: 'bg-emerald-950/55 border-emerald-500/40 text-emerald-100',
  indigo: 'bg-indigo-950/60 border-indigo-500/40 text-indigo-100',
  rose: 'bg-rose-950/55 border-rose-500/40 text-rose-100',
};

export const PublicSpeakingStudioModal: React.FC<PublicSpeakingStudioModalProps> = ({
  isOpen,
  onClose,
  schoolName = 'SMPN 2 BIAU',
  isLive = false,
  canDockBesideRobots = false,
  externalSlideNumber = null,
  onDockChange,
  onTeachWithRobot,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('materi');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [visualMode, setVisualMode] = useState<SlideVisualMode>('slide_graphic');
  const [isDockedWithRobots, setIsDockedWithRobots] = useState<boolean>(canDockBesideRobots);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Robot teaching audio status (for Gateway / fallback `/api/robot-tts` playback)
  const [robotSpeakingLabel, setRobotSpeakingLabel] = useState<string | null>(null);
  const [isLoadingRobotVoice, setIsLoadingRobotVoice] = useState<boolean>(false);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const navStripRef = useRef<HTMLDivElement | null>(null);

  // Practice Lab State (Live Mic Analyzer + Timer + Teleprompter)
  const [selectedScriptId, setSelectedScriptId] = useState<string>(PRACTICE_SCRIPTS[0].id);
  const [selectedOneMinTopicIdx, setSelectedOneMinTopicIdx] = useState<number>(0);
  const [customScriptText, setCustomScriptText] = useState<string>('');
  const [useCustomScript, setUseCustomScript] = useState<boolean>(false);
  const [isPracticing, setIsPracticing] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [micBars, setMicBars] = useState<number[]>(Array(16).fill(8));
  const [micError, setMicError] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState<string>('');
  const [fillerCount, setFillerCount] = useState<number>(0);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState<number>(28);
  const [teleprompterAutoScroll, setTeleprompterAutoScroll] = useState<boolean>(true);

  // Warm-up & Vocal Emotion Drill State (Slide 2 + Slide 9 + Tongue Twisters)
  const [activeWarmupIdx, setActiveWarmupIdx] = useState<number>(0);
  const [activeEmotionIdx, setActiveEmotionIdx] = useState<number>(0);
  const [activeDrillId, setActiveDrillId] = useState<string>(TONGUE_TWISTER_DRILLS[0].id);
  const [drillCountdown, setDrillCountdown] = useState<number>(0);

  // Exact Slide 18 100-Point Rubric + Slide 19 Reflection State
  const [studentPracticeName, setStudentPracticeName] = useState<string>('');
  const [rubricScores, setRubricScores] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const c of SPEAKING_RUBRIC_CRITERIA) {
      initial[c.id] = Math.round(c.maxScore * 0.8);
    }
    return initial;
  });
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<number, string>>({});

  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const speechRecRef = useRef<BrowserSpeechRec | null>(null);
  const teleprompterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onDockChange?.(isOpen && canDockBesideRobots && isDockedWithRobots);
  }, [isOpen, canDockBesideRobots, isDockedWithRobots, onDockChange]);

  const activeSlide = LDK_PUBLIC_SPEAKING_SLIDES[activeSlideIndex] ?? LDK_PUBLIC_SPEAKING_SLIDES[0];

  const activeScript = useMemo(
    () => PRACTICE_SCRIPTS.find((s) => s.id === selectedScriptId) ?? PRACTICE_SCRIPTS[0],
    [selectedScriptId]
  );

  const activeDrill = useMemo(
    () => TONGUE_TWISTER_DRILLS.find((d) => d.id === activeDrillId) ?? TONGUE_TWISTER_DRILLS[0],
    [activeDrillId]
  );

  // Sync slide when controlled via JOE/JORA voice commands (0..20)
  useEffect(() => {
    if (
      externalSlideNumber !== null &&
      externalSlideNumber >= 0 &&
      externalSlideNumber < LDK_TOTAL_SLIDES
    ) {
      setActiveSlideIndex(externalSlideNumber);
      setActiveTab('materi');
    }
  }, [externalSlideNumber]);

  // Auto-scroll active slide pill into view in horizontal stepper
  useEffect(() => {
    const strip = navStripRef.current;
    if (!strip) return;
    const btn = strip.querySelector<HTMLButtonElement>(`[data-slide-idx="${activeSlideIndex}"]`);
    btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeSlideIndex]);

  const goToSlide = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(LDK_TOTAL_SLIDES - 1, idx));
    setActiveSlideIndex(clamped);
  }, []);

  const stopRobotAudio = useCallback(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.src = '';
      ttsAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setRobotSpeakingLabel(null);
    setIsLoadingRobotVoice(false);
  }, []);

  const stopPracticeSession = useCallback(() => {
    setIsPracticing(false);
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore stop errors
      }
      speechRecRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setMicBars(Array(16).fill(8));
  }, []);

  // Cleanup when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      stopPracticeSession();
      stopRobotAudio();
    }
    return () => {
      stopPracticeSession();
      stopRobotAudio();
    };
  }, [isOpen, stopPracticeSession, stopRobotAudio]);

  // Keyboard slide navigation (Left/Right/Escape) when not typing in an input/textarea
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (isTyping || activeTab !== 'materi') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeSlideIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeSlideIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeTab, activeSlideIndex, goToSlide, onClose]);

  /**
   * Ask JOE, JORA, or DUET to teach the currently displayed LDK slide!
   * - Inside Main 3D Classroom: routes directly to live JOE/JORA 3D robots via `onTeachWithRobot`.
   * - On Portal Gateway (no 3D Live session): calls `/api/robot-tts` for authentic JOE/JORA voice narration.
   */
  const handleTriggerRobotTeach = useCallback(
    async (speaker: RobotTeachSpeaker) => {
      const directive =
        speaker === 'joe'
          ? activeSlide.joeTeachDirective
          : speaker === 'jora'
          ? activeSlide.joraTeachDirective
          : activeSlide.duetTeachDirective;

      if (onTeachWithRobot) {
        onTeachWithRobot({
          speaker,
          slideNumber: activeSlide.slideNumber,
          moduleTitle: activeSlide.title,
          directive,
        });
        return;
      }

      stopRobotAudio();
      const ttsCharacter: 'joe' | 'jora' = speaker === 'jora' ? 'jora' : 'joe';
      const label =
        speaker === 'both'
          ? `JOE & JORA · ${activeSlide.badgeLabel}`
          : speaker === 'jora'
          ? `JORA · ${activeSlide.badgeLabel}`
          : `JOE · ${activeSlide.badgeLabel}`;

      setIsLoadingRobotVoice(true);
      setRobotSpeakingLabel(label);

      try {
        const res = await fetch('/api/robot-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: activeSlide.ttsNarrationScript,
            character: ttsCharacter,
          }),
        });
        if (!res.ok) throw new Error('TTS unavailable');
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) throw new Error('Empty audio');

        const audioUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        const audio = new Audio(audioUrl);
        ttsAudioRef.current = audio;
        audio.onended = () => {
          setRobotSpeakingLabel(null);
          ttsAudioRef.current = null;
        };
        audio.onerror = () => {
          setRobotSpeakingLabel(null);
          ttsAudioRef.current = null;
        };
        setIsLoadingRobotVoice(false);
        await audio.play();
      } catch {
        setIsLoadingRobotVoice(false);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(activeSlide.ttsNarrationScript);
          utter.lang = 'id-ID';
          utter.rate = 0.98;
          utter.pitch = ttsCharacter === 'jora' ? 1.15 : 0.92;
          utter.onend = () => setRobotSpeakingLabel(null);
          utter.onerror = () => setRobotSpeakingLabel(null);
          window.speechSynthesis.speak(utter);
        } else {
          setRobotSpeakingLabel(null);
        }
      }
    },
    [activeSlide, onTeachWithRobot, stopRobotAudio]
  );

  // Elapsed practice timer
  useEffect(() => {
    if (!isPracticing) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPracticing]);

  // Smooth teleprompter auto-scroll while practicing
  useEffect(() => {
    if (!isPracticing || !teleprompterAutoScroll) return;
    const container = teleprompterRef.current;
    if (!container) return;
    const timer = window.setInterval(() => {
      container.scrollTop += Math.max(1, Math.round(teleprompterSpeed / 22));
    }, 80);
    return () => window.clearInterval(timer);
  }, [isPracticing, teleprompterAutoScroll, teleprompterSpeed]);

  // Tongue twister countdown timer
  useEffect(() => {
    if (drillCountdown <= 0) return;
    const timer = window.setTimeout(() => {
      setDrillCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [drillCountdown]);

  const startPracticeSession = async () => {
    setMicError(null);
    setElapsedSec(0);
    setSpokenTranscript('');
    setFillerCount(0);
    if (teleprompterRef.current) {
      teleprompterRef.current.scrollTop = 0;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setIsPracticing(true);

      const sampleLoop = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 145) * 100));
        setMicLevel(normalized);

        const bars: number[] = [];
        const step = Math.max(1, Math.floor(dataArray.length / 16));
        for (let b = 0; b < 16; b++) {
          const val = dataArray[b * step] ?? 0;
          bars.push(Math.max(8, Math.min(100, Math.round((val / 180) * 100))));
        }
        setMicBars(bars);
        rafRef.current = window.requestAnimationFrame(sampleLoop);
      };
      rafRef.current = window.requestAnimationFrame(sampleLoop);

      const SpeechRecCtor = (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRec;
          webkitSpeechRecognition?: new () => BrowserSpeechRec;
        }
      ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => BrowserSpeechRec;
          }
        ).webkitSpeechRecognition;

      if (SpeechRecCtor) {
        const rec = new SpeechRecCtor();
        rec.lang = 'id-ID';
        rec.interimResults = true;
        rec.continuous = true;
        rec.onresult = (event: BrowserSpeechRecEvent) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i++) {
            combined += `${event.results[i][0]?.transcript ?? ''} `;
          }
          const trimmed = combined.trim();
          setSpokenTranscript(trimmed);
          const matches = trimmed.match(FILLER_WORD_REGEX);
          setFillerCount(matches ? matches.length : 0);
        };
        rec.onerror = () => {};
        rec.onend = () => {};
        try {
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // ignore if speech recognition unavailable
        }
      }
    } catch {
      setMicError(
        'Izin mikrofon belum aktif. Izinkan akses mikrofon browser agar meteran suara langsung bisa berjalan.'
      );
      stopPracticeSession();
    }
  };

  const jumpToPracticeFromSlide = (scriptId: string) => {
    setSelectedScriptId(scriptId);
    setUseCustomScript(false);
    setActiveTab('latihan');
  };

  const spokenWords = useMemo(() => {
    const cleaned = spokenTranscript.trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }, [spokenTranscript]);

  const liveWpm = elapsedSec >= 4 ? Math.round((spokenWords / elapsedSec) * 60) : 0;

  const volumeGuidance = !isPracticing
    ? { label: 'Siap Latihan', tone: 'text-slate-300' }
    : micLevel < 18
    ? { label: 'Terlalu Pelan — Keraskan sedikit suaramu', tone: 'text-amber-300' }
    : micLevel <= 78
    ? { label: 'Volume Ideal — Jelas terdengar seluruh ruangan', tone: 'text-emerald-400' }
    : { label: 'Terlalu Keras — Jauhkan sedikit dari mikrofon', tone: 'text-rose-400' };

  const rubricTotal = useMemo(
    () =>
      SPEAKING_RUBRIC_CRITERIA.reduce(
        (acc, c) => acc + Math.min(c.maxScore, Math.max(0, rubricScores[c.id] ?? 0)),
        0
      ),
    [rubricScores]
  );

  const rubricPredicate =
    rubricTotal >= 90
      ? 'Sangat Baik · Pemimpin Muda Inspiratif'
      : rubricTotal >= 78
      ? 'Baik & Percaya Diri · Terus Latih Variasi Intonasi'
      : rubricTotal >= 65
      ? 'Cukup Baik · Latih Kontak Mata & Alur P–B–I'
      : 'Terus Berlatih · Target Kita Berani Mencoba & Berkembang';

  const currentPracticeLines = useMemo(() => {
    if (useCustomScript) {
      return customScriptText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
    }
    if (activeScript.id === 'praktik1_slide15') {
      const chosenTopic = ONE_MINUTE_TOPICS[selectedOneMinTopicIdx] ?? ONE_MINUTE_TOPICS[0];
      return [
        `[TOPIK PILIHAN: "${chosenTopic}"]`,
        `[P — PEMBUKAAN]: Assalamu'alaikum / Selamat pagi teman-teman! Hari ini saya ingin berbicara selama satu menit tentang "${chosenTopic}".`,
        `[B — PEMBAHASAN]: Menurut saya, hal ini sangat penting bagi kita sebagai pelajar SMP karena... Contoh nyatanya di sekolah kita adalah...`,
        `[I — PENUTUP]: Kesimpulannya, mari kita wujudkan bersama mulai dari diri kita hari ini. Terima kasih atas perhatian teman-teman!`,
      ];
    }
    return activeScript.lines;
  }, [useCustomScript, customScriptText, activeScript, selectedOneMinTopicIdx]);

  if (!isOpen) return null;

  const dockedMode = canDockBesideRobots && isDockedWithRobots;
  const imageUnavailable = failedImages[String(activeSlide.slideNumber)];

  const renderSlideBody = (slide: LdkSlideData) => {
    switch (slide.layout) {
      case 'cover':
        return (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-sky-900/60 via-slate-900 to-indigo-950/70 border border-sky-500/35 p-5 sm:p-6">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-300">
                Untuk Peserta Didik Jenjang SMP · Latihan Dasar Kepemimpinan
              </p>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight mt-2">
                MATERI LATIHAN DASAR KEPEMIMPINAN
              </h3>
              <p className="text-lg sm:text-xl font-extrabold text-sky-300 mt-1">
                PUBLIC SPEAKING
              </p>
              <p className="text-sm font-bold text-slate-200 mt-3 tracking-wide">
                Berani Bicara • Percaya Diri • Menginspirasi
              </p>
              <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-sm tracking-wide shadow-lg">
                <Sparkles className="w-4 h-4" />
                <span>AKU BISA! SUARAKAN IDE!</span>
              </div>
              <p className="text-xs text-slate-300 mt-3">
                LDK – Membangun pemimpin muda yang komunikatif.
              </p>
            </div>
          </div>
        );

      case 'warmup':
        return (
          <div className="space-y-3.5">
            {slide.subtitle && (
              <p className="text-xs sm:text-sm font-semibold text-slate-300">{slide.subtitle}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(slide.points ?? []).map((pt, idx) => (
                <div
                  key={pt}
                  className="rounded-xl bg-slate-900/90 border border-amber-500/35 px-3.5 py-2.5 flex items-center gap-2.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-slate-100">{pt}</span>
                </div>
              ))}
            </div>
            {slide.warmupChant && (
              <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-500/20 border-2 border-amber-400/60 p-4 text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  KALIMAT LATIHAN BERSAMA
                </p>
                <p className="text-lg sm:text-2xl font-black text-white tracking-wide mt-1.5 leading-snug">
                  &ldquo;SAYA BISA! SAYA BERANI! SAYA SIAP MEMIMPIN!&rdquo;
                </p>
              </div>
            )}
          </div>
        );

      case 'cards_grid':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(slide.cards ?? []).map((card) => (
              <div
                key={card.title}
                className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-3 flex items-start gap-3"
              >
                <span className="w-7 h-7 rounded-lg bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-black flex items-center justify-center shrink-0">
                  {card.badge}
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-white tracking-wide">
                    {card.title}
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">{card.description}</p>
                </div>
              </div>
            ))}
          </div>
        );

      case 'pillars':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(slide.cards ?? []).map((card) => (
              <div
                key={card.title}
                className="rounded-xl bg-slate-900/90 border border-sky-500/35 p-3 flex items-start gap-3"
              >
                <span className="w-7 h-7 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-black flex items-center justify-center shrink-0">
                  {card.badge}
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-sky-200">{card.title}</h4>
                  <p className="text-xs text-slate-200 mt-0.5">{card.description}</p>
                </div>
              </div>
            ))}
          </div>
        );

      case 'pbi_formula':
      case 'pbi_example':
        return (
          <div className="space-y-2.5">
            {(slide.pbiParts ?? []).map((part, idx) => {
              const toneStyles = [
                'border-sky-500/45 bg-sky-950/45 text-sky-300',
                'border-amber-500/45 bg-amber-950/40 text-amber-300',
                'border-emerald-500/45 bg-emerald-950/45 text-emerald-300',
              ][idx % 3];
              return (
                <div
                  key={part.heading}
                  className={`rounded-xl border p-3.5 flex items-start gap-3 ${toneStyles}`}
                >
                  <span className="w-8 h-8 rounded-lg bg-slate-950/70 border border-white/15 text-base font-black flex items-center justify-center shrink-0">
                    {part.code}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-black tracking-wide">{part.heading}</h4>
                    <p className="text-xs sm:text-sm text-slate-100 mt-1 leading-relaxed">
                      {part.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'ethics_compare':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-950/45 border border-emerald-500/45 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-300 font-black text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>LAKUKAN</span>
              </div>
              <ul className="space-y-1.5">
                {(slide.doList ?? []).map((item) => (
                  <li key={item} className="text-xs sm:text-sm text-emerald-50 flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-rose-950/45 border border-rose-500/45 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-rose-300 font-black text-xs uppercase tracking-wider">
                <XCircle className="w-4 h-4" />
                <span>HINDARI</span>
              </div>
              <ul className="space-y-1.5">
                {(slide.avoidList ?? []).map((item) => (
                  <li key={item} className="text-xs sm:text-sm text-rose-50 flex items-start gap-2">
                    <span className="text-rose-400 font-bold">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'practice_one_min':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5 space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  Tantangan Setiap Peserta
                </p>
                <ul className="space-y-1.5">
                  {(slide.points ?? []).map((pt) => (
                    <li key={pt} className="text-xs text-slate-200 flex items-start gap-2">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-3.5 space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  PILIH TOPIK (KLIK UNTUK LATIHAN)
                </p>
                <div className="space-y-1.5">
                  {(slide.topics ?? []).map((topic, idx) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        setSelectedOneMinTopicIdx(idx);
                        jumpToPracticeFromSlide('praktik1_slide15');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-xs text-slate-100 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span className="w-5 h-5 rounded bg-amber-500/25 text-amber-300 text-[11px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-medium">{topic}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'practice_osis':
        return (
          <div className="space-y-3">
            {slide.situationNote && (
              <div className="rounded-xl bg-sky-500/15 border border-sky-400/45 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-sky-200">
                {slide.situationNote}
              </div>
            )}
            <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5 space-y-2">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Tugas Peserta
              </p>
              <ul className="space-y-2">
                {(slide.points ?? []).map((pt, idx) => (
                  <li key={pt} className="text-xs sm:text-sm text-slate-100 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-sky-500/25 text-sky-300 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              {slide.durationNote && (
                <p className="text-xs font-bold text-amber-300 pt-1">{slide.durationNote}</p>
              )}
            </div>
          </div>
        );

      case 'practice_speech':
        return (
          <div className="rounded-2xl bg-slate-900/95 border border-indigo-500/40 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300">
                Contoh Naskah Pidato Pemimpin Muda
              </span>
              {slide.durationNote && (
                <span className="text-[11px] font-bold text-amber-300">{slide.durationNote}</span>
              )}
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-slate-100 leading-relaxed">
              {(slide.speechLines ?? []).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        );

      case 'rubric_table':
        return (
          <div className="rounded-2xl bg-slate-900/95 border border-slate-700/90 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-black uppercase tracking-wider text-sky-300">
                  <th className="py-2.5 px-4">Aspek Penilaian</th>
                  <th className="py-2.5 px-4 text-right">Skor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
                {SPEAKING_RUBRIC_CRITERIA.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/40">
                    <td className="py-2 px-4 text-slate-100 font-medium">{c.label}</td>
                    <td className="py-2 px-4 text-right font-extrabold text-amber-300">
                      {c.maxScore}
                    </td>
                  </tr>
                ))}
                <tr className="bg-sky-950/60 border-t border-sky-500/40">
                  <td className="py-2.5 px-4 font-black text-white">TOTAL</td>
                  <td className="py-2.5 px-4 text-right font-black text-emerald-300 text-base">
                    100
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );

      case 'reflection':
        return (
          <div className="space-y-2.5">
            {slide.subtitle && (
              <p className="text-xs sm:text-sm font-semibold text-slate-300">{slide.subtitle}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(slide.points ?? []).map((q, idx) => (
                <div
                  key={q}
                  className="rounded-xl bg-slate-900/90 border border-teal-500/35 p-3.5 flex items-start gap-2.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-teal-500/25 text-teal-200 text-xs font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug">
                    {q}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'closing':
        return (
          <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-slate-900 to-sky-900/45 border border-amber-400/45 p-5 sm:p-6 text-center space-y-3">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-300">
              PENUTUP · LDK PUBLIC SPEAKING SMP
            </p>
            <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
              PEMIMPIN HEBAT DIMULAI DARI KEBERANIAN
            </h3>
            <blockquote className="text-sm sm:text-base italic text-slate-100 max-w-2xl mx-auto leading-relaxed">
              &ldquo;Jangan takut suaramu belum sempurna. Latihlah, gunakan untuk hal baik, dan terus
              bertumbuh.&rdquo;
            </blockquote>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <span className="px-4 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-sm font-black text-white">
                TERIMA KASIH!
              </span>
              <span className="px-4 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-sm font-black">
                AKU BISA!
              </span>
            </div>
          </div>
        );

      case 'bullets':
      default:
        return (
          <ul className="space-y-2">
            {(slide.points ?? []).map((pt, idx) => (
              <li
                key={pt}
                className="rounded-xl bg-slate-900/85 border border-slate-800 px-3.5 py-2.5 flex items-start gap-3 text-xs sm:text-sm text-slate-100 leading-relaxed"
              >
                <span className="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-400/35 text-sky-300 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                  {slide.numbered ? idx + 1 : '•'}
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal={!dockedMode}
      aria-label="Materi Khusus LDK Public Speaking SMP"
      className={
        dockedMode
          ? 'fixed inset-2 sm:inset-3 lg:inset-auto lg:top-16 lg:bottom-3 lg:right-3 z-50 lg:z-40 lg:w-[56%] xl:w-[54%] flex flex-col pointer-events-auto'
          : 'fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-sm'
      }
    >
      <div
        className={`w-full rounded-2xl bg-slate-900 border border-slate-700/90 text-slate-100 shadow-2xl flex flex-col overflow-hidden ${
          dockedMode ? 'h-full' : 'max-w-6xl h-[min(94dvh,910px)]'
        }`}
      >
        {/* Header Bar */}
        <div className="px-3.5 sm:px-5 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              Materi Khusus · LDK Public Speaking SMP
            </h2>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {schoolName} · Berani Bicara • Percaya Diri • Menginspirasi · {LDK_TOTAL_SLIDES} Slide Presentasi, Grafik &amp; Praktik
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canDockBesideRobots && (
              <button
                type="button"
                onClick={() => setIsDockedWithRobots((d) => !d)}
                title={
                  dockedMode
                    ? 'Perbesar Layar Penuh'
                    : 'Dampingi Robot 3D JOE & JORA (Layar Berdampingan)'
                }
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-sky-300 cursor-pointer"
              >
                {dockedMode ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Layar Penuh</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Dampingi Robot 3D</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Materi Khusus LDK Public Speaking"
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Studio Tabs (horizontally scrollable on small phones) */}
        <div className="px-3.5 sm:px-5 py-2 bg-slate-900/95 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-thin shrink-0">
          {[
            {
              id: 'materi' as StudioTab,
              label: `1. Presentasi (${LDK_TOTAL_SLIDES} Slide)`,
              icon: BookOpenCheck,
            },
            { id: 'latihan' as StudioTab, label: '2. Lab Latihan Mikrofon', icon: Mic },
            { id: 'artikulasi' as StudioTab, label: '3. Pemanasan & Suara', icon: Volume2 },
            { id: 'rubrik' as StudioTab, label: '4. Penilaian (100) & Refleksi', icon: ClipboardCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* ==================== TAB 1: 21-SLIDE LDK PRESENTATION DECK + GRAPHICS + JOE & JORA ==================== */}
          {activeTab === 'materi' && (
            <div className="space-y-3.5">
              {/* Compact Horizontal 21-Slide Jump Strip */}
              <div
                ref={navStripRef}
                className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin"
              >
                {LDK_PUBLIC_SPEAKING_SLIDES.map((s) => {
                  const selected = s.slideNumber === activeSlide.slideNumber;
                  return (
                    <button
                      key={s.slideNumber}
                      data-slide-idx={s.slideNumber}
                      type="button"
                      onClick={() => goToSlide(s.slideNumber)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border shrink-0 whitespace-nowrap ${
                        selected
                          ? 'bg-sky-600 text-white border-sky-400 shadow'
                          : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      {s.shortNavLabel}
                    </button>
                  );
                })}
              </div>

              {/* Active Slide Deck Stage */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.slideNumber}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 sm:p-5 space-y-4"
                >
                  {/* Slide Header + Visual Switcher + JOE & JORA Live Teaching Controls */}
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-800/90">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wider ${ACCENT_BADGE_MAP[activeSlide.accentTone]}`}
                        >
                          {activeSlide.badgeLabel} / {LDK_TOTAL_SLIDES}
                        </span>
                        <h3 className="text-sm sm:text-lg font-extrabold text-white leading-snug">
                          {activeSlide.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {/* View Mode Switcher */}
                      <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5">
                        {(
                          [
                            { id: 'slide_graphic', label: 'Slide + Grafik', icon: Columns2 },
                            { id: 'graphic_motion', label: 'Grafik & Motion', icon: ImageIcon },
                            { id: 'slide_only', label: 'Fokus Slide', icon: BookOpenCheck },
                          ] as const
                        ).map((mode) => {
                          const Icon = mode.icon;
                          const isSelected = visualMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setVisualMode(mode.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-600 text-white'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              <span className="hidden sm:inline">{mode.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* JOE & JORA Live Teaching Buttons */}
                      <button
                        type="button"
                        onClick={() => void handleTriggerRobotTeach('joe')}
                        title="Minta Robot JOE mengajarkan slide ini secara langsung"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>JOE Ajarkan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTriggerRobotTeach('jora')}
                        title="Minta Robot JORA mengajarkan slide ini secara langsung"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>JORA Ajarkan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTriggerRobotTeach('both')}
                        title="Duet JOE & JORA mengajarkan slide ini bergantian"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Users className="w-3 h-3" />
                        <span>Duet</span>
                      </button>
                    </div>
                  </div>

                  {/* Gateway TTS Playback Banner (when opened outside 3D Live Classroom) */}
                  {(robotSpeakingLabel || isLoadingRobotVoice) && (
                    <div className="rounded-xl bg-sky-950/70 border border-sky-500/40 px-3.5 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-200">
                        {isLoadingRobotVoice
                          ? `Menyiapkan suara ${robotSpeakingLabel}...`
                          : `Sedang mengajarkan: ${robotSpeakingLabel}`}
                      </span>
                      <button
                        type="button"
                        onClick={stopRobotAudio}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Square className="w-3 h-3" />
                        <span>Hentikan</span>
                      </button>
                    </div>
                  )}

                  {/* Main Slide Content + Graphic Layout */}
                  {visualMode === 'slide_only' ? (
                    <div className="space-y-3.5">{renderSlideBody(activeSlide)}</div>
                  ) : visualMode === 'graphic_motion' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col">
                        <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                          {!imageUnavailable ? (
                            <img
                              src={activeSlide.imageUrl}
                              alt={activeSlide.imageAlt}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [String(activeSlide.slideNumber)]: true,
                                }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-slate-400">
                              {activeSlide.imageAlt}
                            </div>
                          )}
                        </div>
                        <div className="px-3.5 py-2.5 bg-slate-900/95 border-t border-slate-800">
                          <p className="text-xs font-semibold text-slate-200">
                            {activeSlide.imageCaption}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <PublicSpeakingMotionCanvas moduleId={activeSlide.motionModuleId} />
                      </div>
                    </div>
                  ) : (
                    /* Default: Slide Content + High-Res Illustrated Graphic side-by-side */
                    <div
                      className={`grid grid-cols-1 ${
                        dockedMode ? 'xl:grid-cols-12' : 'lg:grid-cols-12'
                      } gap-4 items-start`}
                    >
                      <div className={dockedMode ? 'xl:col-span-7 space-y-3' : 'lg:col-span-7 space-y-3'}>
                        {renderSlideBody(activeSlide)}
                      </div>

                      <div className={dockedMode ? 'xl:col-span-5 space-y-3' : 'lg:col-span-5 space-y-3'}>
                        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                          <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                            {!imageUnavailable ? (
                              <img
                                src={activeSlide.imageUrl}
                                alt={activeSlide.imageAlt}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [String(activeSlide.slideNumber)]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-slate-400">
                                {activeSlide.imageAlt}
                              </div>
                            )}
                          </div>
                          <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
                            <p className="text-[11px] text-slate-300 font-medium">
                              {activeSlide.imageCaption}
                            </p>
                            <button
                              type="button"
                              onClick={() => setVisualMode('graphic_motion')}
                              className="text-[10px] font-bold text-sky-400 hover:text-sky-300 shrink-0 cursor-pointer"
                            >
                              Simulasi Motion →
                            </button>
                          </div>
                        </div>

                        {/* Contextual Quick Practice / Rubric Action Button */}
                        {activeSlide.practiceScriptId && (
                          <button
                            type="button"
                            onClick={() => jumpToPracticeFromSlide(activeSlide.practiceScriptId!)}
                            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow cursor-pointer"
                          >
                            <Mic className="w-4 h-4" />
                            <span>Buka Latihan Mikrofon untuk {activeSlide.badgeLabel}</span>
                          </button>
                        )}
                        {activeSlide.openRubricTab && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('rubrik')}
                            className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow cursor-pointer"
                          >
                            <ClipboardCheck className="w-4 h-4" />
                            <span>Buka Form Penilaian 100 Poin</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Slide Callout / Key Message Banner */}
                  {activeSlide.calloutText && activeSlide.layout !== 'cover' && activeSlide.layout !== 'closing' && (
                    <div
                      className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${ACCENT_CALLOUT_MAP[activeSlide.accentTone]}`}
                    >
                      <div className="text-xs sm:text-sm leading-relaxed">
                        {activeSlide.calloutLabel && (
                          <span className="font-black uppercase tracking-wider text-[11px] mr-2 opacity-90">
                            {activeSlide.calloutLabel}:
                          </span>
                        )}
                        <span className="font-bold">{activeSlide.calloutText}</span>
                      </div>
                    </div>
                  )}

                  {/* Bottom Slide Stepper */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeSlideIndex === 0}
                      onClick={() => goToSlide(activeSlideIndex - 1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Slide Sebelumnya</span>
                    </button>

                    <span className="text-[11px] font-semibold text-slate-400 text-center">
                      {activeSlide.badgeLabel} · ({activeSlideIndex + 1} / {LDK_TOTAL_SLIDES})
                      {isLive ? ' · Robot Live Siap Mengajar' : ''}
                    </span>

                    <button
                      type="button"
                      disabled={activeSlideIndex === LDK_TOTAL_SLIDES - 1}
                      onClick={() => goToSlide(activeSlideIndex + 1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white cursor-pointer"
                    >
                      <span>Slide Berikutnya</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* ==================== TAB 2: LAB LATIHAN MIKROFON LANGSUNG (SLIDES 2, 13, 15, 16, 17) ==================== */}
          {activeTab === 'latihan' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: LDK Script Picker & Teleprompter */}
              <div className="lg:col-span-7 space-y-3">
                <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white">
                      Pilih Naskah Praktik LDK SMP
                    </h3>
                    <button
                      type="button"
                      onClick={() => setUseCustomScript((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        useCustomScript
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {useCustomScript ? 'Kembali ke Naskah LDK' : 'Tulis Naskah Sendiri'}
                    </button>
                  </div>

                  {!useCustomScript ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PRACTICE_SCRIPTS.map((script) => (
                          <button
                            key={script.id}
                            type="button"
                            onClick={() => setSelectedScriptId(script.id)}
                            className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              selectedScriptId === script.id
                                ? 'bg-sky-950/70 border-sky-500 text-white'
                                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                                {script.slideRef}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {script.durationSec} dtk
                              </span>
                            </div>
                            <p className="text-xs font-bold mt-0.5 leading-snug">{script.title}</p>
                          </button>
                        ))}
                      </div>

                      {/* Topic quick selector for Slide 15 (Praktik 1: Bicara Satu Menit) */}
                      {activeScript.id === 'praktik1_slide15' && (
                        <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 p-3 space-y-2">
                          <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                            Pilih 1 dari 5 Topik Praktik 1 (Slide 15)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {ONE_MINUTE_TOPICS.map((topic, idx) => (
                              <button
                                key={topic}
                                type="button"
                                onClick={() => setSelectedOneMinTopicIdx(idx)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                                  selectedOneMinTopicIdx === idx
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400'
                                }`}
                              >
                                {idx + 1}. {topic}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <textarea
                      value={customScriptText}
                      onChange={(e) => setCustomScriptText(e.target.value)}
                      rows={4}
                      placeholder="Ketik naskah pidato, sambutan, atau arahan rapat OSIS di sini..."
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  )}

                  {/* Teleprompter Display */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="font-bold text-slate-200">
                        Teleprompter Praktik — Panduan Tampil
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={teleprompterAutoScroll}
                            onChange={(e) => setTeleprompterAutoScroll(e.target.checked)}
                            className="accent-sky-500"
                          />
                          <span>Auto-gulir</span>
                        </label>
                        <div className="inline-flex items-center gap-1.5">
                          <span>Kecepatan</span>
                          <input
                            type="range"
                            min={12}
                            max={60}
                            value={teleprompterSpeed}
                            onChange={(e) => setTeleprompterSpeed(Number(e.target.value))}
                            className="w-20 accent-sky-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      ref={teleprompterRef}
                      className="h-52 overflow-y-auto rounded-xl bg-slate-900 border border-slate-700/90 p-4 space-y-3"
                    >
                      {currentPracticeLines.length > 0 ? (
                        currentPracticeLines.map((line, idx) => (
                          <p
                            key={`${idx}-${line.slice(0, 14)}`}
                            className="text-base sm:text-lg font-semibold text-white leading-relaxed"
                          >
                            {line}
                          </p>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">
                          Tulis naskah di atas untuk menampilkannya di teleprompter.
                        </p>
                      )}
                    </div>
                    {!useCustomScript && (
                      <p className="text-[11px] text-amber-300 font-medium">
                        Tips Fasilitator: {activeScript.tips}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Mic Equalizer, Volume Coach & WPM Analyzer */}
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        Monitor Suara &amp; Timer Langsung
                      </h3>
                      <p className={`text-xs font-bold mt-0.5 ${volumeGuidance.tone}`}>
                        {volumeGuidance.label}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 font-mono text-sm font-bold text-white">
                      <Timer className="w-3.5 h-3.5 text-sky-400" />
                      <span>
                        {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                        {String(elapsedSec % 60).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* 16-Bar Live Frequency Visualizer */}
                  <div className="h-24 rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-end justify-between gap-1">
                    {micBars.map((bar, idx) => {
                      const barColor =
                        bar > 78
                          ? 'bg-rose-500'
                          : bar >= 24
                          ? 'bg-emerald-400'
                          : 'bg-sky-500/70';
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-t-sm transition-all duration-75 ${barColor}`}
                          style={{ height: `${bar}%` }}
                        />
                      );
                    })}
                  </div>

                  {/* Live Metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Volume
                      </p>
                      <p className="text-lg font-extrabold text-white mt-0.5">{micLevel}%</p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Tempo (KPM)
                      </p>
                      <p
                        className={`text-lg font-extrabold mt-0.5 ${
                          liveWpm === 0
                            ? 'text-slate-300'
                            : liveWpm >= 105 && liveWpm <= 145
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {liveWpm || '--'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Filler
                      </p>
                      <p
                        className={`text-lg font-extrabold mt-0.5 ${
                          fillerCount === 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {fillerCount}
                      </p>
                    </div>
                  </div>

                  {micError && (
                    <div className="rounded-xl bg-rose-950/60 border border-rose-500/50 p-3 text-xs text-rose-200">
                      {micError}
                    </div>
                  )}

                  {/* Start / Stop Buttons */}
                  <div className="flex items-center gap-2">
                    {!isPracticing ? (
                      <button
                        type="button"
                        onClick={() => void startPracticeSession()}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        <span>Mulai Latihan Mikrofon</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopPracticeSession}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <MicOff className="w-4 h-4" />
                        <span>Selesai Latihan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setElapsedSec(0);
                        setSpokenTranscript('');
                        setFillerCount(0);
                        if (teleprompterRef.current) teleprompterRef.current.scrollTop = 0;
                      }}
                      title="Reset statistik latihan"
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Live Transcript Preview */}
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Transkrip Langsung</span>
                      <span>{spokenWords} kata</span>
                    </div>
                    <p className="text-xs text-slate-200 min-h-[48px] max-h-24 overflow-y-auto leading-relaxed">
                      {spokenTranscript ||
                        'Tekan "Mulai Latihan Mikrofon" lalu bacakan naskah dengan jelas untuk melihat deteksi kata, kecepatan (KPM), dan kata pengisi (eee/anu).'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: PEMANASAN 4 GAYA (SLIDE 2), 3 EMOSI (SLIDE 9) & ARTIKULASI ==================== */}
          {activeTab === 'artikulasi' && (
            <div className="space-y-4">
              {/* Slide 2 Interactive Warm-Up Trainer */}
              <div className="rounded-2xl bg-slate-950/90 border border-amber-500/40 p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      SLIDE 2 · PEMANASAN BERANI BICARA!
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-white">
                      Ucapkan Kalimat Latihan dengan 4 Ekspresi Berbeda
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      goToSlide(2);
                      void handleTriggerRobotTeach('joe');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Minta JOE Pimpin Pemanasan</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WARMUP_EXPRESSION_MODES.map((mode, idx) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActiveWarmupIdx(idx)}
                      className={`px-3 py-2 rounded-xl border text-xs font-extrabold text-left transition-colors cursor-pointer ${
                        activeWarmupIdx === idx
                          ? mode.colorClass
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 text-center space-y-2">
                  <p className="text-xl sm:text-2xl font-black text-white tracking-wide">
                    &ldquo;{WARMUP_SENTENCE}&rdquo;
                  </p>
                  <p className="text-xs font-semibold text-amber-300">
                    Arahan Gaya: {WARMUP_EXPRESSION_MODES[activeWarmupIdx]?.cue}
                  </p>
                </div>
              </div>

              {/* Slide 9 Interactive 3-Emotion Trainer */}
              <div className="rounded-2xl bg-slate-950/90 border border-sky-500/35 p-4 sm:p-5 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  SLIDE 9 · LATIHAN TEKNIK 1: SUARA YANG MEYAKINKAN
                </p>
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  Ucapkan Satu Kalimat dengan Tiga Emosi: Semangat, Tenang, Meyakinkan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {VOCAL_EMOTION_MODES.map((mode, idx) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActiveEmotionIdx(idx)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        activeEmotionIdx === idx
                          ? mode.colorClass
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <p className="text-xs font-black">{mode.label}</p>
                      <p className="text-[11px] opacity-90 mt-1">{mode.cue}</p>
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-3 text-center">
                  <p className="text-sm sm:text-base font-bold text-white">
                    &ldquo;Kita mungkin masih SMP, tetapi kita tidak terlalu muda untuk membawa
                    perubahan.&rdquo;
                  </p>
                </div>
              </div>

              {/* Tongue Twisters for Crisp Articulation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {TONGUE_TWISTER_DRILLS.map((drill) => {
                  const selected = drill.id === activeDrill.id;
                  return (
                    <button
                      key={drill.id}
                      type="button"
                      onClick={() => {
                        setActiveDrillId(drill.id);
                        setDrillCountdown(0);
                      }}
                      className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-sky-950/60 border-sky-500 text-white'
                          : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                          {drill.level} · {drill.focus}
                        </span>
                        <span className="text-[11px] text-slate-400">Target {drill.targetSec} dtk</span>
                      </div>
                      <p className="text-sm font-bold mt-2 leading-relaxed">{drill.text}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Tantangan Artikulasi Aktif · {activeDrill.focus}
                  </p>
                  <p className="text-sm font-extrabold text-white mt-1">{activeDrill.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDrillCountdown(drillCountdown > 0 ? 0 : activeDrill.targetSec)
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 ${
                    drillCountdown > 0
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-sky-600 hover:bg-sky-500 text-white'
                  }`}
                >
                  {drillCountdown > 0 ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Hentikan ({drillCountdown} dtk)</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Mulai Timer {activeDrill.targetSec} Detik</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: PENILAIAN PRAKTIK 100 POIN (SLIDE 18) & REFLEKSI (SLIDE 19) ==================== */}
          {activeTab === 'rubrik' && (
            <div className="space-y-4">
              {/* Exact Slide 18 100-Point Scoring Form */}
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                      SLIDE 18 · PENILAIAN PRAKTIK PUBLIC SPEAKING (TOTAL 100)
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                      Penilaian Praktik Peserta LDK SMP
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Penilaian bertujuan memberi umpan balik, bukan membuat peserta takut tampil.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={studentPracticeName}
                    onChange={(e) => setStudentPracticeName(e.target.value)}
                    placeholder="Nama peserta LDK (opsional)"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 sm:w-64"
                  />
                </div>

                <div className="space-y-2.5">
                  {SPEAKING_RUBRIC_CRITERIA.map((criterion) => {
                    const current = rubricScores[criterion.id] ?? 0;
                    const quickSteps = [
                      Math.round(criterion.maxScore * 0.5),
                      Math.round(criterion.maxScore * 0.7),
                      Math.round(criterion.maxScore * 0.85),
                      criterion.maxScore,
                    ];
                    return (
                      <div
                        key={criterion.id}
                        className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between sm:justify-start gap-2">
                            <p className="text-xs sm:text-sm font-bold text-white">
                              {criterion.label}
                            </p>
                            <span className="text-xs font-black text-amber-300">
                              {current} / {criterion.maxScore}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {criterion.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="range"
                            min={0}
                            max={criterion.maxScore}
                            value={current}
                            onChange={(e) =>
                              setRubricScores((prev) => ({
                                ...prev,
                                [criterion.id]: Number(e.target.value),
                              }))
                            }
                            aria-label={`Skor ${criterion.label}`}
                            className="w-24 sm:w-28 accent-sky-500 cursor-pointer"
                          />
                          <div className="flex items-center gap-1">
                            {quickSteps.map((val) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setRubricScores((prev) => ({ ...prev, [criterion.id]: val }))
                                }
                                className={`px-2 py-1 rounded-md text-[11px] font-extrabold border cursor-pointer transition-colors ${
                                  current === val
                                    ? 'bg-sky-600 border-sky-400 text-white'
                                    : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'
                                }`}
                              >
                                {val}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Total 100-Point Result Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-sky-950 via-slate-900 to-emerald-950 border border-sky-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                      <Award className="w-6 h-6 text-amber-300" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        {studentPracticeName.trim()
                          ? `Hasil Penilaian · ${studentPracticeName.trim()}`
                          : 'Skor Total Praktik Public Speaking'}
                      </p>
                      <p className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                        {rubricPredicate}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-3xl font-black text-emerald-400">{rubricTotal}</span>
                    <span className="text-sm font-bold text-slate-400"> / 100</span>
                  </div>
                </div>
              </div>

              {/* Slide 19 Reflection & Commitment Interactive Card */}
              <div className="rounded-2xl bg-slate-950/90 border border-teal-500/40 p-4 sm:p-5 space-y-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-teal-300">
                    SLIDE 19 · REFLEKSI DAN KOMITMEN
                  </p>
                  <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                    BERANI BICARA • BERANI MEMIMPIN • BERANI BERUBAH
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {REFLECTION_QUESTIONS.map((question, idx) => (
                    <div key={question} className="space-y-1">
                      <label className="block text-xs font-bold text-slate-200">
                        {idx + 1}. {question}
                      </label>
                      <input
                        type="text"
                        value={reflectionAnswers[idx] ?? ''}
                        onChange={(e) =>
                          setReflectionAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                        }
                        placeholder="Tulis komitmen singkatmu..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
