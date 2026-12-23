/**
 * Procedural Web Audio sound effects + lively Indonesian crowd atmosphere engine
 * for all 10 Traditional 3D Games:
 * - Signature physical action SFX per game (Gebuk Bantal whack + water splash,
 *   kerupuk crunch, bamboo egrang clacks, marble bounce, nail-in-bottle clink, etc.)
 * - Robot emotion voices: joyful victory cheer (happy) & cute crying sob (defeat)
 * - Authentic layered hand-clapping applause, crowd roars, & ambient competition buzz
 *
 * Zero external audio files required — runs cleanly offline and respects mute toggles.
 */

export type TraditionalGameSfxMode =
  | 'tarik_tambang'
  | 'panjat_pinang'
  | 'makan_kerupuk'
  | 'balap_karung'
  | 'gebuk_bantal'
  | 'dayung_perahu'
  | 'balap_egrang'
  | 'kelereng_sendok'
  | 'paku_botol'
  | 'balap_bakiak';

export type TraditionalSfxEvent = 'start' | 'action' | 'slip' | 'finish';

export interface TraditionalSfxOptions {
  combo?: number;
  hasWinner?: boolean;
  winnerSide?: 'blue' | 'red' | 'draw';
}

let sfxCtx: AudioContext | null = null;
let sfxMaster: GainNode | null = null;
let sfxNoiseBuffer: AudioBuffer | null = null;
let crowdAmbienceTimer: number | null = null;
let activeTimeouts: number[] = [];

function trackTimeout(fn: () => void, ms: number): void {
  if (typeof window === 'undefined') return;
  const id = window.setTimeout(() => {
    activeTimeouts = activeTimeouts.filter((t) => t !== id);
    fn();
  }, ms);
  activeTimeouts.push(id);
}

export function clearScheduledGameAudio(): void {
  if (typeof window === 'undefined') return;
  activeTimeouts.forEach((id) => window.clearTimeout(id));
  activeTimeouts = [];
}

function ensureSfxGraph(): { ctx: AudioContext; out: AudioNode; noise: AudioBuffer } | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    if (!sfxCtx) {
      sfxCtx = new AudioCtor();
      const compressor = sfxCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, sfxCtx.currentTime);
      compressor.knee.setValueAtTime(18, sfxCtx.currentTime);
      compressor.ratio.setValueAtTime(4, sfxCtx.currentTime);
      compressor.attack.setValueAtTime(0.004, sfxCtx.currentTime);
      compressor.release.setValueAtTime(0.14, sfxCtx.currentTime);

      sfxMaster = sfxCtx.createGain();
      sfxMaster.gain.setValueAtTime(0.84, sfxCtx.currentTime);
      sfxMaster.connect(compressor);
      compressor.connect(sfxCtx.destination);

      // 1.5s reusable white noise buffer for splashes, crunches, whooshes, applause, cheers
      const len = Math.floor(sfxCtx.sampleRate * 1.5);
      sfxNoiseBuffer = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
      const data = sfxNoiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (sfxCtx.state === 'suspended') {
      void sfxCtx.resume().catch(() => {});
    }

    if (!sfxMaster || !sfxNoiseBuffer) return null;
    return { ctx: sfxCtx, out: sfxMaster, noise: sfxNoiseBuffer };
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  out: AudioNode,
  opts: {
    type?: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    offset?: number;
    duration: number;
    gain: number;
    attack?: number;
  }
): void {
  const t = ctx.currentTime + (opts.offset ?? 0);
  const atk = opts.attack ?? 0.008;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(Math.max(20, opts.freqStart), t);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t + opts.duration);
  }
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(opts.gain, t + atk);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration);

  osc.connect(gain);
  gain.connect(out);
  osc.start(t);
  osc.stop(t + opts.duration + 0.03);
}

