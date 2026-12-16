export type WordRole =
  | 'greeting'
  | 'question'
  | 'verb'
  | 'noun'
  | 'pronoun'
  | 'adjective'
  | 'number'
  | 'particle'
  | 'polite';

export interface SinhalaDictionaryEntry {
  sinhala: string;
  sinhalaVariants?: string[];
  singlish: string[];
  tamil: string;
  batticaloaTamil: string;
  role: WordRole;
  standaloneValid: boolean;
}

export interface DictionaryWordCorrection {
  original: string;
  corrected: string;
  sinhala: string;
}

export interface UtteranceValidationResult {
  isMeaningful: boolean;
  rejectionReason?: string;
  detectedScript: 'sinhala' | 'singlish';
  originalText: string;
  correctedSinhalaText: string;
  correctedSinglishText: string;
  corrections: DictionaryWordCorrection[];
  dictionaryCoverage: number;
}

export const SINHALA_DICTIONARY: SinhalaDictionaryEntry[] = [
  // Greetings & Polite expressions
  {
    sinhala: 'කොහොමද',
    sinhalaVariants: ['කොහොමද්', 'කොහොමදා'],
    singlish: ['kohomada', 'kohomadha', 'kohmada', 'kohomda'],
    tamil: 'எப்படி',
    batticaloaTamil: 'எப்படி',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'ආයුබෝවන්',
    singlish: ['ayubowan', 'aayubowan', 'ayubovan'],
    tamil: 'வணக்கம்',
    batticaloaTamil: 'வணக்கம்',
    role: 'greeting',
    standaloneValid: true,
  },
  {
    sinhala: 'සුබ',
    singlish: ['suba', 'subha'],
    tamil: 'நல்ல',
    batticaloaTamil: 'நல்ல',
    role: 'adjective',
    standaloneValid: false,
  },
  {
    sinhala: 'උදෑසනක්',
    sinhalaVariants: ['උදේ'],
    singlish: ['udesanak', 'udasanak', 'ude', 'udhe'],
    tamil: 'காலை',
    batticaloaTamil: 'காலம',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'රාත්‍රියක්',
    sinhalaVariants: ['රෑ'],
    singlish: ['rathriyak', 'ratriyak', 'rae', 'ra'],
    tamil: 'இரவு',
    batticaloaTamil: 'ராத்திரி',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'ස්තූතියි',
    sinhalaVariants: ['ස්තුතියි'],
    singlish: ['sthuthi', 'stuthi', 'sthuthiyi', 'sthuti'],
    tamil: 'நன்றி',
    batticaloaTamil: 'நன்றி',
    role: 'polite',
    standaloneValid: true,
  },
  {
    sinhala: 'බොහොම',
    singlish: ['bohoma', 'bohomai'],
    tamil: 'மிகவும்',
    batticaloaTamil: 'ரொம்ப',
    role: 'adjective',
    standaloneValid: false,
  },
  {
    sinhala: 'සමාවෙන්න',
    singlish: ['samawenna', 'samavenna', 'samaawenna'],
    tamil: 'மன்னிக்கவும்',
    batticaloaTamil: 'மன்னிச்சுக்கொள்ளுங்கோ',
    role: 'polite',
    standaloneValid: true,
  },
  {
    sinhala: 'කරුණාකරලා',
    sinhalaVariants: ['කරුණාකර'],
    singlish: ['karunakarala', 'karunaakarala', 'karunakara'],
    tamil: 'தயவுசெய்து',
    batticaloaTamil: 'தயவுசெஞ்சு',
    role: 'polite',
    standaloneValid: true,
  },

  // Pronouns
  {
    sinhala: 'මම',
    singlish: ['mama', 'man', 'mam'],
    tamil: 'நான்',
    batticaloaTamil: 'நான்',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'මට',
    singlish: ['mata', 'mat'],
    tamil: 'எனக்கு',
    batticaloaTamil: 'எனக்கு',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'මගේ',
    singlish: ['mage', 'maage'],
    tamil: 'என்னுடைய',
    batticaloaTamil: 'என்ட',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'ඔයා',
    sinhalaVariants: ['ඔබ'],
    singlish: ['oya', 'oyaa', 'oba'],
    tamil: 'நீங்கள்',
    batticaloaTamil: 'நீங்க',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'ඔයාට',
    sinhalaVariants: ['ඔබට'],
    singlish: ['oyata', 'oyaata', 'obata'],
    tamil: 'உங்களுக்கு',
    batticaloaTamil: 'உங்களுக்கு',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'ඔයාගේ',
    sinhalaVariants: ['ඔබේ'],
    singlish: ['oyage', 'oyaage', 'obe'],
    tamil: 'உங்கள்',
    batticaloaTamil: 'உங்கட',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'අපි',
    singlish: ['api'],
    tamil: 'நாம்',
    batticaloaTamil: 'நாங்க',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'අපේ',
    singlish: ['ape'],
    tamil: 'நமது',
    batticaloaTamil: 'எங்கட',
    role: 'pronoun',
    standaloneValid: false,
  },

  // Questions
  {
    sinhala: 'කොහෙද',
    sinhalaVariants: ['කොහේද', 'කොතනින්ද', 'කොහෙටද'],
    singlish: ['koheda', 'kohe', 'kohetada', 'kothaninda', 'kohedha'],
    tamil: 'எங்கே',
    batticaloaTamil: 'எங்க',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'කීයද',
    sinhalaVariants: ['කීයටද'],
    singlish: ['kiyada', 'keeyada', 'kiyatada', 'keeyatada', 'kiyadha'],
    tamil: 'எவ்வளவு',
    batticaloaTamil: 'எவ்வளவு',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'මොකද',
    sinhalaVariants: ['මොකක්ද', 'මොනවද'],
    singlish: ['mokada', 'mokakda', 'monawada', 'mokadha'],
    tamil: 'என்ன',
    batticaloaTamil: 'என்ன',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'කවදාද',
    sinhalaVariants: ['කවදද'],
    singlish: ['kawada', 'kawadda', 'kawadada'],
    tamil: 'எப்போது',
    batticaloaTamil: 'எப்ப',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'කවුද',
    singlish: ['kauda', 'kawda', 'kawuda'],
    tamil: 'யார்',
    batticaloaTamil: 'யாரு',
    role: 'question',
    standaloneValid: true,
  },
  {
    sinhala: 'ඇයි',
    singlish: ['ai', 'ayi', 'aei'],
    tamil: 'ஏன்',
    batticaloaTamil: 'ஏன்',
    role: 'question',
    standaloneValid: true,
  },

  // Common Verbs & Actions
  {
    sinhala: 'එනවා',
    sinhalaVariants: ['එන්න', 'එන්නේ', 'ආවේ'],
    singlish: ['enawa', 'enna', 'enne', 'enawada', 'aawa'],
    tamil: 'வருகிறது',
    batticaloaTamil: 'வருது / வாங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'යනවා',
    sinhalaVariants: ['යන්න', 'යන්නේ', 'ගියා'],
    singlish: ['yanawa', 'yanna', 'yanne', 'yanawada', 'giya'],
    tamil: 'போகிறது',
    batticaloaTamil: 'போறது / போங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'දෙන්න',
    sinhalaVariants: ['දෙනවා', 'දුන්නා'],
    singlish: ['denna', 'dhenna', 'denawa', 'denawada'],
    tamil: 'கொடுங்கள்',
    batticaloaTamil: 'குடுங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'ගන්න',
    sinhalaVariants: ['ගන්නවා', 'ගත්තා'],
    singlish: ['ganna', 'gannawa', 'gannawada'],
    tamil: 'எடுங்கள்',
    batticaloaTamil: 'எடுங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'ඉන්න',
    sinhalaVariants: ['ඉන්නවා', 'ඉන්නේ', 'ඉන්නවද'],
    singlish: ['inna', 'innawa', 'inne', 'innawada'],
    tamil: 'இருங்கள்',
    batticaloaTamil: 'இருங்கோ / நில்லுங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'වාඩි',
    singlish: ['wadi', 'vaadi', 'idaganna'],
    tamil: 'உட்காருங்கள்',
    batticaloaTamil: 'இருங்கோ',
    role: 'verb',
    standaloneValid: false,
  },
  {
    sinhala: 'වෙන්න',
    singlish: ['wenna', 'venna'],
    tamil: 'ஆக',
    batticaloaTamil: 'ஆக',
    role: 'verb',
    standaloneValid: false,
  },
  {
    sinhala: 'බලන්න',
    sinhalaVariants: ['බලනවා'],
    singlish: ['balanna', 'balanawa'],
    tamil: 'பாருங்கள்',
    batticaloaTamil: 'பாருங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'කියන්න',
    sinhalaVariants: ['කියනවා'],
    singlish: ['kiyanna', 'kiyanawa'],
    tamil: 'சொல்லுங்கள்',
    batticaloaTamil: 'சொல்லுங்கோ',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'කරන්න',
    sinhalaVariants: ['කරනවා'],
    singlish: ['karanna', 'karanawa', 'karala'],
    tamil: 'செய்யுங்கள்',
    batticaloaTamil: 'செய்யுங்கோ',
    role: 'verb',
    standaloneValid: false,
  },
  {
    sinhala: 'තියෙනවා',
    sinhalaVariants: ['තියෙනවද', 'තියෙන්නේ'],
    singlish: ['thiyenawa', 'tiyenawa', 'thiyenawada', 'tiyenawada', 'thiyenne'],
    tamil: 'இருக்கிறது',
    batticaloaTamil: 'இருக்கு',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'තේරෙනවා',
    sinhalaVariants: ['තේරෙන්නේ', 'තේරුණා'],
    singlish: ['therenawa', 'therenne', 'theruna', 'terenawa'],
    tamil: 'புரிகிறது',
    batticaloaTamil: 'விளங்குது',
    role: 'verb',
    standaloneValid: false,
  },
  {
    sinhala: 'පුළුවන්',
    sinhalaVariants: ['පුළුවන්ද'],
    singlish: ['puluwan', 'puluwanda', 'puluvan', 'puluvanda'],
    tamil: 'முடியும்',
    batticaloaTamil: 'முடியும்',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'බැහැ',
    sinhalaVariants: ['බෑ'],
    singlish: ['baha', 'bae', 'be', 'ba'],
    tamil: 'முடியாது',
    batticaloaTamil: 'முடியாது',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'ඕනේ',
    sinhalaVariants: ['ඕන', 'ඕනද'],
    singlish: ['ona', 'one', 'oneda', 'oone'],
    tamil: 'வேண்டும்',
    batticaloaTamil: 'வேணும்',
    role: 'verb',
    standaloneValid: true,
  },
  {
    sinhala: 'එපා',
    singlish: ['epa', 'epaa'],
    tamil: 'வேண்டாம்',
    batticaloaTamil: 'வேண்டாம்',
    role: 'verb',
    standaloneValid: true,
  },

  // Responses & Modifiers
  {
    sinhala: 'ඔව්',
    singlish: ['ow', 'ov', 'owu'],
    tamil: 'ஆம்',
    batticaloaTamil: 'ஓம்',
    role: 'polite',
    standaloneValid: true,
  },
  {
    sinhala: 'නැහැ',
    sinhalaVariants: ['නෑ'],
    singlish: ['naha', 'na', 'nae', 'ne', 'natha'],
    tamil: 'இல்லை',
    batticaloaTamil: 'இல்ல',
    role: 'polite',
    standaloneValid: true,
  },
  {
    sinhala: 'හරි',
    singlish: ['hari', 'harii'],
    tamil: 'சரி',
    batticaloaTamil: 'சரி',
    role: 'polite',
    standaloneValid: true,
  },
  {
    sinhala: 'හොඳයි',
    sinhalaVariants: ['හොඳින්'],
    singlish: ['hondai', 'hondayi', 'hondin', 'hoda', 'hodai'],
    tamil: 'நல்லது',
    batticaloaTamil: 'நல்லது',
    role: 'adjective',
    standaloneValid: true,
  },
  {
    sinhala: 'සනීපෙන්',
    singlish: ['sanipen', 'saneepen'],
    tamil: 'நலமாக',
    batticaloaTamil: 'சுகமா',
    role: 'adjective',
    standaloneValid: false,
  },
  {
    sinhala: 'ටිකක්',
    sinhalaVariants: ['පොඩ්ඩක්'],
    singlish: ['tikak', 'poddak', 'tika'],
    tamil: 'கொஞ்சம்',
    batticaloaTamil: 'கொஞ்சம்',
    role: 'adjective',
    standaloneValid: true,
  },
  {
    sinhala: 'ගොඩක්',
    sinhalaVariants: ['හුඟක්'],
    singlish: ['godak', 'hugak'],
    tamil: 'நிறைய',
    batticaloaTamil: 'நிறைய',
    role: 'adjective',
    standaloneValid: false,
  },
  {
    sinhala: 'හැමෝම',
    sinhalaVariants: ['ඔක්කොම'],
    singlish: ['hamoma', 'okkoma'],
    tamil: 'எல்லோரும்',
    batticaloaTamil: 'எல்லாரும்',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'තව',
    singlish: ['thawa', 'tawa'],
    tamil: 'இன்னும்',
    batticaloaTamil: 'இன்னும்',
    role: 'adjective',
    standaloneValid: false,
  },

  // Nouns & Places
  {
    sinhala: 'බස්',
    sinhalaVariants: ['බස්රථය'],
    singlish: ['bus', 'buss', 'bas'],
    tamil: 'பேருந்து',
    batticaloaTamil: 'பஸ்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'දුම්රිය',
    singlish: ['dumriya', 'train', 'kochiya'],
    tamil: 'ரயில்',
    batticaloaTamil: 'ரயில்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'ටිකට්',
    singlish: ['ticket', 'tiket', 'tkt'],
    tamil: 'டிக்கெட்',
    batticaloaTamil: 'டிக்கெட்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'රුපියල්',
    singlish: ['rupiyal', 'rupiyalai', 'rs'],
    tamil: 'ரூபாய்',
    batticaloaTamil: 'ரூபா',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'සල්ලි',
    sinhalaVariants: ['මුදල්'],
    singlish: ['salli', 'mudal', 'mudhal'],
    tamil: 'பணம்',
    batticaloaTamil: 'காசு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'වතුර',
    singlish: ['wathura', 'vathura', 'watura'],
    tamil: 'தண்ணீர்',
    batticaloaTamil: 'தண்ணி',
    role: 'noun',
    standaloneValid: true,
  },
  {
    sinhala: 'කෑම',
    singlish: ['kema', 'kaema', 'kama'],
    tamil: 'உணவு',
    batticaloaTamil: 'சாப்பாடு',
    role: 'noun',
    standaloneValid: true,
  },
  {
    sinhala: 'රෝහල',
    sinhalaVariants: ['රෝහලට'],
    singlish: ['rohala', 'rohalata', 'ispiritale', 'hospital'],
    tamil: 'மருத்துவமனை',
    batticaloaTamil: 'ஆஸ்பத்திரி',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'වෛද්‍යවරයා',
    singlish: ['vaidyawaraya', 'doctor', 'doktar'],
    tamil: 'மருத்துவர்',
    batticaloaTamil: 'டாக்டர்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'බෙහෙත්',
    singlish: ['beheth', 'behet'],
    tamil: 'மருந்து',
    batticaloaTamil: 'மருந்து',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'ගෙදර',
    sinhalaVariants: ['ගෙදරට'],
    singlish: ['gedara', 'gedhara', 'gedarata'],
    tamil: 'வீடு',
    batticaloaTamil: 'வீடு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'කඩේ',
    sinhalaVariants: ['කඩය'],
    singlish: ['kade', 'kadaya'],
    tamil: 'கடை',
    batticaloaTamil: 'கடை',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'බඩු',
    singlish: ['badu'],
    tamil: 'பொருட்கள்',
    batticaloaTamil: 'சாமான்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'අලුත්',
    singlish: ['aluth', 'alut'],
    tamil: 'புதிய',
    batticaloaTamil: 'புது',
    role: 'adjective',
    standaloneValid: false,
  },
  {
    sinhala: 'කාමරය',
    sinhalaVariants: ['කාමරයට'],
    singlish: ['kamaraya', 'kamarayata', 'room'],
    tamil: 'அறை',
    batticaloaTamil: 'ரூம்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'අංක',
    sinhalaVariants: ['අංකය'],
    singlish: ['anka', 'ankaya', 'number'],
    tamil: 'எண்',
    batticaloaTamil: 'நம்பர்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'හැඳුනුම්පත',
    sinhalaVariants: ['හැඳුනුම්පතයි'],
    singlish: ['hadunumpatha', 'hadunumpathai', 'handunumpata'],
    tamil: 'அடையாள அட்டை',
    batticaloaTamil: 'ஐடி கார்ட்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'පෝරමය',
    sinhalaVariants: ['පෝරමයයි'],
    singlish: ['poramaya', 'poramai', 'form'],
    tamil: 'படிவம்',
    batticaloaTamil: 'போர்ம்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'කවුන්ටර්',
    sinhalaVariants: ['කවුන්ටරය'],
    singlish: ['counter', 'kawuntara', 'kauntar'],
    tamil: 'கவுண்டர்',
    batticaloaTamil: 'கவுண்டர்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'උදව්',
    singlish: ['udaw', 'udav', 'udawu'],
    tamil: 'உதவி',
    batticaloaTamil: 'உதவி',
    role: 'noun',
    standaloneValid: true,
  },
  {
    sinhala: 'නම',
    singlish: ['nama', 'naama'],
    tamil: 'பெயர்',
    batticaloaTamil: 'பேர்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'වෙලාව',
    singlish: ['welawa', 'velawa'],
    tamil: 'நேரம்',
    batticaloaTamil: 'நேரம்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'විනාඩි',
    singlish: ['winadi', 'vinadi', 'minutes'],
    tamil: 'நிமிடங்கள்',
    batticaloaTamil: 'நிமிசம்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'කිලෝ',
    singlish: ['kilo'],
    tamil: 'கிலோ',
    batticaloaTamil: 'கிலோ',
    role: 'noun',
    standaloneValid: false,
  },

  // Locations & Cities
  {
    sinhala: 'මෙතන',
    sinhalaVariants: ['මෙතැන'],
    singlish: ['methana', 'metana', 'methena'],
    tamil: 'இங்கே',
    batticaloaTamil: 'இங்க',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'එතන',
    sinhalaVariants: ['එතැන'],
    singlish: ['ethana', 'etana', 'ethena'],
    tamil: 'அங்கே',
    batticaloaTamil: 'அங்க',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'කොළඹ',
    singlish: ['kolamba', 'colombo', 'kolomba'],
    tamil: 'கொழும்பு',
    batticaloaTamil: 'கொழும்பு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'මඩකලපුව',
    singlish: ['madakalapuwa', 'batticaloa', 'madakalapu'],
    tamil: 'மட்டக்களப்பு',
    batticaloaTamil: 'மட்டக்களப்பு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'මහනුවර',
    singlish: ['mahanuwara', 'kandy', 'nuwara'],
    tamil: 'கண்டி',
    batticaloaTamil: 'கண்டி',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'යාපනය',
    singlish: ['yapanaya', 'jaffna'],
    tamil: 'யாழ்ப்பாணம்',
    batticaloaTamil: 'யாழ்ப்பாணம்',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'ගාල්ල',
    singlish: ['galla', 'galle'],
    tamil: 'காலி',
    batticaloaTamil: 'காலி',
    role: 'noun',
    standaloneValid: false,
  },

  // Time & Demonstratives & Numbers
  {
    sinhala: 'දැන්',
    singlish: ['dan', 'daen'],
    tamil: 'இப்போது',
    batticaloaTamil: 'இப்ப',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'අද',
    singlish: ['ada', 'adha'],
    tamil: 'இன்று',
    batticaloaTamil: 'இண்டைக்கு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'හෙට',
    singlish: ['heta'],
    tamil: 'நாளை',
    batticaloaTamil: 'நாளைக்கு',
    role: 'noun',
    standaloneValid: false,
  },
  {
    sinhala: 'මේක',
    singlish: ['meka', 'meeka'],
    tamil: 'இது',
    batticaloaTamil: 'இது',
    role: 'pronoun',
    standaloneValid: false,
  },
  {
    sinhala: 'ඒක',
    sinhalaVariants: ['එක'],
    singlish: ['eka', 'eeka'],
    tamil: 'அது',
    batticaloaTamil: 'அது',
    role: 'particle',
    standaloneValid: false,
  },
  {
    sinhala: 'තුන',
    sinhalaVariants: ['තුනට'],
    singlish: ['thuna', 'thunata', 'tuna'],
    tamil: 'மூன்று',
    batticaloaTamil: 'மூண்டு',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'දොළහ',
    singlish: ['dolaha'],
    tamil: 'பன்னிரண்டு',
    batticaloaTamil: 'பன்னிரெண்டு',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'දහය',
    sinhalaVariants: ['දහයකින්'],
    singlish: ['dahaya', 'dahayakin'],
    tamil: 'பத்து',
    batticaloaTamil: 'பத்து',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'දෙසීය',
    singlish: ['desiya', 'desiyaya'],
    tamil: 'இருநூறு',
    batticaloaTamil: 'இருநூறு',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'පනහයි',
    sinhalaVariants: ['පනහ'],
    singlish: ['panahai', 'panaha'],
    tamil: 'ஐம்பது',
    batticaloaTamil: 'அம்பது',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'හාරසියයයි',
    singlish: ['harasiyayai', 'harasiyaya'],
    tamil: 'நானூறு',
    batticaloaTamil: 'நானூறு',
    role: 'number',
    standaloneValid: false,
  },
  {
    sinhala: 'ගණන',
    singlish: ['gana', 'ganana'],
    tamil: 'விலை',
    batticaloaTamil: 'விலை',
    role: 'noun',
    standaloneValid: false,
  },
];

