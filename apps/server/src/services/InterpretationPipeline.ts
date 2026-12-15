import {
  interpretSinglishOrSinhala,
  isSinglishInput,
  validateAndCorrectUtterance,
  type DictionaryWordCorrection,
  type EdithSettings,
  type LatencyMetrics,
} from '@edith/shared';
import { logger } from '../utils/logger.js';
import {
  BatticaloaDialectAdapterService,
  SpeechRecognitionService,
  TextToSpeechService,
  TranslationService,
  VoiceActivityDetectionService,
} from './EdithServices.js';
import { SessionService } from './SessionService.js';

export interface PipelineSegmentInput {
  sessionId: string;
  sequenceNumber: number;
  segmentId: string;
  audioBuffer: Buffer;
  sampleRate: number;
  settings: EdithSettings;
}

export interface PipelineSegmentResult {
  skippedAsSilenceOrDuplicate: boolean;
  isMeaningful: boolean;
  rejectionReason?: string;
  dictionaryCorrections: DictionaryWordCorrection[];
  sinhalaText: string;
  confidence: number;
  isLowConfidence: boolean;
  literalTamilText: string;
  batticaloaTamilText: string;
  audioBase64: string;
  audioMimeType: string;
  voiceId: string;
  latencyMs: LatencyMetrics;
  isMock: boolean;
}

export class InterpretationPipeline {
  constructor(
    private readonly vad: VoiceActivityDetectionService,
    private readonly stt: SpeechRecognitionService,
    private readonly translation: TranslationService,
    private readonly dialect: BatticaloaDialectAdapterService,
    private readonly tts: TextToSpeechService,
    private readonly sessions: SessionService
  ) {}

  async processAudioSegment(
    input: PipelineSegmentInput,
    onTranscriptFinal?: (payload: {
      sinhalaText: string;
      confidence: number;
      isLowConfidence: boolean;
      isMock: boolean;
    }) => void
  ): Promise<PipelineSegmentResult> {
    const totalStart = performance.now();

    // 1. In-memory server-side VAD energy check (avoids sending silence to cloud APIs)
    const vadAnalysis = this.vad.evaluateSegment(
      input.audioBuffer,
      input.sampleRate,
      input.settings.vadSensitivity
    );
    if (!vadAnalysis.hasSpeechEnergy) {
      return {
        skippedAsSilenceOrDuplicate: true,
        isMeaningful: true,
        dictionaryCorrections: [],
        sinhalaText: '',
        confidence: 0,
        isLowConfidence: false,
        literalTamilText: '',
        batticaloaTamilText: '',
        audioBase64: '',
        audioMimeType: 'audio/mp3',
        voiceId: input.settings.voiceId,
        latencyMs: { sttMs: 0, translationMs: 0, dialectMs: 0, ttsMs: 0, totalMs: 0 },
        isMock: false,
      };
    }

    // 2. Sinhala Speech-to-Text
    const sttStart = performance.now();
    const sttResult = await this.stt.recognize(input.audioBuffer, input.sampleRate);
    const sttMs = Math.round(performance.now() - sttStart);

    // Explicitly clear audio buffer reference after recognition (never persisted to disk)
    input.audioBuffer.fill(0);

    if (!sttResult.transcript || this.sessions.isDuplicateTranscript(input.sessionId, sttResult.transcript)) {
      return {
        skippedAsSilenceOrDuplicate: true,
        isMeaningful: true,
        dictionaryCorrections: [],
        sinhalaText: '',
        confidence: sttResult.confidence,
        isLowConfidence: false,
        literalTamilText: '',
        batticaloaTamilText: '',
        audioBase64: '',
        audioMimeType: 'audio/mp3',
        voiceId: input.settings.voiceId,
        latencyMs: { sttMs, translationMs: 0, dialectMs: 0, ttsMs: 0, totalMs: sttMs },
        isMock: sttResult.isMock,
      };
    }

    // 2b. Dictionary matching & sentence plausibility validation (skip translation if meaningless)
    const dictCheck = validateAndCorrectUtterance(sttResult.transcript);
    let activeSinhala = dictCheck.correctedSinhalaText || sttResult.transcript;
    let isMeaningful = dictCheck.isMeaningful;
    let rejectionReason = dictCheck.rejectionReason;

    if (isMeaningful && this.dialect.isLiveConfigured()) {
      const aiCheck = await this.dialect.validateAndNormalizeUtterance(activeSinhala);
      isMeaningful = aiCheck.isMeaningful;
      rejectionReason = aiCheck.reason;
      if (aiCheck.correctedSinhala) {
        activeSinhala = aiCheck.correctedSinhala;
      }
    }

    const isLowConfidence = sttResult.confidence > 0 && sttResult.confidence < 0.72;
    onTranscriptFinal?.({
      sinhalaText: activeSinhala,
      confidence: sttResult.confidence,
      isLowConfidence,
      isMock: sttResult.isMock,
    });

    if (!isMeaningful) {
      const totalMs = Math.round(performance.now() - totalStart);
      return {
        skippedAsSilenceOrDuplicate: false,
        isMeaningful: false,
        rejectionReason: rejectionReason ?? 'Sentence has no clear meaning; translation skipped.',
        dictionaryCorrections: dictCheck.corrections,
        sinhalaText: activeSinhala,
        confidence: sttResult.confidence,
        isLowConfidence: true,
        literalTamilText: '',
        batticaloaTamilText: '',
        audioBase64: '',
        audioMimeType: 'audio/mp3',
        voiceId: input.settings.voiceId,
        latencyMs: { sttMs, translationMs: 0, dialectMs: 0, ttsMs: 0, totalMs },
        isMock: sttResult.isMock,
      };
    }

    // 3. Sinhala -> Tamil Translation
    const trStart = performance.now();
    const trResult = await this.translation.translateSinhalaToTamil(activeSinhala);
    const translationMs = Math.round(performance.now() - trStart);

    // 4. Batticaloa Town Dialect Adaptation (Gemini)
    const diaStart = performance.now();
    const diaResult = await this.dialect.adapt(activeSinhala, trResult.translatedText);
    const dialectMs = Math.round(performance.now() - diaStart);

    // 5. Tamil TTS
    const ttsStart = performance.now();
    const ttsResult = await this.tts.synthesizeTamil(
      diaResult.adaptedTamil,
      input.settings.voiceId,
      input.settings.speechSpeed
    );
    const ttsMs = Math.round(performance.now() - ttsStart);
    const totalMs = Math.round(performance.now() - totalStart);

    const latencyMs: LatencyMetrics = {
      sttMs,
      translationMs,
      dialectMs,
      ttsMs,
      totalMs,
    };

    logger.info('Segment interpreted', {
      sessionId: input.sessionId,
      sequenceNumber: input.sequenceNumber,
      latencyMs,
      isMock: sttResult.isMock || trResult.isMock || diaResult.isMock || ttsResult.isMock,
    });

    return {
      skippedAsSilenceOrDuplicate: false,
      isMeaningful: true,
      dictionaryCorrections: dictCheck.corrections,
      sinhalaText: activeSinhala,
      confidence: sttResult.confidence,
      isLowConfidence,
      literalTamilText: trResult.translatedText,
      batticaloaTamilText: diaResult.adaptedTamil,
      audioBase64: ttsResult.audioBase64,
      audioMimeType: ttsResult.audioMimeType,
      voiceId: ttsResult.voiceId,
      latencyMs,
      isMock: sttResult.isMock || trResult.isMock || diaResult.isMock || ttsResult.isMock,
    };
  }

