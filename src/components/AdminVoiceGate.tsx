import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type { TeacherVoiceProfile } from '../lib/voicePrint';
import { useAppThemeMode } from '../lib/themeMode';

interface AdminVoiceGateProps {
  voiceProfile: TeacherVoiceProfile | null;
  isVerifiedGoogleAdmin: boolean;
  onUnlocked: () => void;
  onSaveVoiceProfile: (profile: TeacherVoiceProfile) => void;
  targetLabel?: string;
  allowSkipEnrollment?: boolean;
}

type GatePhase = 'locked' | 'verifying' | 'verified';

// Keep verified Bearer token strictly in JS memory (never localStorage or sessionStorage)
let inMemoryTeacherBearerToken: string | null = null;

export function getTeacherSessionToken(): string | null {
  return inMemoryTeacherBearerToken;
}

export function clearTeacherSessionToken(): void {
  inMemoryTeacherBearerToken = null;
}

function playVerifySuccessChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const freqs = [587.33, 880];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.11, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // ignore audio chime errors
  }
}

export const AdminVoiceGate: React.FC<AdminVoiceGateProps> = ({
  isVerifiedGoogleAdmin,
  onUnlocked,
  targetLabel = 'Dashboard Admin',
}) => {
  const { isDay } = useAppThemeMode();
  const [phase, setPhase] = useState<GatePhase>('locked');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const unlockTimerRef = useRef<number | null>(null);
  const resolvedRef = useRef<boolean>(false);

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = null;
      }
    };
  }, []);

  const triggerVerifiedUnlock = useCallback(
    (sourceNote: string, token?: string) => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;
      if (token) {
        inMemoryTeacherBearerToken = token;
      }
      setPhase('verified');
      setErrorText(null);
      setNoticeText(sourceNote);
      playVerifySuccessChime();
      unlockTimerRef.current = window.setTimeout(() => {
        unlockTimerRef.current = null;
        onUnlocked();
      }, 380);
    },
    [onUnlocked]
  );

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === 'verifying' || phase === 'verified') return;

    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setErrorText(`Silakan masukkan sandi akses untuk membuka ${targetLabel}.`);
      inputRef.current?.focus();
      return;
    }

    setPhase('verifying');
    setErrorText(null);
    setNoticeText(null);

    try {
      const resp = await fetch('/api/teacher-auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ password: trimmed }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };

      if (resp.ok && data.ok) {
        setPasswordInput('');
        triggerVerifiedUnlock(`Sandi cocok! Membuka ${targetLabel}...`, data.token);
      } else {
        setPhase('locked');
        setErrorText(
          data.error || `Sandi salah. Silakan periksa kembali sandi akses ${targetLabel}.`
        );
        inputRef.current?.select();
      }
    } catch {
      setPhase('locked');
      setErrorText('Gagal menghubungi server verifikasi sandi. Silakan coba lagi.');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-5 sm:p-6 overflow-y-auto">
      <div
        className={`w-full max-w-md rounded-2xl border p-6 space-y-5 text-center shadow-xl ${
          isDay
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-950 border-slate-800 text-white'
        }`}
      >
        {/* Lock / Verified Emblem */}
        <div className="relative mx-auto w-18 h-18 flex items-center justify-center">
          <div
            className={`w-16 h-16 rounded-2xl border flex items-center justify-center transition-colors ${
              phase === 'verified'
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-500'
                : 'bg-amber-500/15 border-amber-400/50 text-amber-500'
            }`}
          >
            {phase === 'verified' ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <Lock className="w-8 h-8" />
            )}
          </div>
        </div>

        <div>
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider mb-2 ${
              isDay
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verifikasi Sandi Guru</span>
          </div>
          <h3 className={`text-base font-extrabold ${isDay ? 'text-slate-900' : 'text-white'}`}>
            {phase === 'verified' ? 'Akses Terverifikasi!' : `Masukkan Sandi ${targetLabel}`}
          </h3>
          <p className={`text-xs mt-1 leading-relaxed ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
            {phase === 'verified'
              ? `Sandi terkonfirmasi. Sedang membuka ${targetLabel}...`
              : `Masukkan sandi akses guru untuk membuka ${targetLabel} dengan aman.`}
          </p>
        </div>

        {/* Password Form */}
        {phase !== 'verified' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-3 text-left">
            <div className="relative">
              <div
                className={`pointer-events-none absolute inset-y-0 left-3.5 flex items-center ${
                  isDay ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                ref={inputRef}
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Masukkan sandi Ruang Guru"
                maxLength={128}
                autoComplete="current-password"
                disabled={phase === 'verifying'}
                className={`w-full pl-10 pr-11 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-500 transition-colors ${
                  isDay
                    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                    : 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className={`absolute inset-y-0 right-2.5 px-1.5 flex items-center cursor-pointer transition-colors ${
                  isDay
                    ? 'text-slate-500 hover:text-slate-800'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {errorText && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isDay
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorText}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={phase === 'verifying'}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-60 text-slate-950 text-sm font-black shadow-md cursor-pointer transition-all"
            >
              {phase === 'verifying' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memeriksa Sandi...</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Buka {targetLabel}</span>
                </>
              )}
            </button>

            {isVerifiedGoogleAdmin && (
              <button
                type="button"
                onClick={() =>
                  triggerVerifiedUnlock(`Terverifikasi via Akun Google. Membuka ${targetLabel}...`)
                }
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors ${
                  isDay
                    ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-emerald-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Masuk Langsung via Akun Google Admin</span>
              </button>
            )}
          </form>
        )}

        {noticeText && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold leading-relaxed border ${
              isDay
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {noticeText}
          </div>
        )}
      </div>
    </div>
  );
};
