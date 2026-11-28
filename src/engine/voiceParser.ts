import type { HealthCategory, PriorityLevel, VisitRecord } from '../store/useHashaStore';

export interface ParsedVoiceResult {
  mode: 'ADD_VISIT' | 'EDIT_VISIT';
  detectedLanguage: string;
  languageBadge: string;
  rawTranscript: string;
  summaryNote: string;
  targetQuery?: string;
  visitData: {
    houseNo: string;
    patientName: string;
    age: string;
    category: HealthCategory;
    symptoms: string;
    action: string;
    priority: PriorityLevel;
  };
}

// Pan-India Multilingual markers across North, South, East, and West India
const TELUGU_MARKERS = [
  'inti', 'vayasu', 'garbhini', 'nelala', 'jwaram', 'kaallu', 'vaapu',
  'thalanoppi', 'mandulu', 'aashupathri', 'pilladu', 'papa', 'chupu',
  'chakkarlu', 'raktham', 'ichamu', 'ichanu', 'refer chesamu', 'kadupu',
  'kallu', 'thiruguthunnayi', 'jalubu', 'daggu', 'cheyandi', 'marchandi'
];

const HINDI_MARKERS = [
  'ghar', 'makaan', 'umar', 'aayu', 'garbhvati', 'mahina', 'mahine',
  'bukhar', 'sujan', 'pairo', 'dard', 'sar dard', 'dawa', 'aspataal',
  'baccha', 'shishu', 'khoon', 'chakkar', 'diya', 'di hai', 'bheja',
  'pet dard', 'khansi', 'sardi', 'badlo', 'karo'
];

const TAMIL_MARKERS = [
  'veedu', 'vayas', 'vayassu', 'garpini', 'kaichal', 'veekkam', 'thalai vali',
  'marundhu', 'maruthuvamanai', 'kuzhandhai', 'mayakkam', 'maatru', 'kuduthen'
];

const KANNADA_MARKERS = [
  'mane', 'vayas', 'garbha', 'tingalu', 'jwara', 'oota', 'tala novu',
  'aushadhi', 'magu', 'kallu tiruguvudu', 'kaluhisidhevu', 'tiddhu'
];

const BENGALI_MARKERS = [
  'bari', 'boyosh', 'garbhavati', 'mash', 'jor', 'fola', 'matha byatha',
  'oushodh', 'hashpatal', 'chotto baccha', 'matha ghora', 'poriborton'
];

const MARATHI_MARKERS = [
  'kholi', 'vaya', 'gorbhavati', 'taap', 'sooj', 'doke dukhi', 'aushadh', 'davakhana', 'baal', 'badla'
];

/**
 * Automatically detects whether input is Telugu, Hindi, Tamil, Kannada, Bengali, Marathi, or English.
 */
