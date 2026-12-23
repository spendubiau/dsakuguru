/**
 * High-precision real-time Web Audio speaker biometric voiceprint (v4 True-FFT)
 * (16kHz normalized YIN fundamental pitch + 1024-pt Radix-2 FFT + 24-band Triangular Mel Filterbank
 *  MFCC C1..C12 + 8-prototype multi-vowel vocal-tract model + 16-band integrated spectral timbre).
 *
 * Recognizes Pak Guru Asari reliably across all Indonesian vowels (/a, i, u, e, o/),
 * natural pitch intonation, and classroom mic distances, while cleanly rejecting students
 * and other speakers.
 */

export type VoiceSensitivity = 'longgar' | 'standar' | 'ketat';

export interface TeacherVoiceProfile {
  ownerName: string;
  enrolledAt: string;
  profileVersion?: number; // 2 = legacy Goertzel, 4 = True-FFT 24-Mel 8-prototype multi-vowel model
  sampleFrames: number;
  meanPitchHz: number;
  pitchStdHz: number;
  pitchMinHz?: number;
  pitchMaxHz?: number;
  spectralVector: number[]; // 16 normalized log-energy integrated FFT bands (100Hz..5200Hz)
  cepstralVector?: number[]; // 12 L2-normalized MFCC vocal-tract coefficients (C1..C12)
  vocalPrototypes?: number[][]; // Up to 8 representative 12-dim vocal-tract prototypes across vowels
  spectralPrototypes?: number[][]; // Matching 16-band spectral prototypes across vowels
  centroidMean: number;
  centroidStd?: number;
  zcrMean: number;
  sensitivity: VoiceSensitivity;
}

export interface VoiceFrameFeatures {
  rms: number;
  pitchHz: number; // 0 if unvoiced
  spectralVector: number[]; // length 16
  cepstralVector: number[]; // length 12 (True-FFT Mel-Cepstral vocal-tract shape)
  centroid: number;
  zcr: number;
}

export interface VoiceMatchResult {
  score: number;
  matched: boolean;
  livePitchHz: number;
  cepstralScore: number;
  timbreScore: number;
  pitchScore: number;
  framePassRatio: number;
}

const VOICE_PROFILE_STORAGE_KEY = 'joe_pak_guru_asari_voiceprint_v1';
const ADMIN_VOICE_LOCK_STORAGE_KEY = 'pak_guru_asari_admin_voice_lock_v1';
const ANALYSIS_SAMPLE_RATE = 16000;
const FFT_SIZE = 1024;
const FFT_HALF = FFT_SIZE / 2; // 512 bins (+ Nyquist)

// 16 quasi-Mel frequency band edges (Hz) covering male/female vocal formants (100Hz - 5200Hz)
const BAND_EDGES_HZ = [
  100, 180, 270, 370, 480, 610, 760, 940, 1160, 1420, 1740, 2120, 2580, 3120, 3750, 4450, 5200,
];

// Precomputed Hann window (N=1024)
const HANN_WINDOW = (() => {
  const w = new Float32Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)));
  }
  return w;
})();

// Precomputed bit-reversal & twiddle tables for fast in-place Radix-2 1024-pt FFT
const FFT_BIT_REV = (() => {
  const rev = new Uint16Array(FFT_SIZE);
  const bits = Math.log2(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i++) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = r;
  }
  return rev;
})();

const FFT_COS = (() => {
  const arr = new Float32Array(FFT_HALF);
  for (let i = 0; i < FFT_HALF; i++) {
    arr[i] = Math.cos((-2 * Math.PI * i) / FFT_SIZE);
  }
  return arr;
})();

const FFT_SIN = (() => {
  const arr = new Float32Array(FFT_HALF);
  for (let i = 0; i < FFT_HALF; i++) {
    arr[i] = Math.sin((-2 * Math.PI * i) / FFT_SIZE);
  }
  return arr;
})();

// Reusable scratch buffers for zero-GC real-time FFT
const fftReBuf = new Float32Array(FFT_SIZE);
const fftImBuf = new Float32Array(FFT_SIZE);
const fftPowerBuf = new Float32Array(FFT_HALF + 1);

function hzToMel(hz: number): number {
  return 2595 * Math.log10(1 + hz / 700);
}

function melToHz(mel: number): number {
  return 700 * (Math.pow(10, mel / 2595) - 1);
}