const SRI_LANKAN_LOANWORDS = new Set([
  'bus',
  'train',
  'ticket',
  'hospital',
  'doctor',
  'nurse',
  'clinic',
  'room',
  'counter',
  'form',
  'id',
  'card',
  'phone',
  'number',
  'time',
  'price',
  'kilo',
  'gram',
  'rupees',
  'school',
  'office',
  'bank',
  'police',
  'station',
  'road',
  'hotel',
  'shop',
  'water',
  'tea',
  'milk',
  'rice',
  'ok',
  'okay',
  'sorry',
  'hello',
  'hi',
  'thanks',
  'thank',
  'you',
  'please',
  'good',
  'morning',
  'night',
  'colombo',
  'batticaloa',
  'kandy',
  'galle',
  'jaffna',
  'kattankudy',
  'trincomalee',
  'help',
  'minutes',
]);

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

function isPlausibleWordShape(token: string): boolean {
  // Reject 4+ identical consecutive characters like "aaaa" or "zzzz"
  if (/(.)\1{3,}/i.test(token)) return false;

  // If Latin word >= 4 chars, reject strings without any vowel (e.g., "xkqz", "bcdfg")
  if (/^[a-zA-Z]{4,}$/.test(token) && !/[aeiouy]/i.test(token)) return false;

  // Reject 5+ consecutive Latin consonants (impossible in Singlish or common English loanwords)
  if (/[bcdfghjklmnpqrstvwxz]{5,}/i.test(token)) return false;

  return true;
}

