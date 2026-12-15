import { Router } from 'express';
import { z } from 'zod';
import type { ProviderHealth } from '@edith/shared';
import { env } from '../config/env.js';
import { validateBody } from '../middleware/security.js';
import type { DialectStoreService } from '../services/DialectStoreService.js';
import type {
  BatticaloaDialectAdapterService,
  SpeechRecognitionService,
  TextToSpeechService,
  TranslationService,
} from '../services/EdithServices.js';
import type { InterpretationPipeline } from '../services/InterpretationPipeline.js';
import { ProviderError } from '../utils/errors.js';

const GlossaryEntrySchema = z.object({
  standardTamil: z.string().min(1).max(200),
  batticaloaTamil: z.string().min(1).max(200),
  sinhalaCue: z.string().max(200).optional(),
  category: z.enum(['pronoun', 'verb_ending', 'vocabulary', 'greeting', 'connector', 'respectful']),
  usageNote: z.string().min(1).max(400),
  validationStatus: z.enum(['pending_native_review', 'native_validated']).default('pending_native_review'),
});

const CorrectionSchema = z.object({
  segmentId: z.string().max(100).optional(),
  sinhalaText: z.string().min(1).max(1000),
  literalTamilText: z.string().max(1000).default(''),
  suggestedBatticaloaTamil: z.string().min(1).max(1000),
  correctedBatticaloaTamil: z.string().min(1).max(1000),
  notes: z.string().max(500).optional(),
});

const TestTranslateSchema = z.object({
  sinhalaText: z.string().min(1).max(1000),
  voiceId: z.string().min(1).max(120).default(env.GOOGLE_TTS_DEFAULT_VOICE),
  speechSpeed: z.number().min(0.7).max(1.5).default(1.0),
  synthesizeAudio: z.boolean().default(true),
});

export function createApiRouter(deps: {
  stt: SpeechRecognitionService;
  translation: TranslationService;
  dialect: BatticaloaDialectAdapterService;
  tts: TextToSpeechService;
  store: DialectStoreService;
  pipeline: InterpretationPipeline;
}): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const sttConfigured = deps.stt.isLiveConfigured();
    const trConfigured = deps.translation.isLiveConfigured();
    const gemConfigured = deps.dialect.isLiveConfigured();
    const ttsConfigured = deps.tts.isLiveConfigured();

    const health: ProviderHealth = {
      stt: {
        configured: sttConfigured,
        mode: `${env.GOOGLE_STT_MODEL} (${env.GOOGLE_STT_MODE})`,
        detail: sttConfigured
          ? `Regional endpoint ${env.GOOGLE_STT_LOCATION}-speech.googleapis.com`
          : 'Google Cloud credentials missing',
      },
      translation: {
        configured: trConfigured,
        detail: trConfigured ? 'Google Cloud Translation v3' : 'Google Cloud credentials missing',
      },
      dialectGemini: {
        configured: gemConfigured,
        model: env.GEMINI_MODEL,
        detail: gemConfigured ? 'Gemini API configured' : 'GEMINI_API_KEY missing',
      },
      tts: {
        configured: ttsConfigured,
        detail: ttsConfigured
          ? `Google Cloud TTS (${env.GOOGLE_TTS_LANGUAGE_CODE})`
          : 'Google Cloud credentials missing',
      },
      mockMode:
        env.EDITH_MOCK_MODE &&
        (!sttConfigured || !trConfigured || !gemConfigured || !ttsConfigured),
    };

    res.json(health);
  });

  router.get('/voices', async (_req, res, next) => {
    try {
      const result = await deps.tts.listAvailableVoices();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/dialect/glossary', async (_req, res, next) => {
    try {
      const [glossary, examples] = await Promise.all([
        deps.store.getGlossary(),
        deps.store.getExamples(),
      ]);
      res.json({ glossary, examples });
    } catch (err) {
      next(err);
    }
  });

  router.post('/dialect/glossary', validateBody(GlossaryEntrySchema), async (req, res, next) => {
    try {
      const created = await deps.store.addGlossaryEntry({
        ...req.body,
        source: 'User submitted via EDITH API',
      });
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.get('/dialect/corrections', async (_req, res, next) => {
    try {
      const corrections = await deps.store.getCorrections();
      res.json({ corrections });
    } catch (err) {
      next(err);
    }
  });

  router.post('/dialect/corrections', validateBody(CorrectionSchema), async (req, res, next) => {
    try {
      const saved = await deps.store.addCorrection(req.body);
      res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  });

  router.post('/translate/test', validateBody(TestTranslateSchema), async (req, res, next) => {
    try {
      const { sinhalaText, voiceId, speechSpeed, synthesizeAudio } = req.body;
      const result = await deps.pipeline.processTextOnly(
        sinhalaText,
        voiceId,
        speechSpeed,
        synthesizeAudio
      );
      res.json(result);
    } catch (err) {
      if (err instanceof ProviderError) {
        res.status(err.code === 'AUTH_ERROR' ? 401 : 502).json({ error: err.message, code: err.code });
        return;
      }
      next(err);
    }
  });

  return router;
}
