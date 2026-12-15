import type { VoiceGender } from '../types';

export interface QueuedAudioItem {
  segmentId: string;
  sequenceNumber: number;
  audioBase64?: string;
  audioMimeType?: string;
  fallbackText?: string;
  voiceId?: string;
  voiceGender?: VoiceGender;
  speechSpeed: number;
  volume: number;
}

export interface AudioPlaybackCallbacks {
  onPlaybackStart: (segmentId: string, sequenceNumber: number) => void;
  onPlaybackEnd: (segmentId: string, sequenceNumber: number) => void;
  onQueueChange: (pendingCount: number, isPlaying: boolean) => void;
}

const VOICE_PROFILES: Record<string, { pitch: number; rateOffset: number; gender: VoiceGender }> = {
  'ta-IN-Wavenet-C': { pitch: 1.12, rateOffset: 0.0, gender: 'FEMALE' },
  'ta-IN-Wavenet-B': { pitch: 0.84, rateOffset: -0.03, gender: 'MALE' },
  'ta-IN-Wavenet-D': { pitch: 0.78, rateOffset: -0.05, gender: 'MALE' },
  'ta-IN-Chirp3-HD-Achernar': { pitch: 1.18, rateOffset: 0.02, gender: 'FEMALE' },
  'ta-IN-Chirp3-HD-Achird': { pitch: 0.88, rateOffset: 0.0, gender: 'MALE' },
  'ta-IN-Standard-C': { pitch: 1.06, rateOffset: 0.0, gender: 'FEMALE' },
  'ta-IN-Standard-B': { pitch: 0.81, rateOffset: -0.02, gender: 'MALE' },
};

function getVoiceProfile(voiceId?: string, voiceGender?: VoiceGender): {
  pitch: number;
  rateOffset: number;
  gender: VoiceGender;
} {
  if (voiceId && VOICE_PROFILES[voiceId]) {
    return VOICE_PROFILES[voiceId];
  }
  const inferredGender: VoiceGender =
    voiceGender ??
    (voiceId && /(male|achird|algenib|algieba|puck|-b$|-d$)/i.test(voiceId) ? 'MALE' : 'FEMALE');

  return inferredGender === 'MALE'
    ? { pitch: 0.84, rateOffset: -0.02, gender: 'MALE' }
    : { pitch: 1.12, rateOffset: 0.0, gender: 'FEMALE' };
}

function selectBrowserTamilVoice(
  voices: SpeechSynthesisVoice[],
  voiceId?: string,
  gender?: VoiceGender
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  if (voiceId) {
    const exact = voices.find((v) => v.voiceURI === voiceId || v.name === voiceId);
    if (exact) return exact;
  }

  const tamilVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ta'));
  if (tamilVoices.length === 0) return undefined;
  if (tamilVoices.length === 1) return tamilVoices[0];

  const isMale = gender === 'MALE';
  const genderMatcher = isMale
    ? /\b(male|man|valluvar|ravi|kumar|surya|kaviyan|achird)\b/i
    : /\b(female|woman|pallavi|kalpana|heera|ananya|achernar|vani)\b/i;

  const matched = tamilVoices.find((v) => genderMatcher.test(v.name));
  if (matched) return matched;

  return isMale ? tamilVoices[tamilVoices.length - 1] : tamilVoices[0];
}

/**
 * Ensures translated Tamil audio segments always play strictly in sequenceNumber order
 * without interrupting an actively speaking segment.
 */
export class AudioPlaybackQueue {
  private buffer = new Map<number, QueuedAudioItem>();
  private nextSequenceToPlay = 1;
  private isPlaying = false;
  private muted = false;
  private currentAudio: HTMLAudioElement | null = null;
  private currentSegmentId: string | null = null;
  private waitTimeoutId: ReturnType<typeof globalThis.setTimeout> | null = null;
  private callbacks: AudioPlaybackCallbacks;

