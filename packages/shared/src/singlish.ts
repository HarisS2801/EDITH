import {
  lookupSinhalaDictionaryWord,
  validateAndCorrectUtterance,
  type DictionaryWordCorrection,
} from './sinhalaDictionary.js';

export interface SinglishInterpretationResult {
  isMeaningful: boolean;
  rejectionReason?: string;
  detectedScript: 'sinhala' | 'singlish';
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  matchedConfidence: number;
  dictionaryCorrections: DictionaryWordCorrection[];
}

interface PhraseEntry {
  patterns: string[];
  sinhala: string;
  literalTamil: string;
  batticaloaTamil: string;
}

const PHRASEBOOK: PhraseEntry[] = [
  {
    patterns: ['kohomada', 'kohomadha', 'kohomada inne', 'oyata kohomada', 'sapa sanipa kohomada'],
    sinhala: 'කොහොමද, සනීපෙන් ඉන්නවද?',
    literalTamil: 'எப்படி இருக்கிறீர்கள், நலமாக இருக்கிறீர்களா?',
    batticaloaTamil: 'எப்படி இருக்கிறீங்க, சுகமா இருக்கிறீங்களா?',
  },
  {
    patterns: ['gedara hamoma sanipen innawada', 'gedara okkoma hondin innawada', 'gedara kohomada'],
    sinhala: 'කොහොමද, ගෙදර හැමෝම සනීපෙන් ඉන්නවද?',
    literalTamil: 'எப்படி இருக்கிறீர்கள், வீட்டில் எல்லோரும் நலமாக இருக்கிறார்களா?',
    batticaloaTamil: 'எப்படி இருக்கிறீங்க, வீட்டில எல்லாரும் சுகமா இருக்கினமா?',
  },
  {
    patterns: ['ayubowan', 'aayubowan'],
    sinhala: 'ආයුබෝවන්!',
    literalTamil: 'வணக்கம்!',
    batticaloaTamil: 'வணக்கம்!',
  },
  {
    patterns: ['suba udesanak', 'suba udasanak', 'good morning'],
    sinhala: 'සුබ උදෑසනක්!',
    literalTamil: 'இனிய காலை வணக்கம்!',
    batticaloaTamil: 'காலை வணக்கம்!',
  },
  {
    patterns: ['suba rathriyak', 'suba ratriyak', 'good night'],
    sinhala: 'සුබ රාත්‍රියක්!',
    literalTamil: 'இனிய இரவு வணக்கம்!',
    batticaloaTamil: 'நல்ல இரவா இருக்கட்டும், போயிட்டு வாங்கோ!',
  },
  {
    patterns: ['sthuthi', 'stuthi', 'bohoma sthuthi', 'bohoma sthuthiyi', 'thank you', 'thanks'],
    sinhala: 'බොහොම ස්තූතියි.',
    literalTamil: 'மிக்க நன்றி.',
    batticaloaTamil: 'ரொம்ப நன்றி.',
  },
  {
    patterns: ['samawenna', 'sama wenna', 'sorry', 'excuse me'],
    sinhala: 'සමාවෙන්න.',
    literalTamil: 'மன்னிக்கவும்.',
    batticaloaTamil: 'மன்னிச்சுக்கொள்ளுங்கோ.',
  },
  {
    patterns: [
      'samawenna mata kolamba yana bus eka kothaninda ganna puluwan',
      'colombo yana bus eka koheda',
      'kolamba bus eka koheda',
      'colombo bus koheda',
    ],
    sinhala: 'සමාවෙන්න, මට කොළඹ යන බස් එක කොතනින්ද ගන්න පුළුවන්?',
    literalTamil: 'மன்னிக்கவும், கொழும்பு செல்லும் பேருந்தை நான் எங்கிருந்து எடுக்க முடியும்?',
    batticaloaTamil: 'மன்னிச்சுக்கொள்ளுங்கோ, கொழும்பு போற பஸ் எங்கால எடுக்கலாம்?',
  },
  {
    patterns: [
      'bus eka thawa winadi dahayakin enawa',
      'bus eka thawa vinadi 10kin enawa',
      'bus eka kiyatada enne',
      'bus eka enawada',
      'bus eka koheda',
    ],
    sinhala: 'බස් එක තව විනාඩි දහයකින් එනවා, කරුණාකරලා මෙතන ඉන්න.',
    literalTamil: 'பேருந்து இன்னும் பத்து நிமிடங்களில் வரும், தயவுசெய்து இங்கே இருங்கள்.',
    batticaloaTamil: 'பஸ் இன்னும் பத்து நிமிசத்தால வரும், தயவுசெஞ்சு இங்கயே நில்லுங்கோ.',
  },
  {
    patterns: ['oyage ticket eka rupiyal desiya panahai', 'ticket eka keeyada', 'ticket eka kiyada', 'ticket keeyada'],
    sinhala: 'ඔයාගේ ටිකට් එක රුපියල් දෙසීය පනහයි.',
    literalTamil: 'உங்கள் டிக்கெட் இருநூற்று ஐம்பது ரூபாய்.',
    batticaloaTamil: 'உங்கட டிக்கெட் இருநூத்தி அம்பது ரூபா.',
  },
  {
    patterns: ['meka keeyada', 'meka kiyada', 'meeka keeyada', 'gana keeyada', 'gana kiyada', 'price keeyada'],
    sinhala: 'මේක කීයද?',
    literalTamil: 'இதன் விலை என்ன?',
    batticaloaTamil: 'இது எவ்வளவு?',
  },
  {
    patterns: ['meka kilo eka rupiyal harasiyayai', 'kilo eka keeyada', 'kilo keeyada'],
    sinhala: 'මේක කිලෝ එක රුපියල් හාරසියයයි, අලුත් බඩු අද උදේ ආවේ.',
    literalTamil: 'இது ஒரு கிலோ நானூறு ரூபாய், புதிய பொருட்கள் இன்று காலை வந்தன.',
    batticaloaTamil: 'இது கிலோ நானூறு ரூபா, புது சாமான் இண்டைக்கு காலம தான் வந்தது.',
  },
  {
    patterns: ['mata wathura tikak denna', 'wathura tikak denna', 'wathura denna', 'wathura ekak denna'],
    sinhala: 'මට වතුර ටිකක් දෙන්න පුළුවන්ද?',
    literalTamil: 'எனக்கு சிறிது தண்ணீர் தர முடியுமா?',
    batticaloaTamil: 'எனக்கு கொஞ்சம் தண்ணி தர முடியுமா?',
  },
  {
    patterns: ['methana wadi wenna', 'methana inna', 'karunakarala methana inna', 'methana idaganna'],
    sinhala: 'කරුණාකරලා මෙතන වාඩි වෙන්න.',
    literalTamil: 'தயவுசெய்து இங்கே உட்காருங்கள்.',
    batticaloaTamil: 'தயவுசெஞ்சு இங்க இருங்கோ.',
  },
  {
    patterns: ['hospital ekata kohomada yanne', 'ispiritale koheda', 'rohalata yanne kohomada', 'hospital koheda'],
    sinhala: 'රෝහලට යන්නේ කොහොමද?',
    literalTamil: 'மருத்துவமனைக்கு எப்படிச் செல்வது?',
    batticaloaTamil: 'ஆஸ்பத்திரிக்கு எப்படிப் போறது?',
  },
  {
    patterns: ['anka dolaha kamaraya yanna', 'doctor dan innawada', 'doctor innawada', 'vaidyawaraya innawada'],
    sinhala: 'අංක දොළහ කාමරයට යන්න, වෛද්‍යවරයා දැන් ඉන්නවා.',
    literalTamil: 'அறை எண் பன்னிரண்டுக்குச் செல்லுங்கள், மருத்துவர் இப்போது இருக்கிறார்.',
    batticaloaTamil: 'பன்னிரெண்டாம் நம்பர் ரூமுக்கு போங்கோ, டாக்டர் இப்ப இருக்கிறாரு.',
  },
  {
    patterns: ['hadunumpathai poramai counter thunata denna', 'id card eka denna', 'counter thunata denna'],
    sinhala: 'හැඳුනුම්පතයි පෝරමයයි කවුන්ටර් තුනට දෙන්න.',
    literalTamil: 'அடையாள அட்டையையும் படிவத்தையும் கவுண்டர் மூன்றில் கொடுங்கள்.',
    batticaloaTamil: 'ஐடி கார்டையும் போர்மையும் மூண்டாம் கவுண்டர்ல குடுங்கோ.',
  },
  {
    patterns: ['oya koheda yanne', 'koheda yanne', 'kohetada yanne'],
    sinhala: 'ඔයා කොහෙද යන්නේ?',
    literalTamil: 'நீங்கள் எங்கே போகிறீர்கள்?',
    batticaloaTamil: 'நீங்க எங்க போறீங்க?',
  },
  {
    patterns: ['mama gedara yanawa', 'mama yanawa', 'api yanawa'],
    sinhala: 'මම ගෙදර යනවා.',
    literalTamil: 'நான் வீட்டிற்குப் போகிறேன்.',
    batticaloaTamil: 'நான் வீட்டுக்கு போறன்.',
  },
  {
    patterns: ['oyage nama mokakda', 'nama mokakda'],
    sinhala: 'ඔයාගේ නම මොකක්ද?',
    literalTamil: 'உங்கள் பெயர் என்ன?',
    batticaloaTamil: 'உங்கட பேர் என்ன?',
  },
  {
    patterns: ['mata therenne naha', 'mata therenne na', 'therune na', 'therenne naha'],
    sinhala: 'මට තේරෙන්නේ නැහැ.',
    literalTamil: 'எனக்குப் புரியவில்லை.',
    batticaloaTamil: 'எனக்கு விளங்கல்ல.',
  },
  {
    patterns: ['poddak inna', 'tika welawak inna', 'tikak inna'],
    sinhala: 'පොඩ්ඩක් ඉන්න.',
    literalTamil: 'கொஞ்சம் இருங்கள்.',
    batticaloaTamil: 'கொஞ்சம் நில்லுங்கோ.',
  },
  {
    patterns: ['mata udaw karanna puluwanda', 'udaw karanna', 'help karanna'],
    sinhala: 'මට උදව් කරන්න පුළුවන්ද?',
    literalTamil: 'எனக்கு உதவி செய்ய முடியுமா?',
    batticaloaTamil: 'எனக்கு கொஞ்சம் உதவி செய்ய முடியுமா?',
  },
  {
    patterns: ['dan welawa kiyada', 'welawa keeyada', 'welawa kiyada', 'time eka kiyada'],
    sinhala: 'දැන් වෙලාව කීයද?',
    literalTamil: 'இப்போது மணி என்ன?',
    batticaloaTamil: 'இப்ப நேரம் என்ன?',
  },
  {
    patterns: ['hari', 'ow hari', 'eka hari', 'ow', 'ok', 'okay'],
    sinhala: 'ඔව්, හරි.',
    literalTamil: 'ஆம், சரி.',
    batticaloaTamil: 'ஓம், சரி.',
  },
  {
    patterns: ['na', 'naha', 'epa', 'mukuth epa'],
    sinhala: 'නැහැ, එපා.',
    literalTamil: 'இல்லை, வேண்டாம்.',
    batticaloaTamil: 'இல்ல, வேண்டாம்.',
  },
];

