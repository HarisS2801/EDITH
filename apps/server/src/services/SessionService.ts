import type { EdithSettings } from '@edith/shared';

export interface ActiveSession {
  sessionId: string;
  settings: EdithSettings;
  status: 'active' | 'paused' | 'stopped';
  createdAt: number;
  lastActivityAt: number;
  lastProcessedSequence: number;
  recentTranscripts: string[];
}

/**
 * Tracks live interpreter sessions strictly in memory (no audio persisted to disk).
 */
export class SessionService {
  private sessions = new Map<string, ActiveSession>();

  startSession(sessionId: string, settings: EdithSettings): ActiveSession {
    const session: ActiveSession = {
      sessionId,
      settings,
      status: 'active',
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      lastProcessedSequence: 0,
      recentTranscripts: [],
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId: string): ActiveSession | undefined {
    return this.sessions.get(sessionId);
  }

  pauseSession(sessionId: string): ActiveSession | undefined {
    const s = this.sessions.get(sessionId);
    if (!s) return undefined;
    s.status = 'paused';
    s.lastActivityAt = Date.now();
    return s;
  }

  resumeSession(sessionId: string): ActiveSession | undefined {
    const s = this.sessions.get(sessionId);
    if (!s) return undefined;
    s.status = 'active';
    s.lastActivityAt = Date.now();
    return s;
  }

  updateSettings(sessionId: string, patch: Partial<EdithSettings>): ActiveSession | undefined {
    const s = this.sessions.get(sessionId);
    if (!s) return undefined;
    s.settings = { ...s.settings, ...patch };
    s.lastActivityAt = Date.now();
    return s;
  }

  isDuplicateTranscript(sessionId: string, transcript: string): boolean {
    const s = this.sessions.get(sessionId);
    if (!s) return false;
    const normalized = transcript.trim();
    if (!normalized) return true;
    const last = s.recentTranscripts[s.recentTranscripts.length - 1];
    if (last && last === normalized) {
      return true;
    }
    s.recentTranscripts.push(normalized);
    if (s.recentTranscripts.length > 10) {
      s.recentTranscripts.shift();
    }
    return false;
  }

  stopSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}

export interface QueuedEmission<T> {
  sequenceNumber: number;
  payload: T;
}

/**
 * Server-side sequence gate so completed audio/translation emissions for a session
 * can be dispatched strictly in sequenceNumber order even when async tasks complete out of order.
 */
export class AudioPlaybackQueueService<T> {
  private pending = new Map<number, T>();
  private nextExpectedSeq = 1;

  reset(startSeq = 1): void {
    this.pending.clear();
    this.nextExpectedSeq = startSeq;
  }

  enqueue(sequenceNumber: number, payload: T): QueuedEmission<T>[] {
    if (sequenceNumber < this.nextExpectedSeq) {
      return [];
    }
    this.pending.set(sequenceNumber, payload);
    return this.drainReady();
  }

  markFailed(sequenceNumber: number): QueuedEmission<T>[] {
    this.pending.delete(sequenceNumber);
    if (sequenceNumber === this.nextExpectedSeq) {
      this.nextExpectedSeq += 1;
      return this.drainReady();
    }
    return [];
  }

  private drainReady(): QueuedEmission<T>[] {
    const ready: QueuedEmission<T>[] = [];
    while (this.pending.has(this.nextExpectedSeq)) {
      const payload = this.pending.get(this.nextExpectedSeq)!;
      this.pending.delete(this.nextExpectedSeq);
      ready.push({ sequenceNumber: this.nextExpectedSeq, payload });
      this.nextExpectedSeq += 1;
    }
    return ready;
  }
}
