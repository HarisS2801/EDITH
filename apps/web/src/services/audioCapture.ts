import type { EdithSettings } from '../types';

export interface AudioSegmentPayload {
  audioBase64: string;
  durationMs: number;
  sampleRate: number;
}

export interface AudioCaptureCallbacks {
  onSpeechSegment: (segment: AudioSegmentPayload) => void;
  onSpeechActivity: (isSpeaking: boolean, rms: number) => void;
  onError: (message: string) => void;
}

const TARGET_SAMPLE_RATE = 16000;

/**
 * Captures microphone audio via Web Audio API, computes live RMS Voice Activity Detection,
 * buffers a short pre-roll before speech onset, and emits 16 kHz mono LINEAR16 PCM segments
 * at natural pauses or maxSegmentMs boundaries.
 */
export class AudioCaptureService {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private silentGain: GainNode | null = null;

  private isPaused = false;
  private isSpeaking = false;
  private preRollChunks: Float32Array[] = [];
  private activeChunks: Float32Array[] = [];
  private speechStartedAt = 0;
  private silenceStartedAt = 0;
  private settings: EdithSettings;
  private callbacks: AudioCaptureCallbacks;

  constructor(settings: EdithSettings, callbacks: AudioCaptureCallbacks) {
    this.settings = settings;
    this.callbacks = callbacks;
  }

  updateSettings(settings: EdithSettings): void {
    this.settings = settings;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone access requires a modern browser over HTTPS or localhost.');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        noiseSuppression: this.settings.noiseSuppression,
        echoCancellation: this.settings.echoCancellation,
        autoGainControl: this.settings.autoGainControl,
      },
    });

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioContext = new AudioCtx();
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    this.source = this.audioContext.createMediaStreamSource(this.stream);
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.72;

    // 4096 samples (~85 ms at 48 kHz) keeps callback overhead very low
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
    this.silentGain = this.audioContext.createGain();
    this.silentGain.gain.value = 0;

    this.processor.onaudioprocess = (event) => {
      if (this.isPaused || !this.audioContext) return;
      const input = event.inputBuffer.getChannelData(0);
      this.processAudioFrame(new Float32Array(input), this.audioContext.sampleRate);
    };

    this.source.connect(this.analyser);
    this.source.connect(this.processor);
    this.processor.connect(this.silentGain);
    this.silentGain.connect(this.audioContext.destination);
  }

  pause(): void {
    this.isPaused = true;
    this.flushIfSpeaking();
    this.callbacks.onSpeechActivity(false, 0);
  }

  resume(): void {
    this.isPaused = false;
    this.resetBuffers();
  }

  stop(): void {
    this.isPaused = true;
    this.flushIfSpeaking();
    this.resetBuffers();

    this.processor?.disconnect();
    this.analyser?.disconnect();
    this.source?.disconnect();
    this.silentGain?.disconnect();

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.processor = null;
    this.source = null;
    this.silentGain = null;
    this.callbacks.onSpeechActivity(false, 0);
  }

  private getRmsThreshold(): number {
    switch (this.settings.vadSensitivity) {
      case 'high':
        return 0.011;
      case 'low':
        return 0.028;
      case 'medium':
      default:
        return 0.018;
    }
  }

  private processAudioFrame(samples: Float32Array, inputSampleRate: number): void {
    let sumSq = 0;
    for (let i = 0; i < samples.length; i += 1) {
      sumSq += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sumSq / samples.length);
    const threshold = this.getRmsThreshold();
    const now = performance.now();

    if (rms >= threshold) {
      if (!this.isSpeaking) {
        this.isSpeaking = true;
        this.speechStartedAt = now;
        this.activeChunks = [...this.preRollChunks];
        this.preRollChunks = [];
      }
      this.silenceStartedAt = 0;
      this.activeChunks.push(samples);
      this.callbacks.onSpeechActivity(true, rms);

      if (now - this.speechStartedAt >= this.settings.maxSegmentMs) {
        this.emitSegment(inputSampleRate);
      }
      return;
    }

    // Below threshold
    if (this.isSpeaking) {
      this.activeChunks.push(samples);
      if (this.silenceStartedAt === 0) {
        this.silenceStartedAt = now;
      }

      if (now - this.silenceStartedAt >= this.settings.vadSilenceMs) {
        this.emitSegment(inputSampleRate);
        this.callbacks.onSpeechActivity(false, rms);
      } else {
        this.callbacks.onSpeechActivity(true, rms);
      }
    } else {
      // Keep ~300 ms pre-roll so initial Sinhala syllables are never clipped
      this.preRollChunks.push(samples);
      if (this.preRollChunks.length > 4) {
        this.preRollChunks.shift();
      }
      this.callbacks.onSpeechActivity(false, rms);
    }
  }

  private flushIfSpeaking(): void {
    if (this.isSpeaking && this.activeChunks.length > 0 && this.audioContext) {
      this.emitSegment(this.audioContext.sampleRate);
    }
  }

  private emitSegment(inputSampleRate: number): void {
    const chunks = this.activeChunks;
    this.isSpeaking = false;
    this.activeChunks = [];
    this.silenceStartedAt = 0;

    if (chunks.length === 0) return;

    const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const durationMs = Math.round((merged.length / inputSampleRate) * 1000);
    // Ignore tiny transient clicks < 350 ms
    if (durationMs < 350) return;

    const downsampled = downsampleFloat32(merged, inputSampleRate, TARGET_SAMPLE_RATE);
    const pcm16 = floatTo16BitPcm(downsampled);
    const audioBase64 = arrayBufferToBase64(pcm16.buffer as ArrayBuffer);

    this.callbacks.onSpeechSegment({
      audioBase64,
      durationMs,
      sampleRate: TARGET_SAMPLE_RATE,
    });
  }

  private resetBuffers(): void {
    this.isSpeaking = false;
    this.preRollChunks = [];
    this.activeChunks = [];
    this.silenceStartedAt = 0;
  }
}

export function downsampleFloat32(
  buffer: Float32Array,
  inRate: number,
  outRate: number
): Float32Array {
  if (outRate === inRate) return buffer;
  const ratio = inRate / outRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i += 1) {
      accum += buffer[i];
      count += 1;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export function floatTo16BitPcm(floatBuffer: Float32Array): Int16Array {
  const pcm = new Int16Array(floatBuffer.length);
  for (let i = 0; i < floatBuffer.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, floatBuffer[i]));
    pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return pcm;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