  async processTextOnly(inputText: string, voiceId: string, speechSpeed: number, synthesizeAudio = true) {
    const trimmed = inputText.trim();
    const dictCheck = validateAndCorrectUtterance(trimmed);

    if (!dictCheck.isMeaningful && !(this.dialect.isLiveConfigured() && isSinglishInput(trimmed))) {
      return {
        isMeaningful: false,
        rejectionReason: dictCheck.rejectionReason ?? 'Sentence has no clear meaning; translation skipped.',
        dictionaryCorrections: [],
        sinhalaText: trimmed,
        literalTamilText: '',
        batticaloaTamilText: '',
        voiceId,
        isMock: !this.dialect.isLiveConfigured(),
      };
    }

    let sinhalaText = dictCheck.correctedSinhalaText || trimmed;
    let literalTamilText = '';
    let batticaloaTamilText = '';
    let usedMock = false;

    if (this.dialect.isLiveConfigured() && this.translation.isLiveConfigured()) {
      const aiCheck = await this.dialect.validateAndNormalizeUtterance(
        isSinglishInput(trimmed) ? dictCheck.correctedSinglishText || trimmed : sinhalaText
      );
      if (!aiCheck.isMeaningful) {
        return {
          isMeaningful: false,
          rejectionReason: aiCheck.reason ?? 'Sentence has no clear meaning; translation skipped.',
          dictionaryCorrections: dictCheck.corrections,
          sinhalaText: trimmed,
          literalTamilText: '',
          batticaloaTamilText: '',
          voiceId,
          isMock: false,
        };
      }
      sinhalaText = aiCheck.correctedSinhala || sinhalaText;
      const trResult = await this.translation.translateSinhalaToTamil(sinhalaText);
      const diaResult = await this.dialect.adapt(sinhalaText, trResult.translatedText);
      literalTamilText = trResult.translatedText;
      batticaloaTamilText = diaResult.adaptedTamil;
      usedMock = trResult.isMock || diaResult.isMock;
    } else {
      const parsed = interpretSinglishOrSinhala(trimmed);
      if (!parsed.isMeaningful) {
        return {
          isMeaningful: false,
          rejectionReason: parsed.rejectionReason,
          dictionaryCorrections: [],
          sinhalaText: trimmed,
          literalTamilText: '',
          batticaloaTamilText: '',
          voiceId,
          isMock: true,
        };
      }
      sinhalaText = parsed.sinhalaText;
      literalTamilText = parsed.literalTamilText;
      batticaloaTamilText = parsed.batticaloaTamilText;
      usedMock = true;
    }

    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;
    let ttsMock = false;

    if (synthesizeAudio) {
      const ttsResult = await this.tts.synthesizeTamil(batticaloaTamilText, voiceId, speechSpeed);
      audioBase64 = ttsResult.audioBase64 || undefined;
      audioMimeType = ttsResult.audioMimeType;
      ttsMock = ttsResult.isMock;
    }

    return {
      isMeaningful: true,
      dictionaryCorrections: dictCheck.corrections,
      sinhalaText,
      literalTamilText,
      batticaloaTamilText,
      audioBase64,
      audioMimeType,
      voiceId,
      isMock: usedMock || ttsMock,
    };
  }
}
