/**
 * Procedural Web Audio 17-Agustusan Competition Background Music Engine.
 * Zero external file dependencies — produces a cheerful, upbeat Indonesian
 * classroom competition groove (marimba/angklung lead, bouncy parade bass,
 * festive kick + off-beat snare/shaker) with clean start/stop & victory fanfare.
 */

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let stepTimerId: number | null = null;
let currentStep = 0;
let isPlayingMusic = false;
let isMutedFlag = false;

// Note frequencies in Hz (C major festive pentatonic / parade harmony)
const N: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 32-step cheerful 17-Agustusan marimba/angklung melody (2 bars of 16 sixteenth-steps)
const MELODY_PATTERN: (string | null)[] = [
  'C5', null, 'E5', 'G5', 'A5', null, 'G5', null,
  'E5', 'G5', 'E5', 'D5', 'C5', null, 'D5', 'E5',
  'F5', null, 'A5', 'G5', 'E5', null, 'C5', null,
  'D5', 'E5', 'G5', 'E5', 'D5', null, 'G4', null,
  'C5', null, 'E5', 'G5', 'A5', 'G5', 'E5', 'G5',
  'A5', null, 'G5', 'E5', 'D5', null, 'E5', null,
  'F5', 'E5', 'D5', 'C5', 'G4', 'A4', 'C5', 'D5',
  'E5', null, 'D5', null, 'C5', null, null, null,
];

// Festive parade bassline (32 steps x 2 = 64 steps aligned with melody)
const BASS_PATTERN: (string | null)[] = [
  'C3', null, null, null, 'G3', null, null, null,
  'C3', null, null, null, 'G3', null, 'E3', null,
  'F3', null, null, null, 'C3', null, null, null,
  'G3', null, null, null, 'G3', null, 'B3', null,
  'C3', null, null, null, 'G3', null, null, null,
  'A3', null, null, null, 'E3', null, null, null,
  'F3', null, null, null, 'G3', null, null, null,
  'C3', null, 'G3', null, 'C3', null, null, null,
];

// Chord stabs (angklung-style off-beat syncopation)
const CHORD_PATTERN: (string[] | null)[] = [
  null, null, ['C4', 'E4', 'G4'], null, null, null, ['C4', 'E4', 'G4'], null,
  null, null, ['C4', 'E4', 'G4'], null, null, null, ['C4', 'E4', 'G4'], null,
  null, null, ['F4', 'A4', 'C5'], null, null, null, ['C4', 'E4', 'G4'], null,
  null, null, ['G4', 'B4', 'D5'], null, null, null, ['G4', 'B4', 'D5'], null,
  null, null, ['C4', 'E4', 'G4'], null, null, null, ['C4', 'E4', 'G4'], null,
  null, null, ['A4', 'C5', 'E5'], null, null, null, ['E4', 'G4', 'B4'], null,
  null, null, ['F4', 'A4', 'C5'], null, null, null, ['G4', 'B4', 'D5'], null,
  null, null, ['C4', 'E4', 'G4'], null, ['C4', 'E4', 'G4'], null, null, null,
];

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(isMutedFlag ? 0 : 0.22, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);

    // Pre-generate 0.15s filtered noise buffer for snare/shaker percussion
    const bufLen = Math.floor(audioCtx.sampleRate * 0.15);
    noiseBuffer = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function triggerMarimba(ctx: AudioContext, dest: AudioNode, freq: number, time: number, dur: number, vol = 0.24) {
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freq * 2, time);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.18, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(vol, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

  osc.connect(gain);
  overtone.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(dest);

  osc.start(time);
  overtone.start(time);
  osc.stop(time + dur + 0.02);
  overtone.stop(time + dur + 0.02);
}

function triggerBass(ctx: AudioContext, dest: AudioNode, freq: number, time: number, dur: number) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(520, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.24, time + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(time);
  osc.stop(time + dur + 0.02);
}

function triggerChord(ctx: AudioContext, dest: AudioNode, notes: string[], time: number) {
  notes.forEach((n) => {
    const f = N[n];
    if (!f) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.14);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.16);
  });
}

function triggerKick(ctx: AudioContext, dest: AudioNode, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, time);
  osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);

  gain.gain.setValueAtTime(0.36, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + 0.14);
}

