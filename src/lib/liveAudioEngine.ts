/**
 * Broadcast-grade real-time PCM streaming & mic capture engine for Gemini Live audio.
 *
 * - Loads same-origin /pcm-stream-processor.js (with Blob fallback) so playback & mic
 *   capture always run on the dedicated real-time audio thread even in strict iframes.
 * - Uses an adaptive jitter buffer (340ms base, auto-expanding up to 1.1s on underrun)
 *   to absorb Gemini Live's bursty server-side token generation and WAN latency spikes.
 * - Supports zero-overhead raw binary Int16 ArrayBuffer streaming (no JSON/base64 bloat).
 * - Automatically falls back to an adaptive sample-accurate AudioBufferSourceNode stitcher
 *   if AudioWorklet is unavailable.
 */

const DEFAULT_SOURCE_SAMPLE_RATE = 24000;
const BASE_PREBUFFER_SEC = 0.24;
const MAX_PREBUFFER_SEC = 1.1;
const WORKLET_URL = '/pcm-stream-processor.js';
const PLAYBACK_PROCESSOR_NAME = 'pak-guru-pcm-stream-processor';
const MIC_PROCESSOR_NAME = 'pak-guru-mic-capture-processor';

// Tracks which AudioContexts already have the worklet module registered
const registeredWorkletContexts = new WeakSet<AudioContext>();

async function ensureWorkletLoaded(ctx: AudioContext): Promise<boolean> {
  if (typeof AudioWorkletNode === 'undefined' || !ctx.audioWorklet) {
    return false;
  }
  if (registeredWorkletContexts.has(ctx)) {
    return true;
  }
  try {
    await ctx.audioWorklet.addModule(WORKLET_URL);
    registeredWorkletContexts.add(ctx);
    return true;
  } catch {
    return false;
  }
}

export function resampleFloat32(
  input: Float32Array,
  fromRate: number,
  toRate: number
): Float32Array {
  if (!fromRate || !toRate || fromRate === toRate || input.length === 0) {
    return input;
  }
  const ratio = fromRate / toRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outLength);
  const lastIdx = input.length - 1;
  for (let i = 0; i < outLength; i++) {
    const srcPos = i * ratio;
    const idx0 = Math.floor(srcPos);
    const idx1 = idx0 < lastIdx ? idx0 + 1 : lastIdx;
    const frac = srcPos - idx0;
    output[i] = input[idx0] + (input[idx1] - input[idx0]) * frac;
  }
  return output;
}

export function float32ToPcm16ArrayBuffer(float32: Float32Array): ArrayBuffer {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = float32[i];
    const clamped = s > 1 ? 1 : s < -1 ? -1 : s;
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return int16.buffer;
}

export function decodePcm16BufferToFloat32(buffer: ArrayBuffer): Float32Array {
  const sampleCount = buffer.byteLength >> 1;
  if (sampleCount <= 0) return new Float32Array(0);
  const view = new DataView(buffer);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i << 1, true) / 32768;
  }
  return float32;
}

export function decodeBase64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const sampleCount = binary.length >> 1;
  if (sampleCount <= 0) return new Float32Array(0);
  const bytes = new Uint8Array(sampleCount << 1);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return decodePcm16BufferToFloat32(bytes.buffer);
}

export interface PcmStreamPlayer {
  readonly isUsingWorklet: boolean;
  isPlaying: () => boolean;
  setSourceSampleRate: (rate: number) => void;
  enqueuePcm16Buffer: (pcmBuffer: ArrayBuffer) => void;
  enqueueBase64Pcm: (base64Pcm: string) => void;
  markTurnComplete: () => void;
  clear: () => void;
  dispose: () => void;
}

