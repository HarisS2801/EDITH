import { v2 as speechV2 } from '@google-cloud/speech';
import { env, hasGoogleCloudCredentials } from '../../config/env.js';
import type {
  ISpeechRecognitionProvider,
  SpeechRecognitionInput,
  SpeechRecognitionResult,
} from '../../services/interfaces.js';
import { classifyExternalError, ProviderError } from '../../utils/errors.js';

export class GoogleSpeechProvider implements ISpeechRecognitionProvider {
  readonly name = 'google-cloud-stt-v2';
  private client: speechV2.SpeechClient | null = null;

  isConfigured(): boolean {
    return hasGoogleCloudCredentials();
  }

  private getClient(): speechV2.SpeechClient {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'AUTH_ERROR',
        'Google Cloud Speech-to-Text credentials are not configured.',
        false
      );
    }
    if (!this.client) {
      const endpoint = `${env.GOOGLE_STT_LOCATION}-speech.googleapis.com`;
      this.client = new speechV2.SpeechClient({
        apiEndpoint: endpoint,
      });
    }
    return this.client;
  }

  async transcribeSegment(input: SpeechRecognitionInput): Promise<SpeechRecognitionResult> {
    const client = this.getClient();
    const recognizer = `projects/${env.GOOGLE_CLOUD_PROJECT_ID}/locations/${env.GOOGLE_STT_LOCATION}/recognizers/_`;

    try {
      const [response] = await client.recognize({
        recognizer,
        config: {
          explicitDecodingConfig: {
            encoding: 'LINEAR16',
            sampleRateHertz: input.sampleRate,
            audioChannelCount: 1,
          },
          languageCodes: [input.languageCode || env.GOOGLE_STT_LANGUAGE_CODE],
          model: env.GOOGLE_STT_MODEL,
          features: {
            enableAutomaticPunctuation: true,
          },
        },
        content: input.audioBuffer,
      });

      const results = response.results ?? [];
      const transcripts: string[] = [];
      let totalConfidence = 0;
      let confidenceCount = 0;

      for (const res of results) {
        const alt = res.alternatives?.[0];
        if (alt?.transcript) {
          transcripts.push(alt.transcript.trim());
          if (typeof alt.confidence === 'number' && alt.confidence > 0) {
            totalConfidence += alt.confidence;
            confidenceCount += 1;
          }
        }
      }

      const transcript = transcripts.join(' ').trim();
      const confidence =
        confidenceCount > 0 ? totalConfidence / confidenceCount : transcript ? 0.85 : 0;

      return {
        transcript,
        confidence,
        isMock: false,
        providerModel: `${env.GOOGLE_STT_MODEL}@${env.GOOGLE_STT_LOCATION}`,
      };
    } catch (err) {
      throw classifyExternalError(err, 'STT_ERROR');
    }
  }

  async probeCapabilities(): Promise<{
    unaryRecognizeAvailable: boolean;
    streamingSupportedNote: string;
    endpoint: string;
    model: string;
  }> {
    const endpoint = `${env.GOOGLE_STT_LOCATION}-speech.googleapis.com`;
    const client = this.getClient();

    // Create 0.4s silent 16kHz PCM buffer to validate credentials & regional model routing
    const silentPcm = Buffer.alloc(16000 * 2 * 0.4);
    const recognizer = `projects/${env.GOOGLE_CLOUD_PROJECT_ID}/locations/${env.GOOGLE_STT_LOCATION}/recognizers/_`;

    try {
      await client.recognize({
        recognizer,
        config: {
          explicitDecodingConfig: {
            encoding: 'LINEAR16',
            sampleRateHertz: 16000,
            audioChannelCount: 1,
          },
          languageCodes: [env.GOOGLE_STT_LANGUAGE_CODE],
          model: env.GOOGLE_STT_MODEL,
        },
        content: silentPcm,
      });

      return {
        unaryRecognizeAvailable: true,
        streamingSupportedNote:
          'Unary VAD-segmented Recognize verified for si-LK. StreamingRecognize on Chirp models varies by language/region; VAD segmentation is active as the primary reliable path.',
        endpoint,
        model: env.GOOGLE_STT_MODEL,
      };
    } catch (err) {
      throw classifyExternalError(err, 'STT_ERROR');
    }
  }
}
