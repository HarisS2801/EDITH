export interface QueuedAudioItem {
  segmentId: string;
  sequenceNumber: number;
  audioBase64?: string;
  audioMimeType?: string;
  fallbackText?: string;
  speechSpeed: number;
  volume: number;
}

export interface AudioPlaybackCallbacks {
  onPlaybackStart: (segmentId: string, sequenceNumber: number) => void;
  onPlaybackEnd: (segmentId: string, sequenceNumber: number) => void;
  onQueueChange: (pendingCount: number, isPlaying: boolean) => void;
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
      // Late duplicate or already-passed sequence: ignore for auto-queue
      return;
    }
    this.buffer.set(item.sequenceNumber, item);
    this.callbacks.onQueueChange(this.buffer.size, this.isPlaying);
    this.pump();
  }

  /**
   * Explicit manual replay of a completed card; plays immediately if idle,
   * or stops current replay-only audio cleanly without corrupting sequence tracking.
   */
  async playSingleNow(item: Omit<QueuedAudioItem, 'sequenceNumber'> & { sequenceNumber: number }): Promise<void> {
    this.stopCurrent();
    await this.playItem(item);
  }

  /**
   * Marks a failed/skipped sequence number so later segments aren't blocked indefinitely.
   */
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

    // If a future segment is waiting while an earlier sequence hasn't arrived yet,
    // set a bounded gap timeout (8s) so one dropped segment never stalls the session.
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
        await this.playBrowserSpeechFallback(item.fallbackText, item.speechSpeed, item.volume);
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

  private playBrowserSpeechFallback(text: string, speed: number, volume: number): Promise<void> {
    return new Promise((resolve) => {
      try {
        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = synth.getVoices();
        const tamilVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ta'));
        if (tamilVoice) {
          utterance.voice = tamilVoice;
        }
        utterance.lang = 'ta-IN';
        utterance.rate = Math.max(0.7, Math.min(1.5, speed));
        utterance.volume = Math.max(0, Math.min(1, volume));

        const timer = window.setTimeout(resolve, 7000);
        utterance.onend = () => {
          window.clearTimeout(timer);
          resolve();
        };
        utterance.onerror = () => {
          window.clearTimeout(timer);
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