// 24 Triangular Mel Filterbank (100Hz .. 5400Hz) over 1024-pt FFT bins (15.625 Hz/bin)
const NUM_MEL_FILTERS = 24;
const MEL_FILTERBANK: Array<Array<{ bin: number; weight: number }>> = (() => {
  const lowMel = hzToMel(100);
  const highMel = hzToMel(5400);
  const melPoints: number[] = [];
  for (let i = 0; i < NUM_MEL_FILTERS + 2; i++) {
    const mel = lowMel + ((highMel - lowMel) * i) / (NUM_MEL_FILTERS + 1);
    melPoints.push(melToHz(mel));
  }
  const binHz = ANALYSIS_SAMPLE_RATE / FFT_SIZE; // 15.625 Hz
  const filters: Array<Array<{ bin: number; weight: number }>> = [];

  for (let m = 1; m <= NUM_MEL_FILTERS; m++) {
    const fLeft = melPoints[m - 1];
    const fCenter = melPoints[m];
    const fRight = melPoints[m + 1];
    const bStart = Math.max(1, Math.floor(fLeft / binHz));
    const bEnd = Math.min(FFT_HALF, Math.ceil(fRight / binHz));
    const taps: Array<{ bin: number; weight: number }> = [];
    for (let k = bStart; k <= bEnd; k++) {
      const f = k * binHz;
      let w = 0;
      if (f >= fLeft && f <= fCenter && fCenter > fLeft) {
        w = (f - fLeft) / (fCenter - fLeft);
      } else if (f > fCenter && f <= fRight && fRight > fCenter) {
        w = (fRight - f) / (fRight - fCenter);
      }
      if (w > 1e-4) taps.push({ bin: k, weight: w });
    }
    // Guarantee at least 1 bin for narrow low-frequency Mel filters
    if (taps.length === 0) {
      const nearest = Math.max(1, Math.min(FFT_HALF, Math.round(fCenter / binHz)));
      taps.push({ bin: nearest, weight: 1 });
    }
    filters.push(taps);
  }
  return filters;
})();

// Precomputed DCT-II cosine matrix (12 cepstral coefficients C1..C12 over 24 Mel bands)
const DCT_MATRIX: number[][] = (() => {
  const mat: number[][] = [];
  for (let c = 1; c <= 12; c++) {
    const row: number[] = [];
    for (let m = 0; m < NUM_MEL_FILTERS; m++) {
      row.push(Math.cos((Math.PI * c * (m + 0.5)) / NUM_MEL_FILTERS));
    }
    mat.push(row);
  }
  return mat;
})();