function triggerSnareOrShaker(ctx: AudioContext, dest: AudioNode, time: number, accent: boolean) {
  if (!noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(accent ? 1900 : 4800, time);
  filter.Q.setValueAtTime(accent ? 1.2 : 2.5, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(accent ? 0.16 : 0.055, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + (accent ? 0.095 : 0.045));

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(time);
  src.stop(time + 0.11);
}

function scheduleStep() {
  if (!isPlayingMusic || !audioCtx || !masterGain) return;
  if (isMutedFlag) {
    currentStep = (currentStep + 1) % MELODY_PATTERN.length;
    return;
  }

  const now = audioCtx.currentTime + 0.015;
  const idx = currentStep % MELODY_PATTERN.length;
  const beatStep = idx % 8;

  // Kick on 0 & 4, festive offbeat kick on 6
  if (beatStep === 0 || beatStep === 4) {
    triggerKick(audioCtx, masterGain, now);
  }
  // Snare on 2 & 6, light shaker on odd 16ths
  if (beatStep === 2 || beatStep === 6) {
    triggerSnareOrShaker(audioCtx, masterGain, now, true);
  } else if (idx % 2 === 1) {
    triggerSnareOrShaker(audioCtx, masterGain, now, false);
  }

  const melodyNote = MELODY_PATTERN[idx];
  if (melodyNote && N[melodyNote]) {
    triggerMarimba(audioCtx, masterGain, N[melodyNote], now, 0.22, 0.26);
  }

  const bassNote = BASS_PATTERN[idx];
  if (bassNote && N[bassNote]) {
    triggerBass(audioCtx, masterGain, N[bassNote], now, 0.24);
  }

  const chord = CHORD_PATTERN[idx];
  if (chord) {
    triggerChord(audioCtx, masterGain, chord, now);
  }

  currentStep = (currentStep + 1) % MELODY_PATTERN.length;
}

/**
 * Starts the upbeat 17-Agustusan competition background music loop (~136 BPM).
 */
export function startCompetitionMusic(muted = false): void {
  isMutedFlag = muted;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;

  masterGain.gain.cancelScheduledValues(ctx.currentTime);
  masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, ctx.currentTime, 0.08);

  if (isPlayingMusic && stepTimerId !== null) return;
  isPlayingMusic = true;
  currentStep = 0;

  // 136 BPM -> sixteenth note = 60 / 136 / 4 ~= 110ms (bright energetic parade tempo)
  scheduleStep();
  stepTimerId = window.setInterval(scheduleStep, 118);
}

/**
 * Cleanly stops the competition background music loop.
 */
export function stopCompetitionMusic(): void {
  isPlayingMusic = false;
  if (stepTimerId !== null) {
    window.clearInterval(stepTimerId);
    stepTimerId = null;
  }
  if (audioCtx && masterGain) {
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
  }
}

/**
 * Updates mute state smoothly without restarting the groove.
 */
export function setCompetitionMusicMuted(muted: boolean): void {
  isMutedFlag = muted;
  if (audioCtx && masterGain) {
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, audioCtx.currentTime, 0.06);
  }
}

/**
 * Plays a cheerful 17-Agustusan victory trumpet/marimba fanfare when a duel finishes.
 */
export function playCompetitionFanfare(enabled = true): void {
  if (!enabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const fanfareOut = ctx.createGain();
  fanfareOut.gain.value = 0.85;
  fanfareOut.connect(ctx.destination);

  const base = ctx.currentTime + 0.02;
  const fanfare: Array<{ note: string; delay: number; dur: number }> = [
    { note: 'C5', delay: 0.0, dur: 0.14 },
    { note: 'E5', delay: 0.13, dur: 0.14 },
    { note: 'G5', delay: 0.26, dur: 0.16 },
    { note: 'C5', delay: 0.44, dur: 0.14 },
    { note: 'G5', delay: 0.58, dur: 0.16 },
    { note: 'A5', delay: 0.74, dur: 0.55 },
  ];
  fanfare.forEach(({ note, delay, dur }) => {
    const f = N[note];
    if (f) triggerMarimba(ctx, fanfareOut, f, base + delay, dur, 0.36);
  });
}
