// Flexible, Natural Compound Voice Parser for HASHA
// Detects natural voice edits across all Indian languages without rigid templates
// Supports Touchless Voice Navigation (OPEN_RECORDS/OPEN_VOICE), Date Queries, and Excel Export

import { detectSpokenLanguage } from './femaleVoiceEngine';

export type VoiceIntentMode =
  | 'ADD_VISIT'
  | 'EDIT_VISIT'
  | 'OPEN_RECORDS'
  | 'OPEN_VOICE'
  | 'QUERY_DATE_RECORDS'
  | 'EXPORT_EXCEL'
  | 'GREETING_CHAT';

export interface ParsedVoiceResult {
  mode: VoiceIntentMode;
  targetName?: string;
  targetMobile?: string;
  targetDate?: string; // Normalized YYYY-MM-DD
  rawDateQuery?: string;
  summary: string;
  record?: {
    patientName: string;
    mobileNumber: string;
    age: string;
    symptoms: string;
    action: string;
    priority: 'HIGH RISK' | 'ROUTINE';
  };
  visitData?: any;
  targetQuery?: string;
  spokenColumns?: Array<'name' | 'mobile' | 'age' | 'symptoms' | 'action' | 'priority'>;
}

export const detectLanguage = detectSpokenLanguage;

export interface ParsedOnboardingResult {
  fullName: string;
  uniqueId: string;
  mobileNumber: string;
  detectedLang: string;
  bcp47: string;
  greetingText: string;
}

/**
 * Normalizes spoken numbers and digit words across English and Indian languages:
 * - English digits: zero, oh, one, two, three, four, five, six, seven, eight, nine
 * - Phrases: double nine -> 99, triple zero -> 000, double X -> XX, triple X -> XXX
 * - Indic digits (Telugu, Hindi, Tamil, Kannada, Bengali):
 *     sunna/shunya/sonne/poojyam -> 0
 *     okati/ek/ondru/onnu/ondu -> 1
 *     rendu/do/irandu/eradu/dui -> 2
 *     moodu/teen/moondru/moonu/mooru/tin -> 3
 *     nalugu/char/chaar/naangu/naalu/naalku -> 4
 *     aidu/ayidu/paanch/panch/aindhu/anju -> 5
 *     aaru/chhah/chheh/chhoy -> 6
 *     edu/yedu/saat/ezhu/elu -> 7
 *     enimidi/aath/aat/ettu/entu -> 8
 *     tommidi/nau/onbadhu/ombattu/noy -> 9
 * - Unicode Indic numeral digits: ౦-౯ (Telugu), ०-९ (Devanagari), ௦-௯ (Tamil), ೦-೯ (Kannada), ০-৯ (Bengali)
 * - Collapses whitespace/hyphens inside spoken number sequences:
 *     "984 343 48" -> "98434348", "412 45" -> "41245", "9 8 4 3 4 3 4 8" -> "98434348"
 */
export function normalizeSpokenNumbers(text: string): string {
  if (!text) return '';
  let s = text;

  // 1. Unicode Indic digits to ASCII 0-9
  // Telugu numerals: ౦-౯ (\u0C66-\u0C6F)
  s = s.replace(/[\u0C66-\u0C6F]/g, (c) => String(c.charCodeAt(0) - 0x0C66));
  // Devanagari numerals: ०-९ (\u0966-\u096F)
  s = s.replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966));
  // Tamil numerals: ௦-௯ (\u0BE6-\u0BEF)
  s = s.replace(/[\u0BE6-\u0BEF]/g, (c) => String(c.charCodeAt(0) - 0x0BE6));
  // Kannada numerals: ೦-೯ (\u0CE6-\u0CEF)
  s = s.replace(/[\u0CE6-\u0CEF]/g, (c) => String(c.charCodeAt(0) - 0x0CE6));
  // Bengali numerals: ০-৯ (\u09E6-\u09EF)
  s = s.replace(/[\u09E6-\u09EF]/g, (c) => String(c.charCodeAt(0) - 0x09E6));

  // 2. Handle "double X" and "triple X" (e.g. "double nine" -> "nine nine", "double 9" -> "9 9")
  s = s.replace(/\btriple\s+([a-zA-Z0-9]+)\b/gi, '$1 $1 $1');
  s = s.replace(/\bdouble\s+([a-zA-Z0-9]+)\b/gi, '$1 $1');

  // 3. Spoken digit words across Indian languages (Telugu, Hindi, Tamil, Kannada, etc.)
  // Use exact token splits so non-ASCII Unicode words match safely without failing on \b
  const indicNumberWords: [string[], string][] = [
    // 0
    [['సున్నా', 'శూన్య', 'शून्य', 'सिफर', 'பூஜ்ஜியம்', 'சுழியம்', 'ಸೊನ್ನೆ', 'ಶೂನ್ಯ'], '0'],
    // 1
    [['ఒకటి', 'ఒక్కటి', 'ఒక్కటో', 'ఒకటో', 'एक', 'ஒன்று', 'ஒண்ணு', 'ಒಂದು'], '1'],
    // 2
    [['రెండు', 'దో', 'दो', 'இரண்டு', 'ரெண்டு', 'ಎರಡು'], '2'],
    // 3
    [['మూడు', 'తీన్', 'तीन', 'மூன்று', 'மூணு', 'ಮೂರು'], '3'],
    // 4
    [['నాలుగు', 'చార్', 'चार', 'நான்கு', 'நாலு', 'ನಾಲ್ಕು'], '4'],
    // 5
    [['ఐదు', 'అయిదు', 'పాంచ్', 'पांच', 'पाँच', 'ஐந்து', 'அஞ்சு', 'ಐದು'], '5'],
    // 6
    [['ఆరు', 'ఛః', 'छह', 'छः', 'छे', 'ஆறு', 'ಆರು'], '6'],
    // 7
    [['ఏడు', 'యేడు', 'సాత్', 'सात', 'ஏழு', 'ಏಳು'], '7'],
    // 8
    [['ఎనిమిది', 'ఆఠ్', 'आठ', 'எட்டு', 'ಎಂಟು'], '8'],
    // 9
    [['తొమ్మిది', 'నౌ', 'नौ', 'ஒன்பது', 'ಒಂಬತ್ತು'], '9'],
  ];

  for (const [words, digit] of indicNumberWords) {
    for (const w of words) {
      s = s.split(w).join(` ${digit} `);
    }
  }

  // Spoken English & Romanized digit words
  const asciiNumberWords: [RegExp, string][] = [
    [/\b(zero|sunna|shunya|sonne|poojyam|suzhiyam|sifar)\b/gi, '0'],
    [/\b(one|okati|okkato|okkati|ek|ondru|onnu|ondu)\b/gi, '1'],
    [/\b(two|rendu|do|irandu|eradu|dui)\b/gi, '2'],
    [/\b(three|moodu|mudu|teen|moondru|moonu|mooru|tin)\b/gi, '3'],
    [/\b(four|nalugu|char|chaar|naangu|naalu|naalku)\b/gi, '4'],
    [/\b(five|aidu|ayidu|paanch|panch|aindhu|anju)\b/gi, '5'],
    [/\b(six|aaru|chhah|chheh|cheh|chhoy)\b/gi, '6'],
    [/\b(seven|edu|yedu|saat|ezhu|elu|sat)\b/gi, '7'],
    [/\b(eight|enimidi|aath|aat|ettu|entu)\b/gi, '8'],
    [/\b(nine|tommidi|nau|no|onbadhu|ombattu|noy)\b/gi, '9'],
  ];

  for (const [regex, digit] of asciiNumberWords) {
    s = s.replace(regex, ` ${digit} `);
  }

  // Handle "oh" when surrounded by digits (e.g. "9 oh 2" -> "9 0 2")
  s = s.replace(/(?<=\d\s*)oh(?=\s*\d)/gi, '0');

  // Protect ISO dates (e.g. 2026-11-27) from digit-sequence collapsing
  const datePlaceholders: string[] = [];
  s = s.replace(/\b(202\d)[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/g, (match) => {
    datePlaceholders.push(match);
    return `__DATE_ISO_${datePlaceholders.length - 1}__`;
  });

  // 4. Collapse spaces and hyphens inside digit sequences:
  // e.g. "864 354 3210" -> "8643543210", "86 43 54 32 10" -> "8643543210"
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(/(\d)[\s-]+(?=\d)/g, '$1');
  }

  // Restore protected ISO dates
  datePlaceholders.forEach((dateStr, idx) => {
    s = s.replace(`__DATE_ISO_${idx}__`, dateStr);
  });

  return s.trim();
}

/**
 * Natural voice onboarding parser for first-time account creation:
 * Extracts Helper Name, Unique ID, and Mobile Number from unscripted speech in any order & language.
 * (e.g. "na peru ravi na mobile number 984 343 48 na id 412 45")
 */
