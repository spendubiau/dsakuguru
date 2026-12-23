import React from 'react';
import { useAppThemeMode } from '../lib/themeMode';

export type JoeJoraLoaderVariant = 'boot' | 'teacher' | 'student' | 'inspiration';

interface JoeJoraLoaderProps {
  variant?: JoeJoraLoaderVariant;
  title?: string;
  subtitle?: string;
  overlay?: boolean;
  fadingOut?: boolean;
}

const EMBLEM_LOGO_URL = '/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png';

const VARIANT_COPY: Record<
  JoeJoraLoaderVariant,
  { kicker: string; title: string; subtitle: string; primaryArc: string; secondaryArc: string }
> = {
  boot: {
    kicker: 'Pendidikan Pancasila · SMPN 2 BIAU',
    title: 'JOE & JORA',
    subtitle: 'Menyiapkan Portal Pembelajaran 3D Interaktif...',
    primaryArc: '#0ea5e9',
    secondaryArc: '#f59e0b',
  },
  teacher: {
    kicker: 'Dashboard Ruang Guru · 3D Studio',
    title: 'Membuka Ruang Guru',
    subtitle: 'Menyiapkan Panggung 3D JOE & JORA, Slide & Buku Nilai...',
    primaryArc: '#f59e0b',
    secondaryArc: '#0ea5e9',
  },
  student: {
    kicker: 'Ruang Murid · SMPN 2 BIAU',
    title: 'Membuka Ruang Murid',
    subtitle: 'Menyiapkan Kartu Capaian, Poin Karakter & Tugas...',
    primaryArc: '#0ea5e9',
    secondaryArc: '#10b981',
  },
  inspiration: {
    kicker: 'Ruang Inspirasi · Karya Murid',
    title: 'Membuka Galeri Inspirasi',
    subtitle: 'Menyiapkan Karya Proyek & Refleksi Pancasila...',
    primaryArc: '#ec4899',
    secondaryArc: '#f59e0b',
  },
};

