import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Moon,
  Pause,
  Play,
  Plus,
  Radio,
  Shuffle,
  Timer,
  X,
} from 'lucide-react';

export interface ActiveClassTimer {
  id: number;
  label: string;
  totalSeconds: number;
}

export type RandomPickPurpose =
  | 'pimpin_doa'
  | 'pertanyaan_materi'
  | 'jawab_pertanyaan'
  | 'maju_presentasi'
  | 'umum';

export interface PickedStudentSpotlight {
  id?: number;
  studentName: string;
  studentNumber: number;
  className: string;
  purpose?: RandomPickPurpose;
  frontStatus?: 'waiting' | 'at_front';
  materialTopic?: string;
}

interface JarvisHudOverlaysProps {
  wakeWordBanner: string | null;
  isLive: boolean;
  isJarvisMode: boolean;
  isTeachingStandby?: boolean;
  isSlideOpen?: boolean;
  assistantName?: string;
  isSpeaking: boolean;
  voiceProfileActive: boolean;
  activeTimer: ActiveClassTimer | null;
  pickedStudent: PickedStudentSpotlight | null;
  onWakeJoe?: () => void;
  onCloseTimer: () => void;
  onCloseSpotlight: () => void;
  onAutoDismissSpotlight?: () => void;
  onRerollStudent: (className: string, purpose?: RandomPickPurpose) => void;
  onConfirmStudentAtFront?: (student: PickedStudentSpotlight) => void;
  onConfirmStandby?: () => void;
}

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 1500);
  } catch {
    // ignore audio chime failure
  }
}

