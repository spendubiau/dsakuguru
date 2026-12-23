import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Volume2, VolumeX } from 'lucide-react';
import type { RobotAnimationState, RobotCastMode } from './RobotStage3D';
import type { RobotCharacterId } from '../lib/robotTextures';
import type { RobotFacialMood } from '../lib/speechSentiment';

const LazyRobotStage3D = React.lazy(() =>
  import('./RobotStage3D').then((m) => ({ default: m.RobotStage3D }))
);

export interface GreetingTurn {
  speaker: 'joe' | 'jora';
  text: string;
}

interface PortalRobotGreetingStageProps {
  /** Lines spoken in sequence by JOE (Charon) and JORA (Aoede) */
  turns: GreetingTurn[];
  /** Optional accessibility label for collapsed bar / container */
  badgeLabel?: string;
  /** Deprecated visual prop kept optional for call-site compatibility (never rendered on 3D canvas) */
  subtitle?: string;
  /** Height Tailwind classes for the 3D canvas area */
  stageHeightClass?: string;
  /** Attempt to auto-speak on mount using JOE & JORA's locked Gemini voices */
  autoGreetOnMount?: boolean;
  /** Allow collapsing the 3D stage to save space on mobile */
  collapsible?: boolean;
  /** Pause & mute greeting audio immediately (e.g. while microphone voice verification modal is open) */
  paused?: boolean;
  /** Optional click handler to customize greeting when clicking JOE or JORA */
  singleClickTurns?: {
    joe: string;
    jora: string;
  };
  /** Visual framing style: default boxed dark stage or seamless editorial landing showcase */
  variant?: 'default' | 'editorial';
  /** Solid hex color so 3D robots stand directly on the page background */
  solidBackgroundColor?: string | null;
  /** Incrementing signal to toggle greeting playback from an external button */
  externalGreetSignal?: number;
  /** Notifies parent when robot audio fetching/speaking changes */
  onSpeakingStateChange?: (state: { isSpeaking: boolean; isFetching: boolean }) => void;
}

// Module-level cache of fetched WAV bytes so navigating back & forth replays instantly
const clientAudioBytesCache = new Map<string, ArrayBuffer>();
const inflightAudioRequests = new Map<string, Promise<ArrayBuffer | null>>();
let clientTtsBackoffUntilMs = 0;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function fetchRobotTtsWavBytes(
  speaker: 'joe' | 'jora',
  text: string,
  ignoreBackoff = false
): Promise<ArrayBuffer | null> {
  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (!cleanText) return null;
  const cacheKey = `${speaker}:${cleanText}`;
  const cached = clientAudioBytesCache.get(cacheKey);
  if (cached) return cached;

  if (!ignoreBackoff && Date.now() < clientTtsBackoffUntilMs) {
    return null;
  }

  const existingPromise = inflightAudioRequests.get(cacheKey);
  if (existingPromise) return existingPromise;

  const reqPromise = (async () => {
    try {
      const res = await fetch('/api/robot-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speaker, text: cleanText }),
      });
      if (res.status === 429) {
        clientTtsBackoffUntilMs = Date.now() + 60_000;
        return null;
      }
      if (res.status === 503) {
        clientTtsBackoffUntilMs = Date.now() + 15_000;
        return null;
      }
      if (!res.ok) return null;
      const data = (await res.json()) as { audioBase64?: string };
      if (!data.audioBase64) return null;
      clientTtsBackoffUntilMs = 0;
      const buf = base64ToArrayBuffer(data.audioBase64);
      if (clientAudioBytesCache.size >= 40) {
        const firstKey = clientAudioBytesCache.keys().next().value;
        if (firstKey) clientAudioBytesCache.delete(firstKey);
      }
      clientAudioBytesCache.set(cacheKey, buf);
      return buf;
    } catch {
      return null;
    } finally {
      inflightAudioRequests.delete(cacheKey);
    }
  })();

  inflightAudioRequests.set(cacheKey, reqPromise);
  return reqPromise;
}

