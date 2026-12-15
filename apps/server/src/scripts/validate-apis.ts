import {
  env,
  hasGeminiCredentials,
  hasGoogleCloudCredentials,
  hasTranslationCredentials,
} from '../config/env.js';
import { GoogleSpeechProvider } from '../providers/google/GoogleSpeechProvider.js';
import { GoogleTranslationProvider } from '../providers/google/GoogleTranslationProvider.js';
import { GeminiDialectProvider } from '../providers/gemini/GeminiDialectProvider.js';
import { GoogleTtsProvider } from '../providers/google/GoogleTtsProvider.js';
import { DialectStoreService } from '../services/DialectStoreService.js';

/**
 * Phase 2 – Independent API Validation Runner
 * Verifies each external provider independently before full pipeline execution:
 * 1. Google Cloud Speech-to-Text V2 (si-LK, chirp_2 regional endpoint)
 * 2. Google Cloud Translation v3 (si -> ta)
 * 3. Gemini API (@google/genai) Batticaloa Town Tamil dialect adaptation
 * 4. Google Cloud Text-to-Speech (ta-IN listVoices + synthesizeSpeech)
 */
async function main() {
  console.log('=== EDITH Phase 2: Independent API Validation ===\n');
  console.log(`Mock fallback configured: ${env.EDITH_MOCK_MODE}`);
  console.log(`STT Target: ${env.GOOGLE_STT_LANGUAGE_CODE} | Model: ${env.GOOGLE_STT_MODEL} | Location: ${env.GOOGLE_STT_LOCATION}`);
  console.log(`Gemini Model: ${env.GEMINI_MODEL}`);
  console.log(`TTS Locale: ${env.GOOGLE_TTS_LANGUAGE_CODE} | Default Voice: ${env.GOOGLE_TTS_DEFAULT_VOICE}\n`);

  // 1. Speech-to-Text V2 Probe
  const stt = new GoogleSpeechProvider();
  if (!hasGoogleCloudCredentials()) {
    console.log('[1/4 STT] SKIPPED — GOOGLE_CLOUD_PROJECT_ID or GOOGLE_APPLICATION_CREDENTIALS not configured.');
  } else {
    try {
      const probe = await stt.probeCapabilities();
      console.log('[1/4 STT] PASS —', JSON.stringify(probe));
    } catch (err) {
      console.error('[1/4 STT] FAIL —', err instanceof Error ? err.message : err);
    }
  }

  // 2. Cloud Translation v3 Test
  const translator = new GoogleTranslationProvider();
  const sampleSinhala = 'ඔයාගේ ටිකට් එක රුපියල් දෙසීය පනහයි.';
  let literalTamil = 'உங்கள் டிக்கெட் இருநூற்று ஐம்பது ரூபாய்.';

  if (!hasTranslationCredentials()) {
    console.log('[2/4 Translation] SKIPPED — Google Cloud Translation credentials not configured.');
  } else {
    try {
      const tr = await translator.translate({
        text: sampleSinhala,
        sourceLanguage: 'si',
        targetLanguage: 'ta',
      });
      literalTamil = tr.translatedText || literalTamil;
      console.log(`[2/4 Translation] PASS — "${sampleSinhala}" -> "${literalTamil}"`);
    } catch (err) {
      console.error('[2/4 Translation] FAIL —', err instanceof Error ? err.message : err);
    }
  }

  // 3. Gemini Dialect Adaptation Test
  const dialect = new GeminiDialectProvider();
  const store = new DialectStoreService();
  let batticaloaTamil = literalTamil;

  if (!hasGeminiCredentials()) {
    console.log('[3/4 Gemini Dialect] SKIPPED — GEMINI_API_KEY not configured.');
  } else {
    try {
      const [glossary, examples] = await Promise.all([store.getGlossary(), store.getExamples()]);
      const adapted = await dialect.adaptToBatticaloaTamil({
        originalSinhala: sampleSinhala,
        literalTamil,
        glossary,
        examples,
      });
      batticaloaTamil = adapted.adaptedTamil;
      console.log(`[3/4 Gemini Dialect] PASS — "${literalTamil}" -> "${batticaloaTamil}"`);
    } catch (err) {
      console.error('[3/4 Gemini Dialect] FAIL —', err instanceof Error ? err.message : err);
    }
  }

  // 4. Text-to-Speech Test
  const tts = new GoogleTtsProvider();
  if (!hasGoogleCloudCredentials()) {
    console.log('[4/4 TTS] SKIPPED — Google Cloud TTS credentials not configured.');
  } else {
    try {
      const { voices } = await tts.listVoices('ta-IN');
      console.log(`[4/4 TTS] Found ${voices.length} ta-IN voices. Sample: ${voices.slice(0, 3).map((v) => v.id).join(', ')}`);
      const synth = await tts.synthesize({
        text: batticaloaTamil,
        voiceId: env.GOOGLE_TTS_DEFAULT_VOICE,
        languageCode: 'ta-IN',
        speakingRate: 1.0,
      });
      console.log(`[4/4 TTS] PASS — Synthesized ${synth.audioBase64.length} base64 chars (${synth.audioMimeType})`);
    } catch (err) {
      console.error('[4/4 TTS] FAIL —', err instanceof Error ? err.message : err);
    }
  }

  console.log('\nValidation finished.');
}

void main();