  constructor(callbacks: AudioPlaybackCallbacks) {
    this.callbacks = callbacks;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.currentAudio) {
      this.currentAudio.muted = muted;
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  setVolume(volume: number): void {
    if (this.currentAudio) {
      this.currentAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  reset(startSequence = 1): void {
    this.stopCurrent();
    this.buffer.clear();
    this.nextSequenceToPlay = startSequence;
    this.clearGapTimeout();
    this.callbacks.onQueueChange(0, false);
  }

  enqueue(item: QueuedAudioItem): void {
    if (item.sequenceNumber < this.nextSequenceToPlay) {
      return;
    }
    this.buffer.set(item.sequenceNumber, item);
    this.callbacks.onQueueChange(this.buffer.size, this.isPlaying);
    this.pump();
  }

  async playSingleNow(
    item: Omit<QueuedAudioItem, 'sequenceNumber'> & { sequenceNumber: number }
  ): Promise<void> {
    this.stopCurrent();
    await this.playItem(item);
  }

  skipSequence(sequenceNumber: number): void {
    this.buffer.delete(sequenceNumber);
    if (sequenceNumber === this.nextSequenceToPlay) {
      this.nextSequenceToPlay += 1;
      this.clearGapTimeout();
      this.pump();
    }
  }

  stopCurrent(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.currentSegmentId !== null) {
      this.currentSegmentId = null;
    }
    this.isPlaying = false;
    this.callbacks.onQueueChange(this.buffer.size, false);
  }

  private clearGapTimeout(): void {
    if (this.waitTimeoutId !== null) {
      globalThis.clearTimeout(this.waitTimeoutId);
      this.waitTimeoutId = null;
    }
  }

  private pump(): void {
    if (this.isPlaying) return;

    const nextItem = this.buffer.get(this.nextSequenceToPlay);
    if (nextItem) {
      this.clearGapTimeout();
      this.buffer.delete(this.nextSequenceToPlay);
      void this.playAndAdvance(nextItem);
      return;
    }

    if (this.buffer.size > 0 && this.waitTimeoutId === null) {
      const lowestQueued = Math.min(...this.buffer.keys());
      if (lowestQueued > this.nextSequenceToPlay) {
        this.waitTimeoutId = globalThis.setTimeout(() => {
          this.waitTimeoutId = null;
          this.nextSequenceToPlay = lowestQueued;
          this.pump();
        }, 8000);
      }
    }
  }

  private async playAndAdvance(item: QueuedAudioItem): Promise<void> {
    await this.playItem(item);
    this.nextSequenceToPlay = Math.max(this.nextSequenceToPlay, item.sequenceNumber + 1);
    this.pump();
  }

  private async playItem(item: QueuedAudioItem): Promise<void> {
    this.isPlaying = true;
    this.currentSegmentId = item.segmentId;
    this.callbacks.onPlaybackStart(item.segmentId, item.sequenceNumber);
    this.callbacks.onQueueChange(this.buffer.size, true);

    try {
      if (this.muted) {
        await this.sleep(150);
        return;
      }

      if (item.audioBase64) {
        await this.playBase64Audio(
          item.audioBase64,
          item.audioMimeType ?? 'audio/mp3',
          item.speechSpeed,
          item.volume
        );
      } else if (item.fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        await this.playBrowserSpeechFallback(
          item.fallbackText,
          item.speechSpeed,
          item.volume,
          item.voiceId,
          item.voiceGender
        );
      }
    } finally {
      this.isPlaying = false;
      this.currentSegmentId = null;
      this.callbacks.onPlaybackEnd(item.segmentId, item.sequenceNumber);
      this.callbacks.onQueueChange(this.buffer.size, false);
    }
  }

  private playBase64Audio(
    base64: string,
    mimeType: string,
    speed: number,
    volume: number
  ): Promise<void> {
    return new Promise((resolve) => {
      const audio = new Audio(`data:${mimeType};base64,${base64}`);
      audio.playbackRate = Math.max(0.5, Math.min(2.0, speed));
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.muted = this.muted;
      this.currentAudio = audio;

      const finish = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        resolve();
      };

      audio.onended = finish;
      audio.onerror = finish;
      audio.play().catch(finish);
    });
  }

  private async waitForVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
    const initial = synth.getVoices();
    if (initial.length > 0) return initial;

    return new Promise((resolve) => {
      const timer = globalThis.setTimeout(() => {
        synth.removeEventListener?.('voiceschanged', onChanged);
        resolve(synth.getVoices());
      }, 300);

      const onChanged = () => {
        globalThis.clearTimeout(timer);
        synth.removeEventListener?.('voiceschanged', onChanged);
        resolve(synth.getVoices());
      };

      synth.addEventListener?.('voiceschanged', onChanged);
    });
  }

  private async playBrowserSpeechFallback(
    text: string,
    speed: number,
    volume: number,
    voiceId?: string,
    voiceGender?: VoiceGender
  ): Promise<void> {
    const synth = window.speechSynthesis;
    const voices = await this.waitForVoices(synth);
    const profile = getVoiceProfile(voiceId, voiceGender);
    const selectedVoice = selectBrowserTamilVoice(voices, voiceId, profile.gender);

    return new Promise((resolve) => {
      try {
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
        utterance.lang = selectedVoice?.lang || 'ta-IN';
        utterance.rate = Math.max(0.65, Math.min(1.6, speed + profile.rateOffset));
        // Differentiate Male vs Female / voice presets audibly even on single-voice devices
        utterance.pitch =
          selectedVoice && voiceId && (selectedVoice.voiceURI === voiceId || selectedVoice.name === voiceId)
            ? 1.0
            : profile.pitch;
        utterance.volume = Math.max(0, Math.min(1, volume));

        const timer = globalThis.setTimeout(resolve, 9000);
        utterance.onend = () => {
          globalThis.clearTimeout(timer);
          resolve();
        };
        utterance.onerror = () => {
          globalThis.clearTimeout(timer);
          resolve();
        };
        synth.speak(utterance);
      } catch {
        resolve();
      }
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
  }
}