export const JarvisHudOverlays: React.FC<JarvisHudOverlaysProps> = ({
  isLive,
  isTeachingStandby = false,
  isSlideOpen = false,
  assistantName = 'JOE',
  activeTimer,
  pickedStudent,
  isSpeaking,
  onWakeJoe,
  onCloseTimer,
  onCloseSpotlight,
  onAutoDismissSpotlight,
  onRerollStudent,
  onConfirmStudentAtFront,
  onConfirmStandby,
}) => {
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const spokeDuringSpotlightRef = useRef<boolean>(false);
  const dismissSpotlightRef = useRef<() => void>(onAutoDismissSpotlight ?? onCloseSpotlight);
  dismissSpotlightRef.current = onAutoDismissSpotlight ?? onCloseSpotlight;

  useEffect(() => {
    if (!activeTimer) {
      setRemainingSec(0);
      setPaused(false);
      return;
    }
    setRemainingSec(activeTimer.totalSeconds);
    setPaused(false);
  }, [activeTimer]);

  useEffect(() => {
    if (!activeTimer || paused || remainingSec <= 0) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer, paused, remainingSec]);

  // Auto-dismiss student callout card smoothly once the robot finishes announcing the picked student
  // (applies to prayer leader AND random student questioning without canceling front-camera watch or standby confirmation)
  const spotlightId = pickedStudent?.id ?? null;
  useEffect(() => {
    if (spotlightId === null) {
      spokeDuringSpotlightRef.current = false;
      return;
    }
    spokeDuringSpotlightRef.current = false;
    // Fallback max visibility (10s) so the callout card never stays stuck on screen
    const fallbackId = window.setTimeout(() => {
      dismissSpotlightRef.current();
    }, 10000);
    return () => window.clearTimeout(fallbackId);
  }, [spotlightId]);

  useEffect(() => {
    if (spotlightId === null) return;
    if (isSpeaking) {
      spokeDuringSpotlightRef.current = true;
      return;
    }
    if (spokeDuringSpotlightRef.current) {
      // Robot finished calling out the student -> auto-close card smoothly after 2.2s
      const closeId = window.setTimeout(() => {
        dismissSpotlightRef.current();
      }, 2200);
      return () => window.clearTimeout(closeId);
    }
  }, [isSpeaking, spotlightId]);

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  const isMaterialQuiz = pickedStudent?.purpose === 'pertanyaan_materi';
  const isWaitingAtFront = isMaterialQuiz && pickedStudent?.frontStatus !== 'at_front';
  const wakeLabel =
    assistantName === 'JOE & JORA'
      ? 'Halo JOE / Halo JORA'
      : assistantName === 'JORA'
      ? 'Halo JORA'
      : 'Halo JOE';

  return (
    <>
      {/* Stage Standby Indicator when robot is in Standby Mode without SlideBoard visible */}
      {isLive && isTeachingStandby && !isSlideOpen && (
        <div className="absolute top-3 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/92 border border-amber-400/45 shadow-xl text-xs text-amber-200">
          <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-semibold">
            {assistantName} Standby · Panggil &ldquo;{wakeLabel}&rdquo;
          </span>
          {onWakeJoe && (
            <button
              type="button"
              onClick={onWakeJoe}
              className="inline-flex items-center gap-1 ml-1 px-2.5 py-0.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer transition-colors"
            >
              <Radio className="w-3 h-3" />
              <span>Aktifkan</span>
            </button>
          )}
        </div>
      )}

      {/* Top-Right Live Classroom Countdown Timer HUD */}
      {activeTimer && (
        <div className="absolute top-3 right-4 z-20 w-60 rounded-2xl bg-slate-950/92 border border-sky-500/50 shadow-2xl p-3.5 text-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Timer className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-xs font-bold text-sky-200 truncate">
                {activeTimer.label}
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseTimer}
              aria-label="Tutup timer"
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className={`text-center font-mono text-3xl font-extrabold tabular-nums tracking-wider my-1 ${
              remainingSec === 0
                ? 'text-amber-400'
                : remainingSec <= 15
                ? 'text-rose-400'
                : 'text-white'
            }`}
          >
            {mins}:{secs}
          </div>

          {remainingSec === 0 && (
            <div className="text-center text-[11px] font-bold text-amber-300 mb-2">
              Waktu selesai!
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{paused ? 'Lanjut' : 'Jeda'}</span>
            </button>
            <button
              type="button"
              onClick={() => setRemainingSec((s) => s + 60)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>1 mnt</span>
            </button>
          </div>
        </div>
      )}

      {/* Non-Blocking Student Spotlight Card (Top-Right, Never Covers Robot's Face) */}
      {pickedStudent && (
        <div
          className={`absolute right-4 z-30 w-[min(92%,340px)] rounded-2xl bg-slate-950/94 border-2 shadow-2xl p-3.5 text-center transition-all ${
            activeTimer ? 'top-44' : 'top-3'
          } ${
            pickedStudent.purpose === 'pimpin_doa'
              ? 'border-emerald-400/80'
              : isMaterialQuiz
              ? isWaitingAtFront
                ? 'border-sky-400/85'
                : 'border-emerald-400/85'
              : 'border-amber-400/75'
          }`}
        >
          <div
            className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-1 ${
              pickedStudent.purpose === 'pimpin_doa'
                ? 'text-emerald-300'
                : isMaterialQuiz
                ? isWaitingAtFront
                  ? 'text-sky-300'
                  : 'text-emerald-300'
                : 'text-amber-300'
            }`}
          >
            <span>
              {pickedStudent.purpose === 'pimpin_doa'
                ? `Pemimpin Doa · Kelas ${pickedStudent.className}`
                : isMaterialQuiz
                ? `Pertanyaan Materi · Kelas ${pickedStudent.className}`
                : `Pilihan Acak · Kelas ${pickedStudent.className}`}
            </span>
            <button
              type="button"
              onClick={onCloseSpotlight}
              aria-label="Tutup kartu siswa terpilih"
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-lg font-extrabold text-white mt-0.5">
            {pickedStudent.studentName}
          </div>
          <div className="text-xs text-sky-300">
            Nomor Absen #{pickedStudent.studentNumber}
          </div>

          {pickedStudent.purpose === 'pimpin_doa' ? (
            <div className="mt-2 px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-xs font-semibold text-emerald-200">
              Silakan maju ke depan kelas untuk memimpin doa saat ini
            </div>
          ) : isMaterialQuiz ? (
            <div className="mt-2.5 space-y-2">
              {pickedStudent.materialTopic && (
                <div className="text-[11px] font-medium text-slate-300 line-clamp-1">
                  Materi: <span className="text-amber-200 font-semibold">{pickedStudent.materialTopic}</span>
                </div>
              )}

              {isWaitingAtFront ? (
                <>
                  <div className="px-3 py-2 rounded-xl bg-sky-950/85 border border-sky-400/45 text-xs font-semibold text-sky-100 flex items-center justify-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>Menunggu siswa berdiri di depan kelas...</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-0.5">
                    {onConfirmStudentAtFront && (
                      <button
                        type="button"
                        onClick={() => onConfirmStudentAtFront(pickedStudent)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sudah di Depan · Tanya</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRerollStudent(pickedStudent.className, pickedStudent.purpose)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold cursor-pointer"
                      title="Acak siswa lain"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Acak</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-950/85 border border-emerald-400/50 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Terdeteksi di Depan Kelas · Pertanyaan Dimulai!</span>
                  </div>
                  <div className="text-[11px] text-amber-200/90 font-medium leading-snug">
                    Robot menunggu konfirmasi Pak Guru Asari sebelum masuk Mode Standby
                  </div>
                  <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                    {onConfirmStandby && (
                      <button
                        type="button"
                        onClick={onConfirmStandby}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Konfirmasi Standby</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRerollStudent(pickedStudent.className, pickedStudent.purpose)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Acak Lain</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCloseSpotlight}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {(pickedStudent.purpose === 'jawab_pertanyaan' ||
                pickedStudent.purpose === 'maju_presentasi') && (
                <div className="text-[11px] text-amber-200/90 font-medium leading-snug">
                  Robot menunggu konfirmasi Pak Guru Asari sebelum masuk Mode Standby
                </div>
              )}
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {onConfirmStandby &&
                  (pickedStudent.purpose === 'jawab_pertanyaan' ||
                    pickedStudent.purpose === 'maju_presentasi') && (
                    <button
                      type="button"
                      onClick={onConfirmStandby}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>Konfirmasi Standby</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => onRerollStudent(pickedStudent.className, pickedStudent.purpose)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Acak Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={onCloseSpotlight}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
