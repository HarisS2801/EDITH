export * from './sinhalaDictionary.js';
export * from './singlish.js';

export type ListeningState = 'idle' | 'listening' | 'paused' | 'error';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type TranslationStatus =
  | 'transcribing'
  | 'translating'
  | 'adapting'
  | 'synthesizing'
  | 'ready'
  | 'playing'
  | 'completed'
  | 'low_confidence'
  | 'unintelligible'
  | 'error';

export type VoiceGender = 'FEMALE' | 'MALE' | 'NEUTRAL';
export type VoiceTier = 'Standard' | 'WaveNet' | 'Neural2' | 'Chirp3-HD' | 'Custom';

export interface VoiceOption {
  id: string;
  label: string;
  gender: VoiceGender;
  tier: VoiceTier;
  languageCode: string;
  accentNote: string;
}

export interface EdithSettings {
  inputLanguage: 'si-LK';
  outputLanguage: 'ta';
  tamilDialect: 'batticaloa-town';
  voiceId: string;
  speechSpeed: number;
  volume: number;
  autoPlay: boolean;
  showOriginalSinhala: boolean;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  vadSilenceMs: number;
  vadSensitivity: 'low' | 'medium' | 'high';
  maxSegmentMs: number;
}

export const DEFAULT_EDITH_SETTINGS: EdithSettings = {
  inputLanguage: 'si-LK',
  outputLanguage: 'ta',
  tamilDialect: 'batticaloa-town',
  voiceId: 'ta-IN-Wavenet-C',
  speechSpeed: 1.0,
  volume: 0.9,
  autoPlay: true,
  showOriginalSinhala: true,
  noiseSuppression: true,
  echoCancellation: true,
  autoGainControl: true,
  vadSilenceMs: 650,
  vadSensitivity: 'medium',
  maxSegmentMs: 9000,
};

export interface LatencyMetrics {
  sttMs: number;
  translationMs: number;
  dialectMs: number;
  ttsMs: number;
  totalMs: number;
}

export interface TranslationSegment {
  id: string;
  sessionId: string;
  sequenceNumber: number;
  timestamp: string;
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  confidence: number;
  status: TranslationStatus;
  audioBase64?: string;
  audioMimeType?: string;
  voiceId?: string;
  latencyMs?: LatencyMetrics;
  isMock?: boolean;
  userCorrectedText?: string;
  errorMessage?: string;
  isMeaningful?: boolean;
  rejectionReason?: string;
  dictionaryCorrections?: Array<{ original: string; corrected: string; sinhala: string }>;
}

export type ValidationStatus = 'pending_native_review' | 'native_validated';

export interface DialectGlossaryEntry {
  id: string;
  standardTamil: string;
  batticaloaTamil: string;
  sinhalaCue?: string;
  category: 'pronoun' | 'verb_ending' | 'vocabulary' | 'greeting' | 'connector' | 'respectful';
  usageNote: string;
  validationStatus: ValidationStatus;
  source: string;
  updatedAt: string;
}

export interface DialectExampleSentence {
  id: string;
  sinhala: string;
  literalTamil: string;
  batticaloaTamil: string;
  context: string;
  validationStatus: ValidationStatus;
  source: string;
  updatedAt: string;
}

export interface UserCorrectionRecord {
  id: string;
  segmentId?: string;
  sinhalaText: string;
  literalTamilText: string;
  suggestedBatticaloaTamil: string;
  correctedBatticaloaTamil: string;
  notes?: string;
  createdAt: string;
}

export interface ProviderHealth {
  stt: { configured: boolean; mode: string; detail: string };
  translation: { configured: boolean; detail: string };
  dialectGemini: { configured: boolean; model: string; detail: string };
  tts: { configured: boolean; detail: string };
  mockMode: boolean;
}

// ==============================================================================
// WebSocket Protocol Contracts
// ==============================================================================

export interface ClientSessionStartEvent {
  type: 'session.start';
  sessionId: string;
  settings: EdithSettings;
  privacyAccepted: boolean;
}

export interface ClientSessionPauseEvent {
  type: 'session.pause';
  sessionId: string;
}

export interface ClientSessionResumeEvent {
  type: 'session.resume';
  sessionId: string;
}

export interface ClientSessionStopEvent {
  type: 'session.stop';
  sessionId: string;
}

export interface ClientSettingsUpdateEvent {
  type: 'settings.update';
  sessionId: string;
  settings: Partial<EdithSettings>;
}

export interface ClientAudioSegmentEvent {
  type: 'audio.segment';
  sessionId: string;
  sequenceNumber: number;
  sampleRate: number;
  encoding: 'LINEAR16';
  durationMs: number;
  audioBase64: string;
}

export interface ClientAudioPlaybackCompletedEvent {
  type: 'audio.playback.completed';
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
}

export type ClientWsEvent =
  | ClientSessionStartEvent
  | ClientSessionPauseEvent
  | ClientSessionResumeEvent
  | ClientSessionStopEvent
  | ClientSettingsUpdateEvent
  | ClientAudioSegmentEvent
  | ClientAudioPlaybackCompletedEvent;

export interface ServerSessionAckEvent {
  type: 'session.started' | 'session.paused' | 'session.resumed' | 'session.stopped';
  sessionId: string;
  timestamp: string;
  mockMode: boolean;
  sttMode: string;
}

export interface ServerTranscriptPartialEvent {
  type: 'transcript.partial';
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
  sinhalaText: string;
  confidence: number;
  timestamp: string;
}

export interface ServerTranscriptFinalEvent {
  type: 'transcript.final';
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
  sinhalaText: string;
  confidence: number;
  isLowConfidence: boolean;
  timestamp: string;
  isMock: boolean;
}

export interface ServerTranslationCompletedEvent {
  type: 'translation.completed';
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  confidence: number;
  latencyMs: LatencyMetrics;
  timestamp: string;
  isMock: boolean;
  isMeaningful?: boolean;
  rejectionReason?: string;
  dictionaryCorrections?: Array<{ original: string; corrected: string; sinhala: string }>;
}

export interface ServerAudioReadyEvent {
  type: 'audio.ready';
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
  audioBase64: string;
  audioMimeType: string;
  voiceId: string;
  latencyMs: LatencyMetrics;
  timestamp: string;
  isMock: boolean;
}

export interface ServerSessionErrorEvent {
  type: 'session.error';
  sessionId: string;
  sequenceNumber?: number;
  segmentId?: string;
  code:
    | 'INVALID_PAYLOAD'
    | 'SESSION_NOT_FOUND'
    | 'RATE_LIMITED'
    | 'AUTH_ERROR'
    | 'QUOTA_EXCEEDED'
    | 'STT_ERROR'
    | 'TRANSLATION_ERROR'
    | 'DIALECT_ERROR'
    | 'TTS_ERROR'
    | 'INTERNAL_ERROR';
  message: string;
  recoverable: boolean;
  timestamp: string;
}

export type ServerWsEvent =
  | ServerSessionAckEvent
  | ServerTranscriptPartialEvent
  | ServerTranscriptFinalEvent
  | ServerTranslationCompletedEvent
  | ServerAudioReadyEvent
  | ServerSessionErrorEvent;