export function isSinglishInput(text: string): boolean {
  const hasSinhalaScript = /[\u0D80-\u0DFF]/.test(text);
  const hasLatin = /[a-zA-Z]/.test(text);
  return !hasSinhalaScript && hasLatin;
}

function normalizeSinglish(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\bdh/g, 'd')
    .replace(/\bth/g, 't')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/\s+/g, ' ')
    .trim();
}

function similarityScore(a: string, b: string): number {
  const aTokens = new Set(a.split(' ').filter(Boolean));
  const bTokens = new Set(b.split(' ').filter(Boolean));
  if (aTokens.size === 0 || bTokens.size === 0) return 0;

  let overlap = 0;
  for (const t of aTokens) {
    if (bTokens.has(t)) overlap += 1;
  }
  return overlap / Math.max(aTokens.size, bTokens.size);
}

/**
 * Validates plausibility against the Sinhala dictionary, snaps noisy/misspelled
 * words to accurate Sinhala dictionary words, and translates meaningful sentences
 * into Batticaloa Tamil. Rejects gibberish without translating.
 */
export function interpretSinglishOrSinhala(rawInput: string): SinglishInterpretationResult {
  const validation = validateAndCorrectUtterance(rawInput);

  if (!validation.isMeaningful) {
    return {
      isMeaningful: false,
      rejectionReason: validation.rejectionReason,
      detectedScript: validation.detectedScript,
      sinhalaText: validation.originalText,
      literalTamilText: '',
      batticaloaTamilText: '',
      matchedConfidence: 0,
      dictionaryCorrections: [],
    };
  }

  // 1. Direct Sinhala-script phrasebook match using dictionary-corrected Sinhala
  if (validation.detectedScript === 'sinhala') {
    const cleanSi = validation.correctedSinhalaText.replace(/[?.!,]/g, '');
    const exactSi = PHRASEBOOK.find(
      (p) => p.sinhala.replace(/[?.!,]/g, '') === cleanSi
    );
    if (exactSi) {
      return {
        isMeaningful: true,
        detectedScript: 'sinhala',
        sinhalaText: exactSi.sinhala,
        literalTamilText: exactSi.literalTamil,
        batticaloaTamilText: exactSi.batticaloaTamil,
        matchedConfidence: 0.96,
        dictionaryCorrections: validation.corrections,
      };
    }

    // Compose from dictionary tokens if all/most tokens exist in dictionary
    const words = cleanSi.split(/\s+/).filter(Boolean);
    const literalParts: string[] = [];
    const battiParts: string[] = [];
    let dictHits = 0;

    for (const w of words) {
      const m = lookupSinhalaDictionaryWord(w);
      if (m) {
        dictHits += 1;
        if (m.entry.role !== 'particle') {
          literalParts.push(m.entry.tamil);
          battiParts.push(m.entry.batticaloaTamil);
        }
      } else {
        literalParts.push(w);
        battiParts.push(w);
      }
    }

    if (dictHits > 0) {
      const q = validation.correctedSinhalaText.endsWith('?') ? '?' : '';
      return {
        isMeaningful: true,
        detectedScript: 'sinhala',
        sinhalaText: validation.correctedSinhalaText,
        literalTamilText: literalParts.join(' ') + q,
        batticaloaTamilText: battiParts.join(' ') + q,
        matchedConfidence: Number(Math.max(0.65, dictHits / Math.max(1, words.length)).toFixed(2)),
        dictionaryCorrections: validation.corrections,
      };
    }

    return {
      isMeaningful: true,
      detectedScript: 'sinhala',
      sinhalaText: validation.correctedSinhalaText,
      literalTamilText: `[Demo] ${validation.correctedSinhalaText}`,
      batticaloaTamilText: `${validation.correctedSinhalaText} (நேரடி மொழிபெயர்ப்புக்கு சர்வர் API இணைக்கவும்)`,
      matchedConfidence: 0.78,
      dictionaryCorrections: validation.corrections,
    };
  }

  // 2. Singlish exact or fuzzy phrase match (using dictionary-corrected Singlish!)
  const correctedLower = validation.correctedSinglishText
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const normInput = normalizeSinglish(correctedLower);

  let bestMatch: PhraseEntry | null = null;
  let bestScore = 0;

  const inputWords = correctedLower.split(' ').filter(Boolean);
  const criticalInputWords = inputWords.filter((w) => {
    if (/^\d+$/.test(w)) return true;
    const m = lookupSinhalaDictionaryWord(w);
    return m ? ['noun', 'number', 'question'].includes(m.entry.role) : true;
  });

  for (const entry of PHRASEBOOK) {
    for (const pat of entry.patterns) {
      const normPat = normalizeSinglish(pat);
      if (pat === correctedLower || normPat === normInput) {
        return {
          isMeaningful: true,
          detectedScript: 'singlish',
          sinhalaText: entry.sinhala,
          literalTamilText: entry.literalTamil,
          batticaloaTamilText: entry.batticaloaTamil,
          matchedConfidence: 0.95,
          dictionaryCorrections: validation.corrections,
        };
      }

      // Never match a phrasebook entry if it drops a noun, place, number, or question word from input
      const patTokens = new Set(normPat.split(' ').filter(Boolean));
      const preservesCritical = criticalInputWords.every((cw) =>
        patTokens.has(normalizeSinglish(cw))
      );
      if (!preservesCritical) continue;

      const score = Math.max(
        similarityScore(correctedLower, pat),
        similarityScore(normInput, normPat)
      );
      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }
  }

  if (bestMatch && bestScore >= 0.78) {
    return {
      isMeaningful: true,
      detectedScript: 'singlish',
      sinhalaText: bestMatch.sinhala,
      literalTamilText: bestMatch.literalTamil,
      batticaloaTamilText: bestMatch.batticaloaTamil,
      matchedConfidence: Number(bestScore.toFixed(2)),
      dictionaryCorrections: validation.corrections,
    };
  }

  // 3. Dictionary-mapped word composition for novel valid Singlish sentences
  const words = correctedLower.split(' ').filter(Boolean);
  const literalParts: string[] = [];
  const battiParts: string[] = [];

  for (const w of words) {
    if (/^\d+$/.test(w)) {
      literalParts.push(w);
      battiParts.push(w);
      continue;
    }
    const match = lookupSinhalaDictionaryWord(w);
    if (match) {
      if (match.entry.role !== 'particle') {
        literalParts.push(match.entry.tamil);
        battiParts.push(match.entry.batticaloaTamil);
      }
    } else {
      literalParts.push(w);
      battiParts.push(w);
    }
  }

  const isQuestion =
    rawInput.trim().endsWith('?') ||
    /\b(da|koheda|kiyada|keeyada|mokada|mokakda|puluwanda)\b/i.test(correctedLower);
  const q = isQuestion ? '?' : '';

  return {
    isMeaningful: true,
    detectedScript: 'singlish',
    sinhalaText: validation.correctedSinhalaText,
    literalTamilText: literalParts.join(' ') + q,
    batticaloaTamilText: battiParts.join(' ') + q,
    matchedConfidence: validation.dictionaryCoverage,
    dictionaryCorrections: validation.corrections,
  };
}