function playFilteredNoise(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  opts: {
    filterType?: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    offset?: number;
    duration: number;
    gain: number;
    attack?: number;
  }
): void {
  const t = ctx.currentTime + (opts.offset ?? 0);
  const atk = opts.attack ?? 0.01;
  const src = ctx.createBufferSource();
  src.buffer = noise;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType ?? 'bandpass';
  filter.Q.setValueAtTime(opts.q ?? 1.2, t);
  filter.frequency.setValueAtTime(Math.max(40, opts.freqStart), t);
  if (opts.freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), t + opts.duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(opts.gain, t + atk);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(t, Math.random() * 0.4, Math.min(opts.duration + 0.05, 1.45));
  src.stop(t + opts.duration + 0.04);
}

// ==================== SHARED SIGNATURE BUILDING BLOCKS ====================

/** Classic 17-Agustusan referee pea whistle ("PRIIIT!") */
function playWhistle(ctx: AudioContext, out: AudioNode, offset = 0, duration = 0.24, vol = 0.16): void {
  const t = ctx.currentTime + offset;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2750, t);
  osc.frequency.linearRampToValueAtTime(2950, t + 0.05);

  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(34, t);
  lfoGain.gain.setValueAtTime(110, t);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.setValueAtTime(vol * 0.9, t + Math.max(0.02, duration - 0.04));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  osc.connect(gain);
  gain.connect(out);

  osc.start(t);
  lfo.start(t);
  osc.stop(t + duration + 0.03);
  lfo.stop(t + duration + 0.03);
}

/** Realistic layered hand-clap burst for authentic schoolyard applause */
function playSingleClap(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset: number, vol = 0.12): void {
  const centerFreq = 1150 + Math.random() * 950;
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: centerFreq,
    q: 1.9 + Math.random() * 1.4,
    offset,
    duration: 0.042 + Math.random() * 0.024,
    gain: vol,
    attack: 0.002,
  });
}

/** Lively crowd applause with rhythmic individual claps + warm cheering roar */
export function playCrowdApplause(enabled: boolean, durationSec = 1.4, intensity = 1): void {
  if (!enabled) return;
  const graph = ensureSfxGraph();
  if (!graph) return;
  const { ctx, out, noise } = graph;
  playCrowdApplauseInternal(ctx, out, noise, 0, durationSec, intensity);
}

function playCrowdApplauseInternal(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  offset = 0,
  durationSec = 1.2,
  intensity = 1
): void {
  // Warm vocal roar swell underneath
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: 880,
    freqEnd: 1550,
    q: 0.72,
    offset,
    duration: durationSec,
    gain: 0.17 * intensity,
    attack: 0.09,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: 2100,
    freqEnd: 1350,
    q: 0.9,
    offset: offset + 0.04,
    duration: durationSec * 0.9,
    gain: 0.09 * intensity,
    attack: 0.08,
  });

  // Layered individual hand-claps from ~18–28 spectators
  const clapCount = Math.min(34, Math.max(10, Math.floor(durationSec * 22 * intensity)));
  for (let i = 0; i < clapCount; i += 1) {
    const pos = Math.random() * (durationSec * 0.92);
    const fadeEnv = pos < 0.15 ? 0.65 + (pos / 0.15) * 0.35 : 1 - Math.max(0, (pos - durationSec * 0.65) / (durationSec * 0.35)) * 0.65;
    playSingleClap(ctx, out, noise, offset + pos, (0.065 + Math.random() * 0.075) * intensity * fadeEnv);
  }
}

/** Playful schoolyard crowd cheer + celebratory horn toot */
function playCrowdCheer(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset = 0, duration = 1.15, withHorn = false): void {
  playCrowdApplauseInternal(ctx, out, noise, offset, duration, 1.0);
  if (withHorn) {
    // Festive 17-Agustusan toy trumpet ("TERETET!")
    playTone(ctx, out, { type: 'sawtooth', freqStart: 523.25, offset: offset + 0.02, duration: 0.14, gain: 0.065 });
    playTone(ctx, out, { type: 'sawtooth', freqStart: 659.25, offset: offset + 0.17, duration: 0.14, gain: 0.07 });
    playTone(ctx, out, { type: 'sawtooth', freqStart: 783.99, offset: offset + 0.32, duration: 0.34, gain: 0.08 });
  }
}