export const JoeJoraLoader: React.FC<JoeJoraLoaderProps> = ({
  variant = 'boot',
  title,
  subtitle,
  overlay = false,
  fadingOut = false,
}) => {
  const { isDay } = useAppThemeMode();
  const copy = VARIANT_COPY[variant];
  const resolvedTitle = title || copy.title;
  const resolvedSubtitle = subtitle || copy.subtitle;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`${
        overlay ? 'fixed inset-0 z-[120]' : 'min-h-dvh w-full'
      } flex flex-col items-center justify-center p-6 overflow-hidden select-none transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${
        isDay
          ? 'bg-gradient-to-br from-slate-50 via-white to-amber-50/70 text-slate-900'
          : 'bg-slate-950 text-slate-100'
      }`}
    >
      {/* Subtle ambient radial aura behind emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-80 h-80 rounded-full blur-3xl opacity-35"
        style={{
          background: isDay
            ? `radial-gradient(circle, ${copy.secondaryArc}40 0%, ${copy.primaryArc}20 55%, transparent 75%)`
            : `radial-gradient(circle, ${copy.primaryArc}38 0%, ${copy.secondaryArc}22 52%, transparent 75%)`,
        }}
      />

      {/* Signature 3-Ring Orbital Songket + JOE & JORA Emblem Spinner */}
      <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
        {/* Layer 1: Outer Golden Songket Geometric Star Ring (slow clockwise) */}
        <svg
          viewBox="0 0 180 180"
          className="jj-spin-slow absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r="82"
            fill="none"
            stroke={isDay ? 'rgba(217, 119, 6, 0.25)' : 'rgba(251, 191, 36, 0.22)'}
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          {/* 8 Songket Buol diamond star ticks around outer perimeter */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 90 90)`}>
              <polygon
                points="90,3 93.5,9 90,15 86.5,9"
                fill={deg % 90 === 0 ? '#f59e0b' : isDay ? '#0284c7' : '#38bdf8'}
                opacity={deg % 90 === 0 ? '0.95' : '0.65'}
              />
            </g>
          ))}
        </svg>

        {/* Layer 2: Middle Dual-Arc Kinetic Orbital Ring (counter-clockwise with glowing comets) */}
        <svg
          viewBox="0 0 180 180"
          className="jj-spin-reverse absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`jjArcPrimary-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={copy.primaryArc} stopOpacity="1" />
              <stop offset="100%" stopColor={copy.primaryArc} stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id={`jjArcSecondary-${variant}`} x1="100%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={copy.secondaryArc} stopOpacity="1" />
              <stop offset="100%" stopColor={copy.secondaryArc} stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Primary orbital arc (JOE / Mode accent) */}
          <circle
            cx="90"
            cy="90"
            r="66"
            fill="none"
            stroke={`url(#jjArcPrimary-${variant})`}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="118 298"
            strokeDashoffset="0"
          />
          {/* Secondary opposite orbital arc (Songket Gold / JORA accent) */}
          <circle
            cx="90"
            cy="90"
            r="66"
            fill="none"
            stroke={`url(#jjArcSecondary-${variant})`}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="118 298"
            strokeDashoffset="-208"
          />
          {/* Leading comet pearls */}
          <circle cx="156" cy="90" r="4.2" fill={copy.primaryArc} />
          <circle cx="24" cy="90" r="4.2" fill={copy.secondaryArc} />
        </svg>

        {/* Layer 3: Inner Precision Compass Ring */}
        <svg
          viewBox="0 0 180 180"
          className="jj-spin-medium absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r="53"
            fill="none"
            stroke={isDay ? 'rgba(15, 23, 42, 0.14)' : 'rgba(226, 232, 240, 0.16)'}
            strokeWidth="1.5"
            strokeDasharray="16 10 4 10"
          />
        </svg>

        {/* Center Floating JOE & JORA Adat Buol Medallion */}
        <div
          className={`jj-float-emblem relative z-10 w-22 h-22 sm:w-24 sm:h-24 rounded-full p-1.5 shadow-xl border-2 flex items-center justify-center overflow-hidden ${
            isDay
              ? 'bg-white border-amber-400/80 shadow-amber-500/15'
              : 'bg-white border-amber-400/90 shadow-sky-500/20'
          }`}
        >
          <img
            src={EMBLEM_LOGO_URL}
            alt="Logo JOE dan JORA Pakaian Adat Buol"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
      </div>

      {/* 5-Bar Rhythmic Harmonic Equalizer Wave (Compositor scaleY) */}
      <div className="mt-5 flex items-center justify-center gap-1.5 h-5" aria-hidden="true">
        {[
          { color: '#0ea5e9', delay: '0s' },
          { color: '#38bdf8', delay: '0.12s' },
          { color: '#f59e0b', delay: '0.24s' },
          { color: '#fb7185', delay: '0.36s' },
          { color: '#f43f5e', delay: '0.48s' },
        ].map((bar, idx) => (
          <span
            key={idx}
            className="jj-wave-bar block w-1 h-4 rounded-full"
            style={{
              backgroundColor: bar.color,
              animationDelay: bar.delay,
            }}
          />
        ))}
      </div>

      {/* Clean Editorial Typography (Zero Pill Clutter) */}
      <div className="mt-4 text-center max-w-sm space-y-1.5">
        <div
          className={`text-[11px] font-semibold tracking-wide ${
            isDay ? 'text-amber-700' : 'text-amber-300/90'
          }`}
        >
          {copy.kicker}
        </div>
        <h2
          className={`text-lg sm:text-xl font-extrabold tracking-tight ${
            isDay ? 'text-slate-900' : 'text-white'
          }`}
        >
          {resolvedTitle}
        </h2>
        <p
          className={`text-xs sm:text-sm leading-relaxed ${
            isDay ? 'text-slate-600' : 'text-slate-400'
          }`}
        >
          {resolvedSubtitle}
        </p>
      </div>

      {/* Sleek Kinetic Progress Rail */}
      <div
        aria-hidden="true"
        className={`mt-5 w-48 sm:w-56 h-1.5 rounded-full overflow-hidden ${
          isDay ? 'bg-slate-200/90' : 'bg-slate-800/90'
        }`}
      >
        <div
          className="jj-shimmer-bar h-full w-1/2 rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${copy.primaryArc} 35%, ${copy.secondaryArc} 70%, transparent 100%)`,
          }}
        />
      </div>
    </div>
  );
};
