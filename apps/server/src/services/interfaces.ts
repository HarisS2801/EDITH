import type {
  DialectExampleSentence,
  DialectGlossaryEntry,
  VoiceOption,
} from '@edith/shared';

export interface SpeechRecognitionInput {
  audioBuffer: Buffer;
  sampleRate: number;
  languageCode: string;
  encoding: 'LINEAR16';
}

export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isMock: boolean;
  providerModel: string;
}

export interface ISpeechRecognitionProvider {
  readonly name: string;
  isConfigured(): boolean;
  transcribeSegment(input: SpeechRecognitionInput): Promise<SpeechRecognitionResult>;
  probeCapabilities?(): Promise<{
    unaryRecognizeAvailable: boolean;
    streamingSupportedNote: string;
    endpoint: string;
    model: string;
  }>;
}

export interface TranslationInput {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface TranslationResult {
  translatedText: string;
  isMock: boolean;
}

export interface ITranslationProvider {
  readonly name: string;
  isConfigured(): boolean;
  translate(input: TranslationInput): Promise<TranslationResult>;
}

export interface DialectAdaptationInput {
  originalSinhala: string;
  literalTamil: string;
  glossary: DialectGlossaryEntry[];
  examples: DialectExampleSentence[];
}

export interface DialectAdaptationResult {
  adaptedTamil: string;
  isMock: boolean;
  model: string;
}

export interface IDialectAdapterProvider {
  readonly name: string;
  isConfigured(): boolean;
  adaptToBatticaloaTamil(input: DialectAdaptationInput): Promise<DialectAdaptationResult>;
}

export interface TtsInput {
  text: string;
  voiceId: string;
  languageCode: string;
  speakingRate: number;
}

export interface TtsResult {
  audioBase64: string;
  audioMimeType: string;
  voiceId: string;
  isMock: boolean;
}

export interface ITextToSpeechProvider {
  readonly name: string;
  isConfigured(): boolean;
  synthesize(input: TtsInput): Promise<TtsResult>;
  listVoices(languageCode?: string): Promise<{ voices: VoiceOption[]; isMock: boolean }>;
}