// ==================== ROBOT EMOTION VOICES (HAPPY & CRYING) ====================

/**
 * Cute expressive robot HAPPY / victory cheer ("YIPPEE! HI-HI-HI! HOREEE!").
 * Distinct pitch profile for JOE (warm tenor) vs JORA (bright soprano).
 */
export function playRobotHappySfx(who: 'joe' | 'jora', enabled: boolean, offsetSec = 0): void {
  if (!enabled) return;
  const graph = ensureSfxGraph();
  if (!graph) return;
  const { ctx, out } = graph;
  playRobotHappyInternal(ctx, out, who, offsetSec);
}

function playRobotHappyInternal(
  ctx: AudioContext,
  out: AudioNode,
  who: 'joe' | 'jora',
  offset = 0
): void {
  const base = who === 'jora' ? 1.24 : 0.94;
  // Bouncy joyful robot giggle/chirps ("Hi-hi-hi! Yippee!")
  playTone(ctx, out, { type: 'triangle', freqStart: 520 * base, freqEnd: 740 * base, offset, duration: 0.12, gain: 0.22 });
  playTone(ctx, out, { type: 'triangle', freqStart: 620 * base, freqEnd: 880 * base, offset: offset + 0.13, duration: 0.12, gain: 0.24 });
  playTone(ctx, out, { type: 'triangle', freqStart: 740 * base, freqEnd: 1120 * base, offset: offset + 0.27, duration: 0.18, gain: 0.25 });

  // Bright celebratory robot laugh trill ("Yeaaay!")
  const trillNotes = [880, 1046, 988, 1175, 1318];
  trillNotes.forEach((n, idx) => {
    playTone(ctx, out, {
      type: 'sine',
      freqStart: n * base,
      freqEnd: n * base * 1.04,
      offset: offset + 0.46 + idx * 0.085,
      duration: idx === trillNotes.length - 1 ? 0.34 : 0.09,
      gain: 0.16,
    });
  });

  // Shimmering sparkle overtone
  playTone(ctx, out, {
    type: 'sine',
    freqStart: 1568 * base,
    freqEnd: 2093 * base,
    offset: offset + 0.62,
    duration: 0.32,
    gain: 0.09,
  });
}

/**
 * Cute comedic robot CRYING / defeat sob ("HUWEEE... hiks... hiks... hiks...").
 * Distinct pitch profile for JOE (lower dramatic wail) vs JORA (cute high cry).
 */
export function playRobotCrySfx(who: 'joe' | 'jora', enabled: boolean, offsetSec = 0): void {
  if (!enabled) return;
  const graph = ensureSfxGraph();
  if (!graph) return;
  const { ctx, out, noise } = graph;
  playRobotCryInternal(ctx, out, noise, who, offsetSec);
}

function playRobotCryInternal(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  who: 'joe' | 'jora',
  offset = 0
): void {
  const base = who === 'jora' ? 1.32 : 0.88;

  // Helper for trembling crying wail with expressive vibrato
  const playWail = (startOffset: number, freqA: number, freqB: number, dur: number, vol: number) => {
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqA * base, t);
    osc.frequency.exponentialRampToValueAtTime(freqB * base, t + dur);

    // Cute trembling crying vibrato (~7.5 Hz)
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(7.5, t);
    lfoGain.gain.setValueAtTime(24 * base, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.045);
    gain.gain.setValueAtTime(vol * 0.86, t + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(out);

    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.04);
    lfo.stop(t + dur + 0.04);
  };

  // Dramatic descending "HUWEEEEE..."
  playWail(offset, 780, 410, 0.55, 0.2);
  // Soft second wail "huweee..."
  playWail(offset + 0.62, 650, 355, 0.44, 0.16);

  // Cute rhythmic sobbing sniffs ("hiks... hiks... hiks...")
  [1.14, 1.44, 1.72].forEach((d, idx) => {
    const vol = 0.12 - idx * 0.022;
    playTone(ctx, out, {
      type: 'sine',
      freqStart: (420 - idx * 25) * base,
      freqEnd: (580 - idx * 30) * base,
      offset: offset + d,
      duration: 0.095,
      gain: vol,
      attack: 0.015,
    });
    // Tiny breath sniff noise
    playFilteredNoise(ctx, out, noise, {
      filterType: 'bandpass',
      freqStart: 2200,
      freqEnd: 3200,
      q: 2.2,
      offset: offset + d + 0.06,
      duration: 0.065,
      gain: 0.055,
    });
  });
}

