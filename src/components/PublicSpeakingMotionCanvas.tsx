import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { PublicSpeakingModuleId } from '../data/publicSpeakingData';

interface PublicSpeakingMotionCanvasProps {
  moduleId: PublicSpeakingModuleId;
}

type BreathPhase = 'inhale' | 'hold' | 'exhale';

const BREATH_SEQUENCE: { phase: BreathPhase; label: string; seconds: number; hint: string }[] = [
  { phase: 'inhale', label: 'Tarik Napas', seconds: 4, hint: 'Hidung · Perut mengembang pelan' },
  { phase: 'hold', label: 'Tahan Tenang', seconds: 4, hint: 'Bahu rileks · Senyum tipis' },
  { phase: 'exhale', label: 'Hembus Perlahan', seconds: 6, hint: 'Mulut · Lepaskan rasa grogi' },
];

export const PublicSpeakingMotionCanvas: React.FC<PublicSpeakingMotionCanvasProps> = ({
  moduleId,
}) => {
  // Module 1: Formula 3V
  const [confidenceLevel, setConfidenceLevel] = useState<number>(85);
  const [focusedV, setFocusedV] = useState<'visual' | 'vokal' | 'verbal'>('visual');

  // Module 2: Napas Diafragma 4-4-6
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathPhaseIndex, setBreathPhaseIndex] = useState<number>(0);
  const [breathRemaining, setBreathRemaining] = useState<number>(4);
  const [breathCycles, setBreathCycles] = useState<number>(0);

  // Module 3: Vokal & Tempo
  const [wpm, setWpm] = useState<number>(125);
  const [intonationEnergy, setIntonationEnergy] = useState<number>(78);
  const [waveTick, setWaveTick] = useState<number>(0);

  // Module 4: Postur & Kontak Mata
  const [activeZone, setActiveZone] = useState<0 | 1 | 2>(1);
  const [autoSweep, setAutoSweep] = useState<boolean>(true);
  const [openPosture, setOpenPosture] = useState<boolean>(true);

  // Module 5: Struktur P-I-P Timeline (0..180 seconds)
  const [speechSec, setSpeechSec] = useState<number>(22);
  const [timelinePlaying, setTimelinePlaying] = useState<boolean>(false);

  // Reset running timers cleanly when switching module
  useEffect(() => {
    setBreathRunning(false);
    setTimelinePlaying(false);
  }, [moduleId]);

  // Breathing 4-4-6 loop
  useEffect(() => {
    if (moduleId !== 'napas_diafragma' || !breathRunning) return;
    const timer = window.setInterval(() => {
      setBreathRemaining((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhaseIndex((idx) => {
          const nextIdx = (idx + 1) % BREATH_SEQUENCE.length;
          if (nextIdx === 0) {
            setBreathCycles((c) => c + 1);
          }
          setBreathRemaining(BREATH_SEQUENCE[nextIdx].seconds);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [moduleId, breathRunning]);

  // Live vocal waveform subtle animation tick
  useEffect(() => {
    if (moduleId !== 'vokal_intonasi') return;
    const timer = window.setInterval(() => {
      setWaveTick((t) => (t + 1) % 360);
    }, 90);
    return () => window.clearInterval(timer);
  }, [moduleId]);

  // Eye contact 3-zone automatic sweep (every 2.6 seconds)
  useEffect(() => {
    if (moduleId !== 'postur_kontak_mata' || !autoSweep) return;
    const timer = window.setInterval(() => {
      setActiveZone((z) => ((z + 1) % 3) as 0 | 1 | 2);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [moduleId, autoSweep]);

  // Speech 3-minute timeline playback (accelerated 3 sec/tick so classroom sees full arc smoothly)
  useEffect(() => {
    if (moduleId !== 'struktur_pip' || !timelinePlaying) return;
    const timer = window.setInterval(() => {
      setSpeechSec((s) => (s >= 180 ? 0 : s + 3));
    }, 260);
    return () => window.clearInterval(timer);
  }, [moduleId, timelinePlaying]);

  // Module 3: Compute dynamic pitch wave SVG path
  const vocalWavePath = useMemo(() => {
    const pts: string[] = [];
    const freqScale = 0.03 + ((wpm - 80) / 110) * 0.05;
    const amp = 8 + (intonationEnergy / 100) * 44;
    const phase = waveTick * 0.16;
    for (let x = 20; x <= 540; x += 8) {
      const normalized = (x - 20) / 520;
      const envelope = Math.sin(normalized * Math.PI);
      const emphasisBoost =
        Math.abs(normalized - 0.34) < 0.1 || Math.abs(normalized - 0.72) < 0.12 ? 1.38 : 1;
      const y =
        115 -
        Math.sin(x * freqScale + phase) * amp * envelope * emphasisBoost -
        Math.cos(x * freqScale * 0.48 - phase * 0.6) * (amp * 0.32) * envelope;
      pts.push(`${x === 20 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [wpm, intonationEnergy, waveTick]);

  // Module 5: Audience attention curve helper (0..180s -> attention 35..96)
  const getAttentionValue = (sec: number): number => {
    if (sec <= 30) {
      // Strong opening hook rise
      return 64 + (sec / 30) * 28;
    }
    if (sec <= 95) {
      // Mid-speech gentle dip unless boosted by interactive question at 95s
      const p = (sec - 30) / 65;
      return 92 - Math.sin(p * Math.PI * 0.85) * 26;
    }
    if (sec <= 135) {
      // Mid-story / question re-engagement peak
      const p = (sec - 95) / 40;
      return 70 + Math.sin(p * Math.PI * 0.5) * 20;
    }
    // Closing punch & Call to Action surge
    const p = (sec - 135) / 45;
    return 86 + p * 10;
  };

  const attentionPath = useMemo(() => {
    const pts: string[] = [];
    for (let sec = 0; sec <= 180; sec += 4) {
      const x = 44 + (sec / 180) * 492;
      const att = getAttentionValue(sec);
      const y = 200 - ((att - 30) / 70) * 145;
      pts.push(`${sec === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  // ==================== RENDER MODULE 1: FORMULA 3V ====================
  if (moduleId === 'formula_3v') {
    const isConfident = confidenceLevel >= 65;
    const isNeutral = confidenceLevel >= 35 && confidenceLevel < 65;
    const eyeSweepAngle = isConfident ? 0 : isNeutral ? -12 : -28;
    const shoulderTilt = (100 - confidenceLevel) * 0.14;

    const ringItems = [
      {
        key: 'visual' as const,
        label: 'Visual',
        pct: 55,
        radius: 82,
        color: '#0EA5E9',
        summary: 'Postur tegak, senyum, dan kontak mata 3 zona',
      },
      {
        key: 'vokal' as const,
        label: 'Vokal',
        pct: 38,
        radius: 60,
        color: '#10B981',
        summary: 'Volume jelas, intonasi naik-turun, dan jeda tenang',
      },
      {
        key: 'verbal' as const,
        label: 'Verbal',
        pct: 7,
        radius: 38,
        color: '#F59E0B',
        summary: 'Kalimat ringkas dan kata kunci yang mudah diingat',
      },
    ];

    const activeRing = ringItems.find((r) => r.key === focusedV) ?? ringItems[0];

    return (
      <div className="flex flex-col h-full justify-between gap-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center flex-1">
          {/* Animated 3V Concentric Ring Graphic */}
          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-950/70 border border-slate-800 p-4">
            <svg viewBox="0 0 220 220" className="w-full max-w-[230px] h-auto">
              {ringItems.map((ring) => {
                const circ = 2 * Math.PI * ring.radius;
                const targetDash = circ * (1 - ring.pct / 100);
                const selected = focusedV === ring.key;
                return (
                  <g
                    key={ring.key}
                    onClick={() => setFocusedV(ring.key)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx="110"
                      cy="110"
                      r={ring.radius}
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth={selected ? 14 : 11}
                    />
                    <motion.circle
                      cx="110"
                      cy="110"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth={selected ? 14 : 11}
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      initial={{ strokeDashoffset: circ }}
                      animate={{
                        strokeDashoffset: targetDash,
                        opacity: selected ? 1 : 0.65,
                      }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      transform="rotate(-90 110 110)"
                    />
                  </g>
                );
              })}
              <text
                x="110"
                y="105"
                textAnchor="middle"
                className="fill-white text-2xl font-extrabold font-mono"
              >
                {activeRing.pct}%
              </text>
              <text
                x="110"
                y="124"
                textAnchor="middle"
                className="fill-slate-300 text-[11px] font-semibold"
              >
                {activeRing.label}
              </text>
            </svg>

            <div className="flex items-center gap-1.5 mt-2">
              {ringItems.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setFocusedV(r.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    focusedV === r.key
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                  }`}
                >
                  {r.label} {r.pct}%
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-300 text-center mt-2 leading-relaxed">
              {activeRing.summary}
            </p>
          </div>

          {/* Animated Speaker Silhouette + Voice Stability Visualizer */}
          <div className="flex flex-col justify-between rounded-xl bg-slate-950/70 border border-slate-800 p-4 h-full gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Simulasi Penampilan Pembicara</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  isConfident
                    ? 'text-emerald-400'
                    : isNeutral
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {isConfident ? 'Percaya Diri' : isNeutral ? 'Cukup Tenang' : 'Masih Gugup'}
              </span>
            </div>

            <svg viewBox="0 0 260 170" className="w-full h-auto">
              {/* Eye-contact cone */}
              <motion.polygon
                points="105,48 245,16 245,90"
                fill="url(#gazeCone)"
                animate={{
                  opacity: isConfident ? 0.55 : isNeutral ? 0.28 : 0.12,
                  rotate: eyeSweepAngle,
                }}
                style={{ originX: '105px', originY: '48px' }}
                transition={{ duration: 0.45 }}
              />
              <defs>
                <linearGradient id="gazeCone" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Speaker Figure */}
              <motion.g
                animate={{ rotate: shoulderTilt }}
                style={{ originX: '90px', originY: '150px' }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              >
                <circle cx="90" cy="46" r="18" fill="#38BDF8" />
                <path
                  d="M 60 148 C 60 92, 120 92, 120 148 Z"
                  fill="#0284C7"
                  opacity="0.9"
                />
                {/* Gesture arm */}
                <motion.path
                  d="M 114 96 Q 138 92 150 78"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="8"
                  strokeLinecap="round"
                  animate={{
                    d: isConfident
                      ? 'M 114 96 Q 140 88 156 76'
                      : 'M 114 96 Q 120 120 118 136',
                  }}
                  transition={{ duration: 0.45 }}
                />
              </motion.g>

              {/* Voice stability equalizer bars */}
              {[0, 1, 2, 3, 4, 5].map((bar) => {
                const baseH = isConfident ? 24 + ((bar * 13) % 26) : 10 + ((bar * 7) % 12);
                return (
                  <motion.rect
                    key={bar}
                    x={164 + bar * 14}
                    width="8"
                    rx="4"
                    fill={isConfident ? '#10B981' : isNeutral ? '#F59E0B' : '#FB7185'}
                    animate={{
                      height: [baseH * 0.55, baseH, baseH * 0.7],
                      y: [148 - baseH * 0.55, 148 - baseH, 148 - baseH * 0.7],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: isConfident ? 1.1 + bar * 0.08 : 0.45 + bar * 0.05,
                      ease: 'easeInOut',
                    }}
                  />
                );
              })}

              <text x="164" y="164" className="fill-slate-400 text-[10px] font-medium">
                Kestabilan Vokal &amp; Jeda
              </text>
            </svg>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="confidence-slider" className="text-slate-300 font-medium">
                  Tingkat Kesiapan &amp; Ketenangan
                </label>
                <span className="font-mono font-bold text-sky-300 tabular-nums">
                  {confidenceLevel}%
                </span>
              </div>
              <input
                id="confidence-slider"
                type="range"
                min={10}
                max={100}
                value={confidenceLevel}
                onChange={(e) => setConfidenceLevel(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER MODULE 2: NAPAS DIAFRAGMA 4-4-6 ====================
  if (moduleId === 'napas_diafragma') {
    const activePhase = BREATH_SEQUENCE[breathPhaseIndex];
    const scaleTarget =
      activePhase.phase === 'inhale' ? 1.16 : activePhase.phase === 'hold' ? 1.16 : 0.86;
    const phaseColor =
      activePhase.phase === 'inhale'
        ? '#0EA5E9'
        : activePhase.phase === 'hold'
        ? '#F59E0B'
        : '#10B981';

    return (
      <div className="flex flex-col h-full justify-between gap-4">
        <div className="flex-1 rounded-xl bg-slate-950/70 border border-slate-800 p-4 flex flex-col md:flex-row items-center justify-around gap-5">
          {/* Animated Lungs & Diaphragm Motion SVG */}
          <div className="relative flex flex-col items-center">
            <svg viewBox="0 0 260 240" className="w-full max-w-[250px] h-auto">
              {/* Outer circular progress guide */}
              <motion.circle
                cx="130"
                cy="120"
                r="104"
                fill="none"
                stroke={phaseColor}
                strokeWidth="2.5"
                strokeDasharray="6 6"
                animate={{ rotate: breathRunning ? 360 : 0 }}
                transition={{ repeat: Infinity, duration: 14, ease: 'linear' }}
                style={{ originX: '130px', originY: '120px' }}
              />

              {/* Trachea */}
              <rect x="123" y="34" width="14" height="44" rx="7" fill="#334155" />

              {/* Moving oxygen particles */}
              {breathRunning &&
                [0, 1, 2].map((p) => (
                  <motion.circle
                    key={p}
                    cx="130"
                    r="3.5"
                    fill="#38BDF8"
                    animate={{
                      cy:
                        activePhase.phase === 'inhale'
                          ? [34, 96]
                          : activePhase.phase === 'exhale'
                          ? [96, 34]
                          : [72, 76, 72],
                      opacity: [0.2, 1, 0.2],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.2,
                      delay: p * 0.35,
                    }}
                  />
                ))}

              {/* Left & Right Lungs expanding smoothly */}
              <motion.g
                animate={{ scale: scaleTarget }}
                transition={{
                  duration: activePhase.phase === 'inhale' ? 3.8 : activePhase.phase === 'exhale' ? 5.6 : 0.6,
                  ease: 'easeInOut',
                }}
                style={{ originX: '130px', originY: '115px' }}
              >
                <path
                  d="M 122 72 C 92 70, 68 104, 72 146 C 75 162, 108 162, 122 148 Z"
                  fill={phaseColor}
                  fillOpacity="0.28"
                  stroke={phaseColor}
                  strokeWidth="3"
                />
                <path
                  d="M 138 72 C 168 70, 192 104, 188 146 C 185 162, 152 162, 138 148 Z"
                  fill={phaseColor}
                  fillOpacity="0.28"
                  stroke={phaseColor}
                  strokeWidth="3"
                />
              </motion.g>

              {/* Animated Diaphragm Dome */}
              <motion.path
                fill="none"
                stroke="#F59E0B"
                strokeWidth="5"
                strokeLinecap="round"
                animate={{
                  d:
                    activePhase.phase === 'exhale'
                      ? 'M 68 176 Q 130 148 192 176'
                      : 'M 68 176 Q 130 192 192 176',
                }}
                transition={{ duration: 1.4, ease: 'easeInOut' }}
              />
              <text
                x="130"
                y="204"
                textAnchor="middle"
                className="fill-amber-300 text-[11px] font-semibold"
              >
                Otot Diafragma {activePhase.phase === 'exhale' ? 'Naik (Hembus)' : 'Turun (Tarik)'}
              </text>
            </svg>
          </div>

          {/* Live Phase Countdown & Controls */}
          <div className="flex flex-col items-center md:items-start gap-3 max-w-xs">
            <div className="text-xs text-slate-400 font-medium">
              Putaran Selesai: <span className="font-mono font-bold text-white tabular-nums">{breathCycles} / 3</span>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-white tracking-tight">
                {activePhase.label}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{activePhase.hint}</p>
            </div>
            <div
              className="text-5xl font-extrabold font-mono tabular-nums"
              style={{ color: phaseColor }}
            >
              0{breathRemaining}
              <span className="text-base font-sans text-slate-400 ml-1">detik</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBreathRunning((r) => !r)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {breathRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{breathRunning ? 'Jeda Napas' : 'Mulai Latihan 4-4-6'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBreathRunning(false);
                  setBreathPhaseIndex(0);
                  setBreathRemaining(4);
                  setBreathCycles(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulang</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER MODULE 3: VOKAL, INTONASI & TEMPO ====================
  if (moduleId === 'vokal_intonasi') {
    const paceStatus =
      wpm < 105
        ? { label: 'Terlalu Lambat · Risiko Mengantuk', color: 'text-amber-300' }
        : wpm <= 145
        ? { label: 'Ideal Siswa SMP (110–140 KPM)', color: 'text-emerald-400' }
        : { label: 'Terlalu Cepat · Mudah Terpeleset', color: 'text-rose-400' };

    const intonationStatus =
      intonationEnergy < 35
        ? 'Datar / Monoton'
        : intonationEnergy <= 85
        ? 'Dinamis & Menarik'
        : 'Sangat Berapi-api';

    return (
      <div className="flex flex-col h-full justify-between gap-4">
        <div className="flex-1 rounded-xl bg-slate-950/70 border border-slate-800 p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-200">
              Grafik Gelombang Intonasi &amp; Tempo Suara
            </span>
            <span className={`font-bold ${paceStatus.color}`}>{paceStatus.label}</span>
          </div>

          <svg viewBox="0 0 560 205" className="w-full h-auto">
            {/* Horizontal center & guide lines */}
            <line x1="20" y1="115" x2="540" y2="115" stroke="#1E293B" strokeDasharray="4 4" />
            <line x1="20" y1="60" x2="540" y2="60" stroke="#1E293B" strokeOpacity="0.6" />
            <line x1="20" y1="170" x2="540" y2="170" stroke="#1E293B" strokeOpacity="0.6" />

            {/* Highlight zones for stressed power words */}
            <rect x="170" y="34" width="76" height="148" rx="8" fill="#0EA5E9" fillOpacity="0.09" />
            <rect x="366" y="34" width="96" height="148" rx="8" fill="#10B981" fillOpacity="0.09" />

            <text x="208" y="26" textAnchor="middle" className="fill-sky-300 text-[10px] font-bold">
              Tekan: TAHUKAH
            </text>
            <text
              x="414"
              y="26"
              textAnchor="middle"
              className="fill-emerald-300 text-[10px] font-bold"
            >
              Tekan: KITA SEMUA
            </text>

            {/* Live animated vocal curve */}
            <path
              d={vocalWavePath}
              fill="none"
              stroke={wpm > 145 ? '#FB7185' : intonationEnergy < 35 ? '#94A3B8' : '#38BDF8'}
              strokeWidth="4"
              strokeLinecap="round"
            />

            <text x="20" y="196" className="fill-slate-400 text-[11px]">
              "Halo teman-teman, TAHUKAH kalian... kebersihan kelas adalah tanggung jawab KITA SEMUA!"
            </text>
          </svg>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="wpm-slider" className="text-slate-300 font-medium">
                  Kecepatan Bicara
                </label>
                <span className="font-mono font-bold text-white tabular-nums">{wpm} KPM</span>
              </div>
              <input
                id="wpm-slider"
                type="range"
                min={80}
                max={190}
                value={wpm}
                onChange={(e) => setWpm(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="intonation-slider" className="text-slate-300 font-medium">
                  Energi Intonasi ({intonationStatus})
                </label>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {intonationEnergy}%
                </span>
              </div>
              <input
                id="intonation-slider"
                type="range"
                min={10}
                max={100}
                value={intonationEnergy}
                onChange={(e) => setIntonationEnergy(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER MODULE 4: POSTUR & PETA KONTAK MATA ====================
  if (moduleId === 'postur_kontak_mata') {
    const zoneCoords = [
      { id: 0 as const, label: 'Zona Kiri', x: 96, y: 152, angle: -34 },
      { id: 1 as const, label: 'Zona Tengah', x: 240, y: 162, angle: 0 },
      { id: 2 as const, label: 'Zona Kanan', x: 384, y: 152, angle: 34 },
    ];
    const currentZone = zoneCoords[activeZone];

    return (
      <div className="flex flex-col h-full justify-between gap-4">
        <div className="flex-1 rounded-xl bg-slate-950/70 border border-slate-800 p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-200">
              Peta Kontak Mata 3 Zona (3 Detik per Zona)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoSweep((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  autoSweep
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                {autoSweep ? 'Sapuan Otomatis: Aktif' : 'Sapuan Manual'}
              </button>
              <button
                type="button"
                onClick={() => setOpenPosture((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  openPosture
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-700 text-white'
                }`}
              >
                {openPosture ? 'Postur Terbuka ✓' : 'Postur Tertutup ✕'}
              </button>
            </div>
          </div>

          <svg viewBox="0 0 480 215" className="w-full h-auto">
            {/* Rotating Eye-Contact Gaze Beam from Speaker at (240, 44) */}
            <motion.polygon
              points="240,46 186,184 294,184"
              fill="#0EA5E9"
              fillOpacity={openPosture ? 0.22 : 0.08}
              animate={{ rotate: currentZone.angle }}
              style={{ originX: '240px', originY: '46px' }}
              transition={{ type: 'spring', stiffness: 90, damping: 16 }}
            />

            {/* Speaker + Gesture Box indicator */}
            <g>
              {openPosture && (
                <motion.rect
                  x="212"
                  y="24"
                  width="56"
                  height="38"
                  rx="8"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                />
              )}
              <circle cx="240" cy="42" r="14" fill={openPosture ? '#38BDF8' : '#94A3B8'} />
              <text
                x="240"
                y="16"
                textAnchor="middle"
                className="fill-white text-[11px] font-bold"
              >
                Pembicara ({openPosture ? 'Kotak Gestur Terbuka' : 'Menunduk / Tangan di Saku'})
              </text>
            </g>

            {/* 3 Classroom Audience Zones */}
            {zoneCoords.map((zone) => {
              const selected = activeZone === zone.id;
              return (
                <g
                  key={zone.id}
                  onClick={() => {
                    setAutoSweep(false);
                    setActiveZone(zone.id);
                  }}
                  className="cursor-pointer"
                >
                  <motion.rect
                    x={zone.x - 56}
                    y={zone.y - 26}
                    width="112"
                    height="62"
                    rx="12"
                    fill={selected ? '#0369A1' : '#0F172A'}
                    fillOpacity={selected ? 0.45 : 0.9}
                    stroke={selected ? '#38BDF8' : '#334155'}
                    strokeWidth={selected ? 2.5 : 1.5}
                    animate={{ scale: selected ? 1.04 : 1 }}
                    style={{ originX: `${zone.x}px`, originY: `${zone.y}px` }}
                  />
                  {/* Mini student seat dots */}
                  {[-28, 0, 28].map((dx) => (
                    <circle
                      key={dx}
                      cx={zone.x + dx}
                      cy={zone.y - 4}
                      r="6"
                      fill={selected ? '#38BDF8' : '#475569'}
                    />
                  ))}
                  <text
                    x={zone.x}
                    y={zone.y + 22}
                    textAnchor="middle"
                    className={`text-[11px] font-bold ${selected ? 'fill-white' : 'fill-slate-400'}`}
                  >
                    {zone.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="text-xs text-slate-300 text-center">
            {openPosture
              ? `Fokus pandangan saat ini: ${currentZone.label}. Tahan 3 detik lalu sapu lembut ke zona berikutnya.`
              : 'Saat postur membungkuk atau tangan di saku, suara tertahan ke lantai dan koneksi dengan teman berkurang.'}
          </p>
        </div>
      </div>
    );
  }

  // ==================== RENDER MODULE 5: STRUKTUR PIDATO P-I-P ====================
  const activeStage =
    speechSec <= 30
      ? {
          code: 'P · Pembuka (0:00–0:30)',
          tip: 'Salam hangat + Hook pertanyaan ringan untuk mengunci perhatian seluruh kelas.',
          color: '#0EA5E9',
        }
      : speechSec <= 135
      ? {
          code: 'I · Isi Utama (0:30–2:15)',
          tip: 'Sampaikan 2–3 poin penting. Di menit 1:30, selipkan contoh nyata atau pertanyaan singkat agar perhatian naik lagi!',
          color: '#10B981',
        }
      : {
          code: 'P · Penutup Berkesan (2:15–3:00)',
          tip: 'Tutup dengan 1 kalimat rangkuman + ajakan positif + terima kasih dengan senyum mantap.',
          color: '#F59E0B',
        };

  const markerX = 44 + (speechSec / 180) * 492;
  const markerAtt = getAttentionValue(speechSec);
  const markerY = 200 - ((markerAtt - 30) / 70) * 145;
  const mins = Math.floor(speechSec / 60);
  const secs = String(speechSec % 60).padStart(2, '0');

  return (
    <div className="flex flex-col h-full justify-between gap-4">
      <div className="flex-1 rounded-xl bg-slate-950/70 border border-slate-800 p-4 flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Kurva Perhatian Audiens (Pidato 3 Menit SMP)
          </span>
          <span className="font-mono font-bold text-amber-300 tabular-nums">
            {mins}:{secs} / 3:00 · Perhatian {Math.round(markerAtt)}%
          </span>
        </div>

        <svg viewBox="0 0 560 225" className="w-full h-auto">
          {/* Background zone bands */}
          <rect x="44" y="34" width="82" height="166" fill="#0EA5E9" fillOpacity="0.08" />
          <rect x="126" y="34" width="287" height="166" fill="#10B981" fillOpacity="0.06" />
          <rect x="413" y="34" width="123" height="166" fill="#F59E0B" fillOpacity="0.08" />

          {/* Axes */}
          <line x1="44" y1="200" x2="536" y2="200" stroke="#475569" strokeWidth="1.5" />
          <line x1="44" y1="34" x2="44" y2="200" stroke="#475569" strokeWidth="1.5" />

          {/* Stage Labels */}
          <text x="85" y="25" textAnchor="middle" className="fill-sky-300 text-[10px] font-bold">
            PEMBUKA
          </text>
          <text
            x="270"
            y="25"
            textAnchor="middle"
            className="fill-emerald-300 text-[10px] font-bold"
          >
            ISI (2–3 POIN + CERITA NYATA)
          </text>
          <text x="474" y="25" textAnchor="middle" className="fill-amber-300 text-[10px] font-bold">
            PENUTUP
          </text>

          {/* Attention curve */}
          <path
            d={attentionPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Vertical scrubber & glowing dot */}
          <line
            x1={markerX}
            y1="34"
            x2={markerX}
            y2="200"
            stroke={activeStage.color}
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle
            cx={markerX}
            cy={markerY}
            r="7"
            fill={activeStage.color}
            stroke="#0F172A"
            strokeWidth="2.5"
          />

          {/* Time ticks */}
          <text x="44" y="216" className="fill-slate-400 text-[10px] font-mono">
            0:00
          </text>
          <text x="126" y="216" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
            0:30
          </text>
          <text x="290" y="216" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
            1:30
          </text>
          <text x="413" y="216" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
            2:15
          </text>
          <text x="536" y="216" textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
            3:00
          </text>
        </svg>

        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTimelinePlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              {timelinePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{timelinePlaying ? 'Jeda' : 'Putar Alur'}</span>
            </button>
            <input
              type="range"
              min={0}
              max={180}
              value={speechSec}
              onChange={(e) => {
                setTimelinePlaying(false);
                setSpeechSec(Number(e.target.value));
              }}
              aria-label="Garis waktu pidato 3 menit"
              className="flex-1 accent-sky-500 cursor-pointer"
            />
          </div>
          <div className="text-xs text-slate-200 leading-relaxed">
            <span className="font-bold text-white">{activeStage.code}:</span> {activeStage.tip}
          </div>
        </div>
      </div>
    </div>
  );
};