export async function createPcmStreamPlayer(
  ctx: AudioContext,
  destination: AudioNode,
  onDrained: () => void
): Promise<PcmStreamPlayer> {
  // Primary path: Dedicated real-time AudioWorkletNode adaptive jitter ring buffer
  const workletReady = await ensureWorkletLoaded(ctx);
  if (workletReady) {
    try {
      const workletNode = new AudioWorkletNode(ctx, PLAYBACK_PROCESSOR_NAME, {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        processorOptions: { sourceSampleRate: DEFAULT_SOURCE_SAMPLE_RATE },
      });
      workletNode.connect(destination);

      let active = false;
      let turnDonePending = false;

      workletNode.port.onmessage = (ev) => {
        if (ev.data?.type === 'drained') {
          active = false;
          if (turnDonePending) {
            turnDonePending = false;
            onDrained();
          }
        }
      };

      const pushFloat32 = (samples: Float32Array) => {
        if (samples.length === 0) return;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        active = true;
        turnDonePending = false;
        workletNode.port.postMessage({ type: 'pcm', samples }, [samples.buffer]);
      };

      return {
        isUsingWorklet: true,
        isPlaying: () => active,
        setSourceSampleRate: (rate: number) => {
          if (rate > 0) {
            workletNode.port.postMessage({ type: 'setSampleRate', sampleRate: rate });
          }
        },
        enqueuePcm16Buffer: (pcmBuffer: ArrayBuffer) => {
          pushFloat32(decodePcm16BufferToFloat32(pcmBuffer));
        },
        enqueueBase64Pcm: (base64Pcm: string) => {
          pushFloat32(decodeBase64Pcm16ToFloat32(base64Pcm));
        },
        markTurnComplete: () => {
          if (!active) {
            turnDonePending = false;
            onDrained();
            return;
          }
          turnDonePending = true;
          workletNode.port.postMessage({ type: 'turnComplete' });
        },
        clear: () => {
          active = false;
          turnDonePending = false;
          workletNode.port.postMessage({ type: 'clear' });
        },
        dispose: () => {
          active = false;
          turnDonePending = false;
          try {
            workletNode.port.postMessage({ type: 'clear' });
            workletNode.port.onmessage = null;
            workletNode.disconnect();
          } catch {
            // ignore dispose errors
          }
        },
      };
    } catch {
      // Fall through cleanly to adaptive AudioBufferSourceNode scheduler
    }
  }

  // Fallback path: Adaptive sample-accurate AudioBufferSourceNode stitcher
  const scheduled = new Set<AudioBufferSourceNode>();
  let sourceSampleRate = DEFAULT_SOURCE_SAMPLE_RATE;
  let nextStartTime = ctx.currentTime;
  let turnDonePending = false;
  let hasStartedTurn = false;
  let currentPrebufferSec = BASE_PREBUFFER_SEC;
  let hadUnderrunThisTurn = false;
  let cleanTurnStreak = 0;

  const scheduleBuffer = (samples: Float32Array) => {
    if (samples.length === 0) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const isFreshOrUnderrun = nextStartTime < now + 0.008;
    if (isFreshOrUnderrun) {
      if (hasStartedTurn && !turnDonePending) {
        hadUnderrunThisTurn = true;
        cleanTurnStreak = 0;
        currentPrebufferSec = Math.min(MAX_PREBUFFER_SEC, currentPrebufferSec + 0.22);
      }
      const fadeSamples = Math.min(96, samples.length);
      for (let i = 0; i < fadeSamples; i++) {
        const g = 0.5 * (1 - Math.cos((Math.PI * i) / fadeSamples));
        samples[i] *= g;
      }
    }

    hasStartedTurn = true;
    const buffer = ctx.createBuffer(1, samples.length, sourceSampleRate);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);

    const startAt = isFreshOrUnderrun ? now + currentPrebufferSec : nextStartTime;
    nextStartTime = startAt + buffer.duration;

    scheduled.add(source);
    source.onended = () => {
      scheduled.delete(source);
      if (scheduled.size === 0 && turnDonePending) {
        turnDonePending = false;
        hasStartedTurn = false;
        if (!hadUnderrunThisTurn) {
          cleanTurnStreak += 1;
          if (cleanTurnStreak >= 3 && currentPrebufferSec > BASE_PREBUFFER_SEC) {
            currentPrebufferSec = Math.max(BASE_PREBUFFER_SEC, currentPrebufferSec - 0.06);
            cleanTurnStreak = 0;
          }
        }
        hadUnderrunThisTurn = false;
        onDrained();
      }
    };
    source.start(startAt);
  };

  return {
    isUsingWorklet: false,
    isPlaying: () => scheduled.size > 0,
    setSourceSampleRate: (rate: number) => {
      if (rate > 0) sourceSampleRate = rate;
    },
    enqueuePcm16Buffer: (pcmBuffer: ArrayBuffer) => {
      turnDonePending = false;
      scheduleBuffer(decodePcm16BufferToFloat32(pcmBuffer));
    },
    enqueueBase64Pcm: (base64Pcm: string) => {
      turnDonePending = false;
      scheduleBuffer(decodeBase64Pcm16ToFloat32(base64Pcm));
    },
    markTurnComplete: () => {
      if (scheduled.size === 0) {
        turnDonePending = false;
        hasStartedTurn = false;
        onDrained();
      } else {
        turnDonePending = true;
      }
    },
    clear: () => {
      turnDonePending = false;
      hasStartedTurn = false;
      hadUnderrunThisTurn = false;
      for (const src of scheduled) {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
      scheduled.clear();
      nextStartTime = ctx.currentTime;
    },
    dispose: () => {
      turnDonePending = false;
      hasStartedTurn = false;
      for (const src of scheduled) {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
      scheduled.clear();
    },
  };
}

export interface MicCaptureHandle {
  readonly isUsingWorklet: boolean;
  dispose: () => void;
}

/**
 * Captures mono microphone frames off the main thread using AudioWorkletNode,
 * falling back cleanly to ScriptProcessorNode if AudioWorklet is unavailable.
 */
export async function createMicCapture(
  ctx: AudioContext,
  micStream: MediaStream,
  onChunk: (samples: Float32Array) => void
): Promise<MicCaptureHandle> {
  const source = ctx.createMediaStreamSource(micStream);
  const silentGain = ctx.createGain();
  silentGain.gain.value = 0;

  const workletReady = await ensureWorkletLoaded(ctx);
  if (workletReady) {
    try {
      const workletNode = new AudioWorkletNode(ctx, MIC_PROCESSOR_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        channelCount: 1,
      });
      workletNode.port.onmessage = (ev) => {
        if (ev.data instanceof Float32Array) {
          onChunk(ev.data);
        }
      };
      source.connect(workletNode);
      workletNode.connect(silentGain);
      silentGain.connect(ctx.destination);

      return {
        isUsingWorklet: true,
        dispose: () => {
          try {
            workletNode.port.onmessage = null;
            source.disconnect();
            workletNode.disconnect();
            silentGain.disconnect();
          } catch {
            // ignore
          }
        },
      };
    } catch {
      // Fall through cleanly to ScriptProcessorNode
    }
  }

  const processor = ctx.createScriptProcessor(4096, 1, 1);
  processor.onaudioprocess = (ev) => {
    const ch = ev.inputBuffer.getChannelData(0);
    onChunk(new Float32Array(ch));
  };
  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(ctx.destination);

  return {
    isUsingWorklet: false,
    dispose: () => {
      processor.onaudioprocess = null;
      try {
        source.disconnect();
        processor.disconnect();
        silentGain.disconnect();
      } catch {
        // ignore
      }
    },
  };
}
