import textToSpeech from '@google-cloud/text-to-speech';
import type { VoiceOption } from '@edith/shared';
import { env, hasGoogleCloudCredentials } from '../../config/env.js';
import type { ITextToSpeechProvider, TtsInput, TtsResult } from '../../services/interfaces.js';
import { classifyExternalError, ProviderError } from '../../utils/errors.js';

export const CURATED_TA_IN_VOICES: VoiceOption[] = [
  {
    id: 'ta-IN-Wavenet-C',
    label: 'Ananya (WaveNet · Female)',
    gender: 'FEMALE',
    tier: 'WaveNet',
    languageCode: 'ta-IN',
    accentNote: 'Tamil (India) baseline voice — clear conversational cadence',
  },
  {
    id: 'ta-IN-Wavenet-B',
    label: 'Kaviyan (WaveNet · Male)',
    gender: 'MALE',
    tier: 'WaveNet',
    languageCode: 'ta-IN',
    accentNote: 'Tamil (India) baseline voice — warm male tone',
  },
  {
    id: 'ta-IN-Wavenet-D',
    label: 'Surya (WaveNet · Male)',
    gender: 'MALE',
    tier: 'WaveNet',
    languageCode: 'ta-IN',
    accentNote: 'Tamil (India) baseline voice — steady articulation',
  },
  {
    id: 'ta-IN-Chirp3-HD-Achernar',
    label: 'Achernar (Chirp 3 HD · Female)',
    gender: 'FEMALE',
    tier: 'Chirp3-HD',
    languageCode: 'ta-IN',
    accentNote: 'High-definition generative Tamil (India) voice',
  },
  {
    id: 'ta-IN-Chirp3-HD-Achird',
    label: 'Achird (Chirp 3 HD · Male)',
    gender: 'MALE',
    tier: 'Chirp3-HD',
    languageCode: 'ta-IN',
    accentNote: 'High-definition generative Tamil (India) voice',
  },
  {
    id: 'ta-IN-Standard-C',
    label: 'Standard Female (ta-IN-Standard-C)',
    gender: 'FEMALE',
    tier: 'Standard',
    languageCode: 'ta-IN',
    accentNote: 'Low-latency standard Tamil (India) voice',
  },
  {
    id: 'ta-IN-Standard-B',
    label: 'Standard Male (ta-IN-Standard-B)',
    gender: 'MALE',
    tier: 'Standard',
    languageCode: 'ta-IN',
    accentNote: 'Low-latency standard Tamil (India) voice',
  },
];

export class GoogleTtsProvider implements ITextToSpeechProvider {
  readonly name = 'google-cloud-tts';
  private client: InstanceType<typeof textToSpeech.TextToSpeechClient> | null = null;

  isConfigured(): boolean {
    return hasGoogleCloudCredentials();
  }

  private getClient(): InstanceType<typeof textToSpeech.TextToSpeechClient> {
    if (!this.isConfigured()) {
      throw new ProviderError(
        'AUTH_ERROR',
        'Google Cloud Text-to-Speech credentials are not configured.',
        false
      );
    }
    if (!this.client) {
      this.client = new textToSpeech.TextToSpeechClient();
    }
    return this.client;
  }

  async synthesize(input: TtsInput): Promise<TtsResult> {
    const client = this.getClient();
    const voiceId = input.voiceId || env.GOOGLE_TTS_DEFAULT_VOICE;
    const languageCode = input.languageCode || env.GOOGLE_TTS_LANGUAGE_CODE;

    try {
      const [response] = await client.synthesizeSpeech({
        input: { text: input.text },
        voice: {
          languageCode,
          name: voiceId,
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: Math.max(0.75, Math.min(1.4, input.speakingRate || 1.0)),
        },
      });

      const audioContent = response.audioContent;
      if (!audioContent) {
        throw new ProviderError('TTS_ERROR', 'Text-to-Speech returned empty audio content.', true);
      }

      const audioBase64 =
        typeof audioContent === 'string'
          ? audioContent
          : Buffer.from(audioContent).toString('base64');

      return {
        audioBase64,
        audioMimeType: 'audio/mp3',
        voiceId,
        isMock: false,
      };
    } catch (err) {
      throw classifyExternalError(err, 'TTS_ERROR');
    }
  }

  async listVoices(languageCode = 'ta-IN'): Promise<{ voices: VoiceOption[]; isMock: boolean }> {
    if (!this.isConfigured()) {
      return { voices: CURATED_TA_IN_VOICES, isMock: true };
    }

    const client = this.getClient();
    try {
      const [response] = await client.listVoices({ languageCode });
      const apiVoices = response.voices ?? [];
      if (apiVoices.length === 0) {
        return { voices: CURATED_TA_IN_VOICES, isMock: false };
      }

      const mapped: VoiceOption[] = apiVoices
        .filter((v) => Boolean(v.name))
        .map((v) => {
          const id = v.name!;
          const tier: VoiceOption['tier'] = id.includes('Chirp3-HD')
            ? 'Chirp3-HD'
            : id.includes('Neural2')
              ? 'Neural2'
              : id.includes('Wavenet')
                ? 'WaveNet'
                : 'Standard';
          const gender: VoiceOption['gender'] =
            v.ssmlGender === 'MALE'
              ? 'MALE'
              : v.ssmlGender === 'FEMALE'
                ? 'FEMALE'
                : 'NEUTRAL';
          return {
            id,
            label: `${id} (${tier} · ${gender === 'FEMALE' ? 'Female' : gender === 'MALE' ? 'Male' : 'Neutral'})`,
            gender,
            tier,
            languageCode,
            accentNote: 'Tamil (India) Google Cloud voice — modular provider ready for Sri Lankan Tamil voice later',
          };
        });

      return { voices: mapped, isMock: false };
    } catch {
      return { voices: CURATED_TA_IN_VOICES, isMock: false };
    }
  }
}