export function loadAdminVoiceLockEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(ADMIN_VOICE_LOCK_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveAdminVoiceLockEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(ADMIN_VOICE_LOCK_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadTeacherVoiceProfile(): TeacherVoiceProfile | null {
  try {
    const raw = window.localStorage.getItem(VOICE_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TeacherVoiceProfile;
    if (
      !parsed ||
      !Array.isArray(parsed.spectralVector) ||
      parsed.spectralVector.length !== 16 ||
      typeof parsed.meanPitchHz !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveTeacherVoiceProfile(profile: TeacherVoiceProfile): void {
  try {
    window.localStorage.setItem(VOICE_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function clearTeacherVoiceProfile(): void {
  try {
    window.localStorage.removeItem(VOICE_PROFILE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Normalizes any browser hardware sample rate (48kHz, 44.1kHz, 16kHz) to 16kHz
 * so enrollment and live microphone verification always share identical DSP math.
 */
function normalizeTo16k(samples: Float32Array, sampleRate: number): Float32Array {
  if (!sampleRate || Math.abs(sampleRate - ANALYSIS_SAMPLE_RATE) < 100) {
    return samples;
  }
  const ratio = sampleRate / ANALYSIS_SAMPLE_RATE;
  const outLen = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLen);
  const lastIdx = samples.length - 1;
  for (let i = 0; i < outLen; i++) {
    const srcPos = i * ratio;
    const i0 = Math.floor(srcPos);
    const i1 = i0 < lastIdx ? i0 + 1 : lastIdx;
    const frac = srcPos - i0;
    out[i] = samples[i0] + (samples[i1] - samples[i0]) * frac;
  }
  return out;
}

/**
 * Estimates fundamental vocal pitch (F0, 70Hz - 360Hz) using the YIN algorithm
 * (Cumulative Mean Normalized Difference Function + parabolic interpolation).
 * Eliminates octave-halving false positives (e.g. a 240Hz student mimicking a 120Hz male voice).
 */
function estimatePitchYin16k(samples16k: Float32Array): number {
  const n = Math.min(samples16k.length, FFT_SIZE);
  if (n < 512) return 0;

  const minLag = Math.floor(ANALYSIS_SAMPLE_RATE / 360); // ~44 samples
  const maxLag = Math.min(Math.floor(ANALYSIS_SAMPLE_RATE / 70), Math.floor(n * 0.55)); // ~228 samples
  if (maxLag <= minLag + 4) return 0;

  const windowLen = n - maxLag;
  if (windowLen < 220) return 0;

  const diff = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    for (let j = 0; j < windowLen; j += 2) {
      const delta = samples16k[j] - samples16k[j + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  // Cumulative mean normalized difference function (CMNDF)
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 1e-9 ? (diff[tau] * tau) / runningSum : 1;
  }

  // Find the FIRST valley below YIN aperiodicity threshold (0.20)
  const YIN_THRESHOLD = 0.20;
  let bestTau = -1;
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (cmndf[tau] < YIN_THRESHOLD) {
      while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  // Fallback to global minimum ONLY if clearly periodic (< 0.28)
  if (bestTau === -1) {
    let minVal = 1;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        bestTau = tau;
      }
    }
    if (minVal > 0.28 || bestTau <= minLag) return 0;
  }

  // Parabolic interpolation around bestTau for sub-sample pitch accuracy
  let refinedTau = bestTau;
  if (bestTau > minLag && bestTau < maxLag) {
    const s0 = cmndf[bestTau - 1];
    const s1 = cmndf[bestTau];
    const s2 = cmndf[bestTau + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      refinedTau = bestTau + (s2 - s0) / denom;
    }
  }

  if (refinedTau <= 0) return 0;
  const hz = ANALYSIS_SAMPLE_RATE / refinedTau;
  return hz >= 68 && hz <= 370 ? hz : 0;
}

/**
 * In-place 1024-pt Radix-2 FFT computing smooth power spectrum (513 bins at 15.625 Hz resolution).
 * Completely eliminates narrow-band Goertzel harmonic-comb aliasing when pitch fluctuates!
 */
function computePowerSpectrum1024(samples16k: Float32Array): Float32Array {
  const len = Math.min(samples16k.length, FFT_SIZE);

  // Pre-emphasis (0.95) + Hann window + bit-reversal permutation
  let prev = 0;
  for (let i = 0; i < FFT_SIZE; i++) {
    let val = 0;
    if (i < len) {
      const s = samples16k[i];
      const pre = s - 0.95 * prev;
      prev = s;
      val = pre * HANN_WINDOW[i];
    }
    const revIdx = FFT_BIT_REV[i];
    fftReBuf[revIdx] = val;
    fftImBuf[revIdx] = 0;
  }

  // Iterative Cooley-Tukey butterfly stages
  for (let size = 2; size <= FFT_SIZE; size <<= 1) {
    const halfSize = size >> 1;
    const step = FFT_SIZE / size;
    for (let i = 0; i < FFT_SIZE; i += size) {
      for (let j = 0; j < halfSize; j++) {
        const twIdx = j * step;
        const wr = FFT_COS[twIdx];
        const wi = FFT_SIN[twIdx];
        const evenIdx = i + j;
        const oddIdx = evenIdx + halfSize;
        const oddRe = fftReBuf[oddIdx];
        const oddIm = fftImBuf[oddIdx];
        const tRe = wr * oddRe - wi * oddIm;
        const tIm = wr * oddIm + wi * oddRe;
        fftReBuf[oddIdx] = fftReBuf[evenIdx] - tRe;
        fftImBuf[oddIdx] = fftImBuf[evenIdx] - tIm;
        fftReBuf[evenIdx] += tRe;
        fftImBuf[evenIdx] += tIm;
      }
    }
  }

  for (let k = 0; k <= FFT_HALF; k++) {
    const re = fftReBuf[k];
    const im = fftImBuf[k];
    fftPowerBuf[k] = re * re + im * im;
  }
  return fftPowerBuf;
}

/**
 * Computes integrated 16-band vocal timbre + 24-band Triangular Mel-Cepstral vocal-tract vector (MFCC C1..C12)
 * using the full 1024-pt FFT power spectrum (16kHz, 64ms frame).
 */
function computeSpectralAndCepstral16k(samples16k: Float32Array): {
  vector: number[];
  cepstralVector: number[];
  centroid: number;
  bandStd: number;
} {
  const power = computePowerSpectrum1024(samples16k);
  const binHz = ANALYSIS_SAMPLE_RATE / FFT_SIZE; // 15.625 Hz

  // 1. Integrated 16-band vocal timbre vector (pitch-invariant across harmonics!)
  const bandEnergies = new Array<number>(16).fill(0);
  for (let b = 0; b < 16; b++) {
    const kStart = Math.max(1, Math.floor(BAND_EDGES_HZ[b] / binHz));
    const kEnd = Math.min(FFT_HALF, Math.ceil(BAND_EDGES_HZ[b + 1] / binHz));
    let sumP = 0;
    let count = 0;
    for (let k = kStart; k <= kEnd; k++) {
      sumP += power[k];
      count++;
    }
    const meanMag = Math.sqrt(sumP / Math.max(1, count));
    bandEnergies[b] = Math.log1p(meanMag * 6);
  }

  let normSq = 0;
  for (let i = 0; i < 16; i++) normSq += bandEnergies[i] * bandEnergies[i];
  const norm = Math.sqrt(normSq) || 1;
  const vector = bandEnergies.map((v) => v / norm);

  const meanV = vector.reduce((acc, v) => acc + v, 0) / 16;
  const varV = vector.reduce((acc, v) => acc + (v - meanV) ** 2, 0) / 16;
  const bandStd = Math.sqrt(varV);

  // Spectral centroid across human vocal band (100Hz..5200Hz)
  let weightedFreqSum = 0;
  let totalMagSum = 0;
  const kMinC = Math.ceil(100 / binHz);
  const kMaxC = Math.min(FFT_HALF, Math.floor(5200 / binHz));
  for (let k = kMinC; k <= kMaxC; k++) {
    const mag = Math.sqrt(power[k]);
    weightedFreqSum += k * binHz * mag;
    totalMagSum += mag;
  }
  const centroid = totalMagSum > 1e-6 ? weightedFreqSum / totalMagSum : 0;

  // 2. 24-band Triangular Mel Filterbank -> 12-dim DCT MFCC vocal-tract vector (C1..C12)
  const melLogs = new Float32Array(NUM_MEL_FILTERS);
  for (let m = 0; m < NUM_MEL_FILTERS; m++) {
    const taps = MEL_FILTERBANK[m];
    let energy = 0;
    for (let t = 0; t < taps.length; t++) {
      energy += power[taps[t].bin] * taps[t].weight;
    }
    melLogs[m] = Math.log(Math.max(1e-7, energy));
  }

  const cep = new Array<number>(12).fill(0);
  let cepNormSq = 0;
  for (let c = 0; c < 12; c++) {
    let sum = 0;
    const row = DCT_MATRIX[c];
    for (let m = 0; m < NUM_MEL_FILTERS; m++) {
      sum += row[m] * melLogs[m];
    }
    const lifter = 1 + 0.5 * Math.sin((Math.PI * (c + 1)) / 12);
    const val = sum * lifter;
    cep[c] = val;
    cepNormSq += val * val;
  }
  const cepNorm = Math.sqrt(cepNormSq) || 1;
  const cepstralVector = cep.map((v) => v / cepNorm);

  return { vector, cepstralVector, centroid, bandStd };
}

/**
 * Extracts acoustic speaker features from a PCM Float32 frame (at any sample rate).
 * Automatically normalizes to 16kHz so enrollment and live microphone verification match 100%.
 */
export function extractVoiceFrameFeatures(
  samples: Float32Array,
  sampleRate: number,
  minRms = 0.012
): VoiceFrameFeatures | null {
  const s16 = normalizeTo16k(samples, sampleRate);
  if (s16.length < 512) return null;

  let sumSq = 0;
  let zc = 0;
  for (let i = 0; i < s16.length; i++) {
    const v = s16[i];
    sumSq += v * v;
    if (i > 0 && ((v >= 0 && s16[i - 1] < 0) || (v < 0 && s16[i - 1] >= 0))) {
      zc++;
    }
  }
  const rms = Math.sqrt(sumSq / Math.max(1, s16.length));
  if (rms < minRms) return null;

  const zcr = zc / Math.max(1, s16.length);
  if (zcr < 0.005 || zcr > 0.38) return null;

  const pitchHz = estimatePitchYin16k(s16);
  if (pitchHz <= 0) return null;

  const { vector, cepstralVector, centroid, bandStd } = computeSpectralAndCepstral16k(s16);
  if (bandStd < 0.02) return null;

  return {
    rms,
    pitchHz,
    spectralVector: vector,
    cepstralVector,
    centroid,
    zcr,
  };
}

/**
 * Checks whether a sequence of voiced frames exhibits natural human speech modulation
 * rather than steady electrical/AC/fan hum.
 */
export function hasLiveHumanSpeechDynamics(frames: VoiceFrameFeatures[]): boolean {
  if (frames.length < 6) return true;
  let minRms = Infinity;
  let maxRms = 0;
  let minPitch = Infinity;
  let maxPitch = 0;
  let minCentroid = Infinity;
  let maxCentroid = 0;

  for (const f of frames) {
    if (f.rms < minRms) minRms = f.rms;
    if (f.rms > maxRms) maxRms = f.rms;
    if (f.pitchHz < minPitch) minPitch = f.pitchHz;
    if (f.pitchHz > maxPitch) maxPitch = f.pitchHz;
    if (f.centroid < minCentroid) minCentroid = f.centroid;
    if (f.centroid > maxCentroid) maxCentroid = f.centroid;
  }

  if (maxRms < 0.012) return false;

  const rmsSpread = maxRms - minRms;
  const pitchSpread = maxPitch - minPitch;
  const centroidSpread = maxCentroid - minCentroid;

  // Reject ONLY completely flat mechanical/electrical hum (near-zero modulation on all 3 axes)
  return pitchSpread >= 1.5 || rmsSpread >= 0.003 || centroidSpread >= 18;
}

function cosineSimilarity01(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na * nb);
  const cos = denom > 1e-6 ? dot / denom : 0;
  return Math.max(0, Math.min(1, cos));
}

function pearsonCorrelation(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < len; i++) {
    meanA += a[i];
    meanB += b[i];
  }
  meanA /= len;
  meanB /= len;

  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < len; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  const denom = Math.sqrt(varA * varB);
  const r = denom > 1e-6 ? cov / denom : 0;
  return Math.max(0, Math.min(1, r));
}

/**
 * Clusters enrollment frames into up to K=8 L2-normalized multi-vowel prototypes
 * using deterministic farthest-point seeding + 4 spherical k-means refinement iterations.
 */
function buildPairedVocalPrototypes(
  cepVectors: number[][],
  specVectors: number[][],
  kMax = 8
): { vocalPrototypes: number[][]; spectralPrototypes: number[][] } {
  if (cepVectors.length === 0) return { vocalPrototypes: [], spectralPrototypes: [] };
  const k = Math.min(kMax, Math.max(2, Math.floor(cepVectors.length / 4)));
  const centers: number[][] = [cepVectors[0].slice()];

  while (centers.length < k) {
    let bestIdx = 0;
    let lowestMaxSim = Infinity;
    for (let i = 0; i < cepVectors.length; i++) {
      let maxSim = -1;
      for (const c of centers) {
        const sim = cosineSimilarity01(cepVectors[i], c);
        if (sim > maxSim) maxSim = sim;
      }
      if (maxSim < lowestMaxSim) {
        lowestMaxSim = maxSim;
        bestIdx = i;
      }
    }
    centers.push(cepVectors[bestIdx].slice());
  }

  const cepDim = cepVectors[0].length;
  const specDim = specVectors[0].length;
  let finalSpectral: number[][] = [];

  for (let iter = 0; iter < 4; iter++) {
    const cepSums = centers.map(() => new Array<number>(cepDim).fill(0));
    const specSums = centers.map(() => new Array<number>(specDim).fill(0));
    const counts = new Array<number>(centers.length).fill(0);

    for (let i = 0; i < cepVectors.length; i++) {
      const v = cepVectors[i];
      let bestC = 0;
      let bestSim = -1;
      for (let c = 0; c < centers.length; c++) {
        const sim = cosineSimilarity01(v, centers[c]);
        if (sim > bestSim) {
          bestSim = sim;
          bestC = c;
        }
      }
      counts[bestC]++;
      for (let d = 0; d < cepDim; d++) cepSums[bestC][d] += v[d];
      const sv = specVectors[i];
      for (let d = 0; d < specDim; d++) specSums[bestC][d] += sv[d];
    }

    finalSpectral = [];
    for (let c = 0; c < centers.length; c++) {
      if (counts[c] === 0) {
        finalSpectral.push(specVectors[0].slice());
        continue;
      }
      let cepNormSq = 0;
      for (let d = 0; d < cepDim; d++) {
        cepSums[c][d] /= counts[c];
        cepNormSq += cepSums[c][d] * cepSums[c][d];
      }
      const cepNorm = Math.sqrt(cepNormSq) || 1;
      centers[c] = cepSums[c].map((x) => Math.round((x / cepNorm) * 10000) / 10000);

      let specNormSq = 0;
      for (let d = 0; d < specDim; d++) {
        specSums[c][d] /= counts[c];
        specNormSq += specSums[c][d] * specSums[c][d];
      }
      const specNorm = Math.sqrt(specNormSq) || 1;
      finalSpectral.push(specSums[c].map((x) => Math.round((x / specNorm) * 10000) / 10000));
    }
  }

  return { vocalPrototypes: centers, spectralPrototypes: finalSpectral };
}

/**
 * Builds a saved v4 True-FFT multi-prototype TeacherVoiceProfile from collected voiced enrollment frames.
 */
export function buildTeacherVoiceProfile(
  frames: VoiceFrameFeatures[],
  sensitivity: VoiceSensitivity = 'standar'
): TeacherVoiceProfile | null {
  if (frames.length < 10) return null;

  const pitches = frames.map((f) => f.pitchHz).sort((a, b) => a - b);
  const trim = Math.floor(pitches.length * 0.1);
  const corePitches = pitches.slice(trim, Math.max(trim + 1, pitches.length - trim));
  const meanPitchHz =
    corePitches.reduce((acc, p) => acc + p, 0) / Math.max(1, corePitches.length);
  const variance =
    corePitches.reduce((acc, p) => acc + (p - meanPitchHz) ** 2, 0) /
    Math.max(1, corePitches.length);
  const pitchStdHz = Math.max(16, Math.min(42, Math.sqrt(variance)));
  const pitchMinHz = Math.round(pitches[Math.floor(pitches.length * 0.05)] ?? meanPitchHz - 25);
  const pitchMaxHz = Math.round(
    pitches[Math.min(pitches.length - 1, Math.floor(pitches.length * 0.95))] ?? meanPitchHz + 25
  );

  const meanVec = new Array<number>(16).fill(0);
  const meanCep = new Array<number>(12).fill(0);
  const cepList: number[][] = [];
  const specList: number[][] = [];
  let centroidSum = 0;
  let zcrSum = 0;

  for (const f of frames) {
    for (let i = 0; i < 16; i++) meanVec[i] += f.spectralVector[i];
    for (let i = 0; i < 12; i++) meanCep[i] += f.cepstralVector[i];
    cepList.push(f.cepstralVector);
    specList.push(f.spectralVector);
    centroidSum += f.centroid;
    zcrSum += f.zcr;
  }

  let normSq = 0;
  for (let i = 0; i < 16; i++) {
    meanVec[i] /= frames.length;
    normSq += meanVec[i] * meanVec[i];
  }
  const norm = Math.sqrt(normSq) || 1;

  let cepNormSq = 0;
  for (let i = 0; i < 12; i++) {
    meanCep[i] /= frames.length;
    cepNormSq += meanCep[i] * meanCep[i];
  }
  const cepNorm = Math.sqrt(cepNormSq) || 1;

  const centroidMean = centroidSum / frames.length;
  const centroidVar =
    frames.reduce((acc, f) => acc + (f.centroid - centroidMean) ** 2, 0) /
    Math.max(1, frames.length);
  const centroidStd = Math.max(220, Math.min(580, Math.sqrt(centroidVar)));
  const { vocalPrototypes, spectralPrototypes } = buildPairedVocalPrototypes(cepList, specList, 8);

  return {
    ownerName: 'Pak Guru Asari',
    enrolledAt: new Date().toISOString(),
    profileVersion: 4,
    sampleFrames: frames.length,
    meanPitchHz: Math.round(meanPitchHz * 10) / 10,
    pitchStdHz: Math.round(pitchStdHz * 10) / 10,
    pitchMinHz,
    pitchMaxHz,
    spectralVector: meanVec.map((v) => v / norm),
    cepstralVector: meanCep.map((v) => v / cepNorm),
    vocalPrototypes,
    spectralPrototypes,
    centroidMean: Math.round(centroidMean),
    centroidStd: Math.round(centroidStd),
    zcrMean: Math.round((zcrSum / frames.length) * 10000) / 10000,
    sensitivity,
  };
}

export function getThresholdForSensitivity(
  sensitivity: VoiceSensitivity,
  isV4TrueFft = true
): number {
  if (isV4TrueFft) {
    if (sensitivity === 'ketat') return 0.74;
    if (sensitivity === 'longgar') return 0.54;
    return 0.63; // standar (True-FFT multi-prototype v4 — resilient across laptop/phone classroom mics)
  }
  // Legacy pre-v4 Goertzel profiles: rely cleanly on pitch + broad envelope until Pak Guru re-enrolls v4
  if (sensitivity === 'ketat') return 0.60;
  if (sensitivity === 'longgar') return 0.44;
  return 0.51;
}

function bestPrototypeCosine(vec: number[], prototypes: number[][]): number {
  let best = 0;
  for (let i = 0; i < prototypes.length; i++) {
    const sim = cosineSimilarity01(vec, prototypes[i]);
    if (sim > best) best = sim;
  }
  return best;
}

function bestPrototypePearson(vec: number[], prototypes: number[][]): number {
  let best = 0;
  for (let i = 0; i < prototypes.length; i++) {
    const r = pearsonCorrelation(vec, prototypes[i]);
    if (r > best) best = r;
  }
  return best;
}

function getProfileGuards(profile: TeacherVoiceProfile) {
  const sens = profile.sensitivity;
  const pitchStd = Math.max(16, Math.min(42, profile.pitchStdHz || 24));
  const isV4TrueFft =
    profile.profileVersion === 4 &&
    Array.isArray(profile.vocalPrototypes) &&
    profile.vocalPrototypes.length >= 2;
  const hasSpectralPrototypes =
    isV4TrueFft &&
    Array.isArray(profile.spectralPrototypes) &&
    profile.spectralPrototypes.length >= 2;

  // Natural Indonesian speech shifts pitch ~35-58Hz on emphasis/questions,
  // while SMP students & female voices sit 70-180Hz above a typical male teacher's pitch.
  const maxPitchDiffHz =
    sens === 'ketat'
      ? Math.max(42, pitchStd * 2.3)
      : sens === 'longgar'
      ? Math.max(72, pitchStd * 3.3)
      : Math.max(58, pitchStd * 2.8);

  const pitchPad = sens === 'ketat' ? 26 : sens === 'longgar' ? 46 : 38;
  const lowPitchBound =
    typeof profile.pitchMinHz === 'number'
      ? Math.min(profile.meanPitchHz - maxPitchDiffHz, profile.pitchMinHz - pitchPad)
      : profile.meanPitchHz - maxPitchDiffHz;
  const highPitchBound =
    typeof profile.pitchMaxHz === 'number'
      ? Math.max(profile.meanPitchHz + maxPitchDiffHz, profile.pitchMaxHz + pitchPad)
      : profile.meanPitchHz + maxPitchDiffHz;

  const minCepstral = isV4TrueFft
    ? sens === 'ketat'
      ? 0.66
      : sens === 'longgar'
      ? 0.44
      : 0.54
    : 0.20; // legacy pre-v4 Goertzel vectors don't align 1:1 with True-FFT Mel bands

  const minTimbre = isV4TrueFft
    ? sens === 'ketat'
      ? 0.56
      : sens === 'longgar'
      ? 0.36
      : 0.44
    : 0.15;

  const minFrameRatio = sens === 'ketat' ? 0.50 : sens === 'longgar' ? 0.33 : 0.40;
  const pitchSigma = Math.max(32, pitchStd * 1.9);
  const centroidSigma = Math.max(400, (profile.centroidStd || 460) * 1.8);

  return {
    isV4TrueFft,
    hasSpectralPrototypes,
    maxPitchDiffHz,
    lowPitchBound,
    highPitchBound,
    minCepstral,
    minTimbre,
    minFrameRatio,
    pitchSigma,
    centroidSigma,
  };
}

/**
 * Checks whether a single 64ms voiced frame plausibly belongs to Pak Guru Asari.
 */
export function isSingleFrameConsistentWithProfile(
  frame: VoiceFrameFeatures,
  profile: TeacherVoiceProfile
): boolean {
  const { isV4TrueFft, lowPitchBound, highPitchBound, minCepstral } = getProfileGuards(profile);
  if (frame.pitchHz < lowPitchBound - 18 || frame.pitchHz > highPitchBound + 18) {
    return false;
  }

  if (isV4TrueFft && frame.cepstralVector.length === 12) {
    const protoSim = bestPrototypeCosine(frame.cepstralVector, profile.vocalPrototypes!);
    return protoSim >= Math.max(0.42, minCepstral - 0.16);
  }

  // Legacy pre-v4 profile: pitch in range is primary consistent check
  return true;
}

/**
 * Compares a rolling window of live 16kHz voiced frames against Pak Guru Asari's saved VoiceProfile.
 */
export function matchVoiceFramesToProfile(
  frames: VoiceFrameFeatures[],
  profile: TeacherVoiceProfile
): VoiceMatchResult {
  if (frames.length === 0) {
    return {
      score: 0,
      matched: false,
      livePitchHz: 0,
      cepstralScore: 0,
      timbreScore: 0,
      pitchScore: 0,
      framePassRatio: 0,
    };
  }

  // Reject unmodulated steady electrical/fan hum once enough frames are buffered
  if (frames.length >= 6 && !hasLiveHumanSpeechDynamics(frames)) {
    return {
      score: 0,
      matched: false,
      livePitchHz: 0,
      cepstralScore: 0,
      timbreScore: 0,
      pitchScore: 0,
      framePassRatio: 0,
    };
  }

  const {
    isV4TrueFft,
    hasSpectralPrototypes,
    lowPitchBound,
    highPitchBound,
    minCepstral,
    minTimbre,
    minFrameRatio,
    pitchSigma,
    centroidSigma,
  } = getProfileGuards(profile);

  const avgVec = new Array<number>(16).fill(0);
  const avgCep = new Array<number>(12).fill(0);
  const framePitches: number[] = [];
  let centroidSum = 0;
  let consistentCount = 0;
  let protoCepSum = 0;
  let protoSpecSum = 0;

  for (const f of frames) {
    framePitches.push(f.pitchHz);
    centroidSum += f.centroid;
    for (let i = 0; i < 16; i++) avgVec[i] += f.spectralVector[i];
    if (f.cepstralVector && f.cepstralVector.length === 12) {
      for (let i = 0; i < 12; i++) avgCep[i] += f.cepstralVector[i];
      if (isV4TrueFft) {
        protoCepSum += bestPrototypeCosine(f.cepstralVector, profile.vocalPrototypes!);
      }
    }
    if (hasSpectralPrototypes) {
      protoSpecSum += bestPrototypePearson(f.spectralVector, profile.spectralPrototypes!);
    }
    if (isSingleFrameConsistentWithProfile(f, profile)) {
      consistentCount++;
    }
  }

  // Median-trimmed pitch resists 1-frame vocal cracks/glitches
  framePitches.sort((a, b) => a - b);
  const midStart = frames.length >= 5 ? 1 : 0;
  const midEnd = frames.length >= 5 ? frames.length - 1 : frames.length;
  let pitchSum = 0;
  for (let i = midStart; i < midEnd; i++) pitchSum += framePitches[i];
  const livePitchHz = pitchSum / Math.max(1, midEnd - midStart);
  const liveCentroid = centroidSum / frames.length;
  const framePassRatio = consistentCount / frames.length;

  let normSq = 0;
  for (let i = 0; i < 16; i++) {
    avgVec[i] /= frames.length;
    normSq += avgVec[i] * avgVec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  const normLive = avgVec.map((v) => v / norm);

  let cepNormSq = 0;
  for (let i = 0; i < 12; i++) {
    avgCep[i] /= frames.length;
    cepNormSq += avgCep[i] * avgCep[i];
  }
  const cepNorm = Math.sqrt(cepNormSq) || 1;
  const normLiveCep = avgCep.map((v) => v / cepNorm);

  const meanTimbre = pearsonCorrelation(normLive, profile.spectralVector);
  const timbreScore = hasSpectralPrototypes
    ? 0.80 * (protoSpecSum / frames.length) + 0.20 * meanTimbre
    : meanTimbre;

  const hasCepstralMean =
    Array.isArray(profile.cepstralVector) && profile.cepstralVector.length === 12;

  const meanCepSim = hasCepstralMean
    ? cosineSimilarity01(normLiveCep, profile.cepstralVector!)
    : timbreScore;
  const cepstralScore = isV4TrueFft
    ? 0.84 * (protoCepSum / frames.length) + 0.16 * meanCepSim
    : meanCepSim;

  const pitchDiff = Math.abs(livePitchHz - profile.meanPitchHz);
  const pitchScore = Math.exp(-0.5 * (pitchDiff / pitchSigma) ** 2);

  const centroidDiff = Math.abs(liveCentroid - profile.centroidMean);
  const centroidScore = Math.exp(-0.5 * (centroidDiff / centroidSigma) ** 2);

  // For v4 True-FFT: MFCC vocal-tract + integrated spectral timbre + YIN pitch
  // For legacy pre-v4 Goertzel profiles: pitch + centroid lead cleanly until re-enrolled in v4
  const score = isV4TrueFft
    ? 0.44 * cepstralScore + 0.22 * timbreScore + 0.26 * pitchScore + 0.08 * centroidScore
    : 0.62 * pitchScore + 0.18 * centroidScore + 0.12 * timbreScore + 0.08 * cepstralScore;

  const threshold = getThresholdForSensitivity(profile.sensitivity, isV4TrueFft);
  const pitchInRange = livePitchHz >= lowPitchBound && livePitchHz <= highPitchBound;

  const matched =
    score >= threshold &&
    pitchInRange &&
    (!isV4TrueFft || (timbreScore >= minTimbre && cepstralScore >= minCepstral)) &&
    framePassRatio >= minFrameRatio;

  return {
    score,
    matched,
    livePitchHz: Math.round(livePitchHz),
    cepstralScore,
    timbreScore,
    pitchScore,
    framePassRatio,
  };
}