export interface DictionaryLookupMatch {
  entry: SinhalaDictionaryEntry;
  matchedSinglish: string;
  exact: boolean;
}

export function lookupSinhalaDictionaryWord(rawToken: string): DictionaryLookupMatch | null {
  const token = rawToken.trim();
  if (!token) return null;

  const isSinhala = /[\u0D80-\u0DFF]/.test(token);
  if (isSinhala) {
    for (const entry of SINHALA_DICTIONARY) {
      if (entry.sinhala === token || entry.sinhalaVariants?.includes(token)) {
        return { entry, matchedSinglish: entry.singlish[0], exact: true };
      }
    }
    // Check common Sinhala inflection suffixes (-ද, -ට, -යි, -ක්, -ගේ, -න්)
    for (const suffix of ['ද', 'ට', 'යි', 'ක්', 'ගේ', 'න්']) {
      if (token.length > suffix.length + 1 && token.endsWith(suffix)) {
        const stem = token.slice(0, -suffix.length);
        for (const entry of SINHALA_DICTIONARY) {
          if (entry.sinhala === stem || entry.sinhalaVariants?.includes(stem)) {
            return { entry, matchedSinglish: entry.singlish[0], exact: true };
          }
        }
      }
    }
    // Bounded fuzzy match for minor STT Sinhala character slips (length >= 4)
    if (token.length >= 4) {
      let best: SinhalaDictionaryEntry | null = null;
      let bestDist = 2;
      for (const entry of SINHALA_DICTIONARY) {
        const candidates = [entry.sinhala, ...(entry.sinhalaVariants ?? [])];
        for (const cand of candidates) {
          if (Math.abs(cand.length - token.length) > 1) continue;
          const dist = levenshtein(token, cand);
          if (dist === 1 && dist < bestDist) {
            bestDist = dist;
            best = entry;
          }
        }
      }
      if (best) {
        return { entry: best, matchedSinglish: best.singlish[0], exact: false };
      }
    }
    return null;
  }

  const lower = token.toLowerCase();
  for (const entry of SINHALA_DICTIONARY) {
    if (entry.singlish.includes(lower)) {
      return { entry, matchedSinglish: lower, exact: true };
    }
  }

  // Fuzzy phonetic match on Singlish dictionary (requires same starting letter and bounded distance)
  if (lower.length >= 4 && isPlausibleWordShape(lower)) {
    const maxAllowedDist = lower.length >= 6 ? 2 : 1;
    let bestMatch: { entry: SinhalaDictionaryEntry; form: string; dist: number } | null = null;

    for (const entry of SINHALA_DICTIONARY) {
      for (const form of entry.singlish) {
        if (form[0] !== lower[0]) continue;
        if (Math.abs(form.length - lower.length) > maxAllowedDist) continue;
        const dist = levenshtein(lower, form);
        if (dist <= maxAllowedDist && (!bestMatch || dist < bestMatch.dist)) {
          bestMatch = { entry, form, dist };
        }
      }
    }

    if (bestMatch) {
      return { entry: bestMatch.entry, matchedSinglish: bestMatch.form, exact: false };
    }
  }

  return null;
}

