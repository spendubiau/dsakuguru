/**
 * Dedicated real-time AudioWorklet processors for Pak Guru Asari (JOE & JORA).
 * Served from same-origin /pcm-stream-processor.js so strict CSP/iframe environments
 * always run on the true real-time audio thread with zero main-thread stutter.
 */

class PakGuruPcmStreamProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = (options && options.processorOptions) || {};
    this.srcRate = opts.sourceSampleRate || 24000;
    this.step = this.srcRate / sampleRate;

    // 60 seconds of Float32 ring buffer capacity at source rate
    this.capacity = Math.max(24000 * 60, this.srcRate * 60);
    this.ring = new Float32Array(this.capacity);
    this.writePos = 0;
    this.readPos = 0;
    this.available = 0;
    this.frac = 0;

    // Fast-start adaptive jitter buffer:
    // Starts at 240ms for crisp, instant responses from syllable 1, and automatically
    // expands (+180ms, up to 1.1s) if a real WAN underrun occurs, relaxing after 3 clean turns.
    this.minPrebufferSec = 0.24;
    this.maxPrebufferSec = 1.1;
    this.currentPrebufferSec = this.minPrebufferSec;
    this.prebufferSamples = Math.floor(this.srcRate * this.currentPrebufferSec);
    this.hadUnderrunThisTurn = false;
    this.cleanTurnStreak = 0;
    this.needRebuffer = false;

    this.playing = false;
    this.turnComplete = false;
    this.hasNotifiedDrain = true;

    // Smooth raised-cosine fade envelope (~4ms) at start / underrun / clear boundaries
    this.fadeLen = Math.max(64, Math.floor(sampleRate * 0.004));
    this.fadeInRemaining = 0;
    this.fadeOutRemaining = 0;
    this.lastSample = 0;

    this.port.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;

      if (msg.type === 'setSampleRate' && typeof msg.sampleRate === 'number' && msg.sampleRate > 0) {
        this.srcRate = msg.sampleRate;
        this.step = this.srcRate / sampleRate;
        this.prebufferSamples = Math.floor(this.srcRate * this.currentPrebufferSec);
        return;
      }

      if (msg.type === 'pcm' && msg.samples) {
        const samples = msg.samples;
        const len = samples.length;
        if (len === 0) return;

        // Prevent overflow only if ring buffer is completely full
        if (this.available + len >= this.capacity) {
          const drop = this.available + len - this.capacity + 1;
          this.readPos = (this.readPos + drop) % this.capacity;
          this.available = Math.max(0, this.available - drop);
        }

        const firstPart = Math.min(len, this.capacity - this.writePos);
        this.ring.set(samples.subarray(0, firstPart), this.writePos);
        if (len > firstPart) {
          this.ring.set(samples.subarray(firstPart), 0);
        }
        this.writePos = (this.writePos + len) % this.capacity;
        this.available += len;
        this.hasNotifiedDrain = false;
        this.turnComplete = false;
        return;
      }

      if (msg.type === 'turnComplete') {
        this.turnComplete = true;
        if (!this.hadUnderrunThisTurn) {
          this.cleanTurnStreak += 1;
          if (this.cleanTurnStreak >= 3 && this.currentPrebufferSec > this.minPrebufferSec) {
            this.currentPrebufferSec = Math.max(
              this.minPrebufferSec,
              this.currentPrebufferSec - 0.08
            );
            this.prebufferSamples = Math.floor(this.srcRate * this.currentPrebufferSec);
            this.cleanTurnStreak = 0;
          }
        }
        this.hadUnderrunThisTurn = false;

        if (this.available === 0 && !this.hasNotifiedDrain) {
          this.playing = false;
          this.needRebuffer = false;
          this.hasNotifiedDrain = true;
          this.port.postMessage({ type: 'drained' });
        }
        return;
      }

      if (msg.type === 'clear') {
        if (this.playing) {
          this.fadeOutRemaining = this.fadeLen;
        }
        this.writePos = 0;
        this.readPos = 0;
        this.available = 0;
        this.frac = 0;
        this.playing = false;
        this.turnComplete = false;
        this.hasNotifiedDrain = true;
        this.needRebuffer = false;
        this.hadUnderrunThisTurn = false;
      }
    };
  }

  process(_inputs, outputs) {
    const output = outputs[0];
    if (!output || !output[0]) return true;
    const channel = output[0];
    const frames = channel.length;

    if (!this.playing) {
      const targetThreshold = this.prebufferSamples;

      if (
        this.available >= targetThreshold ||
        (this.turnComplete && this.available > 0)
      ) {
        this.playing = true;
        this.needRebuffer = false;
        this.fadeInRemaining = this.fadeLen;
        this.fadeOutRemaining = 0;
      }
    }

    if (!this.playing) {
      for (let i = 0; i < frames; i++) {
        if (this.fadeOutRemaining > 0) {
          const progress = this.fadeOutRemaining / this.fadeLen;
          const g = 0.5 * (1 - Math.cos(Math.PI * progress));
          channel[i] = this.lastSample * g;
          this.fadeOutRemaining--;
        } else {
          channel[i] = 0;
          this.lastSample = 0;
        }
      }
      if (this.turnComplete && this.available === 0 && !this.hasNotifiedDrain) {
        this.hasNotifiedDrain = true;
        this.port.postMessage({ type: 'drained' });
      }
      return true;
    }

    for (let i = 0; i < frames; i++) {
      if (this.available <= 1) {
        if (this.available === 1 && this.turnComplete) {
          const s = this.ring[this.readPos];
          this.readPos = (this.readPos + 1) % this.capacity;
          this.available = 0;
          this.lastSample = s;
          channel[i] = s;
          continue;
        }

        // Buffer drained: either normal turn end or mid-turn jitter underrun
        this.playing = false;
        this.fadeOutRemaining = this.fadeLen;

        if (this.turnComplete) {
          if (!this.hasNotifiedDrain) {
            this.hasNotifiedDrain = true;
            this.port.postMessage({ type: 'drained' });
          }
        } else {
          // Adaptively expand jitter buffer so the rest of the speech stops stuttering
          this.hadUnderrunThisTurn = true;
          this.cleanTurnStreak = 0;
          this.needRebuffer = true;
          this.currentPrebufferSec = Math.min(
            this.maxPrebufferSec,
            this.currentPrebufferSec + 0.18
          );
          this.prebufferSamples = Math.floor(this.srcRate * this.currentPrebufferSec);
        }

        for (let j = i; j < frames; j++) {
          if (this.fadeOutRemaining > 0) {
            const progress = this.fadeOutRemaining / this.fadeLen;
            const g = 0.5 * (1 - Math.cos(Math.PI * progress));
            channel[j] = this.lastSample * g;
            this.fadeOutRemaining--;
          } else {
            channel[j] = 0;
            this.lastSample = 0;
          }
        }
        return true;
      }

      // Linear interpolation from source rate (24kHz) to native hardware sampleRate (48kHz/44.1kHz)
      const idx0 = this.readPos;
      const idx1 = (idx0 + 1) % this.capacity;
      const s0 = this.ring[idx0];
      const s1 = this.ring[idx1];
      let sample = s0 + (s1 - s0) * this.frac;

      if (this.fadeInRemaining > 0) {
        const progress = (this.fadeLen - this.fadeInRemaining + 1) / this.fadeLen;
        const gain = 0.5 * (1 - Math.cos(Math.PI * progress));
        sample *= gain;
        this.fadeInRemaining--;
      }

      if (sample > 0.98) sample = 0.98;
      else if (sample < -0.98) sample = -0.98;

      channel[i] = sample;
      this.lastSample = sample;

      this.frac += this.step;
      const advance = Math.floor(this.frac);
      if (advance > 0) {
        this.frac -= advance;
        const actualAdvance = Math.min(advance, this.available);
        this.readPos = (this.readPos + actualAdvance) % this.capacity;
        this.available -= actualAdvance;
      }
    }

    return true;
  }
}

class PakGuruMicCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    // Batch ~45ms of native-rate mono audio per message for ultra-responsive speech & voiceprint framing
    this.chunkTarget = Math.max(1024, Math.floor(sampleRate * 0.045));
    this.buffer = new Float32Array(this.chunkTarget);
    this.offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const ch = input[0];
    let pos = 0;
    while (pos < ch.length) {
      const space = this.chunkTarget - this.offset;
      const take = Math.min(space, ch.length - pos);
      this.buffer.set(ch.subarray(pos, pos + take), this.offset);
      this.offset += take;
      pos += take;

      if (this.offset >= this.chunkTarget) {
        const out = this.buffer;
        this.buffer = new Float32Array(this.chunkTarget);
        this.offset = 0;
        this.port.postMessage(out, [out.buffer]);
      }
    }
    return true;
  }
}

registerProcessor('pak-guru-pcm-stream-processor', PakGuruPcmStreamProcessor);
registerProcessor('pak-guru-mic-capture-processor', PakGuruMicCaptureProcessor);