export function detectLanguage(text: string): { lang: string; badge: string } {
  const lower = text.toLowerCase();
  
  // Unicode script checks for Indic languages
  if (/[\u0C00-\u0C7F]/.test(text)) {
    return { lang: 'Telugu', badge: '🌐 Auto-Detected: Telugu (తెలుగు) → Standardized to Govt English' };
  }
  if (/[\u0B80-\u0BFF]/.test(text)) {
    return { lang: 'Tamil', badge: '🌐 Auto-Detected: Tamil (தமிழ்) → Standardized to Govt English' };
  }
  if (/[\u0C80-\u0CFF]/.test(text)) {
    return { lang: 'Kannada', badge: '🌐 Auto-Detected: Kannada (ಕನ್ನಡ) → Standardized to Govt English' };
  }
  if (/[\u0980-\u09FF]/.test(text)) {
    return { lang: 'Bengali / Assamese', badge: '🌐 Auto-Detected: Bengali (বাংলা) → Standardized to Govt English' };
  }
  if (/[\u0900-\u097F]/.test(text)) {
    return { lang: 'Hindi / Marathi (Devanagari)', badge: '🌐 Auto-Detected: Hindi / Marathi (हिंदी) → Standardized to Govt English' };
  }

  let teluguScore = 0;
  let hindiScore = 0;
  let tamilScore = 0;
  let kannadaScore = 0;
  let bengaliScore = 0;
  let marathiScore = 0;

  TELUGU_MARKERS.forEach((w) => { if (lower.includes(w)) teluguScore += 1; });
  HINDI_MARKERS.forEach((w) => { if (lower.includes(w)) hindiScore += 1; });
  TAMIL_MARKERS.forEach((w) => { if (lower.includes(w)) tamilScore += 1; });
  KANNADA_MARKERS.forEach((w) => { if (lower.includes(w)) kannadaScore += 1; });
  BENGALI_MARKERS.forEach((w) => { if (lower.includes(w)) bengaliScore += 1; });
  MARATHI_MARKERS.forEach((w) => { if (lower.includes(w)) marathiScore += 1; });

  const scores = [
    { lang: 'Telugu', score: teluguScore, badge: '🌐 Auto-Detected: Telugu + English → Standardized to Govt English' },
    { lang: 'Hindi', score: hindiScore, badge: '🌐 Auto-Detected: Hindi + English → Standardized to Govt English' },
    { lang: 'Tamil', score: tamilScore, badge: '🌐 Auto-Detected: Tamil + English → Standardized to Govt English' },
    { lang: 'Kannada', score: kannadaScore, badge: '🌐 Auto-Detected: Kannada + English → Standardized to Govt English' },
    { lang: 'Bengali', score: bengaliScore, badge: '🌐 Auto-Detected: Bengali + English → Standardized to Govt English' },
    { lang: 'Marathi', score: marathiScore, badge: '🌐 Auto-Detected: Marathi + English → Standardized to Govt English' },
  ];

  scores.sort((a, b) => b.score - a.score);

  if (scores[0].score > 0) {
    if (scores[0].lang === 'Telugu' && scores[1].lang === 'Hindi' && scores[1].score > 0) {
      return { lang: 'Telugu + Hindi + English', badge: '🌐 Auto-Detected: Multilingual (Telugu/Hindi) → Standardized to Govt English' };
    }
    return {
      lang: `${scores[0].lang} + English`,
      badge: scores[0].badge,
    };
  }

  return {
    lang: 'English',
    badge: '🌐 Auto-Detected: English Field Note → Standardized to Govt English',
  };
}

/**
 * Checks if the voice command is an Update / Voice-Edit instruction
 */
export function isVoiceEditIntent(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.startsWith('update') ||
    lower.startsWith('change') ||
    lower.startsWith('edit') ||
    lower.startsWith('modify') ||
    lower.startsWith('correct') ||
    lower.startsWith('fix') ||
    lower.startsWith('marchu') ||
    lower.startsWith('badlo') ||
    lower.startsWith('maatru') ||
    lower.startsWith('poriborton') ||
    lower.includes('update cheyandi') ||
    lower.includes('update karo') ||
    lower.includes('badal do') ||
    lower.includes('marchandi') ||
    lower.includes('change house') ||
    lower.includes('update age')
  );
}

/**
 * Main parser: Extracts clinical fields and standardizes regional terminology
 */
export function parseVoiceInput(transcript: string): ParsedVoiceResult {
  const cleanTranscript = transcript.trim();
  const lower = cleanTranscript.toLowerCase();
  const { lang, badge } = detectLanguage(cleanTranscript);

  // Check for Edit / Update Intent
  if (isVoiceEditIntent(cleanTranscript)) {
    return parseEditIntent(cleanTranscript, lang);
  }

  return parseAddVisitIntent(cleanTranscript, lang, badge);
}

/**
 * Parses Voice Editing intent
 */