export function parseOnboardingSpeech(transcript: string): ParsedOnboardingResult {
  const raw = transcript.trim();
  const normalized = normalizeSpokenNumbers(raw);

  // 1. Language detection
  const { lang, bcp47 } = detectSpokenLanguage(raw);

  // 2. Extract Mobile Number (handles 8-12 digits and spaced digits)
  let mobileNumber = '';
  const labeledMobile = normalized.match(
    /(?:mobile|phone|cell|ph|fon|number|nambaru|no)\s*(?:is|number|ani|ante|hai)?\s*:?\s*(\d{7,12})\b/i
  );
  if (labeledMobile && labeledMobile[1]) {
    mobileNumber = labeledMobile[1];
  } else {
    const tenDigit = normalized.match(/\b([6-9]\d{9})\b/);
    if (tenDigit && tenDigit[1]) {
      mobileNumber = tenDigit[1];
    } else {
      const anyNumber = normalized.match(/\b\d{7,12}\b/);
      if (anyNumber && anyNumber[0]) {
        mobileNumber = anyNumber[0];
      }
    }
  }

  // 3. Extract Unique ID (handles "na id 41245", "id ASHA 502", "id ASHA-1042")
  let uniqueId = '';
  const labeledId = normalized.match(
    /(?:id|helper\s*id|unique\s*id|i\s*d|aidi|code)\s*(?:is|number|ani|ante|hai)?\s*:?\s*([A-Za-z0-9_-]+(?:\s+[A-Za-z0-9_-]+)?)/i
  );
  if (labeledId && labeledId[1]) {
    let candidate = labeledId[1].trim();
    candidate = candidate.replace(/\s+(?:na|naa|maa|mera|meri|apna|en|nanna|my|mobile|phone|number|peru|naam)$/i, '').trim();
    if (/^[A-Za-z]+\s+\d+$/i.test(candidate)) {
      candidate = candidate.replace(/\s+/, '-');
    } else {
      candidate = candidate.replace(/\s+/g, '');
    }
    if (candidate && candidate !== mobileNumber) {
      uniqueId = candidate.toUpperCase();
    }
  }

  if (!uniqueId) {
    // Look for any 3-8 digit or code token not equal to mobile
    const tokens = normalized.split(/\s+/);
    for (const t of tokens) {
      if (t !== mobileNumber && /^(?:[A-Za-z]+-)?\d{3,8}$/.test(t)) {
        uniqueId = t.toUpperCase();
        break;
      }
    }
  }

  // 4. Extract Full Name
  let stripped = raw;
  if (mobileNumber) {
    stripped = stripped.replace(new RegExp(mobileNumber, 'g'), ' ');
  }
  if (uniqueId) {
    stripped = stripped.replace(new RegExp(uniqueId, 'gi'), ' ');
  }

  let fullName = '';
  // Pattern 1: Telugu ("na peru ravi", "నా పేరు రవి")
  const teMatch = stripped.match(/(?:na|maa|naa)?\s*(?:peru|per)\s*(?:is|ani|ante)?\s*([A-Za-z\u0C00-\u0C7F]+(?:\s+[A-Za-z\u0C00-\u0C7F]+)?)/i);
  if (teMatch && teMatch[1]) {
    fullName = teMatch[1].trim();
  }

  // Pattern 2: Hindi ("mera naam sunita hai", "मेरा नाम सुनीता")
  if (!fullName) {
    const hiMatch = stripped.match(/(?:mera|apna|meri)?\s*naam\s*(?:hai|is)?\s*([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)/i);
    if (hiMatch && hiMatch[1]) {
      fullName = hiMatch[1].trim().replace(/\bhai\b/gi, '').trim();
    }
  }

  // Pattern 3: Tamil ("en peyar ravi", "என் பெயர் ரவி")
  if (!fullName) {
    const taMatch = stripped.match(/(?:en)?\s*peyar\s*(?:is)?\s*([A-Za-z\u0B80-\u0BFF]+(?:\s+[A-Za-z\u0B80-\u0BFF]+)?)/i);
    if (taMatch && taMatch[1]) {
      fullName = taMatch[1].trim();
    }
  }

  // Pattern 4: Kannada ("nanna hesaru ravi", "ನನ್ನ ಹೆಸರು ರವಿ")
  if (!fullName) {
    const knMatch = stripped.match(/(?:nanna)?\s*hesaru\s*([A-Za-z\u0C80-\u0CFF]+(?:\s+[A-Za-z\u0C80-\u0CFF]+)?)/i);
    if (knMatch && knMatch[1]) {
      fullName = knMatch[1].trim();
    }
  }

  // Pattern 5: English ("my name is ravi", "name is ravi")
  if (!fullName) {
    const enMatch = stripped.match(/(?:my\s*name\s*is|i\s*am|name\s*is|name)\s*([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
    if (enMatch && enMatch[1]) {
      fullName = enMatch[1].trim();
    }
  }

  // Strip boundary/syntax words that might have been greedily captured as 2nd word
  const stopWordsRegex = /\s+(?:na|naa|maa|mera|meri|apna|en|nanna|my|mobile|phone|cell|id|number|nambaru|hai|is|ani|ante)$/i;
  fullName = fullName.replace(stopWordsRegex, '').trim();

  // Fallback: strip syntax words and take remaining words
  if (!fullName) {
    const cleanWords = stripped
      .replace(/(?:my|name|is|na|peru|per|mera|naam|hai|id|mobile|number|phone|ph|aidi|cell)/gi, ' ')
      .replace(/[^a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    if (cleanWords.length > 0) {
      fullName = cleanWords[0];
    }
  }

  // Capitalize name if English letters
  if (fullName && /^[a-zA-Z\s]+$/.test(fullName)) {
    fullName = fullName
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  if (!fullName) {
    fullName = 'Padma';
  }

  // 5. Generate polite cultural greeting
  const cleanName = fullName.split(/\s+/)[0] || 'Padma';
  let greetingText = '';
  switch (lang) {
    case 'Hindi':
      greetingText = `नमस्ते ${cleanName} जी`;
      break;
    case 'Tamil':
      greetingText = `வணக்கம் ${cleanName} அவர்கள்`;
      break;
    case 'Kannada':
      greetingText = `ನಮಸ್ಕಾರ ${cleanName} ಅವರೇ`;
      break;
    case 'Bengali':
      greetingText = `নমস্কার ${cleanName} দিদি`;
      break;
    case 'Marathi':
      greetingText = `नमस्कार ${cleanName} ताई`;
      break;
    case 'English':
      greetingText = `Namaskaram ${cleanName} garu`;
      break;
    default: // Telugu
      greetingText = `నమస్కారం ${cleanName} గారు`;
      break;
  }

  return {
    fullName,
    uniqueId: uniqueId || 'ASHA-1042',
    mobileNumber: mobileNumber || '9876543210',
    detectedLang: lang,
    bcp47,
    greetingText,
  };
}

/**
 * Checks if the utterance is an edit/update command
 */
export function isVoiceEditIntent(text: string): boolean {
  const lower = text.toLowerCase();

  // Explicit edit words across English and Indic languages
  if (
    /\b(update|change|edit|modify|correct|fix|set|marchu|marchandi|badlo|badal|maatru|poriborton|tiddhu|cheyyi|kar do|karo)\b/i.test(lower) ||
    lower.includes('age marchu') ||
    lower.includes('age cheyyi') ||
    lower.includes('change to') ||
    lower.includes('lo unna') ||
    lower.includes('perutho unna') ||
    lower.includes('అప్డేట్') ||
    lower.includes('మార్చు') ||
    lower.includes('మార్చండి')
  ) {
    return true;
  }

  // Implicit edit: mentions a 10-digit number AND column name like "age 29" or "symptoms"
  const hasMobile = /\b[6-9]\d{9}\b/.test(text) || /\b\d{10}\b/.test(text);
  const hasColumn =
    /\b(age|symptoms|action|priority|vayasu|umar)\b/i.test(lower) ||
    lower.includes('మొబైల్') ||
    lower.includes('పేరు') ||
    lower.includes('వయసు') ||
    lower.includes('లక్షణాలు');

  return hasMobile && hasColumn;
}

/**
 * Extracts a 10-digit Indian mobile number (or standard labeled number) after digit normalization
 */
export function extractMobileNumber(text: string): string {
  const normalized = normalizeSpokenNumbers(text);
  const cleanDigits = normalized.replace(/[^0-9]/g, ' ');
  const matches = cleanDigits.match(/\b([6-9]\d{9})\b/);
  if (matches && matches[1]) {
    return matches[1];
  }
  const fallback = cleanDigits.match(/\b(\d{7,12})\b/);
  if (fallback && fallback[1]) {
    return fallback[1];
  }
  return '—';
}

/**
 * Extracts age after digit normalization
 */
export function extractAge(text: string): string {
  const normalized = normalizeSpokenNumbers(text);
  const match =
    normalized.match(/(?:age|vayasu|vayas|vaya|umar|boyosh|aayu|vayassu)\s*(?:is|to|lo|change to)?\s*(\d+)/i) ||
    normalized.match(/(\d+)\s*(?:years?|yellu|saal|varsh|bochor)/i);
  return match && match[1] ? match[1] : '—';
}

/**
 * Helper to check if a token is a known command/clinical/number word that cannot be a person's name
 */
function isBlacklistedNameToken(word: string): boolean {
  const lower = word.toLowerCase().trim();
  const blacklist = new Set([
    'hello', 'hi', 'hey', 'namaste', 'namaskaram', 'vanakkam', 'pranam',
    'fever', 'headache', 'pain', 'cough', 'cold', 'normal', 'healthy',
    'bp', 'sugar', 'edema', 'vaapu', 'jwaram', 'bukhar', 'theek', 'bagundi',
    'gave', 'referred', 'patient', 'beneficiary', 'record', 'records', 'update',
    'mobile', 'phone', 'cell', 'number', 'ph', 'nambaru', 'namber', 'age', 'years', 'yrs', 'hospital',
    'vayasu', 'vayas', 'vayassu', 'umar', 'boyosh', 'vaya', 'aayu',
    'phc', 'tablets', 'the', 'is', 'to', 'for', 'and', 'with', 'in', 'at', 'on',
    'garu', 'ji', 'didi', 'tai', 'avargal', 'avare', 'details', 'entry', 'row',
    'checkup', 'action', 'priority', 'routine', 'high', 'critical', 'danger',
    'name', 'peru', 'naam', 'hesaru', 'peyar', 'peiru', 'naav', 'ani', 'ante', 'hai',
    'female', 'male', 'woman', 'man', 'girl', 'boy', 'pregnant', 'garbhini', 'garbhvati',
    // Telugu stop words
    'మొబైల్', 'నెంబర్', 'నంబర్', 'నంబరు', 'ఫోన్', 'పేరు', 'వయసు', 'వయస్సు',
    'లక్షణాలు', 'లక్షణం', 'జ్వరం', 'రికార్డ్', 'రికార్డు', 'అప్డేట్', 'మార్చు',
    'మార్చండి', 'చెయ్యి', 'చేయి', 'గారు', 'లో', 'ఉన్న', 'అనే', 'యొక్క', 'మనిషి',
    'అమ్మాయి', 'నేమ్', 'నేం', 'ఏజ్', 'ఏజీ', 'ఎజ్', 'సింప్టమ్స్', 'సింప్టం',
    // Hindi stop words
    'मोबाइल', 'नंबर', 'फोन', 'नाम', 'उम्र', 'लक्षण', 'बुखार', 'रिकॉर्ड', 'अपडेट', 'बदलो', 'करो', 'जी',
    'नेम', 'एज', 'सिम्पटम्स', 'सिम्टम्स'
  ]);
  return blacklist.has(lower) || /^\d+$/.test(lower);
}

export const COMMON_INDIC_NAMES: Record<string, string> = {
  // Telugu
  'రవి': 'Ravi',
  'అఫ్జల్': 'Afzal',
  'కవిత': 'Kavitha',
  'అనిత': 'Anitha',
  'లక్ష్మి': 'Lakshmi',
  'సునీత': 'Sunitha',
  'సునిత': 'Sunitha',
  'రాజేష్': 'Rajesh',
  'రాజేష్వరి': 'Rajeshwari',
  'రాజేశ్వరి': 'Rajeshwari',
  'సురేష్': 'Suresh',
  'రమేష్': 'Ramesh',
  'కుమార్': 'Kumar',
  'పద్మ': 'Padma',
  'గీత': 'Geetha',
  'ప్రియ': 'Priya',
  'వెంకట్': 'Venkat',
  'వెంకటేష్': 'Venkatesh',
  'రాజు': 'Raju',
  'మహేష్': 'Mahesh',
  'నాగ': 'Naga',
  'సాయి': 'Sai',
  'కిరణ్': 'Kiran',
  'స్వాతి': 'Swathi',
  'భారతి': 'Bharathi',
  'జ్యోతి': 'Jyothi',
  'మంగ': 'Manga',
  'సరిత': 'Saritha',
  'రాధ': 'Radha',
  'భాను': 'Bhanu',
  'ఆరవ్': 'Aarav',
  // Hindi / Devanagari
  'रवि': 'Ravi',
  'अफजल': 'Afzal',
  'अफ़ज़ल': 'Afzal',
  'कविता': 'Kavitha',
  'अनिता': 'Anitha',
  'अनीता': 'Anitha',
  'लक्ष्मी': 'Lakshmi',
  'सुनीता': 'Sunita',
  'सुनिता': 'Sunita',
  'राजेश': 'Rajesh',
  'राजेश्वरी': 'Rajeshwari',
  'सुरेश': 'Suresh',
  'रमेश': 'Ramesh',
  'कुमार': 'Kumar',
  'पद्मा': 'Padma',
  'आरव': 'Aarav',
};

const TELUGU_CONSONANTS: Record<string, string> = {
  '\u0C15': 'k', '\u0C16': 'kh', '\u0C17': 'g', '\u0C18': 'gh', '\u0C19': 'ng',
  '\u0C1A': 'ch', '\u0C1B': 'chh', '\u0C1C': 'j', '\u0C1D': 'jh', '\u0C1E': 'ny',
  '\u0C1F': 't', '\u0C20': 'th', '\u0C21': 'd', '\u0C22': 'dh', '\u0C23': 'n',
  '\u0C24': 't', '\u0C25': 'th', '\u0C26': 'd', '\u0C27': 'dh', '\u0C28': 'n',
  '\u0C2A': 'p', '\u0C2B': 'ph', '\u0C2C': 'b', '\u0C2D': 'bh', '\u0C2E': 'm',
  '\u0C2F': 'y', '\u0C30': 'r', '\u0C31': 'r', '\u0C32': 'l', '\u0C33': 'l',
  '\u0C35': 'v', '\u0C36': 'sh', '\u0C37': 'sh', '\u0C38': 's', '\u0C39': 'h',
};

const TELUGU_VOWELS: Record<string, string> = {
  '\u0C05': 'a', '\u0C06': 'aa', '\u0C07': 'i', '\u0C08': 'ee', '\u0C09': 'u',
  '\u0C0A': 'oo', '\u0C0B': 'ru', '\u0C0E': 'e', '\u0C0F': 'e', '\u0C10': 'ai',
  '\u0C12': 'o', '\u0C13': 'o', '\u0C14': 'au',
};

const TELUGU_MATRAS: Record<string, string> = {
  '\u0C3E': 'a', '\u0C3F': 'i', '\u0C40': 'ee', '\u0C41': 'u', '\u0C42': 'oo',
  '\u0C43': 'ru', '\u0C46': 'e', '\u0C47': 'e', '\u0C48': 'ai', '\u0C4A': 'o',
  '\u0C4B': 'o', '\u0C4C': 'au',
};

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  '\u0915': 'k', '\u0916': 'kh', '\u0917': 'g', '\u0918': 'gh', '\u0919': 'ng',
  '\u091A': 'ch', '\u091B': 'chh', '\u091C': 'j', '\u091D': 'jh', '\u091E': 'ny',
  '\u091F': 't', '\u0920': 'th', '\u0921': 'd', '\u0922': 'dh', '\u0923': 'n',
  '\u0924': 't', '\u0925': 'th', '\u0926': 'd', '\u0927': 'dh', '\u0928': 'n',
  '\u092A': 'p', '\u092B': 'ph', '\u092C': 'b', '\u092D': 'bh', '\u092E': 'm',
  '\u092F': 'y', '\u0930': 'r', '\u0932': 'l', '\u0933': 'l', '\u0935': 'v',
  '\u0936': 'sh', '\u0937': 'sh', '\u0938': 's', '\u0939': 'h',
};

const DEVANAGARI_VOWELS: Record<string, string> = {
  '\u0905': 'a', '\u0906': 'aa', '\u0907': 'i', '\u0908': 'ee', '\u0909': 'u',
  '\u090A': 'oo', '\u090B': 'ri', '\u090F': 'e', '\u0910': 'ai', '\u0913': 'o',
  '\u0914': 'au',
};

const DEVANAGARI_MATRAS: Record<string, string> = {
  '\u093E': 'a', '\u093F': 'i', '\u0940': 'ee', '\u0941': 'u', '\u0942': 'oo',
  '\u0943': 'ri', '\u0947': 'e', '\u0948': 'ai', '\u094B': 'o', '\u094C': 'au',
};

/**
 * Transliterates Indic script names (Telugu, Hindi) into clean English Title Case
 * with dictionary lookup and syllable-level fallback.
 */
export function transliterateIndicToEnglish(text: string): string {
  if (!text) return '';
  return text
    .split(/\s+/)
    .map((word) => {
      const trimmed = word.trim();
      if (!trimmed) return '';
      if (COMMON_INDIC_NAMES[trimmed]) return COMMON_INDIC_NAMES[trimmed];
      if (/^[a-zA-Z]+$/.test(trimmed)) {
        return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
      }

      let out = '';
      const chars = Array.from(trimmed);
      let i = 0;
      while (i < chars.length) {
        const ch = chars[i];
        const isTeluguConsonant = ch in TELUGU_CONSONANTS;
        const isDevanagariConsonant = ch in DEVANAGARI_CONSONANTS;

        if (isTeluguConsonant || isDevanagariConsonant) {
          const rom = isTeluguConsonant ? TELUGU_CONSONANTS[ch] : DEVANAGARI_CONSONANTS[ch];
          const next = chars[i + 1];
          const isTeluguVirama = next === '\u0C4D';
          const isDevanagariVirama = next === '\u094D';
          const isTeluguMatra = next in TELUGU_MATRAS;
          const isDevanagariMatra = next in DEVANAGARI_MATRAS;

          if (isTeluguVirama || isDevanagariVirama) {
            out += rom;
            i += 2;
          } else if (isTeluguMatra || isDevanagariMatra) {
            const matraRom = isTeluguMatra ? TELUGU_MATRAS[next] : DEVANAGARI_MATRAS[next];
            out += rom + matraRom;
            i += 2;
          } else {
            const isLast = i === chars.length - 1;
            if (isLast && (rom === 'r' || rom === 'sh' || rom === 'n' || rom === 'l' || rom === 's' || rom === 'm' || rom === 'j')) {
              out += rom;
            } else {
              out += rom + 'a';
            }
            i += 1;
          }
        } else if (ch in TELUGU_VOWELS) {
          out += TELUGU_VOWELS[ch];
          i += 1;
        } else if (ch in DEVANAGARI_VOWELS) {
          out += DEVANAGARI_VOWELS[ch];
          i += 1;
        } else if (ch === '\u0C02' || ch === '\u0902') {
          out += 'm';
          i += 1;
        } else {
          i += 1;
        }
      }

      if (!out) return trimmed;
      return out.charAt(0).toUpperCase() + out.slice(1).toLowerCase();
    })
    .join(' ')
    .trim();
}

/**
 * Formats a name string into Title-Case for Latin letters, or converts Indic script to clean English Title Case
 */
function formatTitleCaseName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Beneficiary';
  if (/^[a-zA-Z\s]+$/.test(trimmed)) {
    return trimmed
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return transliterateIndicToEnglish(trimmed);
}

/**
 * Order-Independent Patient Name Extraction (extractPatientName)
 * Extracts the patient's name regardless of where it appears in the sentence (beginning, middle, or end).
 * 1. Explicit Name Markers (Any Language):
 *    Prefix: name is <Name>, name <Name>, patient <Name>, peru <Name>, naam <Name>, పేరు <Name>, नाम <Name>
 *    Suffix: <Name> peru, <Name> ane peru, <Name> naam, <Name> పేరు, <Name> नाम
 * 2. Residual Word Token Extraction:
 *    Strips out 10-digit mobile, age tokens, gender words, symptoms, and command filler.
 *    Treats remaining alphabetic tokens as patientName (Title-Cased).
 * Never defaults to "Beneficiary" when a valid name word exists in the utterance.
 */
export function extractPatientName(transcript: string): string {
  const raw = transcript.trim();
  if (!raw) return 'Beneficiary';

  // 1. EXPLICIT NAME MARKERS
  // A. Prefix Markers: "name is Lakshmi", "name Lakshmi", "patient Lakshmi", "peru Lakshmi", "naam Lakshmi", "పేరు లక్ష్మి", "పేరు రవి", "नाम लक्ष्मी", "నేమ్ రవి"
  const prefixMarkerRegex =
    /(?:patient\s*name|patient|name\s*(?:is|ani|ante)?|peru|ane\s*peru|naam\s*(?:hai)?|hesaru|peyar|peiru|naav|పేరు|నేమ్|నేం|नाम|नेम|பெயர்|ಹೆಸರು)\s*:?\s*([A-Za-z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}(?:\s+[A-Za-z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,})?)/i;

  const prefixMatch = raw.match(prefixMarkerRegex);
  if (prefixMatch && prefixMatch[1]) {
    const candidateWords = prefixMatch[1]
      .trim()
      .split(/\s+/)
      .filter((w) => !isBlacklistedNameToken(w));
    if (candidateWords.length > 0) {
      return formatTitleCaseName(candidateWords.slice(0, 2).join(' '));
    }
  }

  // B. Suffix Markers: "Lakshmi peru", "రవి పేరు", "Lakshmi naam", "Lakshmi ane peru", "లక్ష్మి పేరు", "लक्ष्मी नाम"
  const suffixMarkerRegex =
    /([A-Za-z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}(?:\s+[A-Za-z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,})?)\s+(?:peru|ane\s*peru|perutho|naam|hesaru|peyar|peiru|naav|పేరు|नाम)/i;

  const suffixMatch = raw.match(suffixMarkerRegex);
  if (suffixMatch && suffixMatch[1]) {
    const candidateWords = suffixMatch[1]
      .trim()
      .split(/\s+/)
      .filter((w) => !isBlacklistedNameToken(w));
    if (candidateWords.length > 0) {
      return formatTitleCaseName(candidateWords.slice(0, 2).join(' '));
    }
  }

  // 2. RESIDUAL WORD TOKEN EXTRACTION (Order-Independent)
  // First normalize any spoken digit words into numbers
  let s = normalizeSpokenNumbers(raw);

  // A. Strip 10-digit mobile number and any 7-12 digit sequence
  s = s.replace(/\b[6-9]\d{9}\b/g, ' ');
  s = s.replace(/\b\d{7,12}\b/g, ' ');

  // B. Strip age expressions: "age 26", "26 years", "26 yrs", "vayasu 26", "umar 26"
  s = s.replace(/\b(?:age|vayasu|vayas|umar|boyosh|aayu|vayassu)\s*(?:is|to|lo|change\s*to)?\s*\d+\b/gi, ' ');
  s = s.replace(/\b\d+\s*(?:years?|yellu|saal|varsh|bochor|yrs?|y\b)/gi, ' ');
  s = s.replace(/\b(?:age|vayasu|vayas|umar|boyosh|years?|yellu|saal|varsh|yrs?)\b/gi, ' ');

  // C. Strip any remaining digits
  s = s.replace(/\b\d+\b/g, ' ');

  // D. Explicitly strip Telugu regional field labels & stop words (without relying on ASCII \b)
  const teluguStopWords = [
    'మొబైల్', 'నెంబర్', 'నంబర్', 'నంబరు', 'ఫోన్', 'పేరు', 'వయసు', 'వయస్సు',
    'లక్షణాలు', 'లక్షణం', 'జ్వరం', 'రికార్డ్', 'రికార్డు', 'అప్డేట్', 'మార్చు',
    'మార్చండి', 'చెయ్యి', 'చేయి', 'గారు', 'లో', 'ఉన్న', 'అనే', 'యొక్క', 'మనిషి',
    'అమ్మాయి', 'నేమ్', 'నేం', 'ఏజ్', 'ఏజీ', 'ఎజ్', 'సింప్టమ్స్', 'సింప్టం'
  ];
  for (const word of teluguStopWords) {
    s = s.split(word).join(' ');
  }

  // E. Explicitly strip Hindi regional field labels & stop words
  const hindiStopWords = [
    'मोबाइल', 'नंबर', 'फोन', 'नाम', 'उम्र', 'लक्षण', 'बुखार', 'रिकॉर्ड',
    'अपडेट', 'बदलो', 'करो', 'जी', 'नेम', 'एज', 'सिम्पटम्स', 'सिम्टम्स'
  ];
  for (const word of hindiStopWords) {
    s = s.split(word).join(' ');
  }

  // F. Strip gender words: female, male, woman, pregnant, etc.
  s = s.replace(/\b(?:female|male|woman|man|girl|boy|pregnant|garbhini|garbhvati|mahila|ammayi|stree|purushudu|purush|nelala|nelalu|tingalu|mahine|months|month)\b/gi, ' ');

  // G. Strip symptom keywords: fever, cough, bp, edema, normal, etc.
  s = s.replace(/\b(?:fever|cough|cold|headache|pain|edema|vaapu|kaallu|kallu|swelling|bp|sugar|hypertension|diabetes|blood\s*pressure|normal|healthy|theek|bagundi|checkup|vomiting|diarrhea|thalanoppi|sar\s*dard|jwaram|bukhar|chakkarlu|chakkar|dizziness|rash|pedal\s*edema|anc)\b/gi, ' ');

  // H. Strip medicine/referral/action keywords
  s = s.replace(/\b(?:refer|referred|referral|hospital|phc|tablets?|medicine|ifa|paracetamol|dawa|mandulu|aspataal|aashupathri)\b/gi, ' ');

  // I. Strip command filler & syntax tokens
  s = s.replace(/\b(?:update|change|edit|modify|correct|fix|set|add|save|insert|record|records|register|data|list|row|entries|details|number|mobile|phone|cell|ph|fon|nambaru|symptom|symptoms|patient|beneficiary|priority|routine|high|critical|medium|low|risk|garu|ji|didi|tai|avargal|avare|is|to|in|for|and|with|lo|unna|cheyyi|chey|karo|kar\s*do|kaattu|badlo|marchu|marchandi|maatru|ani|ante|hai|peru|naam|hesaru|peyar|naav|ee|naa|na|my|house|inti|veedu|ghar|mane|bari|makaan)\b/gi, ' ');

  // J. Filter remaining clean tokens
  const cleanTokens = s
    .replace(/[^a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !isBlacklistedNameToken(w));

  if (cleanTokens.length > 0) {
    // Treat remaining alphabetic person name tokens (e.g. "Lakshmi", "Ramesh Kumar") as patientName
    const nameCandidate = cleanTokens.slice(0, 2).join(' ');
    return formatTitleCaseName(nameCandidate);
  }

  return 'Beneficiary';
}

/**
 * Parses flexible compound voice edits (e.g. "mobile 8643543210 name Lakshmi age 26 fever")
 */
function parseCompoundEdit(transcript: string): ParsedVoiceResult {
  const mobile = extractMobileNumber(transcript);
  const age = extractAge(transcript);
  const targetName = extractPatientName(transcript);

  // Extract symptoms if mentioned in edit
  let symptoms = '';
  if (/\b(symptom|symptoms|fever|headache|vaapu|pain|cough|jwaram|bukhar|normal|healthy|theek|bagundi|bp|sugar)\b/i.test(transcript)) {
    symptoms = standardizeSymptoms(transcript);
  }

  // Extract action if mentioned in edit
  let action = '';
  if (/\b(action|refer|phc|hospital|tablets|ifa|paracetamol)\b/i.test(transcript)) {
    action = standardizeAction(transcript);
  }

  const priority = assessRiskPriority(transcript, symptoms);

  return {
    mode: 'EDIT_VISIT',
    targetName,
    targetMobile: mobile !== '—' ? mobile : undefined,
    summary: age !== '—' ? `age to ${age}` : symptoms ? 'symptoms' : 'details',
    record: {
      patientName: targetName,
      mobileNumber: mobile,
      age,
      symptoms,
      action,
      priority,
    },
  };
}

/**
 * Parses new patient entry
 */
function parseAddVisit(transcript: string): ParsedVoiceResult {
  const mobile = extractMobileNumber(transcript);
  const age = extractAge(transcript);
  const patientName = extractPatientName(transcript);
  const symptoms = standardizeSymptoms(transcript);
  const action = standardizeAction(transcript);
  const priority = assessRiskPriority(transcript, symptoms);

  return {
    mode: 'ADD_VISIT',
    summary: `Added ${patientName} • Priority: ${priority}`,
    record: {
      patientName,
      mobileNumber: mobile,
      age,
      symptoms,
      action,
      priority,
    },
  };
}

/**
 * Standardizes Indic symptoms to standardized clinical English
 */
export function standardizeSymptoms(text: string): string {
  const lower = text.toLowerCase();
  const symptomsList: string[] = [];

  // Preeclampsia / Maternal danger signs
  if (
    lower.includes('kaallu vaapu') ||
    lower.includes('vaapu') ||
    lower.includes('sujan') ||
    lower.includes('veekkam') ||
    lower.includes('swelling') ||
    lower.includes('edema')
  ) {
    symptomsList.push('Pedal edema (severe foot swelling)');
  }

  if (
    lower.includes('thalanoppi') ||
    lower.includes('sar dard') ||
    lower.includes('thalai vali') ||
    lower.includes('headache')
  ) {
    symptomsList.push('Severe persistent headache');
  }

  if (
    lower.includes('garbhini') ||
    lower.includes('garbhvati') ||
    lower.includes('pregnant') ||
    lower.includes('nelala') ||
    lower.includes('mahine')
  ) {
    const monthsMatch = lower.match(/(\d+)\s*(?:months?|nelala|mahine)/);
    if (monthsMatch && monthsMatch[1]) {
      symptomsList.push(`${monthsMatch[1]} months pregnancy (ANC)`);
    } else {
      symptomsList.push('Antenatal care (ANC)');
    }
  }

  // Fever & General
  if (
    lower.includes('jwaram') ||
    lower.includes('bukhar') ||
    lower.includes('kaichal') ||
    lower.includes('jwara') ||
    lower.includes('fever') ||
    lower.includes('taap')
  ) {
    symptomsList.push('Fever & body ache');
  }

  // NCD / Hypertension / Diabetes
  if (
    lower.includes('sugar') ||
    lower.includes('diabetes') ||
    lower.includes('bp') ||
    lower.includes('blood pressure') ||
    lower.includes('chakkarlu') ||
    lower.includes('chakkar') ||
    lower.includes('dizziness')
  ) {
    symptomsList.push('Elevated Blood Pressure & Sugar checkup');
  }

  // Normal / Healthy / Routine
  if (
    lower.includes('normal') ||
    lower.includes('healthy') ||
    lower.includes('bagundi') ||
    lower.includes('theek') ||
    lower.includes('sab theek')
  ) {
    symptomsList.push('Normal / Healthy checkup');
  }

  if (symptomsList.length > 0) {
    return symptomsList.join(' • ');
  }

  return 'Routine community health checkup';
}

/**
 * Standardizes Action & Referral taken
 */
export function standardizeAction(text: string): string {
  const lower = text.toLowerCase();

  if (
    lower.includes('refer') ||
    lower.includes('hospital') ||
    lower.includes('phc') ||
    lower.includes('aashupathri') ||
    lower.includes('aspataal') ||
    lower.includes('chupu')
  ) {
    return 'Referred to Primary Health Centre (PHC) immediately for medical evaluation';
  }

  if (
    lower.includes('ifa') ||
    lower.includes('iron') ||
    lower.includes('mandulu') ||
    lower.includes('dawa') ||
    lower.includes('tablets')
  ) {
    return 'Administered IFA tablets & conducted nutrition counseling';
  }

  if (
    lower.includes('paracetamol') ||
    lower.includes('fever tablet') ||
    lower.includes('pcm')
  ) {
    return 'Paracetamol 500mg provided, advised hydration & rest';
  }

  return 'Provided health guidance & scheduled follow-up';
}

/**
 * Evaluates whether visit is HIGH RISK or ROUTINE
 */
export function assessRiskPriority(text: string, symptoms: string): 'HIGH RISK' | 'ROUTINE' {
  const lower = (text + ' ' + symptoms).toLowerCase();

  if (
    lower.includes('edema') ||
    lower.includes('vaapu') ||
    lower.includes('sujan') ||
    lower.includes('swelling') ||
    lower.includes('severe headache') ||
    lower.includes('thalanoppi') ||
    lower.includes('bleeding') ||
    lower.includes('raktham') ||
    lower.includes('khoon') ||
    lower.includes('high risk') ||
    lower.includes('high blood pressure') ||
    lower.includes('high bp') ||
    lower.includes('elevated bp') ||
    lower.includes('bp perigindi') ||
    lower.includes('severe chills') ||
    lower.includes('hypertension') ||
    lower.includes('preeclampsia') ||
    lower.includes('convulsions') ||
    lower.includes('fits') ||
    lower.includes('103')
  ) {
    return 'HIGH RISK';
  }

  return 'ROUTINE';
}

/**
 * Normalizes spoken date expressions (relative or explicit) into standard YYYY-MM-DD
 */
export function normalizeSpokenDate(
  text: string,
  referenceDate: string = '2026-11-28'
): { date: string; raw: string } | null {
  const lower = text.toLowerCase();

  const [refY, refM, refD] = referenceDate.split('-').map(Number);
  const refDateObj = new Date(refY, (refM || 11) - 1, refD || 28);

  const formatDate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // 1. Relative Dates (English & Indic languages)
  // Day before yesterday / 2 days ago
  if (
    lower.includes('day before yesterday') ||
    lower.includes('monna') ||
    lower.includes('parson') ||
    lower.includes('munnallu')
  ) {
    const d = new Date(refDateObj);
    d.setDate(d.getDate() - 2);
    return { date: formatDate(d), raw: 'day before yesterday' };
  }

  // Yesterday (English, Telugu, Hindi, Tamil, Kannada, Marathi)
  if (
    /\b(yesterday|ninna|kal|netru|gatkal|kalcha)\b/i.test(lower)
  ) {
    const d = new Date(refDateObj);
    d.setDate(d.getDate() - 1);
    return { date: formatDate(d), raw: 'yesterday' };
  }

  // Today (English, Telugu, Hindi, Tamil, Kannada, Bengali)
  if (
    /\b(today|eroju|ee roju|aaj|indru|ivattu|aajke|aajcha)\b/i.test(lower)
  ) {
    return { date: referenceDate, raw: 'today' };
  }

  // 2. Explicit ISO Date (YYYY-MM-DD or YYYY/MM/DD)
  const isoMatch = text.match(/\b(202\d)[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = String(Number(isoMatch[2])).padStart(2, '0');
    const d = String(Number(isoMatch[3])).padStart(2, '0');
    return { date: `${y}-${m}-${d}`, raw: isoMatch[0] };
  }

  // 3. Explicit DD-MM-YYYY or DD-MM Date (e.g. 27-11-2026, 27/11/2026, 27-11)
  const dmyMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])(?:[-/](202\d))?\b/);
  if (dmyMatch) {
    const d = String(Number(dmyMatch[1])).padStart(2, '0');
    const m = String(Number(dmyMatch[2])).padStart(2, '0');
    const y = dmyMatch[3] ? dmyMatch[3] : String(refY);
    return { date: `${y}-${m}-${d}`, raw: dmyMatch[0] };
  }

  // 4. Calendar Month Words + Day Numbers (e.g. "November 27", "27th November", "Nov 25")
  const monthsMap: Record<string, number> = {
    january: 1, jan: 1,
    february: 2, feb: 2,
    march: 3, mar: 3,
    april: 4, apr: 4,
    may: 5,
    june: 6, jun: 6,
    july: 7, jul: 7,
    august: 8, aug: 8,
    september: 9, sep: 9, sept: 9,
    october: 10, oct: 10,
    november: 11, nov: 11,
    december: 12, dec: 12,
  };

  const monthRegex = '(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)';

  // Pattern A: Month + Day ("November 27", "Nov 27th", "November 28")
  const mDayMatch = lower.match(new RegExp(`\\b${monthRegex}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i'));
  if (mDayMatch) {
    const monthNum = monthsMap[mDayMatch[1].toLowerCase()];
    const dayNum = Number(mDayMatch[2]);
    if (monthNum && dayNum >= 1 && dayNum <= 31) {
      const mStr = String(monthNum).padStart(2, '0');
      const dStr = String(dayNum).padStart(2, '0');
      return { date: `${refY}-${mStr}-${dStr}`, raw: mDayMatch[0] };
    }
  }

  // Pattern B: Day + Month ("27th November", "27 November", "25 Nov")
  const dayMMatch = lower.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${monthRegex}\\b`, 'i'));
  if (dayMMatch) {
    const dayNum = Number(dayMMatch[1]);
    const monthNum = monthsMap[dayMMatch[2].toLowerCase()];
    if (monthNum && dayNum >= 1 && dayNum <= 31) {
      const mStr = String(monthNum).padStart(2, '0');
      const dStr = String(dayNum).padStart(2, '0');
      return { date: `${refY}-${mStr}-${dStr}`, raw: dayMMatch[0] };
    }
  }

  // Pattern C: Transliterated numbers (e.g. "twenty seven", "iravai edu")
  const wordNumbers: Record<string, number> = {
    'twenty five': 25, 'twenty fifth': 25,
    'twenty six': 26, 'twenty sixth': 26,
    'twenty seven': 27, 'twenty seventh': 27,
    'twenty eight': 28, 'twenty eighth': 28,
    'twenty nine': 29, 'twenty ninth': 29,
    'iravai ayidu': 25, 'iravai aidu': 25,
    'iravai edu': 27, 'iravai yedu': 27,
    'iravai enimidi': 28,
    'sattavis': 27, 'atthavis': 28,
  };

  for (const [phrase, numVal] of Object.entries(wordNumbers)) {
    if (lower.includes(phrase)) {
      const mMatch = lower.match(new RegExp(`\\b${monthRegex}\\b`, 'i'));
      const monthNum = mMatch ? monthsMap[mMatch[1].toLowerCase()] : 11;
      const mStr = String(monthNum).padStart(2, '0');
      const dStr = String(numVal).padStart(2, '0');
      return { date: `${refY}-${mStr}-${dStr}`, raw: phrase };
    }
  }

  return null;
}

/**
 * Detects if the utterance is an EXPORT_EXCEL intent
 */
export function isExcelExportIntent(text: string): boolean {
  const lower = text.toLowerCase();
  const hasExcel = /\b(excel|sheet|spreadsheet)\b/i.test(lower);
  const hasAction = /\b(export|download|nikalo|save|cheyyi|chey|karo|kaattu|kaatu|panna|lelo)\b/i.test(lower);
  return (
    (hasExcel && hasAction) ||
    lower.includes('export excel') ||
    lower.includes('download excel') ||
    lower.includes('excel download') ||
    lower.includes('excel export') ||
    lower.includes('excel sheet download') ||
    lower.includes('excel download cheyyi') ||
    lower.includes('excel nikalo')
  );
}

/**
 * Detects if the utterance is a DATE QUERY intent
 */
export function isDateQueryIntent(text: string, referenceDate: string = '2026-11-28'): boolean {
  const lower = text.toLowerCase();
  const dateMatch = normalizeSpokenDate(text, referenceDate);
  if (!dateMatch) return false;

  // Explicit query keywords
  if (
    /\b(record|records|data|list|entries|register|chupinchu|choopinchu|dikhao|kholo|kaattu|thorisi|dekhao|dakhva|show|view|open|display)\b/i.test(lower) ||
    lower.includes('records chupinchu') ||
    lower.includes('records dikhao') ||
    lower.includes('records kaattu')
  ) {
    return true;
  }

  // Short utterance specifying only date or date + query
  const tokens = lower.trim().split(/\s+/);
  if (tokens.length <= 4 && !isVoiceEditIntent(text)) {
    return true;
  }

  return false;
}

/**
 * Detects if the utterance is OPEN_RECORDS intent (Hands-free tab switch)
 */
export function isOpenRecordsIntent(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(open records|show records|go to records|view records|display records|see records|check records)\b/i.test(lower) ||
    lower.includes('records open') ||
    lower.includes('records chupinchu') ||
    lower.includes('records choopinchu') ||
    lower.includes('records dikhao') ||
    lower.includes('records kholo') ||
    lower.includes('records par jao') ||
    lower.includes('records kaattu') ||
    lower.includes('records kaatu') ||
    lower.includes('records thira') ||
    lower.includes('records ponga') ||
    lower.includes('records thorisi') ||
    lower.includes('records dekhao') ||
    lower.includes('records dakhva') ||
    lower === 'records'
  );
}

/**
 * Detects if the utterance is OPEN_VOICE intent (Hands-free return to voice)
 */
export function isOpenVoiceIntent(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(open voice|back to voice|go to voice|show voice|voice studio|voice screen|switch to voice)\b/i.test(lower) ||
    lower.includes('voice open') ||
    lower.includes('voice chupinchu') ||
    lower.includes('voice choopinchu') ||
    lower.includes('voice dikhao') ||
    lower.includes('voice kholo') ||
    lower.includes('voice par jao') ||
    lower.includes('voice kaattu') ||
    lower.includes('voice ponga') ||
    lower.includes('voice thorisi') ||
    lower === 'voice'
  );
}

/**
 * Detects conversational greetings and small talk (e.g. "hello", "hi", "namaste", "ela unnav")
 */
export function isGreetingIntent(text: string): boolean {
  const lower = text.toLowerCase().trim().replace(/[.,!?;:]/g, '');
  const greetingTriggers = [
    'hello', 'hi', 'hey', 'namaskaram', 'namaskaramu', 'namaste', 'namaskar',
    'vanakkam', 'namaskara', 'nomoshkar', 'pranam',
    'ela unnav', 'ela unnaru', 'bagunnava', 'bagunnara', 'em chestunnav',
    'kaise ho', 'kaisi ho', 'kya haal hai', 'sab theek',
    'are you there', 'can you hear me', 'are you listening',
    'good morning', 'good afternoon', 'good evening',
    'eppadi irukkeenga', 'hegiddeera'
  ];
  return greetingTriggers.some((g) => {
    const rx = new RegExp(`\\b${g}\\b`, 'i');
    return rx.test(lower);
  });
}

export interface KeyValueSegmentResult {
  patientName?: string;
  mobileNumber?: string;
  age?: string;
  symptoms?: string;
  action?: string;
  priority?: 'HIGH RISK' | 'ROUTINE';
  spokenColumns: Array<'name' | 'mobile' | 'age' | 'symptoms' | 'action' | 'priority'>;
}

/**
 * Key-Value (<Column> <Value>) Voice Parser:
 * Deterministically splits speech into <column> <value> pairs across English, Telugu, and Hindi
 * in any spoken order.
 */
export function parseKeyValueVoiceInput(transcript: string): KeyValueSegmentResult {
  const normalized = normalizeSpokenNumbers(transcript.trim());

  // Define column definitions with patterns ordered by phrase length descending
  const columnDefs: Array<{
    col: 'name' | 'mobile' | 'age' | 'symptoms' | 'action' | 'priority';
    patterns: RegExp[];
  }> = [
    {
      col: 'name',
      patterns: [
        /\bpatient\s*name\s*(?:is)?\b/gi,
        /\bpatient\s*peru\b/gi,
        /\brogi\s*peru\b/gi,
        /\bmariz\s*ka\s*naam\b/gi,
        /\bpatient\b/gi,
        /\bname\s*(?:is)?\b/gi,
        /\bperu\s*(?:is)?\b/gi,
        /\bnaam\s*(?:hai)?\b/gi,
        /\bnaav\s*(?:aahe)?\b/gi,
        /\bpeyar\b/gi,
        /\bhesaru\b/gi,
        /పేషెంట్\s*నేమ్/g,
        /పేషెంట్\s*పేరు/g,
        /పేరు/g,
        /నేమ్/g,
        /నేం/g,
        /पेशेंट\s*नेम/g,
        /पेशेंट\s*नाम/g,
        /नेम/g,
        /नाम/g,
      ],
    },
    {
      col: 'mobile',
      patterns: [
        /\bmobile\s*number\s*(?:is)?\b/gi,
        /\bphone\s*number\s*(?:is)?\b/gi,
        /\bcontact\s*number\b/gi,
        /\bmobile\s*no\b/gi,
        /\bphone\s*no\b/gi,
        /\bcell\s*number\b/gi,
        /\bmobile\b/gi,
        /\bphone\b/gi,
        /\bcell\b/gi,
        /\bcontact\b/gi,
        /\bnumber\s*(?:is)?\b/gi,
        /మొబైల్\s*నెంబర్/g,
        /మొబైల్\s*నంబర్/g,
        /మొబైల్/g,
        /ఫోన్\s*నెంబర్/g,
        /ఫోన్/g,
        /నెంబర్/g,
        /నెంబరు/g,
        /నంబర్/g,
        /నంబరు/g,
        /मोबाइल\s*नंबर/g,
        /मोबाइल/g,
        /फोन\s*नंबर/g,
        /फोन/g,
        /नंबर/g,
      ],
    },
    {
      col: 'age',
      patterns: [
        /\bage\s*(?:is)?\b/gi,
        /\bvayasu\s*(?:is)?\b/gi,
        /\bvayassu\b/gi,
        /\bvayas\b/gi,
        /\bvaya\b/gi,
        /\bboyosh\b/gi,
        /\bumar\s*(?:hai)?\b/gi,
        /\baayu\b/gi,
        /ఏజ్/g,
        /ఏజీ/g,
        /ఎజ్/g,
        /వయసు/g,
        /వయస్సు/g,
        /వయస్/g,
        /एज/g,
        /उम्र/g,
        /आयु/g,
      ],
    },
    {
      col: 'symptoms',
      patterns: [
        /\bsymptoms\s*(?:are|is)?\b/gi,
        /\bsymptom\s*(?:is)?\b/gi,
        /\bproblem\s*(?:is)?\b/gi,
        /\bissue\s*(?:is)?\b/gi,
        /\blakshanalu\b/gi,
        /\blakshanam\b/gi,
        /\blakshan\b/gi,
        /\btakleef\b/gi,
        /సింప్టమ్స్/g,
        /సింప్టం/g,
        /లక్షణాలు/g,
        /లక్షణం/g,
        /సమస్య/g,
        /सिम्पटम्स/g,
        /सिम्टम्स/g,
        /सिम्प्टम/g,
        /लक्षण/g,
        /समस्या/g,
      ],
    },
    {
      col: 'action',
      patterns: [
        /\baction\s*referral\b/gi,
        /\baction\s*(?:taken)?\b/gi,
        /\breferral\b/gi,
        /\btreatment\b/gi,
        /\bcharya\b/gi,
        /\bkaryavahi\b/gi,
        /చర్య/g,
        /రెఫరల్/g,
        /చికిత్స/g,
        /कार्रवाई/g,
        /इलाज/g,
        /उपचार/g,
      ],
    },
    {
      col: 'priority',
      patterns: [
        /\bpriority\s*(?:is)?\b/gi,
        /\brisk\s*(?:level|status)?\b/gi,
        /\bstatus\s*(?:is)?\b/gi,
        /\bprayariti\b/gi,
        /\bprathamikta\b/gi,
        /ప్రయారిటీ/g,
        /రిస్క్/g,
        /స్థితి/g,
        /प्राथमिकता/g,
      ],
    },
  ];

  // Find all keyword matches in normalized string
  const rawMatches: Array<{
    col: 'name' | 'mobile' | 'age' | 'symptoms' | 'action' | 'priority';
    startIndex: number;
    endIndex: number;
    matchedText: string;
  }> = [];

  for (const def of columnDefs) {
    for (const pat of def.patterns) {
      let m: RegExpExecArray | null;
      const regex = new RegExp(pat.source, pat.flags || 'g');
      while ((m = regex.exec(normalized)) !== null) {
        rawMatches.push({
          col: def.col,
          startIndex: m.index,
          endIndex: m.index + m[0].length,
          matchedText: m[0],
        });
      }
    }
  }

  // Sort matches by start index; prefer longer match on ties
  rawMatches.sort((a, b) => {
    if (a.startIndex !== b.startIndex) return a.startIndex - b.startIndex;
    return b.matchedText.length - a.matchedText.length;
  });

  // Filter overlapping matches
  const nonOverlapping: typeof rawMatches = [];
  for (const m of rawMatches) {
    const overlaps = nonOverlapping.some(
      (existing) => Math.max(existing.startIndex, m.startIndex) < Math.min(existing.endIndex, m.endIndex)
    );
    if (!overlaps) {
      nonOverlapping.push(m);
    }
  }
  nonOverlapping.sort((a, b) => a.startIndex - b.startIndex);

  const result: KeyValueSegmentResult = {
    spokenColumns: [],
  };

  const cleanNameToken = (val: string): string => {
    if (!val) return '';
    let s = val
      .replace(/\d+/g, ' ')
      .replace(/\b(?:is|was|the|named|called|ani|ane|ante|garu|gaaru|ji|ki|ka|ke|ko|lo|unaru|undi|hai|ahe|house|inti|veedu|ghar|mane|bari|makaan|number|no|num|nelala|nelalu|tingalu|mahine|months|month)\b/gi, ' ')
      .replace(/[.,!?;:]/g, ' ');
    const scriptFillers = [
      'గారు', 'అనే', 'అని', 'యొక్క', 'జీ', 'का', 'की', 'के', 'है',
      'నేమ్', 'నేం', 'పేరు', 'ఏజ్', 'ఏజీ', 'ఎజ్', 'వయసు', 'వయస్సు', 'మొబైల్', 'నెంబర్', 'నంబర్', 'ఫోన్', 'సింప్టమ్స్',
      'नेम', 'नाम', 'एज', 'उम्र', 'मोबाइल', 'नंबर', 'सिम्पटम्स', 'लक्षण'
    ];
    for (const f of scriptFillers) {
      s = s.split(f).join(' ');
    }
    s = s.replace(/[^a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF\s]/g, ' ').trim();
    s = s.replace(/\s+/g, ' ').trim();
    if (s.length < 2 || isBlacklistedNameToken(s)) return '';
    return formatTitleCaseName(s);
  };

  // If text precedes the first column keyword and no explicit name keyword matched, treat leading text as patientName
  if (nonOverlapping.length > 0 && nonOverlapping[0].startIndex > 0) {
    const leading = normalized.substring(0, nonOverlapping[0].startIndex).trim();
    const hasNameMarker = nonOverlapping.some((m) => m.col === 'name');
    if (!hasNameMarker && leading) {
      const cleanedLead = cleanNameToken(leading);
      if (cleanedLead && cleanedLead.toLowerCase() !== 'beneficiary') {
        result.patientName = cleanedLead;
        result.spokenColumns.push('name');
      }
    }
  }

  // Extract each segment
  for (let i = 0; i < nonOverlapping.length; i++) {
    const cur = nonOverlapping[i];
    const segStart = cur.endIndex;
    const segEnd = i + 1 < nonOverlapping.length ? nonOverlapping[i + 1].startIndex : normalized.length;
    const rawSegVal = normalized.substring(segStart, segEnd).trim();

    switch (cur.col) {
      case 'name': {
        let cleaned = cleanNameToken(rawSegVal);
        if (!cleaned) {
          // Check preceding text for suffix pattern: e.g. "రవి పేరు", "8643543210 రవి పేరు"
          const prevStart = i > 0 ? nonOverlapping[i - 1].endIndex : 0;
          const prevText = normalized.substring(prevStart, cur.startIndex).trim();
          if (prevText) {
            const digits = prevText.replace(/\D/g, '');
            if (digits.length >= 6 && !result.mobileNumber) {
              result.mobileNumber = digits;
              if (!result.spokenColumns.includes('mobile')) result.spokenColumns.push('mobile');
            }
            cleaned = cleanNameToken(prevText.replace(/\d+/g, ' '));
          }
        }
        if (cleaned && cleaned.toLowerCase() !== 'beneficiary') {
          result.patientName = cleaned;
          if (!result.spokenColumns.includes('name')) result.spokenColumns.push('name');
        }
        break;
      }
      case 'mobile': {
        const digits = rawSegVal.replace(/\D/g, '');
        if (digits.length >= 6) {
          result.mobileNumber = digits;
          if (!result.spokenColumns.includes('mobile')) result.spokenColumns.push('mobile');
        } else {
          const m = normalized.match(/\b\d{6,15}\b/);
          if (m) {
            result.mobileNumber = m[0];
            if (!result.spokenColumns.includes('mobile')) result.spokenColumns.push('mobile');
          }
        }
        break;
      }
      case 'age': {
        const m = rawSegVal.match(/\b([1-9][0-9]?|1[01][0-9]|120)\b/);
        if (m) {
          result.age = m[1];
          if (!result.spokenColumns.includes('age')) result.spokenColumns.push('age');
        } else {
          const anyNum = rawSegVal.match(/\d+/);
          if (anyNum) {
            const n = parseInt(anyNum[0], 10);
            if (n >= 1 && n <= 120) {
              result.age = String(n);
              if (!result.spokenColumns.includes('age')) result.spokenColumns.push('age');
            }
          }
        }
        break;
      }
      case 'symptoms': {
        if (rawSegVal) {
          const std = standardizeSymptoms(rawSegVal);
          result.symptoms = std !== 'Routine community health checkup' ? std : rawSegVal;
          if (!result.spokenColumns.includes('symptoms')) result.spokenColumns.push('symptoms');
        }
        break;
      }
      case 'action': {
        if (rawSegVal) {
          result.action = standardizeAction(rawSegVal);
          if (!result.spokenColumns.includes('action')) result.spokenColumns.push('action');
        }
        break;
      }
      case 'priority': {
        const lowerP = rawSegVal.toLowerCase();
        if (lowerP.includes('high') || lowerP.includes('urgent') || lowerP.includes('emergency')) {
          result.priority = 'HIGH RISK';
          if (!result.spokenColumns.includes('priority')) result.spokenColumns.push('priority');
        } else if (lowerP.includes('routine') || lowerP.includes('normal')) {
          result.priority = 'ROUTINE';
          if (!result.spokenColumns.includes('priority')) result.spokenColumns.push('priority');
        }
        break;
      }
    }
  }

  // Auto-escalate priority if critical symptoms detected
  if (result.symptoms && result.priority !== 'HIGH RISK') {
    const autoPriority = assessRiskPriority(transcript, result.symptoms);
    if (autoPriority === 'HIGH RISK') {
      result.priority = 'HIGH RISK';
      if (!result.spokenColumns.includes('priority')) result.spokenColumns.push('priority');
    }
  }

  return result;
}

/**
 * Main parser entry point: parses patient entries, compound edits, touchless navigation, date queries, Excel export & greetings
 */
export function parseVoiceInput(
  transcript: string,
  referenceDate: string = '2026-11-28'
): ParsedVoiceResult {
  // Normalize Telugu/Indic digits, spoken number words, and collapse spaces
  const clean = normalizeSpokenNumbers(transcript.trim());

  let result: ParsedVoiceResult;

  // Intent 0: GREETING_CHAT (Conversational Greetings & Small Talk)
  if (isGreetingIntent(clean)) {
    result = {
      mode: 'GREETING_CHAT',
      summary: 'Conversational Greeting',
    };
  } else if (isExcelExportIntent(clean)) {
    // Intent 3: EXPORT_EXCEL (Touchless Excel Download)
    result = {
      mode: 'EXPORT_EXCEL',
      summary: 'Exporting Excel sheet',
    };
  } else if (isDateQueryIntent(clean, referenceDate)) {
    // Intent 2: QUERY_DATE_RECORDS (Touchless Date Selection & Lookup)
    const dateInfo = normalizeSpokenDate(clean, referenceDate);
    const targetDate = dateInfo ? dateInfo.date : referenceDate;
    result = {
      mode: 'QUERY_DATE_RECORDS',
      targetDate,
      rawDateQuery: dateInfo?.raw || 'selected date',
      summary: `Showing records for ${targetDate}`,
    };
  } else if (isOpenRecordsIntent(clean)) {
    // Intent 1A: OPEN_RECORDS (Touchless Tab Switching to Records)
    result = {
      mode: 'OPEN_RECORDS',
      summary: 'Opening records screen',
    };
  } else if (isOpenVoiceIntent(clean)) {
    // Intent 1B: OPEN_VOICE (Touchless Return to Voice Studio)
    result = {
      mode: 'OPEN_VOICE',
      summary: 'Opening voice screen',
    };
  } else {
    // Key-Value (<Column> <Value>) Voice Parser
    const kv = parseKeyValueVoiceInput(clean);
    if (kv.spokenColumns.length > 0) {
      const isEdit = isVoiceEditIntent(clean);
      const resolvedName = kv.patientName || (isEdit ? extractPatientName(clean) : undefined);
      const resolvedMobile = kv.mobileNumber || (isEdit ? extractMobileNumber(clean) : undefined);
      const computedPriority = kv.priority || assessRiskPriority(clean, kv.symptoms || clean);

      result = {
        mode: isEdit ? 'EDIT_VISIT' : 'ADD_VISIT',
        targetName: resolvedName,
        targetMobile: resolvedMobile !== '—' ? resolvedMobile : undefined,
        summary: resolvedName ? `Patient: ${resolvedName}` : 'Patient details',
        record: {
          patientName: resolvedName || 'Beneficiary',
          mobileNumber: resolvedMobile && resolvedMobile !== '—' ? resolvedMobile : '—',
          age: kv.age || '—',
          symptoms: kv.symptoms || 'Routine community health checkup',
          action: kv.action || 'Provided health guidance & scheduled follow-up',
          priority: computedPriority,
        },
        spokenColumns: kv.spokenColumns,
      };
    } else if (isVoiceEditIntent(clean)) {
      // Compound Voice Edit (Patient Name + Mobile Number)
      result = parseCompoundEdit(clean);
    } else {
      // Default: Add Patient Visit
      result = parseAddVisit(clean);
    }
  }

  // Populate compatibility fields for audit test suite & legacy consumers
  const houseMatch =
    transcript.match(/\b(?:house|inti|veedu|ghar|mane|bari|makaan)\s*(?:number|no|num)?\s*(\d+)\b/i) ||
    transcript.match(/\b(?:house|inti|veedu|ghar|mane|bari|makaan)?\s*(?:number|no|num)\s*(\d+)\b/i);
  const houseNo = houseMatch ? `House ${houseMatch[1]}` : 'House —';
  const lowerRaw = transcript.toLowerCase();
  const category =
    lowerRaw.includes('garbhini') || lowerRaw.includes('pregnant') || lowerRaw.includes('anc') || lowerRaw.includes('maternal')
      ? 'Maternal (ANC)'
      : lowerRaw.includes('bp') || lowerRaw.includes('sugar') || lowerRaw.includes('diabetes') || lowerRaw.includes('blood pressure')
      ? 'NCD / BP-Sugar'
      : 'General Visit';

  const computedPrio = assessRiskPriority(transcript, result.record?.symptoms || transcript);
  const prio = computedPrio === 'HIGH RISK' ? 'HIGH RISK' : (lowerRaw.includes('routine') || category === 'NCD / BP-Sugar' ? 'Routine' : computedPrio);

  const resolvedPatient = result.targetName || (result.record?.patientName !== 'Beneficiary' ? result.record?.patientName : '') || extractPatientName(transcript);
  const resolvedAge = (result.record?.age && result.record.age !== '—') ? result.record.age : extractAge(transcript);

  result.targetQuery = resolvedPatient;
  result.visitData = {
    patientName: resolvedPatient,
    houseNo,
    age: resolvedAge !== '—' ? resolvedAge : '—',
    category,
    priority: prio,
    mobileNumber: result.record?.mobileNumber,
    symptoms: result.record?.symptoms,
    action: result.record?.action,
  };

  return result;
}