/**
 * Checks whether an utterance is a plausible, meaningful Sinhala/Singlish sentence
 * and snaps misspelled/misheard words to the Sinhala dictionary.
 */
export function validateAndCorrectUtterance(rawText: string): UtteranceValidationResult {
  const originalText = rawText.trim();
  const hasSinhalaScript = /[\u0D80-\u0DFF]/.test(originalText);
  const detectedScript: 'sinhala' | 'singlish' = hasSinhalaScript ? 'sinhala' : 'singlish';

  if (!originalText || /^[\s\p{P}\p{S}]+$/u.test(originalText)) {
    return {
      isMeaningful: false,
      rejectionReason: 'Empty or punctuation-only input has no translatable meaning.',
      detectedScript,
      originalText,
      correctedSinhalaText: '',
      correctedSinglishText: '',
      corrections: [],
      dictionaryCoverage: 0,
    };
  }

  // Strip punctuation at token edges while preserving Sinhala combining marks (\u0D80-\u0DFF)
  const rawTokens = originalText
    .split(/\s+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}\u0D80-\u0DFF]+|[^\p{L}\p{N}\u0D80-\u0DFF]+$/gu, ''))
    .filter(Boolean);

  if (rawTokens.length === 0) {
    return {
      isMeaningful: false,
      rejectionReason: 'No recognizable words detected.',
      detectedScript,
      originalText,
      correctedSinhalaText: '',
      correctedSinglishText: '',
      corrections: [],
      dictionaryCoverage: 0,
    };
  }

  const corrections: DictionaryWordCorrection[] = [];
  const correctedSinhalaTokens: string[] = [];
  const correctedSinglishTokens: string[] = [];

  let recognizedCount = 0;
  let contentWordCount = 0;
  let standaloneValidCount = 0;
  let gibberishCount = 0;

  for (const token of rawTokens) {
    const lower = token.toLowerCase();

    if (/^\d+$/.test(token)) {
      if (token.length <= 6) {
        recognizedCount += 1;
      }
      correctedSinhalaTokens.push(token);
      correctedSinglishTokens.push(token);
      continue;
    }

    if (!isPlausibleWordShape(token)) {
      gibberishCount += 1;
      correctedSinhalaTokens.push(token);
      correctedSinglishTokens.push(token);
      continue;
    }

    const match = lookupSinhalaDictionaryWord(token);
    if (match) {
      recognizedCount += 1;
      if (match.entry.role !== 'particle') {
        contentWordCount += 1;
      }
      if (match.entry.standaloneValid) {
        standaloneValidCount += 1;
      }

      const canonicalSinglish = match.entry.singlish[0];
      const wasNormalized =
        !match.exact || (detectedScript === 'singlish' && lower !== canonicalSinglish);

      if (wasNormalized) {
        corrections.push({
          original: token,
          corrected: detectedScript === 'singlish' ? canonicalSinglish : match.entry.sinhala,
          sinhala: match.entry.sinhala,
        });
      }

      correctedSinhalaTokens.push(match.entry.sinhala);
      correctedSinglishTokens.push(canonicalSinglish);
      continue;
    }

    if (SRI_LANKAN_LOANWORDS.has(lower)) {
      recognizedCount += 1;
      contentWordCount += 1;
      if (['hello', 'hi', 'sorry', 'thanks', 'ok', 'okay', 'please', 'help'].includes(lower)) {
        standaloneValidCount += 1;
      }
      correctedSinhalaTokens.push(token);
      correctedSinglishTokens.push(lower);
      continue;
    }

    // Native Sinhala script words outside our compact starter dictionary may still be valid Sinhala
    // when produced by Google STT, as long as they have proper Sinhala syllable structure.
    if (/^[\u0D80-\u0DFF]{2,}$/.test(token)) {
      recognizedCount += 0.85;
      contentWordCount += 1;
    }

    correctedSinhalaTokens.push(token);
    correctedSinglishTokens.push(token);
  }

  const coverage = recognizedCount / rawTokens.length;
  const endsWithQuestion = originalText.endsWith('?');
  const correctedSinhalaText =
    correctedSinhalaTokens.join(' ') + (endsWithQuestion && !correctedSinhalaTokens.join(' ').endsWith('?') ? '?' : '');
  const correctedSinglishText =
    correctedSinglishTokens.join(' ') + (endsWithQuestion && !correctedSinglishTokens.join(' ').endsWith('?') ? '?' : '');

  if (gibberishCount > 0 && coverage < 0.6) {
    return {
      isMeaningful: false,
      rejectionReason: 'Input appears to be unintelligible noise or gibberish without clear Sinhala meaning.',
      detectedScript,
      originalText,
      correctedSinhalaText: originalText,
      correctedSinglishText: originalText,
      corrections: [],
      dictionaryCoverage: coverage,
    };
  }

  // Single-word utterance gate
  if (rawTokens.length === 1) {
    const isValidNativeSinhalaWord =
      detectedScript === 'sinhala' && /^[\u0D80-\u0DFF]{2,}$/.test(rawTokens[0]) && recognizedCount >= 0.85;

    if (standaloneValidCount === 0 && !isValidNativeSinhalaWord) {
      return {
        isMeaningful: false,
        rejectionReason: `"${originalText}" is not a complete or meaningful Sinhala/Singlish utterance.`,
        detectedScript,
        originalText,
        correctedSinhalaText: originalText,
        correctedSinglishText: originalText,
        corrections: [],
        dictionaryCoverage: coverage,
      };
    }
  }

  // Multi-word utterance gate
  if (rawTokens.length > 1) {
    // Reject repeated meaningless tokens like "eka eka eka"
    const uniqueTokens = new Set(rawTokens.map((t) => t.toLowerCase()));
    if (rawTokens.length >= 3 && uniqueTokens.size === 1) {
      return {
        isMeaningful: false,
        rejectionReason: 'Repeated single token does not form a meaningful sentence.',
        detectedScript,
        originalText,
        correctedSinhalaText: originalText,
        correctedSinglishText: originalText,
        corrections: [],
        dictionaryCoverage: coverage,
      };
    }

    if (coverage < 0.5 || contentWordCount === 0) {
      return {
        isMeaningful: false,
        rejectionReason: 'Could not verify a meaningful Sinhala/Singlish sentence in the dictionary.',
        detectedScript,
        originalText,
        correctedSinhalaText: originalText,
        correctedSinglishText: originalText,
        corrections: [],
        dictionaryCoverage: coverage,
      };
    }
  }

  return {
    isMeaningful: true,
    detectedScript,
    originalText,
    correctedSinhalaText,
    correctedSinglishText,
    corrections,
    dictionaryCoverage: Number(coverage.toFixed(2)),
  };
}
