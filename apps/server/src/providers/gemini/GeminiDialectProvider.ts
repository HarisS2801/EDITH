import { GoogleGenAI } from '@google/genai';
import { env, hasGeminiCredentials } from '../../config/env.js';
import type {
  DialectAdaptationInput,
  DialectAdaptationResult,
  IDialectAdapterProvider,
} from '../../services/interfaces.js';
import { classifyExternalError, ProviderError } from '../../utils/errors.js';

const SYSTEM_INSTRUCTION = `You are EDITH's Tamil dialect adaptation engine.
Your single task is to adapt a literal Tamil translation (from Sinhala speech) into natural, respectful, everyday Batticaloa Town conversational Tamil (மட்டக்களப்பு தமிழ்).

Strict rules:
1. Preserve 100% of the original Sinhala meaning, intent, names, numbers, prices, times, and places.
2. NEVER add information that was not spoken. NEVER omit key facts.
3. Convert stiff/formal textbook Tamil (e.g., வருகிறேன், செய்யுங்கள், பேருந்து, உங்கள்) into natural spoken Eastern / Batticaloa Town conversational Tamil where appropriate.
4. Avoid Chennai / Indian Tamil slang (e.g., நைனா, மாமு, டேய், செம, மச்சி, ரொம்ப பண்ணாத).
5. Avoid Jaffna-specific expressions where they sound unnatural in Batticaloa Town conversation.
6. Keep the tone natural, polite, and easy to understand through earphones.
7. Output ONLY the final adapted Batticaloa Tamil text — no explanations, no quotes, no transliteration, no markdown.`;

export class GeminiDialectProvider implements IDialectAdapterProvider {
  readonly name = 'gemini-batticaloa-adapter';
  private ai: GoogleGenAI | null = null;

  isConfigured(): boolean {
    return hasGeminiCredentials();
  }

  private getClient(): GoogleGenAI {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'AUTH_ERROR',
        'GEMINI_API_KEY is not configured.',
        false
      );
    }
    if (!this.ai) {
      this.ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    }
    return this.ai;
  }

  async adaptToBatticaloaTamil(input: DialectAdaptationInput): Promise<DialectAdaptationResult> {
    if (!input.literalTamil.trim()) {
      return { adaptedTamil: '', isMock: false, model: env.GEMINI_MODEL };
    }

    const client = this.getClient();

    const validatedGlossary = input.glossary.filter(
      (g) => g.validationStatus === 'native_validated'
    );
    const referenceGlossary =
      validatedGlossary.length > 0 ? validatedGlossary : input.glossary.slice(0, 8);

    const validatedExamples = input.examples.filter(
      (e) => e.validationStatus === 'native_validated'
    );
    const referenceExamples =
      validatedExamples.length > 0 ? validatedExamples : input.examples.slice(0, 4);

    const glossarySection = referenceGlossary
      .map(
        (g) =>
          `- Standard: "${g.standardTamil}" -> Batticaloa: "${g.batticaloaTamil}" (${g.usageNote})`
      )
      .join('\n');

    const exampleSection = referenceExamples
      .map(
        (ex) =>
          `Sinhala: ${ex.sinhala}\nLiteral Tamil: ${ex.literalTamil}\nBatticaloa Tamil: ${ex.batticaloaTamil}`
      )
      .join('\n---\n');

    const prompt = `Reference Glossary:
${glossarySection || '(none)'}

Reference Conversational Examples:
${exampleSection || '(none)'}

Now adapt this utterance:
Original Sinhala: ${input.originalSinhala}
Literal Tamil: ${input.literalTamil}
Batticaloa Town Tamil:`;

    try {
      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.2,
          maxOutputTokens: 256,
        },
      });

      const adaptedTamil = (response.text ?? input.literalTamil).trim();
      return {
        adaptedTamil: adaptedTamil || input.literalTamil,
        isMock: false,
        model: env.GEMINI_MODEL,
      };
    } catch (err) {
      throw classifyExternalError(err, 'DIALECT_ERROR');
    }
  }

  async validateAndNormalizeUtterance(
    utterance: string
  ): Promise<{ isMeaningful: boolean; reason?: string; correctedSinhala: string }> {
    const client = this.getClient();
    try {
      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: `You are a Sinhala & Singlish speech validator and dictionary corrector.
Given an utterance (in Sinhala script or Romanized Singlish):
1. Correct any misheard/misspelled Sinhala or Singlish words to the closest accurate Sri Lankan Sinhala dictionary words (preserving names, numbers, and common English loanwords used in Sri Lanka).
2. Decide if the corrected sentence is actually possible, coherent, and meaningful in everyday Sinhala conversation. If it is random gibberish, meaningless noise, or impossible nonsense without clear meaning, set "isMeaningful": false.
3. Respond strictly in JSON with keys: {"isMeaningful": boolean, "reason": string | null, "correctedSinhala": string}.

Utterance: ${utterance}`,
        config: {
          temperature: 0.1,
          maxOutputTokens: 200,
          responseMimeType: 'application/json',
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = JSON.parse(raw) as {
        isMeaningful?: boolean;
        reason?: string | null;
        correctedSinhala?: string;
      };
      return {
        isMeaningful: parsed.isMeaningful !== false,
        reason: parsed.reason ?? undefined,
        correctedSinhala: (parsed.correctedSinhala || utterance).trim(),
      };
    } catch (err) {
      throw classifyExternalError(err, 'TRANSLATION_ERROR');
    }
  }
}
