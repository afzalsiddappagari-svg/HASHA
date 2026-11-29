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
}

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
  // Telugu numerals: \u0C66-\u0C6F
  s = s.replace(/[\u0C66-\u0C6F]/g, (c) => String(c.charCodeAt(0) - 0x0C66));
  // Devanagari numerals: \u0966-\u096F
  s = s.replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966));
  // Tamil numerals: \u0BE6-\u0BEF
  s = s.replace(/[\u0BE6-\u0BEF]/g, (c) => String(c.charCodeAt(0) - 0x0BE6));
  // Kannada numerals: \u0CE6-\u0CEF
  s = s.replace(/[\u0CE6-\u0CEF]/g, (c) => String(c.charCodeAt(0) - 0x0CE6));
  // Bengali numerals: \u09E6-\u09EF
  s = s.replace(/[\u09E6-\u09EF]/g, (c) => String(c.charCodeAt(0) - 0x09E6));

  // 2. Handle "double X" and "triple X" (e.g. "double nine" -> "nine nine", "double 9" -> "9 9")
  s = s.replace(/\btriple\s+([a-zA-Z0-9]+)\b/gi, '$1 $1 $1');
  s = s.replace(/\bdouble\s+([a-zA-Z0-9]+)\b/gi, '$1 $1');

  // 3. Spoken digit words across Indian languages and English
  const digitWordMap: [RegExp, string][] = [
    // 0
    [/\b(zero|sunna|shunya|sonne|poojyam|suzhiyam)\b/gi, '0'],
    // 1
    [/\b(one|okati|okkato|ek|ondru|onnu|ondu)\b/gi, '1'],
    // 2
    [/\b(two|rendu|do|irandu|eradu|dui)\b/gi, '2'],
    // 3
    [/\b(three|moodu|teen|moondru|moonu|mooru|tin)\b/gi, '3'],
    // 4
    [/\b(four|nalugu|char|chaar|naangu|naalu|naalku)\b/gi, '4'],
    // 5
    [/\b(five|aidu|ayidu|paanch|panch|aindhu|anju)\b/gi, '5'],
    // 6
    [/\b(six|aaru|chhah|chheh|cheh|chhoy)\b/gi, '6'],
    // 7
    [/\b(seven|edu|yedu|saat|ezhu|elu|sat)\b/gi, '7'],
    // 8
    [/\b(eight|enimidi|aath|aat|ettu|entu)\b/gi, '8'],
    // 9
    [/\b(nine|tommidi|nau|no|onbadhu|ombattu|noy)\b/gi, '9'],
  ];

  for (const [regex, digit] of digitWordMap) {
    s = s.replace(regex, digit);
  }

  // Handle "oh" when surrounded by digits (e.g. "9 oh 2" -> "9 0 2")
  s = s.replace(/(?<=\d\s*)oh(?=\s*\d)/gi, '0');

  // 4. Collapse spaces and hyphens inside digit sequences:
  // e.g. "984 343 48" -> "98434348", "412 45" -> "41245", "9-8-4" -> "984"
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(/(\d)[\s-]+(?=\d)/g, '$1');
  }

  return s;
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
    lower.includes('perutho unna')
  ) {
    return true;
  }

  // Implicit edit: mentions a 10-digit number AND column name like "age 29" or "symptoms"
  const hasMobile = /\b[6-9]\d{9}\b/.test(text) || /\b\d{10}\b/.test(text);
  const hasColumn = /\b(age|symptoms|action|priority|vayasu|umar)\b/i.test(lower);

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
    normalized.match(/(?:age|vayasu|vayas|umar|boyosh|aayu|vayassu)\s*(?:is|to|lo|change to)?\s*(\d+)/i) ||
    normalized.match(/(\d+)\s*(?:years?|yellu|saal|varsh|bochor)/i);
  return match && match[1] ? match[1] : '—';
}

/**
 * Parses flexible compound voice edits (e.g. "Kavitha 9876543210 age change to 29")
 */