// ==================== AMBIENT COMPETITION CROWD LOOP ====================

/**
 * Gentle background schoolyard competition ambience: distant cheering swells
 * and occasional sporadic spectator claps while a match is actively playing.
 */
export function startCrowdAmbience(enabled: boolean): void {
  stopCrowdAmbience();
  if (!enabled || typeof window === 'undefined') return;

  const pulse = () => {
    const graph = ensureSfxGraph();
    if (!graph) return;
    const { ctx, out, noise } = graph;
    // Soft sporadic clapping wave + faint excited murmur
    const mode = Math.random();
    if (mode < 0.45) {
      playCrowdApplauseInternal(ctx, out, noise, 0, 0.65 + Math.random() * 0.4, 0.32);
    } else if (mode < 0.8) {
      playFilteredNoise(ctx, out, noise, {
        filterType: 'bandpass',
        freqStart: 760 + Math.random() * 320,
        freqEnd: 1180,
        q: 0.8,
        offset: 0,
        duration: 0.85,
        gain: 0.06,
        attack: 0.18,
      });
    } else {
      // Quick double rhythmic cheer clap ("prok-prok!")
      playSingleClap(ctx, out, noise, 0, 0.075);
      playSingleClap(ctx, out, noise, 0.16, 0.075);
      playSingleClap(ctx, out, noise, 0.32, 0.08);
    }
    crowdAmbienceTimer = window.setTimeout(pulse, 2600 + Math.random() * 2400);
  };

  crowdAmbienceTimer = window.setTimeout(pulse, 1800);
}

export function stopCrowdAmbience(): void {
  if (crowdAmbienceTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(crowdAmbienceTimer);
    crowdAmbienceTimer = null;
  }
}

// ==================== GAME-SPECIFIC PHYSICAL ACTION SFX ====================

/** Plump cotton pillow swing whoosh + soft heavy "BUK!" whack + feather puff */
function playPillowWhack(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  offset = 0,
  power = 1
): void {
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: 380,
    freqEnd: 1450,
    q: 1.4,
    offset,
    duration: 0.13,
    gain: 0.19 * power,
    attack: 0.035,
  });

  const hit = offset + 0.11;
  playTone(ctx, out, {
    type: 'sine',
    freqStart: 195 * (power > 1 ? 1.08 : 1),
    freqEnd: 52,
    offset: hit,
    duration: 0.18,
    gain: 0.42 * power,
    attack: 0.004,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'lowpass',
    freqStart: 680,
    freqEnd: 180,
    q: 1.1,
    offset: hit,
    duration: 0.14,
    gain: 0.34 * power,
    attack: 0.005,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: 2400,
    freqEnd: 1100,
    q: 1.8,
    offset: hit + 0.025,
    duration: 0.22,
    gain: 0.14 * power,
    attack: 0.015,
  });
}

/** Big dramatic pool water splash ("BYUUUUR!") + bubbly droplets */
function playBigWaterSplash(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset = 0): void {
  playTone(ctx, out, {
    type: 'sine',
    freqStart: 150,
    freqEnd: 38,
    offset,
    duration: 0.24,
    gain: 0.38,
    attack: 0.006,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: 1800,
    freqEnd: 480,
    q: 0.85,
    offset,
    duration: 0.62,
    gain: 0.44,
    attack: 0.012,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'highpass',
    freqStart: 2600,
    freqEnd: 1400,
    offset: offset + 0.02,
    duration: 0.48,
    gain: 0.2,
    attack: 0.015,
  });
  [0.24, 0.35, 0.47, 0.6].forEach((d, idx) => {
    playTone(ctx, out, {
      type: 'sine',
      freqStart: 320 + idx * 95,
      freqEnd: 580 + idx * 120,
      offset: offset + d,
      duration: 0.09,
      gain: 0.09,
      attack: 0.01,
    });
  });
}

