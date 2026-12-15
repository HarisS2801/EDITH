import { v3 as translateV3 } from '@google-cloud/translate';
import { env, hasTranslationCredentials } from '../../config/env.js';
import type {
  ITranslationProvider,
  TranslationInput,
  TranslationResult,
} from '../../services/interfaces.js';
import { classifyExternalError, ProviderError } from '../../utils/errors.js';

export class GoogleTranslationProvider implements ITranslationProvider {
  readonly name = 'google-cloud-translation-v3';
  private client: translateV3.TranslationServiceClient | null = null;

  isConfigured(): boolean {
    return hasTranslationCredentials();
  }

  private getClient(): translateV3.TranslationServiceClient {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'AUTH_ERROR',
        'Google Cloud Translation credentials are not configured.',
        false
      );
    }
    if (!this.client) {
      this.client = new translateV3.TranslationServiceClient();
    }
    return this.client;
  }

  async translate(input: TranslationInput): Promise<TranslationResult> {
    if (!input.text.trim()) {
      return { translatedText: '', isMock: false };
    }

    const client = this.getClient();
    const projectId = env.GOOGLE_TRANSLATION_PROJECT_ID || env.GOOGLE_CLOUD_PROJECT_ID;
    const parent = client.locationPath(projectId, env.GOOGLE_TRANSLATION_LOCATION);

    try {
      const [response] = await client.translateText({
        parent,
        contents: [input.text],
        mimeType: 'text/plain',
        sourceLanguageCode: input.sourceLanguage,
        targetLanguageCode: input.targetLanguage,
      });

      const translatedText = response.translations?.[0]?.translatedText?.trim() ?? '';
      return {
        translatedText,
        isMock: false,
      };
    } catch (err) {
      throw classifyExternalError(err, 'TRANSLATION_ERROR');
    }
  }
}