function parseEditIntent(transcript: string, lang: string): ParsedVoiceResult {
  const lower = transcript.toLowerCase();

  // Extract target patient name or house number
  // e.g., "Update Kavitha, age is 29 and house number 24"
  // "Change Sunita Devi house to 20"
  // "Edit House 19, age is 26"
  let targetQuery = '';
  const matchUpdateName = transcript.match(/(?:update|change|edit|modify)\s+([A-Za-z0-9\s]+?)(?:,|\s+age|\s+house|\s+is|\s+to|\s+priority|\s+symptom|$)/i);
  if (matchUpdateName && matchUpdateName[1]) {
    targetQuery = matchUpdateName[1].trim();
  }

  // Extract field values if mentioned
  let houseNo = '';
  const houseMatch = transcript.match(/(?:house|inti|ghar|makaan|house\s*number|inti\s*number)\s*(?:is|to|number)?\s*(\d+[\w-]*)/i);
  if (houseMatch) {
    houseNo = `House ${houseMatch[1]}`;
  }

  let age = '';
  const ageMatch = transcript.match(/(?:age|vayasu|umar|aayu)\s*(?:is|to)?\s*(\d+)/i);
  if (ageMatch) {
    age = ageMatch[1];
  }

  // Category detection
  let category: HealthCategory = 'General / Other';
  if (/maternal|anc|pregnant|garbhini|garbhvati|trimester/i.test(transcript)) {
    category = 'Maternal (ANC)';
  } else if (/child|baby|infant|shishu|pilladu|vaccin/i.test(transcript)) {
    category = 'Child Care';
  } else if (/fever|jwaram|bukhar/i.test(transcript)) {
    category = 'General Fever';
  } else if (/bp|sugar|hypertension|diabetes/i.test(transcript)) {
    category = 'NCD / BP-Sugar';
  }

  // Symptoms and Actions
  let symptoms = '';
  if (/dizzy|chakkar|chakkarlu|headache|thalanoppi|sar dard|swelling|vaapu|sujan/i.test(transcript)) {
    symptoms = standardizeSymptoms(transcript);
  }

  let action = '';
  if (/iron|tablet|calcium|ors|phc|referred|refer|hospital|dawa/i.test(transcript)) {
    action = standardizeAction(transcript);
  }

  // Priority check
  let priority: PriorityLevel = 'Routine';
  if (/high\s*risk|danger|emergency|urgent|severe|teevra/i.test(transcript)) {
    priority = 'HIGH RISK';
  } else if (/follow\s*up|checkup\s*again/i.test(transcript)) {
    priority = 'Follow-up';
  }

  return {
    mode: 'EDIT_VISIT',
    detectedLanguage: lang,
    languageBadge: `✏️ Voice Edit Mode: Updating "${targetQuery || 'Record'}"`,
    rawTranscript: transcript,
    summaryNote: `Updated fields for ${targetQuery || 'patient'}: ${[age ? `Age: ${age}` : '', houseNo ? `House: ${houseNo}` : '', priority === 'HIGH RISK' ? 'Priority: HIGH RISK' : ''].filter(Boolean).join(', ') || 'fields updated'}`,
    targetQuery,
    visitData: {
      houseNo,
      patientName: targetQuery,
      age,
      category,
      symptoms,
      action,
      priority,
    },
  };
}

/**
 * Parses New Visit Addition
 */
function parseAddVisitIntent(transcript: string, lang: string, langBadge: string): ParsedVoiceResult {
  const lower = transcript.toLowerCase();

  // 1. House Number Extraction
  // Examples: "House 19", "Inti number 31", "Ghar 42", "Veedu 12", "Bari 5", "Mane 14"
  let houseNo = 'Unassigned';
  const houseMatch = transcript.match(/(?:house|inti|ghar|veedu|bari|mane|kholi|makaan|h\.?\s*no\.?|house\s*no\.?|inti\s*number)\s*(?:number\s*)?(\d+[\w-]*)/i);
  if (houseMatch) {
    houseNo = `House ${houseMatch[1]}`;
  }

  // 2. Age Extraction
  // Examples: "age 25", "vayasu 24", "umar 30", "boyosh 28", "vayas 22"
  let age = '—';
  const ageMatch = transcript.match(/(?:age|vayasu|umar|aayu|boyosh|vayas|vayassu)\s*(?:is\s*)?(\d+)/i) ||
                   transcript.match(/(\d+)\s*(?:years?|years\s*old|yellu|saal|varsh|bochor)/i);
  if (ageMatch) {
    age = ageMatch[1];
  }

  // 3. Patient Name Extraction
  let patientName = extractPatientName(transcript, houseNo);

  // 4. Clinical Category Detection
  const category = detectCategory(transcript);

  // 5. Symptoms & Clinical Notes Standardization
  const symptoms = standardizeSymptoms(transcript);

  // 6. Action & Referral Standardization
  const action = standardizeAction(transcript);

  // 7. Risk Priority Assessment
  const priority = assessRiskPriority(transcript, category, symptoms);

  return {
    mode: 'ADD_VISIT',
    detectedLanguage: lang,
    languageBadge: langBadge,
    rawTranscript: transcript,
    summaryNote: `Added ${patientName} (${houseNo}) • Category: ${category} • Priority: ${priority}`,
    visitData: {
      houseNo,
      patientName,
      age,
      category,
      symptoms,
      action,
      priority,
    },
  };
}