/** Resonant hollow bamboo clack ("KTOK!") */
function playBambooClack(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset: number, pitch = 460, vol = 0.28): void {
  playTone(ctx, out, {
    type: 'triangle',
    freqStart: pitch,
    freqEnd: pitch * 0.72,
    offset,
    duration: 0.085,
    gain: vol,
    attack: 0.002,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: pitch * 2.1,
    q: 6.5,
    offset,
    duration: 0.05,
    gain: vol * 0.9,
    attack: 0.002,
  });
}

/** Crisp wooden clog stomp ("KLOTAK!") for Balap Bakiak */
function playWoodenClack(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset: number, pitch = 300, vol = 0.26): void {
  playTone(ctx, out, {
    type: 'square',
    freqStart: pitch,
    freqEnd: pitch * 0.52,
    offset,
    duration: 0.055,
    gain: vol * 0.35,
    attack: 0.002,
  });
  playFilteredNoise(ctx, out, noise, {
    filterType: 'bandpass',
    freqStart: pitch * 2.8,
    q: 3.8,
    offset,
    duration: 0.065,
    gain: vol,
    attack: 0.002,
  });
}

/** Crispy kerupuk crunch burst ("KRAUK!") */
function playKerupukCrunch(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, offset: number, vol = 0.26): void {
  const crackOffsets = [0, 0.032, 0.068, 0.115];
  crackOffsets.forEach((d, idx) => {
    playFilteredNoise(ctx, out, noise, {
      filterType: 'bandpass',
      freqStart: 2200 + (idx % 2) * 900,
      freqEnd: 1100,
      q: 2.2,
      offset: offset + d,
      duration: 0.048,
      gain: vol * (idx === 0 ? 1 : 0.78),
      attack: 0.002,
    });
  });
}

/** Metallic glass ping/clink (Kelereng & Paku Botol) */
function playGlassClink(ctx: AudioContext, out: AudioNode, offset: number, freq = 1850, dur = 0.24, vol = 0.15): void {
  playTone(ctx, out, { type: 'sine', freqStart: freq, offset, duration: dur, gain: vol, attack: 0.002 });
  playTone(ctx, out, {
    type: 'sine',
    freqStart: freq * 2.41,
    offset,
    duration: dur * 0.45,
    gain: vol * 0.42,
    attack: 0.002,
  });
}

/** Bright brass prize bell ring (Panjat Pinang / Harbor Bell) */
function playPrizeBell(ctx: AudioContext, out: AudioNode, offset = 0, freq = 1046.5, vol = 0.18): void {
  playTone(ctx, out, { type: 'sine', freqStart: freq, offset, duration: 0.48, gain: vol, attack: 0.003 });
  playTone(ctx, out, { type: 'triangle', freqStart: freq * 2, offset, duration: 0.26, gain: vol * 0.38, attack: 0.003 });
  playTone(ctx, out, { type: 'sine', freqStart: freq * 3.01, offset, duration: 0.16, gain: vol * 0.2, attack: 0.002 });
}

// ==================== PUBLIC DISPATCHER ====================

/**
 * Plays authentic procedural sound effects tailored to each of the 10 traditional 3D games,
 * including layered crowd applause, cheering, winner joyful voice, and loser crying voice!
 */