export const PortalRobotGreetingStage: React.FC<PortalRobotGreetingStageProps> = ({
  turns,
  stageHeightClass = 'h-64 sm:h-72 lg:h-80',
  autoGreetOnMount = false,
  collapsible = false,
  paused = false,
  singleClickTurns,
  variant = 'default',
  solidBackgroundColor = null,
  externalGreetSignal = 0,
  onSpeakingStateChange,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [robotState, setRobotState] = useState<RobotAnimationState>('standby');
  const [speakingRobot, setSpeakingRobot] = useState<RobotCastMode>('joe');
  const [facialMood, setFacialMood] = useState<RobotFacialMood>('smile');
  const [cuteGestureSignal, setCuteGestureSignal] = useState<number>(1);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [isFetchingAudio, setIsFetchingAudio] = useState(false);
  const [awaitingGestureUnlock, setAwaitingGestureUnlock] = useState(false);

  const speechLevelRef = useRef<number>(0);
  const eqBandsRef = useRef<number[]>([0.12, 0.12, 0.12, 0.12, 0.12]);
  const animFrameRef = useRef<number | null>(null);
  const runTokenRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const pendingAutoSequenceRef = useRef<GreetingTurn[] | null>(null);
  const hasAutoGreetedRef = useRef<boolean>(false);
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    return audioCtxRef.current;
  }, []);

  const stopMeterLoop = useCallback(() => {
    if (animFrameRef.current !== null) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    speechLevelRef.current = 0;
    eqBandsRef.current = [0.12, 0.12, 0.12, 0.12, 0.12];
  }, []);

  const stopCurrentAudioSource = useCallback(() => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.onended = null;
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // ignore already stopped source
      }
      activeSourceRef.current = null;
    }
  }, []);

  const stopGreeting = useCallback(() => {
    runTokenRef.current += 1;
    pendingAutoSequenceRef.current = null;
    setAwaitingGestureUnlock(false);
    stopCurrentAudioSource();
    stopMeterLoop();
    setIsFetchingAudio(false);
    setIsSpeakingAudio(false);
    setRobotState('standby');
    setFacialMood('smile');
  }, [stopCurrentAudioSource, stopMeterLoop]);

  const startAnalyserMeterLoop = useCallback(
    (analyser: AnalyserNode) => {
      stopMeterLoop();
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(freqData);
        // Compute voice-band energy (roughly 120Hz..3800Hz)
        let total = 0;
        const bands = [0, 0, 0, 0, 0];
        const binCount = Math.min(freqData.length, 48);
        const step = Math.max(1, Math.floor(binCount / 5));

        for (let i = 1; i < binCount; i++) {
          const val = freqData[i] / 255;
          total += val;
          const bIdx = Math.min(4, Math.floor((i - 1) / step));
          if (val > bands[bIdx]) bands[bIdx] = val;
        }

        const avg = binCount > 1 ? total / (binCount - 1) : 0;
        speechLevelRef.current = Math.min(1, Math.max(0.08, avg * 2.4));
        eqBandsRef.current = bands.map((v) => Math.min(1, Math.max(0.14, v * 1.35)));
        animFrameRef.current = window.requestAnimationFrame(tick);
      };
      animFrameRef.current = window.requestAnimationFrame(tick);
    },
    [stopMeterLoop]
  );

  const playTurnsSequence = useCallback(
    async (sequence: GreetingTurn[], isAutoAttempt = false) => {
      if (sequence.length === 0 || pausedRef.current) return;
      stopGreeting();
      const myToken = runTokenRef.current;

      // Warm up & prefetch all turns in parallel so JOE -> JORA transition has zero gap
      setIsFetchingAudio(true);
      const prefetchedPromises = sequence.map((turn) =>
        fetchRobotTtsWavBytes(turn.speaker, turn.text)
      );

      const ctx = getOrCreateAudioContext();
      if (!ctx) {
        setIsFetchingAudio(false);
        return;
      }

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Autoplay blocked until first gesture
        }
      }

      if (runTokenRef.current !== myToken) return;

      // If browser still holds AudioContext suspended before user interaction, queue playback
      // so the very first pointer/key interaction immediately plays JOE & JORA's locked voices.
      if (ctx.state !== 'running') {
        setIsFetchingAudio(false);
        if (isAutoAttempt) {
          pendingAutoSequenceRef.current = sequence;
          setAwaitingGestureUnlock(true);
        }
        return;
      }

      setAwaitingGestureUnlock(false);

      for (let i = 0; i < sequence.length; i++) {
        if (runTokenRef.current !== myToken) return;
        const turn = sequence[i];
        setIsFetchingAudio(true);
        const wavBytes = await prefetchedPromises[i];
        if (runTokenRef.current !== myToken) return;
        setIsFetchingAudio(false);

        if (!wavBytes) continue;

        let audioBuffer: AudioBuffer;
        try {
          // decodeAudioData detaches its input ArrayBuffer, so pass a copy
          audioBuffer = await ctx.decodeAudioData(wavBytes.slice(0));
        } catch {
          continue;
        }
        if (runTokenRef.current !== myToken) return;

        setSpeakingRobot(turn.speaker);
        setRobotState('speaking');
        setFacialMood('smile');
        setCuteGestureSignal((s) => s + 1);
        setIsSpeakingAudio(true);

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        activeSourceRef.current = source;

        startAnalyserMeterLoop(analyser);

        await new Promise<void>((resolve) => {
          source.onended = () => {
            if (activeSourceRef.current === source) {
              activeSourceRef.current = null;
            }
            resolve();
          };
          try {
            source.start(0);
          } catch {
            resolve();
          }
        });

        stopMeterLoop();
        if (runTokenRef.current !== myToken) return;

        // Short natural breath between JOE and JORA
        if (i < sequence.length - 1) {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 180));
        }
      }

      if (runTokenRef.current === myToken) {
        setIsFetchingAudio(false);
        setIsSpeakingAudio(false);
        setRobotState('standby');
        setFacialMood('smile');
      }
    },
    [getOrCreateAudioContext, startAnalyserMeterLoop, stopGreeting, stopMeterLoop]
  );

  // Immediately silence portal greeting whenever paused (e.g., Ruang Guru voice gate is open)
  useEffect(() => {
    if (paused) {
      stopGreeting();
    }
  }, [paused, stopGreeting]);

  // Auto-greet on mount (and prefetch audio immediately)
  useEffect(() => {
    if (paused || !autoGreetOnMount || hasAutoGreetedRef.current || turns.length === 0) return;
    hasAutoGreetedRef.current = true;
    const t = window.setTimeout(() => {
      if (!pausedRef.current) {
        void playTurnsSequence(turns, true);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [autoGreetOnMount, paused, playTurnsSequence, turns]);

  // Unlock pending auto-greeting automatically on the very first user gesture anywhere on screen
  useEffect(() => {
    if (!awaitingGestureUnlock || paused) return;
    const handleFirstGesture = (ev: Event) => {
      if (pausedRef.current) return;
      const target = ev.target as HTMLElement | null;
      if (target && target.closest('[data-suppress-portal-greet="true"]')) {
        pendingAutoSequenceRef.current = null;
        setAwaitingGestureUnlock(false);
        return;
      }
      const queued = pendingAutoSequenceRef.current;
      pendingAutoSequenceRef.current = null;
      setAwaitingGestureUnlock(false);
      if (queued && queued.length > 0) {
        void playTurnsSequence(queued, false);
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [awaitingGestureUnlock, paused, playTurnsSequence]);

  // Clean up audio & RAF on unmount
  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      stopCurrentAudioSource();
      stopMeterLoop();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopCurrentAudioSource, stopMeterLoop]);

  const lastExternalSignalRef = useRef<number>(externalGreetSignal);
  useEffect(() => {
    if (externalGreetSignal === lastExternalSignalRef.current) return;
    lastExternalSignalRef.current = externalGreetSignal;
    if (isSpeakingAudio || isFetchingAudio) {
      stopGreeting();
    } else {
      void playTurnsSequence(turns, false);
    }
  }, [externalGreetSignal, isFetchingAudio, isSpeakingAudio, playTurnsSequence, stopGreeting, turns]);

  useEffect(() => {
    onSpeakingStateChange?.({ isSpeaking: isSpeakingAudio, isFetching: isFetchingAudio });
  }, [isFetchingAudio, isSpeakingAudio, onSpeakingStateChange]);

  const handleRobotClick = useCallback(
    (clicked?: RobotCharacterId) => {
      if (clicked && singleClickTurns) {
        void playTurnsSequence([{ speaker: clicked, text: singleClickTurns[clicked] }], false);
        return;
      }
      void playTurnsSequence(turns, false);
    },
    [playTurnsSequence, singleClickTurns, turns]
  );

  if (isCollapsed) {
    return (
      <div className="rounded-2xl bg-slate-900/90 border border-sky-500/35 px-3 py-2 flex items-center justify-between gap-3">
        <img
          src="/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png"
          alt="JOE & JORA"
          className="w-8 h-8 rounded-xl object-contain bg-white p-0.5 border border-amber-400/60 shrink-0"
        />
        <button
          type="button"
          onClick={() => {
            setIsCollapsed(false);
            window.setTimeout(() => void playTurnsSequence(turns, false), 180);
          }}
          aria-label="Tampilkan 3D JOE dan JORA"
          className="p-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const isEditorial = variant === 'editorial';

  return (
    <div
      className={
        isEditorial
          ? `relative w-full ${stageHeightClass} overflow-hidden`
          : `relative w-full ${stageHeightClass} rounded-3xl overflow-hidden border border-amber-400/35 shadow-2xl bg-slate-950`
      }
      style={isEditorial && solidBackgroundColor ? { backgroundColor: solidBackgroundColor } : undefined}
    >
      {/* Pure, Text-Free Live 3D JOE & JORA Canvas */}
      <Suspense
        fallback={
          <div
            className={`relative w-full h-full flex items-center justify-center ${
              isEditorial ? '' : 'bg-slate-950'
            }`}
            style={isEditorial && solidBackgroundColor ? { backgroundColor: solidBackgroundColor } : undefined}
          >
            <img
              src="/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png"
              alt="3D JOE & JORA"
              referrerPolicy="no-referrer"
              className={
                isEditorial
                  ? 'w-full h-full object-contain p-6 opacity-90'
                  : 'w-full h-full object-contain bg-white/95 p-6 opacity-90'
              }
            />
            <div
              className={`absolute inset-0 flex items-center justify-center ${
                isEditorial ? 'bg-transparent' : 'bg-slate-950/35'
              }`}
            >
              <Loader2
                className={`w-7 h-7 animate-spin ${
                  isEditorial ? 'text-[#7B3B13]' : 'text-amber-300'
                }`}
              />
            </div>
          </div>
        }
      >
        <LazyRobotStage3D
          robotState={robotState}
          facialMood={facialMood}
          activeRobots="both"
          speakingRobot={speakingRobot}
          costumeMode="adat_buol"
          speechLevelRef={speechLevelRef}
          eqBandsRef={eqBandsRef}
          isSlideOpen={false}
          cuteGestureSignal={cuteGestureSignal}
          isLive={isSpeakingAudio}
          solidBackgroundColor={solidBackgroundColor}
          onRobotClick={handleRobotClick}
        />
      </Suspense>

      {/* Discreet Icon-Only Controls (ZERO text overlay on the 3D screen) */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (isSpeakingAudio || isFetchingAudio) {
              stopGreeting();
            } else {
              void playTurnsSequence(turns, false);
            }
          }}
          aria-label={isSpeakingAudio ? 'Hentikan suara JOE dan JORA' : 'Putar sapaan JOE dan JORA'}
          title={isSpeakingAudio ? 'Hentikan suara' : 'Putar sapaan JOE & JORA'}
          className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
            isEditorial
              ? isSpeakingAudio
                ? 'bg-[#7B3B13] hover:bg-[#642F0E] border-[#7B3B13] text-[#FDFBF7] shadow-md'
                : 'bg-[#FDFBF7]/90 hover:bg-[#F3ECE1] border-[#D7CBB9] text-[#5C2B0E] shadow-sm'
              : `backdrop-blur-md shadow-lg ${
                  isSpeakingAudio
                    ? 'bg-rose-600/85 hover:bg-rose-500 border-rose-300/40 text-white'
                    : awaitingGestureUnlock
                    ? 'bg-emerald-600/90 hover:bg-emerald-500 border-emerald-300/50 text-white animate-pulse'
                    : 'bg-slate-950/65 hover:bg-slate-900/90 border-white/15 text-amber-300'
                }`
          }`}
        >
          {isFetchingAudio ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isSpeakingAudio ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        {collapsible && (
          <button
            type="button"
            onClick={() => {
              stopGreeting();
              setIsCollapsed(true);
            }}
            aria-label="Sembunyikan panggung 3D"
            title="Sembunyikan sementara"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-950/65 hover:bg-slate-900/90 backdrop-blur-md border border-white/15 text-slate-200 cursor-pointer shadow-lg"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