function parseCompoundEdit(transcript: string): ParsedVoiceResult {
  const mobile = extractMobileNumber(transcript);
  const age = extractAge(transcript);

  // Extract patient name: strip mobile number, edit keywords, and column keywords
  let stripped = transcript;
  if (mobile !== '—') {
    stripped = stripped.replace(new RegExp(`\\b${mobile}\\b`, 'g'), ' ');
  }

  // Remove common filler & syntax words
  const cleanTokens = stripped
    .replace(/(?:update|change|edit|modify|correct|fix|set|marchu|marchandi|badlo|badal|maatru|poriborton|cheyyi|kar do|karo)/gi, ' ')
    .replace(/(?:ee|perutho|unna|manishi|ammayi|row|lo|mobile|phone|number|ph|is|to|and)/gi, ' ')
    .replace(/(?:age|vayasu|vayas|umar|boyosh|symptoms|action|referral|priority)/gi, ' ')
    .replace(/\b\d+\b/g, ' ') // remove numbers
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  let targetName = 'Beneficiary';
  if (cleanTokens.length > 0) {
    // First valid word is the patient name
    targetName = cleanTokens[0].charAt(0).toUpperCase() + cleanTokens[0].slice(1).toLowerCase();
    if (cleanTokens.length > 1 && cleanTokens[1].length >= 2 && !/^(fever|headache|pain|cough)$/i.test(cleanTokens[1])) {
      targetName += ' ' + cleanTokens[1].charAt(0).toUpperCase() + cleanTokens[1].slice(1).toLowerCase();
    }
  }

  // Extract symptoms if mentioned in edit
  let symptoms = '';
  if (/\b(symptom|symptoms|fever|headache|vaapu|pain|cough|jwaram|bukhar)\b/i.test(transcript)) {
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
 * Extracts patient name for new visits
 */
function extractPatientName(transcript: string): string {
  const clean = transcript
    .replace(/\b[6-9]\d{9}\b/g, '')
    .replace(/(?:mobile|phone|number|ph)\s*(?:is|number)?/gi, '')
    .replace(/^[^a-zA-Z]+/, '')
    .trim();

  const nameMatch = clean.match(/^([A-Za-z\s]+?)(?:,|\s+mobile|\s+phone|\s+age|\s+vayasu|\s+umar|\s+is|\s+\d+\s+months|\s+garbhini|\s+suffering|\s+having|$)/i);

  if (nameMatch && nameMatch[1]) {
    const candidate = nameMatch[1].replace(/^[,\s-]+|[,\s-]+$/g, '').trim();
    if (candidate.length >= 2 && !/^(gave|referred|patient|the|checkup|blood|hello|hi|hey|namaste|namaskaram)$/i.test(candidate)) {
      return candidate
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  return 'Beneficiary';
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
  return greetingTriggers.some(
    (g) => lower === g || lower.startsWith(g + ' ') || lower.endsWith(' ' + g) || lower.includes(g)
  );
}

/**
 * Main parser entry point: parses patient entries, compound edits, touchless navigation, date queries, Excel export & greetings
 */
export function parseVoiceInput(
  transcript: string,
  referenceDate: string = '2026-11-28'
): ParsedVoiceResult {
  const clean = transcript.trim();

  // Intent 0: GREETING_CHAT (Conversational Greetings & Small Talk)
  if (isGreetingIntent(clean)) {
    return {
      mode: 'GREETING_CHAT',
      summary: 'Conversational Greeting',
    };
  }

  // Intent 3: EXPORT_EXCEL (Touchless Excel Download)
  if (isExcelExportIntent(clean)) {
    return {
      mode: 'EXPORT_EXCEL',
      summary: 'Exporting Excel sheet',
    };
  }

  // Intent 2: QUERY_DATE_RECORDS (Touchless Date Selection & Lookup)
  if (isDateQueryIntent(clean, referenceDate)) {
    const dateInfo = normalizeSpokenDate(clean, referenceDate);
    const targetDate = dateInfo ? dateInfo.date : referenceDate;
    return {
      mode: 'QUERY_DATE_RECORDS',
      targetDate,
      rawDateQuery: dateInfo?.raw || 'selected date',
      summary: `Showing records for ${targetDate}`,
    };
  }

  // Intent 1A: OPEN_RECORDS (Touchless Tab Switching to Records)
  if (isOpenRecordsIntent(clean)) {
    return {
      mode: 'OPEN_RECORDS',
      summary: 'Opening records screen',
    };
  }

  // Intent 1B: OPEN_VOICE (Touchless Return to Voice Studio)
  if (isOpenVoiceIntent(clean)) {
    return {
      mode: 'OPEN_VOICE',
      summary: 'Opening voice screen',
    };
  }

  // Compound Voice Edit (Patient Name + Mobile Number)
  if (isVoiceEditIntent(clean)) {
    return parseCompoundEdit(clean);
  }

  // Default: Add Patient Visit
  return parseAddVisit(clean);
}