function extractPatientName(transcript: string, houseNo: string): string {
  // Common patterns in visit notes:
  // "House 19, Sunita Devi, age 25..."
  // "Inti number 31, Anitha, vayasu 24..."
  // "Veedu 14, Priya, vayas 26..."
  // "Ghar 42, Ramesh Kumar, umar 58..."
  const clean = transcript
    .replace(/(?:house|inti|ghar|veedu|bari|mane|kholi|makaan|h\.?\s*no\.?)\s*(?:number\s*)?\d+[\w-]*/i, '')
    .replace(/^[^a-zA-Z0-9]+/, '')
    .trim();

  // Check for text before "age", "vayasu", "vayas", "umar", "boyosh", comma, or symptoms
  const nameMatch = clean.match(/^([A-Za-z\s]+?)(?:,|\s+age|\s+vayasu|\s+vayas|\s+boyosh|\s+umar|\s+aayu|\s+vaya|\s+is|\s+\d+\s+months|\s+\d+\s+nelala|\s+garbhini|\s+garbhvati|\s+feeling|\s+suffering|$)/i);
  
  if (nameMatch && nameMatch[1]) {
    const candidate = nameMatch[1].replace(/^[,\s-]+|[,\s-]+$/g, '').trim();
    if (candidate.length >= 2 && !/^(gave|referred|intlo|at|in|patient|the|checkup|blood)$/i.test(candidate)) {
      // Capitalize proper name
      return candidate
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  return 'Beneficiary';
}

function detectCategory(text: string): HealthCategory {
  const lower = text.toLowerCase();
  
  if (
    lower.includes('garbhini') ||
    lower.includes('garbhvati') ||
    lower.includes('pregnant') ||
    lower.includes('anc') ||
    lower.includes('nelala') ||
    lower.includes('mahine') ||
    lower.includes('trimester') ||
    lower.includes('fetal') ||
    lower.includes('delivery')
  ) {
    return 'Maternal (ANC)';
  }

  if (
    lower.includes('pilladu') ||
    lower.includes('papa') ||
    lower.includes('baccha') ||
    lower.includes('shishu') ||
    lower.includes('baby') ||
    lower.includes('child') ||
    lower.includes('infant') ||
    lower.includes('teething') ||
    lower.includes('vaccin') ||
    lower.includes('teeka')
  ) {
    return 'Child Care';
  }

  if (
    lower.includes('bp') ||
    lower.includes('sugar') ||
    lower.includes('madhumeham') ||
    lower.includes('blood pressure') ||
    lower.includes('hypertension') ||
    lower.includes('diabetes')
  ) {
    return 'NCD / BP-Sugar';
  }

  if (
    lower.includes('jwaram') ||
    lower.includes('bukhar') ||
    lower.includes('fever') ||
    lower.includes('taap') ||
    lower.includes('chills')
  ) {
    return 'General Fever';
  }

  return 'General / Other';
}

function standardizeSymptoms(text: string): string {
  const lower = text.toLowerCase();
  const symptoms: string[] = [];

  // Pregnancy status and gestational age
  const monthsMatch = text.match(/(\d+)\s*(?:months?|nelala|mahine)\s*(?:pregnant|garbhini|garbhvati)?/i);
  if (monthsMatch) {
    symptoms.push(`${monthsMatch[1]} months pregnant (Gestational age)`);
  } else if (/garbhini|garbhvati|pregnant/i.test(text)) {
    symptoms.push('Pregnant beneficiary (ANC)');
  }

  // Pedal Edema / Foot swelling (High risk danger sign in pregnancy!)
  if (
    lower.includes('kaallu vaapu') ||
    lower.includes('kallu vaapu') ||
    lower.includes('sujan') ||
    lower.includes('pairo me sujan') ||
    lower.includes('foot swelling') ||
    lower.includes('pedal edema') ||
    lower.includes('feet swelling')
  ) {
    symptoms.push('Pedal edema (kaallu vaapu / severe foot swelling)');
  }

  // Headache / Preeclampsia sign
  if (
    lower.includes('thalanoppi') ||
    lower.includes('thala noppi') ||
    lower.includes('sar dard') ||
    lower.includes('headache')
  ) {
    symptoms.push('Persistent headache / cephalalgia');
  }

  // Dizziness / Vertigo / Anemia
  if (
    lower.includes('dizzy') ||
    lower.includes('dizziness') ||
    lower.includes('chakkarlu') ||
    lower.includes('kallu thiruguthunnayi') ||
    lower.includes('chakkar')
  ) {
    symptoms.push('Dizziness, vertigo & general fatigue');
  }

  // Fever & Chills
  if (
    lower.includes('jwaram') ||
    lower.includes('bukhar') ||
    lower.includes('fever') ||
    lower.includes('taap')
  ) {
    symptoms.push('Elevated body temperature / acute fever');
  }

  // Loose stools / Diarrhea / Teething
  if (
    lower.includes('loose stools') ||
    lower.includes('motions') ||
    lower.includes('virochanalu') ||
    lower.includes('dast') ||
    lower.includes('diarrhea') ||
    lower.includes('teething')
  ) {
    symptoms.push('Loose stools & teething restlessness');
  }

  // BP & Sugar notes
  if (lower.includes('high bp') || lower.includes('sugar')) {
    symptoms.push('Elevated blood pressure & glucose check');
  }

  // Fallback: If no recognized clinical tokens, preserve cleaned text
  if (symptoms.length === 0) {
    return text.replace(/(?:house|inti|ghar)\s*\d+[\w-]*[,]?/i, '').trim() || 'General community health checkup';
  }

  return symptoms.join('; ');
}

function standardizeAction(text: string): string {
  const lower = text.toLowerCase();
  const actions: string[] = [];

  // Referral to PHC
  if (
    lower.includes('referred to phc') ||
    lower.includes('phc ki refer') ||
    lower.includes('phc bheja') ||
    lower.includes('primary health centre')
  ) {
    actions.push('Referred to Primary Health Centre (PHC) for clinical assessment');
  }

  // Referral to CHC / Hospital
  if (
    lower.includes('referred to chc') ||
    lower.includes('hospital') ||
    lower.includes('aashupathri') ||
    lower.includes('aspataal')
  ) {
    actions.push('Referred to Community Health Centre (CHC) / Hospital immediately');
  }

  // Iron-Folic Acid tablets (IFA)
  if (
    lower.includes('iron tablets') ||
    lower.includes('iron mandulu') ||
    lower.includes('iron goliya') ||
    lower.includes('ifa')
  ) {
    actions.push('Provided Iron-Folic Acid (IFA) tablets & dietary guidance');
  }

  // Calcium supplements
  if (
    lower.includes('calcium') ||
    lower.includes('calcium mandulu')
  ) {
    actions.push('Supplied Calcium & Vitamin D3 supplements');
  }

  // ORS and Zinc
  if (
    lower.includes('ors') ||
    lower.includes('zinc')
  ) {
    actions.push('Administered Zinc syrup & distributed 2 ORS sachets');
  }

  // General advice / rest
  if (
    lower.includes('rest') ||
    lower.includes('aaram') ||
    lower.includes('visranthi') ||
    lower.includes('water') ||
    lower.includes('fluids')
  ) {
    actions.push('Advised adequate rest, hydration & follow-up');
  }

  if (actions.length === 0) {
    return 'Home visit completed, recorded observations & health education provided';
  }

  return actions.join('; ');
}

function assessRiskPriority(text: string, category: HealthCategory, symptoms: string): PriorityLevel {
  const lower = (text + ' ' + symptoms).toLowerCase();

  // HIGH RISK criteria:
  // 1. Maternal + foot swelling / pedal edema (risk of preeclampsia/eclampsia!)
  // 2. Maternal + persistent severe headache
  // 3. Bleeding / spotting in pregnancy
  // 4. High fever with convulsions or rigid neck
  // 5. Severe breathlessness / chest pain
  // 6. Explicit "referred to phc immediately" or "high risk"
  const isMaternal = category === 'Maternal (ANC)';
  const hasFootSwelling = lower.includes('kaallu vaapu') || lower.includes('sujan') || lower.includes('pedal edema') || lower.includes('foot swelling');
  const hasHeadache = lower.includes('thalanoppi') || lower.includes('headache') || lower.includes('sar dard');
  const hasBleeding = lower.includes('bleeding') || lower.includes('raktham') || lower.includes('khoon');
  const hasConvulsions = lower.includes('fits') || lower.includes('convulsions') || lower.includes('chills');

  if (isMaternal && (hasFootSwelling || (hasHeadache && lower.includes('severe')) || hasBleeding)) {
    return 'HIGH RISK';
  }

  if (hasConvulsions || lower.includes('urgent') || lower.includes('emergency') || lower.includes('high risk')) {
    return 'HIGH RISK';
  }

  if (lower.includes('referred to phc') && (hasFootSwelling || hasBleeding)) {
    return 'HIGH RISK';
  }

  // Follow-up criteria
  if (category === 'Child Care' || lower.includes('follow-up') || lower.includes('mild fever') || lower.includes('check again')) {
    return 'Follow-up';
  }

  return 'Routine';
}