export function playTraditionalGameSfx(
  mode: TraditionalGameSfxMode,
  event: TraditionalSfxEvent,
  enabled: boolean,
  options?: TraditionalSfxOptions
): void {
  if (!enabled) return;
  const graph = ensureSfxGraph();
  if (!graph) return;
  const { ctx, out, noise } = graph;
  const comboBoost = Math.min(1.22, 1 + ((options?.combo ?? 1) - 1) * 0.06);

  // Quick applause & combo sparkle when a robot scores cleanly!
  if (event === 'action') {
    if ((options?.combo ?? 0) >= 2) {
      playTone(ctx, out, {
        type: 'sine',
        freqStart: 660 * comboBoost,
        freqEnd: 990 * comboBoost,
        offset: 0.22,
        duration: 0.16,
        gain: 0.08,
        attack: 0.01,
      });
      playCrowdApplauseInternal(ctx, out, noise, 0.24, 0.72, 0.65);
    } else {
      playCrowdApplauseInternal(ctx, out, noise, 0.28, 0.42, 0.38);
    }
  }

  // Trigger dramatic finish choreography (signature impact + winner HAPPY + loser CRY + roaring applause!)
  if (event === 'finish') {
    const winnerSide: 'blue' | 'red' | 'draw' =
      options?.winnerSide ?? (options?.hasWinner === false ? 'draw' : 'blue');
    const isGebuk = mode === 'gebuk_bantal';
    const emotionDelayMs = isGebuk && winnerSide !== 'draw' ? 780 : 420;

    trackTimeout(() => {
      if (winnerSide === 'blue') {
        playRobotHappyInternal(ctx, out, 'joe', 0);
        playRobotCryInternal(ctx, out, noise, 'jora', 0.42);
      } else if (winnerSide === 'red') {
        playRobotHappyInternal(ctx, out, 'jora', 0);
        playRobotCryInternal(ctx, out, noise, 'joe', 0.42);
      } else {
        playRobotHappyInternal(ctx, out, 'joe', 0);
        playRobotHappyInternal(ctx, out, 'jora', 0.2);
      }
      playCrowdCheer(ctx, out, noise, 0.05, 1.5, true);
    }, emotionDelayMs);
  }

  switch (mode) {
    // 1. GEBUK BANTAL 3D
    case 'gebuk_bantal': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playBambooClack(ctx, out, noise, 0.24, 420, 0.18);
        playCrowdCheer(ctx, out, noise, 0.15, 0.9, false);
      } else if (event === 'action') {
        playPillowWhack(ctx, out, noise, 0, comboBoost);
      } else if (event === 'slip') {
        playBambooClack(ctx, out, noise, 0, 310, 0.22);
        playTone(ctx, out, { type: 'triangle', freqStart: 340, freqEnd: 150, offset: 0.05, duration: 0.28, gain: 0.16 });
      } else {
        // Knockout whack -> cartoon fall whistle -> BIG WATER SPLASH synced at 0.42s!
        if (options?.hasWinner !== false && options?.winnerSide !== 'draw') {
          playPillowWhack(ctx, out, noise, 0, 1.25);
          playTone(ctx, out, { type: 'sine', freqStart: 940, freqEnd: 270, offset: 0.14, duration: 0.28, gain: 0.14 });
          playBigWaterSplash(ctx, out, noise, 0.42);
        } else {
          playWhistle(ctx, out, 0, 0.16, 0.14);
          playWhistle(ctx, out, 0.2, 0.26, 0.14);
        }
      }
      return;
    }

    // 2. TARIK TAMBANG 3D
    case 'tarik_tambang': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.28, 0.16);
        playCrowdCheer(ctx, out, noise, 0.18, 0.95, false);
      } else if (event === 'action') {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 420,
          freqEnd: 780,
          q: 3.4,
          offset: 0,
          duration: 0.18,
          gain: 0.24,
        });
        playTone(ctx, out, { type: 'sine', freqStart: 135, freqEnd: 55, offset: 0.06, duration: 0.16, gain: 0.34 });
      } else if (event === 'slip') {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 900,
          freqEnd: 260,
          q: 1.4,
          offset: 0,
          duration: 0.24,
          gain: 0.22,
        });
        playTone(ctx, out, { type: 'sawtooth', freqStart: 220, freqEnd: 95, offset: 0, duration: 0.2, gain: 0.08 });
      } else {
        playWhistle(ctx, out, 0, 0.15, 0.16);
        playWhistle(ctx, out, 0.2, 0.32, 0.17);
      }
      return;
    }

    // 3. PANJAT PINANG 3D
    case 'panjat_pinang': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.24, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playTone(ctx, out, { type: 'sine', freqStart: 620, freqEnd: 880, offset: 0, duration: 0.07, gain: 0.08 });
        playBambooClack(ctx, out, noise, 0.02, 260, 0.22);
        playBambooClack(ctx, out, noise, 0.11, 330, 0.24);
        playBambooClack(ctx, out, noise, 0.2, 410, 0.26);
      } else if (event === 'slip') {
        playTone(ctx, out, { type: 'sine', freqStart: 680, freqEnd: 155, offset: 0, duration: 0.34, gain: 0.18 });
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 1200,
          freqEnd: 320,
          q: 2.0,
          offset: 0.02,
          duration: 0.32,
          gain: 0.14,
        });
      } else {
        playPrizeBell(ctx, out, 0, 1046.5, 0.2);
        playPrizeBell(ctx, out, 0.16, 1318.5, 0.2);
        playPrizeBell(ctx, out, 0.32, 1568, 0.22);
      }
      return;
    }

    // 4. MAKAN KERUPUK 3D
    case 'makan_kerupuk': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playTone(ctx, out, { type: 'sine', freqStart: 240, freqEnd: 480, offset: 0, duration: 0.09, gain: 0.14 });
        playKerupukCrunch(ctx, out, noise, 0.09, 0.28);
        playKerupukCrunch(ctx, out, noise, 0.25, 0.2);
      } else if (event === 'slip') {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 900,
          freqEnd: 2600,
          q: 2.5,
          offset: 0,
          duration: 0.2,
          gain: 0.18,
        });
        playTone(ctx, out, { type: 'triangle', freqStart: 310, freqEnd: 170, offset: 0.04, duration: 0.2, gain: 0.1 });
      } else {
        playKerupukCrunch(ctx, out, noise, 0, 0.32);
        playWhistle(ctx, out, 0.22, 0.22, 0.14);
      }
      return;
    }

    // 5. BALAP KARUNG 3D
    case 'balap_karung': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.24, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playTone(ctx, out, { type: 'sine', freqStart: 190, freqEnd: 440, offset: 0, duration: 0.11, gain: 0.2 });
        playTone(ctx, out, { type: 'sine', freqStart: 150, freqEnd: 48, offset: 0.12, duration: 0.14, gain: 0.3 });
        playFilteredNoise(ctx, out, noise, {
          filterType: 'lowpass',
          freqStart: 950,
          freqEnd: 260,
          offset: 0.11,
          duration: 0.14,
          gain: 0.18,
        });
      } else if (event === 'slip') {
        playTone(ctx, out, { type: 'triangle', freqStart: 220, freqEnd: 72, offset: 0, duration: 0.22, gain: 0.26 });
        playFilteredNoise(ctx, out, noise, {
          filterType: 'lowpass',
          freqStart: 620,
          offset: 0.02,
          duration: 0.24,
          gain: 0.2,
        });
      } else {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'highpass',
          freqStart: 1600,
          offset: 0,
          duration: 0.09,
          gain: 0.22,
        });
        playWhistle(ctx, out, 0.1, 0.16, 0.15);
        playWhistle(ctx, out, 0.3, 0.28, 0.16);
      }
      return;
    }

    // 6. DAYUNG PERAHU 3D
    case 'dayung_perahu': {
      if (event === 'start') {
        playPrizeBell(ctx, out, 0, 587.33, 0.2);
        playCrowdCheer(ctx, out, noise, 0.18, 0.9, false);
      } else if (event === 'action') {
        playTone(ctx, out, { type: 'sine', freqStart: 260, freqEnd: 110, offset: 0, duration: 0.09, gain: 0.2 });
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 560,
          freqEnd: 1550,
          q: 1.1,
          offset: 0.04,
          duration: 0.26,
          gain: 0.26,
          attack: 0.04,
        });
      } else if (event === 'slip') {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 1100,
          freqEnd: 340,
          q: 1.0,
          offset: 0,
          duration: 0.36,
          gain: 0.26,
        });
      } else {
        playPrizeBell(ctx, out, 0, 783.99, 0.22);
        playBigWaterSplash(ctx, out, noise, 0.18);
      }
      return;
    }

    // 7. BALAP EGRANG 3D
    case 'balap_egrang': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playBambooClack(ctx, out, noise, 0, 440 * comboBoost, 0.3);
        playBambooClack(ctx, out, noise, 0.13, 520 * comboBoost, 0.28);
      } else if (event === 'slip') {
        playBambooClack(ctx, out, noise, 0, 390, 0.24);
        playBambooClack(ctx, out, noise, 0.09, 310, 0.22);
        playBambooClack(ctx, out, noise, 0.19, 250, 0.18);
      } else {
        playBambooClack(ctx, out, noise, 0, 460, 0.28);
        playBambooClack(ctx, out, noise, 0.09, 560, 0.28);
        playWhistle(ctx, out, 0.2, 0.26, 0.16);
      }
      return;
    }

    // 8. KELERENG SENDOK 3D
    case 'kelereng_sendok': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playGlassClink(ctx, out, 0, 1780 * comboBoost, 0.2, 0.14);
        playGlassClink(ctx, out, 0.09, 2240 * comboBoost, 0.22, 0.12);
      } else if (event === 'slip') {
        [0, 0.14, 0.24, 0.31, 0.36].forEach((d, idx) => {
          playGlassClink(ctx, out, d, 2100 - idx * 90, 0.1, 0.16 * (1 - idx * 0.16));
        });
      } else {
        playGlassClink(ctx, out, 0, 1568, 0.25, 0.16);
        playGlassClink(ctx, out, 0.1, 1975, 0.25, 0.16);
        playGlassClink(ctx, out, 0.2, 2637, 0.38, 0.18);
      }
      return;
    }

    // 9. PAKU BOTOL 3D
    case 'paku_botol': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playGlassClink(ctx, out, 0, 2620, 0.16, 0.14);
        playTone(ctx, out, { type: 'sine', freqStart: 980 * comboBoost, offset: 0.03, duration: 0.16, gain: 0.1 });
      } else if (event === 'slip') {
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 1200,
          freqEnd: 460,
          q: 2.4,
          offset: 0,
          duration: 0.2,
          gain: 0.16,
        });
        playGlassClink(ctx, out, 0.12, 860, 0.18, 0.13);
      } else {
        playGlassClink(ctx, out, 0, 2800, 0.12, 0.18);
        playTone(ctx, out, { type: 'sine', freqStart: 420, freqEnd: 680, offset: 0.08, duration: 0.18, gain: 0.22 });
        playGlassClink(ctx, out, 0.14, 1950, 0.32, 0.17);
      }
      return;
    }

    // 10. BALAP BAKIAK 3D
    case 'balap_bakiak': {
      if (event === 'start') {
        playWhistle(ctx, out, 0, 0.22, 0.15);
        playCrowdCheer(ctx, out, noise, 0.16, 0.9, false);
      } else if (event === 'action') {
        playWoodenClack(ctx, out, noise, 0, 290, 0.28);
        playWoodenClack(ctx, out, noise, 0.12, 345, 0.28);
      } else if (event === 'slip') {
        playWoodenClack(ctx, out, noise, 0, 260, 0.24);
        playFilteredNoise(ctx, out, noise, {
          filterType: 'bandpass',
          freqStart: 1050,
          freqEnd: 420,
          q: 2.0,
          offset: 0.05,
          duration: 0.22,
          gain: 0.2,
        });
        playWoodenClack(ctx, out, noise, 0.17, 220, 0.2);
      } else {
        playWoodenClack(ctx, out, noise, 0, 310, 0.28);
        playWoodenClack(ctx, out, noise, 0.09, 360, 0.28);
        playWoodenClack(ctx, out, noise, 0.18, 430, 0.3);
        playWhistle(ctx, out, 0.26, 0.24, 0.16);
      }
      return;
    }
  }
}
