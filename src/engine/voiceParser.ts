// Flexible, Natural Compound Voice Parser for HASHA
// Detects natural voice edits across all Indian languages without rigid templates
// Supports Touchless Voice Navigation (OPEN_RECORDS/OPEN_VOICE), Date Queries, and Excel Export

export type VoiceIntentMode =
  | 'ADD_VISIT'
  | 'EDIT_VISIT'
  | 'OPEN_RECORDS'
  | 'OPEN_VOICE'
  | 'QUERY_DATE_RECORDS'
  | 'EXPORT_EXCEL';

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
 * Extracts a 10-digit Indian mobile number
 */
export function extractMobileNumber(text: string): string {
  const cleanDigits = text.replace(/[^0-9]/g, ' ');
  const matches = cleanDigits.match(/\b([6-9]\d{9})\b/);
  if (matches && matches[1]) {
    return matches[1];
  }
  const fallback = text.match(/\b(\d{10})\b/);
  if (fallback && fallback[1]) {
    return fallback[1];
  }
  return '—';
}

/**
 * Extracts age
 */
export function extractAge(text: string): string {
  const match =
    text.match(/(?:age|vayasu|vayas|umar|boyosh|aayu|vayassu)\s*(?:is|to|lo|change to)?\s*(\d+)/i) ||
    text.match(/(\d+)\s*(?:years?|yellu|saal|varsh|bochor)/i);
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
    if (candidate.length >= 2 && !/^(gave|referred|patient|the|checkup|blood)$/i.test(candidate)) {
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
 * Main parser entry point: parses patient entries, compound edits, touchless navigation, date queries & Excel export
 */
export function parseVoiceInput(
  transcript: string,
  referenceDate: string = '2026-11-28'
): ParsedVoiceResult {
  const clean = transcript.trim();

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
