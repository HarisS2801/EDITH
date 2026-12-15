export interface SinglishInterpretationResult {
  detectedScript: 'sinhala' | 'singlish';
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  matchedConfidence: number;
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
    patterns: ['sthuthi', 'stuthi', 'bohoma sthuthi', 'bohoma sthuthiyi', 'thank you'],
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
    patterns: ['hari', 'ow hari', 'eka hari'],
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

interface WordRule {
  tokens: string[];
  sinhala: string;
  tamil: string;
}

const WORD_GLOSSARY: WordRule[] = [
  { tokens: ['mama', 'man'], sinhala: 'මම', tamil: 'நான்' },
  { tokens: ['oya', 'oyaa', 'oba'], sinhala: 'ඔයා', tamil: 'நீங்க' },
  { tokens: ['oyage', 'oyaage', 'obe'], sinhala: 'ඔයාගේ', tamil: 'உங்கட' },
  { tokens: ['mage', 'maage'], sinhala: 'මගේ', tamil: 'என்ட' },
  { tokens: ['api'], sinhala: 'අපි', tamil: 'நாங்க' },
  { tokens: ['methana', 'metana'], sinhala: 'මෙතන', tamil: 'இங்க' },
  { tokens: ['ethana', 'etana'], sinhala: 'එතන', tamil: 'அங்க' },
  { tokens: ['koheda', 'kohe', 'kohetada', 'kothaninda'], sinhala: 'කොහෙද', tamil: 'எங்க' },
  { tokens: ['kiyada', 'keeyada', 'kiyatada', 'keeyatada'], sinhala: 'කීයද', tamil: 'எவ்வளவு / எத்தன மணிக்கு' },
  { tokens: ['mokada', 'mokakda'], sinhala: 'මොකක්ද', tamil: 'என்ன' },
  { tokens: ['kawada', 'kawadda'], sinhala: 'කවදාද', tamil: 'எப்ப' },
  { tokens: ['dan', 'daen'], sinhala: 'දැන්', tamil: 'இப்ப' },
  { tokens: ['ada', 'adha'], sinhala: 'අද', tamil: 'இண்டைக்கு' },
  { tokens: ['heta'], sinhala: 'හෙට', tamil: 'நாளைக்கு' },
  { tokens: ['kolamba', 'colombo'], sinhala: 'කොළඹ', tamil: 'கொழும்பு' },
  { tokens: ['madakalapuwa', 'batticaloa'], sinhala: 'මඩකලපුව', tamil: 'மட்டக்களப்பு' },
  { tokens: ['kandy', 'nuwara'], sinhala: 'මහනුවර', tamil: 'கண்டி' },
  { tokens: ['bus'], sinhala: 'බස්', tamil: 'பஸ்' },
  { tokens: ['train', 'kochiya'], sinhala: 'දුම්රිය', tamil: 'ரயில்' },
  { tokens: ['ticket'], sinhala: 'ටිකට්', tamil: 'டிக்கெட்' },
  { tokens: ['salli', 'mudhal', 'mudal'], sinhala: 'සල්ලි', tamil: 'காசு' },
  { tokens: ['rupiyal', 'rs'], sinhala: 'රුපියල්', tamil: 'ரூபா' },
  { tokens: ['wathura', 'vathura'], sinhala: 'වතුර', tamil: 'தண்ணி' },
  { tokens: ['kema', 'kaema'], sinhala: 'කෑම', tamil: 'சாப்பாடு' },
  { tokens: ['hospital', 'ispiritale', 'rohala'], sinhala: 'රෝහල', tamil: 'ஆஸ்பத்திரி' },
  { tokens: ['doctor', 'vaidyawaraya'], sinhala: 'වෛද්‍යවරයා', tamil: 'டாக்டர்' },
  { tokens: ['beheth', 'behet'], sinhala: 'බෙහෙත්', tamil: 'மருந்து' },
  { tokens: ['gedara', 'gedhara'], sinhala: 'ගෙදර', tamil: 'வீடு' },
  { tokens: ['kade', 'kadaya', 'shop'], sinhala: 'කඩේ', tamil: 'கடை' },
  { tokens: ['enna', 'enne', 'enawa'], sinhala: 'එනවා', tamil: 'வாங்கோ / வருது' },
  { tokens: ['yanna', 'yanne', 'yanawa'], sinhala: 'යනවා', tamil: 'போங்கோ / போறது' },
  { tokens: ['denna', 'dhenna', 'denawa'], sinhala: 'දෙන්න', tamil: 'குடுங்கோ' },
  { tokens: ['ganna', 'gannawa'], sinhala: 'ගන්න', tamil: 'எடுங்கோ' },
  { tokens: ['inna', 'inne', 'innawa'], sinhala: 'ඉන්න', tamil: 'இருங்கோ' },
  { tokens: ['balanna', 'balanawa'], sinhala: 'බලන්න', tamil: 'பாருங்கோ' },
  { tokens: ['kiyanna', 'kiyanawa'], sinhala: 'කියන්න', tamil: 'சொல்லுங்கோ' },
  { tokens: ['thiyenawa', 'tiyenawa', 'thiyenawada'], sinhala: 'තියෙනවා', tamil: 'இருக்கு' },
  { tokens: ['puluwan', 'puluwanda'], sinhala: 'පුළුවන්', tamil: 'முடியும்' },
  { tokens: ['bae', 'ba', 'be'], sinhala: 'බැහැ', tamil: 'முடியாது' },
  { tokens: ['ona', 'one', 'oneda'], sinhala: 'ඕනේ', tamil: 'வேணும்' },
  { tokens: ['epa', 'epaa'], sinhala: 'එපා', tamil: 'வேண்டாம்' },
  { tokens: ['hari'], sinhala: 'හරි', tamil: 'சரி' },
  { tokens: ['hondai', 'hondayi'], sinhala: 'හොඳයි', tamil: 'நல்லது' },
  { tokens: ['naha', 'na', 'nae', 'ne'], sinhala: 'නැහැ', tamil: 'இல்ல' },
  { tokens: ['ow'], sinhala: 'ඔව්', tamil: 'ஓம்' },
  { tokens: ['tikak', 'poddak'], sinhala: 'ටිකක්', tamil: 'கொஞ்சம்' },
  { tokens: ['eka'], sinhala: 'එක', tamil: '' },
  { tokens: ['karunakarala', 'karunaakarala'], sinhala: 'කරුණාකරලා', tamil: 'தயவுசெஞ்சு' },
  { tokens: ['samawenna'], sinhala: 'සමාවෙන්න', tamil: 'மன்னிச்சுக்கொள்ளுங்கோ' },
  { tokens: ['sthuthi', 'stuthi'], sinhala: 'ස්තූතියි', tamil: 'நன்றி' },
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
 * Detects Sinhala script or Romanized Singlish and maps to natural Batticaloa Tamil.
 * Used in Demo/Mock mode and as a fallback when cloud credentials are absent.
 */
export function interpretSinglishOrSinhala(rawInput: string): SinglishInterpretationResult {
  const trimmed = rawInput.trim();
  const singlish = isSinglishInput(trimmed);

  // 1. Direct Sinhala-script phrasebook match
  if (!singlish) {
    const exactSi = PHRASEBOOK.find(
      (p) => p.sinhala.replace(/[?.!,]/g, '') === trimmed.replace(/[?.!,]/g, '')
    );
    if (exactSi) {
      return {
        detectedScript: 'sinhala',
        sinhalaText: exactSi.sinhala,
        literalTamilText: exactSi.literalTamil,
        batticaloaTamilText: exactSi.batticaloaTamil,
        matchedConfidence: 0.96,
      };
    }

    return {
      detectedScript: 'sinhala',
      sinhalaText: trimmed,
      literalTamilText: `[Demo] ${trimmed}`,
      batticaloaTamilText: `${trimmed} (நேரடி மொழிபெயர்ப்புக்கு சர்வர் API இணைக்கவும்)`,
      matchedConfidence: 0.75,
    };
  }

  // 2. Singlish exact or fuzzy phrase match
  const rawLower = trimmed.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const normInput = normalizeSinglish(trimmed);

  let bestMatch: PhraseEntry | null = null;
  let bestScore = 0;

  for (const entry of PHRASEBOOK) {
    for (const pat of entry.patterns) {
      const normPat = normalizeSinglish(pat);
      if (pat === rawLower || normPat === normInput) {
        return {
          detectedScript: 'singlish',
          sinhalaText: entry.sinhala,
          literalTamilText: entry.literalTamil,
          batticaloaTamilText: entry.batticaloaTamil,
          matchedConfidence: 0.95,
        };
      }
      const score = Math.max(
        similarityScore(rawLower, pat),
        similarityScore(normInput, normPat)
      );
      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }
  }

  if (bestMatch && bestScore >= 0.55) {
    return {
      detectedScript: 'singlish',
      sinhalaText: bestMatch.sinhala,
      literalTamilText: bestMatch.literalTamil,
      batticaloaTamilText: bestMatch.batticaloaTamil,
      matchedConfidence: Number(bestScore.toFixed(2)),
    };
  }

  // 3. Word-by-word Singlish token translation fallback
  const words = rawLower.split(' ').filter(Boolean);
  const sinhalaParts: string[] = [];
  const tamilParts: string[] = [];
  let matchedWords = 0;

  for (const w of words) {
    if (/^\d+$/.test(w)) {
      sinhalaParts.push(w);
      tamilParts.push(w);
      matchedWords += 1;
      continue;
    }

    const rule = WORD_GLOSSARY.find((r) => r.tokens.includes(w));
    if (rule) {
      sinhalaParts.push(rule.sinhala);
      if (rule.tamil) tamilParts.push(rule.tamil);
      matchedWords += 1;
    } else {
      sinhalaParts.push(w);
      tamilParts.push(w);
    }
  }

  const isQuestion = trimmed.endsWith('?') || /\b(da|koheda|kiyada|keeyada|mokada|mokakda|puluwanda)\b/i.test(rawLower);
  const sinhalaOut = sinhalaParts.join(' ') + (isQuestion && !sinhalaParts.join(' ').endsWith('?') ? '?' : '');
  const tamilOut = tamilParts.join(' ') + (isQuestion && !tamilParts.join(' ').endsWith('?') ? '?' : '');

  if (matchedWords > 0) {
    return {
      detectedScript: 'singlish',
      sinhalaText: sinhalaOut,
      literalTamilText: tamilOut,
      batticaloaTamilText: tamilOut,
      matchedConfidence: Number(Math.min(0.88, 0.45 + matchedWords / Math.max(1, words.length) * 0.45).toFixed(2)),
    };
  }

  return {
    detectedScript: 'singlish',
    sinhalaText: trimmed,
    literalTamilText: trimmed,
    batticaloaTamilText: `${trimmed} — (சிங்களம் / சிங்கிலிஷ் வாக்கியத்தைத் தெளிவாக உள்ளிடவும்)`,
    matchedConfidence: 0.4,
  };
}
