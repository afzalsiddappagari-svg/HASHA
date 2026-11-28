// Compound Pan-India Voice & Structuring Engine for HASHA
// Zero Secret Keys Required • Handles Name + Mobile Compound Editing & Multilingual Dictation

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
 * Checks if input is an Edit/Update instruction
 */
export function isVoiceEditIntent(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.startsWith('update') ||
    lower.startsWith('change') ||
    lower.startsWith('edit') ||
    lower.startsWith('modify') ||
    lower.startsWith('correct') ||
    lower.startsWith('marchu') ||
    lower.startsWith('badlo') ||
    lower.includes('marchandi') ||
    lower.includes('badal do') ||
    lower.includes('update karo') ||
    lower.includes('age marchu') ||
    lower.includes('age badlo') ||
    lower.includes('row lo unna') ||
    lower.includes('ee perutho unna') ||
    lower.includes('perutho unna')
  );
}

/**
 * Extracts a 10-digit Indian mobile number from text
 */
export function extractMobileNumber(text: string): string {
  // Matches patterns like "9876543210", "mobile 9876543210", "phone 98765 43210"
  const cleanDigits = text.replace(/[^0-9]/g, ' ');
  const matches = cleanDigits.match(/\b([6-9]\d{9})\b/);
  if (matches && matches[1]) {
    return matches[1];
  }
  // Fallback match for any continuous 10 digits
  const fallback = text.match(/\b(\d{10})\b/);
  if (fallback && fallback[1]) {
    return fallback[1];
  }
  return '—';
}

/**
 * Extracts patient age
 */
export function extractAge(text: string): string {
  const match =
    text.match(/(?:age|vayasu|vayas|umar|boyosh|aayu|vayassu)\s*(?:is|to|lo)?\s*(\d+)/i) ||
    text.match(/(\d+)\s*(?:years?|yellu|saal|varsh|bochor)/i);
  return match && match[1] ? match[1] : '—';
}

/**
 * Extracts compound edit target name and mobile number
 * e.g. "ee perutho unna manishi Kavitha and ee mobile number 9876543210 row lo unna ammayi age 29 marchu"
 * e.g. "Update Kavitha mobile 9876543210 age to 29"
 */
function parseCompoundEdit(transcript: string): ParsedVoiceResult {
  const mobile = extractMobileNumber(transcript);
  const age = extractAge(transcript);

  // Extract target patient name
  let targetName = '';

  // Pattern A: "ee perutho unna manishi [Name]" or "perutho unna [Name]"
  const patternA = transcript.match(/(?:perutho\s+unna\s+(?:manishi\s+)?)([A-Za-z\s]+?)(?:\s+and|\s+ee|\s+mobile|\s+phone|\s+row|,|$)/i);
  if (patternA && patternA[1]) {
    targetName = patternA[1].trim();
  }

  // Pattern B: "Update [Name] mobile..." or "Change [Name]..."
  if (!targetName) {
    const patternB = transcript.match(/(?:update|change|edit|badlo|modify)\s+([A-Za-z\s]+?)(?:\s+mobile|\s+phone|\s+and|\s+age|\s+number|,|$)/i);
    if (patternB && patternB[1]) {
      targetName = patternB[1].trim();
    }
  }

  // Pattern C: "[Name] phone number [Mobile]..."
  if (!targetName) {
    const patternC = transcript.match(/^([A-Za-z\s]+?)(?:\s+phone|\s+mobile|\s+number|\s+age|,)/i);
    if (patternC && patternC[1]) {
      const candidate = patternC[1].replace(/^[,\s-]+|[,\s-]+$/g, '').trim();
      if (!/^(update|change|edit|badlo|ee)$/i.test(candidate)) {
        targetName = candidate;
      }
    }
  }

  // Capitalize target name
  if (targetName) {
    targetName = targetName
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  } else {
    targetName = 'Beneficiary';
  }

  const symptoms = standardizeSymptoms(transcript);
  const action = standardizeAction(transcript);
  const priority = assessRiskPriority(transcript, symptoms);

  return {
    mode: 'EDIT_VISIT',
    targetName,
    targetMobile: mobile !== '—' ? mobile : undefined,
    summary: age !== '—' ? `age to ${age}` : 'record details',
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
 * Extracts new patient visit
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
 * Extracts patient name for new record
 */
function extractPatientName(transcript: string): string {
  // Strip out phone numbers and common prefixes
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

  // High-Risk Maternal & Emergency Danger Flags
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
