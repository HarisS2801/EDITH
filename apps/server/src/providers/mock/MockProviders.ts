import { interpretSinglishOrSinhala, type VoiceOption } from '@edith/shared';
import type {
  DialectAdaptationInput,
  DialectAdaptationResult,
  IDialectAdapterProvider,
  ISpeechRecognitionProvider,
  ITextToSpeechProvider,
  ITranslationProvider,
  SpeechRecognitionInput,
  SpeechRecognitionResult,
  TranslationInput,
  TranslationResult,
  TtsInput,
  TtsResult,
} from '../../services/interfaces.js';
import { CURATED_TA_IN_VOICES } from '../google/GoogleTtsProvider.js';

const MOCK_PHRASEBOOK: Array<{
  sinhala: string;
  literalTamil: string;
  batticaloaTamil: string;
}> = [
  {
    sinhala: 'බස් එක තව විනාඩි දහයකින් එනවා, කරුණාකරලා මෙතන ඉන්න.',
    literalTamil: 'பேருந்து இன்னும் பத்து நிமிடங்களில் வரும், தயவுசெய்து இங்கே இருங்கள்.',
    batticaloaTamil: 'பஸ் இன்னும் பத்து நிமிசத்தால வரும், தயவுசெஞ்சு இங்கயே நில்லுங்கோ.',
  },
  {
    sinhala: 'ඔයාගේ ටිකට් එක රුපියල් දෙසීය පනහයි.',
    literalTamil: 'உங்கள் டிக்கெட் இருநூற்று ஐம்பது ரூபாய்.',
    batticaloaTamil: 'உங்கட டிக்கெட் இருநூத்தி அம்பது ரூபா.',
  },
  {
    sinhala: 'හැඳුනුම්පතයි පෝරමයයි කවුන්ටර් තුනට දෙන්න.',
    literalTamil: 'அடையாள அட்டையையும் படிவத்தையும் கவுண்டர் மூன்றில் கொடுங்கள்.',
    batticaloaTamil: 'ஐடி கார்டையும் போர்மையும் மூண்டாம் கவுண்டர்ல குடுங்கோ.',
  },
  {
    sinhala: 'කොහොමද, ගෙදර හැමෝම සනීපෙන් ඉන්නවද?',
    literalTamil: 'எப்படி இருக்கிறீர்கள், வீட்டில் எல்லோரும் நலமாக இருக்கிறார்களா?',
    batticaloaTamil: 'எப்படி இருக்கிறீங்க, வீட்டில எல்லாரும் சுகமா இருக்கினமா?',
  },
];

export class MockSpeechProvider implements ISpeechRecognitionProvider {
  readonly name = 'mock-stt';
  private idx = 0;

  isConfigured(): boolean {
    return true;
  }

  async transcribeSegment(_input: SpeechRecognitionInput): Promise<SpeechRecognitionResult> {
    const item = MOCK_PHRASEBOOK[this.idx % MOCK_PHRASEBOOK.length];
    this.idx += 1;
    return {
      transcript: item.sinhala,
      confidence: 0.93,
      isMock: true,
      providerModel: 'mock-si-LK',
    };
  }
}

export class MockTranslationProvider implements ITranslationProvider {
  readonly name = 'mock-translation';

  isConfigured(): boolean {
    return true;
  }

  async translate(input: TranslationInput): Promise<TranslationResult> {
    const match = MOCK_PHRASEBOOK.find((p) => p.sinhala === input.text.trim());
    if (match) {
      return { translatedText: match.literalTamil, isMock: true };
    }
    const interpreted = interpretSinglishOrSinhala(input.text);
    return {
      translatedText: interpreted.literalTamilText,
      isMock: true,
    };
  }
}

export class MockDialectProvider implements IDialectAdapterProvider {
  readonly name = 'mock-batticaloa-dialect';

  isConfigured(): boolean {
    return true;
  }

  async adaptToBatticaloaTamil(input: DialectAdaptationInput): Promise<DialectAdaptationResult> {
    const match = MOCK_PHRASEBOOK.find(
      (p) => p.sinhala === input.originalSinhala.trim() || p.literalTamil === input.literalTamil.trim()
    );
    if (match) {
      return {
        adaptedTamil: match.batticaloaTamil,
        isMock: true,
        model: 'mock-dialect-adapter',
      };
    }
    const interpreted = interpretSinglishOrSinhala(input.originalSinhala);
    return {
      adaptedTamil:
        interpreted.detectedScript === 'singlish'
          ? interpreted.batticaloaTamilText
          : input.literalTamil,
      isMock: true,
      model: 'mock-dialect-adapter',
    };
  }
}

export class MockTtsProvider implements ITextToSpeechProvider {
  readonly name = 'mock-tts';

  isConfigured(): boolean {
    return true;
  }

  async synthesize(input: TtsInput): Promise<TtsResult> {
    // Empty audioBase64 signals the frontend AudioPlaybackQueue to use browser speechSynthesis fallback
    return {
      audioBase64: '',
      audioMimeType: 'audio/mp3',
      voiceId: input.voiceId,
      isMock: true,
    };
  }

  async listVoices(): Promise<{ voices: VoiceOption[]; isMock: boolean }> {
    return { voices: CURATED_TA_IN_VOICES, isMock: true };
  }
}
