import type { EdithSettings } from '@edith/shared';
import { env } from '../config/env.js';
import { analyzeLinear16Pcm, type PcmAnalysis } from '../audio/pcmVad.js';
import {
  GoogleSpeechProvider,
} from '../providers/google/GoogleSpeechProvider.js';
import { GoogleTranslationProvider } from '../providers/google/GoogleTranslationProvider.js';
import { GeminiDialectProvider } from '../providers/gemini/GeminiDialectProvider.js';
import { GoogleTtsProvider } from '../providers/google/GoogleTtsProvider.js';
import {
  MockDialectProvider,
  MockSpeechProvider,
  MockTranslationProvider,
  MockTtsProvider,
} from '../providers/mock/MockProviders.js';
import type {
  IDialectAdapterProvider,
  ISpeechRecognitionProvider,
  ITextToSpeechProvider,
  ITranslationProvider,
  SpeechRecognitionResult,
} from './interfaces.js';
import { DialectStoreService } from './DialectStoreService.js';
import { ProviderError } from '../utils/errors.js';

export class VoiceActivityDetectionService {
  evaluateSegment(pcmBuffer: Buffer, sampleRate: number, sensitivity: EdithSettings['vadSensitivity']): PcmAnalysis {
    const threshold = sensitivity === 'high' ? 0.0025 : sensitivity === 'low' ? 0.009 : 0.004;
    return analyzeLinear16Pcm(pcmBuffer, sampleRate, threshold);
  }
}

export class SpeechRecognitionService {
  private readonly liveProvider = new GoogleSpeechProvider();
  private readonly mockProvider = new MockSpeechProvider();

  private getProvider(): ISpeechRecognitionProvider {
    if (this.liveProvider.isConfigured()) return this.liveProvider;
    if (env.EDITH_MOCK_MODE) return this.mockProvider;
    throw new ProviderError(
      'AUTH_ERROR',
      'Google Cloud Speech-to-Text credentials are missing and EDITH_MOCK_MODE is false.',
      false
    );
  }

  isLiveConfigured(): boolean {
    return this.liveProvider.isConfigured();
  }

  async recognize(audioBuffer: Buffer, sampleRate: number): Promise<SpeechRecognitionResult> {
    const provider = this.getProvider();
    return provider.transcribeSegment({
      audioBuffer,
      sampleRate,
      languageCode: env.GOOGLE_STT_LANGUAGE_CODE,
      encoding: 'LINEAR16',
    });
  }
}

export class TranslationService {
  private readonly liveProvider = new GoogleTranslationProvider();
  private readonly mockProvider = new MockTranslationProvider();

  private getProvider(): ITranslationProvider {
    if (this.liveProvider.isConfigured()) return this.liveProvider;
    if (env.EDITH_MOCK_MODE) return this.mockProvider;
    throw new ProviderError(
      'AUTH_ERROR',
      'Google Cloud Translation credentials are missing and EDITH_MOCK_MODE is false.',
      false
    );
  }

  isLiveConfigured(): boolean {
    return this.liveProvider.isConfigured();
  }

  async translateSinhalaToTamil(text: string) {
    const provider = this.getProvider();
    return provider.translate({
      text,
      sourceLanguage: 'si',
      targetLanguage: 'ta',
    });
  }
}

export class BatticaloaDialectAdapterService {
  private readonly liveProvider = new GeminiDialectProvider();
  private readonly mockProvider = new MockDialectProvider();
  private readonly store: DialectStoreService;

  constructor(store: DialectStoreService) {
    this.store = store;
  }

  private getProvider(): IDialectAdapterProvider {
    if (this.liveProvider.isConfigured()) return this.liveProvider;
    if (env.EDITH_MOCK_MODE) return this.mockProvider;
    throw new ProviderError(
      'AUTH_ERROR',
      'GEMINI_API_KEY is missing and EDITH_MOCK_MODE is false.',
      false
    );
  }

  isLiveConfigured(): boolean {
    return this.liveProvider.isConfigured();
  }

  async adapt(originalSinhala: string, literalTamil: string) {
    const [glossary, examples] = await Promise.all([
      this.store.getGlossary(),
      this.store.getExamples(),
    ]);
    const provider = this.getProvider();
    return provider.adaptToBatticaloaTamil({
      originalSinhala,
      literalTamil,
      glossary,
      examples,
    });
  }

  async validateAndNormalizeUtterance(
    text: string
  ): Promise<{ isMeaningful: boolean; reason?: string; correctedSinhala: string }> {
    if (this.liveProvider.isConfigured()) {
      return this.liveProvider.validateAndNormalizeUtterance(text);
    }
    return { isMeaningful: true, correctedSinhala: text };
  }
}

export class TextToSpeechService {
  private readonly liveProvider = new GoogleTtsProvider();
  private readonly mockProvider = new MockTtsProvider();

  private getProvider(): ITextToSpeechProvider {
    if (this.liveProvider.isConfigured()) return this.liveProvider;
    if (env.EDITH_MOCK_MODE) return this.mockProvider;
    throw new ProviderError(
      'AUTH_ERROR',
      'Google Cloud Text-to-Speech credentials are missing and EDITH_MOCK_MODE is false.',
      false
    );
  }

  isLiveConfigured(): boolean {
    return this.liveProvider.isConfigured();
  }

  async synthesizeTamil(text: string, voiceId: string, speakingRate: number) {
    const provider = this.getProvider();
    return provider.synthesize({
      text,
      voiceId,
      languageCode: env.GOOGLE_TTS_LANGUAGE_CODE,
      speakingRate,
    });
  }

  async listAvailableVoices() {
    return this.liveProvider.listVoices(env.GOOGLE_TTS_LANGUAGE_CODE);
  }
}
