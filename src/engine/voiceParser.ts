// Flexible, Natural Compound Voice Parser for HASHA
// Detects natural voice edits across all Indian languages without rigid templates

export interface ParsedVoiceResult {
  mode: 'ADD_VISIT' | 'EDIT_VISIT';
  targetName?: string;
  targetMobile?: string;
  summary: string;
  record: {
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
 * Main parser entry point
 */
export function parseVoiceInput(transcript: string): ParsedVoiceResult {
  const clean = transcript.trim();
  if (isVoiceEditIntent(clean)) {
    return parseCompoundEdit(clean);
  }
  return parseAddVisit(clean);
}
