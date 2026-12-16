import { validateAndCorrectUtterance } from '@edith/shared';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onsoundstart: (() => void) | null;
  onsoundend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export interface BrowserSpeechCallbacks {
  onInterimTranscript: (text: string) => void;
  onFinalTranscript: (text: string, confidence: number) => void;
  onSpeechActivity: (isSpeaking: boolean, energy: number) => void;
  onError: (message: string, fatal: boolean) => void;
}

/**
 * Browser-native SpeechRecognition fallback (`si-LK`) used when no backend
 * WebSocket server is connected (e.g., static GitHub Pages mobile/desktop hosting).
 */
export class BrowserSpeechRecognitionService {
  private recognition: SpeechRecognitionLike | null = null;
  private shouldRun = false;
  private isPaused = false;
  private restartTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
  private lastFinalText = '';
  private lastFinalAt = 0;
  private callbacks: BrowserSpeechCallbacks;

  constructor(callbacks: BrowserSpeechCallbacks) {
    this.callbacks = callbacks;
  }

  static isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  start(): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      throw new Error(
        'Browser speech recognition is not supported here. Use Chrome/Edge/Safari or connect the EDITH backend server.'
      );
    }

    this.shouldRun = true;
    this.isPaused = false;
    this.createAndStart(Ctor);
  }

  pause(): void {
    this.isPaused = true;
    this.clearRestartTimer();
    this.callbacks.onSpeechActivity(false, 0);
    try {
      this.recognition?.stop();
    } catch {
      // Ignore stop errors if already stopped
    }
  }

  resume(): void {
    if (!this.shouldRun) return;
    this.isPaused = false;
    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      this.createAndStart(Ctor);
    }
  }

  stop(): void {
    this.shouldRun = false;
    this.isPaused = false;
    this.clearRestartTimer();
    this.callbacks.onSpeechActivity(false, 0);
    try {
      this.recognition?.abort();
    } catch {
      // Ignore abort errors
    }
    this.recognition = null;
  }

  private clearRestartTimer(): void {
    if (this.restartTimer !== null) {
      globalThis.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  }

  private createAndStart(Ctor: SpeechRecognitionCtor): void {
    this.clearRestartTimer();
    try {
      this.recognition?.abort();
    } catch {
      // Ignore
    }

    const rec = new Ctor();
    rec.lang = 'si-LK';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onsoundstart = () => {
      this.callbacks.onSpeechActivity(true, 0.45);
    };

    rec.onspeechstart = () => {
      this.callbacks.onSpeechActivity(true, 0.78);
    };

    rec.onspeechend = () => {
      this.callbacks.onSpeechActivity(false, 0);
    };

    rec.onsoundend = () => {
      this.callbacks.onSpeechActivity(false, 0);
    };

    rec.onresult = (event) => {
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result || result.length === 0) continue;

        if (result.isFinal) {
          // Evaluate alternatives against Sinhala dictionary to pick the cleanest match
          let bestTranscript = result[0].transcript.trim();
          let bestConfidence = result[0].confidence || 0.85;
          let bestScore = -1;

          for (let altIdx = 0; altIdx < result.length; altIdx += 1) {
            const alt = result[altIdx];
            const cand = alt?.transcript?.trim();
            if (!cand) continue;
            const check = validateAndCorrectUtterance(cand);
            const score = (check.isMeaningful ? 1 : 0) + check.dictionaryCoverage;
            if (score > bestScore) {
              bestScore = score;
              bestTranscript = cand;
              bestConfidence = alt.confidence || bestConfidence;
            }
          }

          if (bestTranscript) {
            const now = Date.now();
            // Guard against Android Chrome duplicate final result callbacks
            if (bestTranscript !== this.lastFinalText || now - this.lastFinalAt > 3000) {
              this.lastFinalText = bestTranscript;
              this.lastFinalAt = now;
              this.callbacks.onInterimTranscript('');
              this.callbacks.onFinalTranscript(bestTranscript, bestConfidence);
            }
          }
        } else {
          interim += result[0].transcript;
        }
      }

      if (interim.trim()) {
        this.callbacks.onSpeechActivity(true, 0.7);
        this.callbacks.onInterimTranscript(interim.trim());
      }
    };

    rec.onerror = (event) => {
      const code = event.error;
      if (code === 'no-speech' || code === 'aborted') {
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.shouldRun = false;
        this.callbacks.onError(
          'Microphone or speech service permission was denied. Allow microphone access in browser settings.',
          true
        );
        return;
      }
      if (code === 'audio-capture') {
        this.shouldRun = false;
        this.callbacks.onError(
          'No active microphone was detected by the browser.',
          true
        );
        return;
      }
      if (code === 'network') {
        this.callbacks.onError(
          'Browser speech recognition needs an internet connection to recognize Sinhala.',
          false
        );
      }
    };

    rec.onend = () => {
      this.callbacks.onSpeechActivity(false, 0);
      if (this.shouldRun && !this.isPaused) {
        this.restartTimer = globalThis.setTimeout(() => {
          if (this.shouldRun && !this.isPaused) {
            this.createAndStart(Ctor);
          }
        }, 220);
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      // Ignore InvalidStateError if already started
    }
  }
}
