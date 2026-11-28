// Strict Female AI Voice & Dynamic Same-Language Reply Engine for HASHA
// Detects exact language of each utterance and speaks back in that same language

export interface SpokenLanguageInfo {
  lang: string;
  bcp47: string;
}

/**
 * Detects the language of a spoken utterance (Unicode script or transliterated keywords)
 */
export function detectSpokenLanguage(text: string): SpokenLanguageInfo {
  if (!text) return { lang: 'Telugu', bcp47: 'te-IN' };

  // 1. Unicode Script Checks
  if (/[\u0C00-\u0C7F]/.test(text)) return { lang: 'Telugu', bcp47: 'te-IN' };
  if (/[\u0B80-\u0BFF]/.test(text)) return { lang: 'Tamil', bcp47: 'ta-IN' };
  if (/[\u0C80-\u0CFF]/.test(text)) return { lang: 'Kannada', bcp47: 'kn-IN' };
  if (/[\u0D00-\u0D7F]/.test(text)) return { lang: 'Malayalam', bcp47: 'ml-IN' };
  if (/[\u0980-\u09FF]/.test(text)) return { lang: 'Bengali', bcp47: 'bn-IN' };
  if (/[\u0A80-\u0AFF]/.test(text)) return { lang: 'Gujarati', bcp47: 'gu-IN' };
  if (/[\u0A00-\u0A7F]/.test(text)) return { lang: 'Punjabi', bcp47: 'pa-IN' };
  if (/[\u0B00-\u0B7F]/.test(text)) return { lang: 'Odia', bcp47: 'or-IN' };
  if (/[\u0900-\u097F]/.test(text)) {
    if (/\b(aahe|hota|doke|dukhi|taap|sooj)\b/i.test(text)) {
      return { lang: 'Marathi', bcp47: 'mr-IN' };
    }
    return { lang: 'Hindi', bcp47: 'hi-IN' };
  }

  // 2. Transliterated / Romanized Lexical Matching
  const lower = text.toLowerCase();

  const teluguWords = ['cheyyi', 'marchu', 'marchandi', 'inti', 'perutho', 'unna', 'ammayi', 'manishi', 'vayasu', 'jwaram', 'kaallu', 'vaapu', 'garbhini', 'nelala', 'ichamu', 'chupu'];
  const hindiWords = ['karo', 'kar do', 'badlo', 'badal', 'ghar', 'naam', 'umar', 'mahina', 'bukhar', 'sujan', 'garbhvati', 'diya', 'bheja', 'hai'];
  const tamilWords = ['sollunga', 'maatru', 'veedu', 'vayas', 'kaichal', 'veekkam', 'garpini', 'marundhu', 'kuduthen'];
  const kannadaWords = ['heli', 'tiddhu', 'mane', 'jwara', 'oota', 'garbha', 'kaluhisidhevu'];
  const bengaliWords = ['bolun', 'poriborton', 'bari', 'boyosh', 'jor', 'fola'];
  const marathiWords = ['bola', 'badla', 'kholi', 'vaya', 'taap', 'sooj'];

  let teScore = 0;
  let hiScore = 0;
  let taScore = 0;
  let knScore = 0;
  let bnScore = 0;
  let mrScore = 0;

  teluguWords.forEach((w) => { if (lower.includes(w)) teScore++; });
  hindiWords.forEach((w) => { if (lower.includes(w)) hiScore++; });
  tamilWords.forEach((w) => { if (lower.includes(w)) taScore++; });
  kannadaWords.forEach((w) => { if (lower.includes(w)) knScore++; });
  bengaliWords.forEach((w) => { if (lower.includes(w)) bnScore++; });
  marathiWords.forEach((w) => { if (lower.includes(w)) mrScore++; });

  const scores = [
    { lang: 'Telugu', bcp47: 'te-IN', score: teScore },
    { lang: 'Hindi', bcp47: 'hi-IN', score: hiScore },
    { lang: 'Tamil', bcp47: 'ta-IN', score: taScore },
    { lang: 'Kannada', bcp47: 'kn-IN', score: knScore },
    { lang: 'Bengali', bcp47: 'bn-IN', score: bnScore },
    { lang: 'Marathi', bcp47: 'mr-IN', score: mrScore },
  ];

  scores.sort((a, b) => b.score - a.score);

  if (scores[0].score > 0) {
    return { lang: scores[0].lang, bcp47: scores[0].bcp47 };
  }

  return { lang: 'English', bcp47: 'en-IN' };
}

/**
 * Picks an explicit female voice from window.speechSynthesis
 */
function getFemaleWebVoice(voices: SpeechSynthesisVoice[], bcp47: string): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  // Filter by matching language prefix (e.g. 'te', 'hi', 'ta', 'en')
  const langPrefix = bcp47.split('-')[0].toLowerCase();
  const matchingVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith(langPrefix) || v.lang.toLowerCase().includes(langPrefix)
  );

  const candidatePool = matchingVoices.length > 0 ? matchingVoices : voices;

  // Female voice name keywords & common Indian female TTS engines
  const femaleKeywords = [
    'female', 'woman', 'girl', 'lekha', 'swara', 'shruti', 'mohini',
    'heera', 'kalpana', 'sangeeta', 'veena', 'zira', 'samantha', 'kavya',
    'priya', 'aditi', 'geeta', 'meera', 'anamika', 'rani', 'neerja',
    'google हिन्दी', 'google తెలుగు', 'google தமிழ்', 'google ಕನ್ನಡ'
  ];

  for (const voice of candidatePool) {
    const vName = voice.name.toLowerCase();
    if (femaleKeywords.some((k) => vName.includes(k))) {
      return voice;
    }
  }

  // Fallback to first matching language voice
  return candidatePool[0] || null;
}

/**
 * Speaks aloud using a strict female voice and specified locale.
 * Sets pitch = 1.08 and rate = 0.96 for a clear, sweet, polite female voice cadence.
 */
export function speakFemaleVoice(text: string, bcp47: string = 'te-IN') {
  if (!text) return;

  try {
    // 1. Web SpeechSynthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = bcp47;
      utterance.pitch = 1.08; // Higher pitch ensures clearly female timbre
      utterance.rate = 0.96;

      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = getFemaleWebVoice(voices, bcp47);
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }

      window.speechSynthesis.speak(utterance);
      return;
    }

    // 2. Native Mobile (Android/iOS via expo-speech)
    try {
      const Speech = require('expo-speech');
      Speech.stop();
      Speech.speak(text, {
        language: bcp47,
        pitch: 1.08,
        rate: 0.96,
      });
    } catch {}
  } catch (err) {
    console.warn('Female TTS error:', err);
  }
}

/**
 * Speaks dynamic confirmation in the exact same language the worker just spoke
 */
export function speakDynamicConfirmation({
  workerName,
  patientName,
  isEdit,
  fieldSummary,
  spokenText,
}: {
  workerName: string;
  patientName: string;
  isEdit: boolean;
  fieldSummary?: string;
  spokenText: string;
}): { replyText: string; detectedLang: string } {
  const { lang, bcp47 } = detectSpokenLanguage(spokenText);
  const cleanWorker = workerName.trim().split(/\s+/)[0] || 'Padma';
  const cleanPatient = patientName.trim().split(/\s+/)[0] || 'Patient';

  let replyText = '';

  switch (lang) {
    case 'Telugu':
      replyText = isEdit
        ? `${cleanWorker} గారు, ${cleanPatient} వివరాలు మార్చాను.`
        : `సరే ${cleanWorker} గారు, ${cleanPatient} వివరాలు నమోదు చేశాను.`;
      break;

    case 'Hindi':
      replyText = isEdit
        ? `${cleanWorker} जी, ${cleanPatient} की जानकारी बदल दी गई है।`
        : `ठीक है ${cleanWorker} जी, ${cleanPatient} की जानकारी दर्ज कर दी गई है।`;
      break;

    case 'Tamil':
      replyText = isEdit
        ? `${cleanWorker} அவர்கள், ${cleanPatient} விவரங்கள் மாற்றப்பட்டுள்ளன.`
        : `சரி ${cleanWorker} அவர்கள், ${cleanPatient} விவரங்கள் பதிவு செய்யப்பட்டுள்ளன.`;
      break;

    case 'Kannada':
      replyText = isEdit
        ? `${cleanWorker} ಅವರೇ, ${cleanPatient} ವಿವರಗಳನ್ನು ಬದಲಾಯಿಸಲಾಗಿದೆ.`
        : `ಸರಿ ${cleanWorker} ಅವರೇ, ${cleanPatient} ವಿವರಗಳನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.`;
      break;

    case 'Malayalam':
      replyText = isEdit
        ? `${cleanWorker} ചേച്ചി, ${cleanPatient} വിവരങ്ങൾ മാറ്റി.`
        : `ശരി ${cleanWorker} ചേച്ചി, ${cleanPatient} വിവരങ്ങൾ രേഖപ്പെടുത്തി.`;
      break;

    case 'Bengali':
      replyText = isEdit
        ? `${cleanWorker} দিদি, ${cleanPatient} তথ্য পরিবর্তন করা হয়েছে।`
        : `ঠিক আছে ${cleanWorker} দিদি, ${cleanPatient} তথ্য সংরক্ষণ করা হয়েছে।`;
      break;

    case 'Marathi':
      replyText = isEdit
        ? `${cleanWorker} ताई, ${cleanPatient} माहिती बदलली आहे.`
        : `ठीक आहे ${cleanWorker} ताई, ${cleanPatient} माहिती नोंदवली आहे.`;
      break;

    case 'Gujarati':
      replyText = isEdit
        ? `${cleanWorker} બેન, ${cleanPatient} ની વિગતો બદલી છે.`
        : `બરાબર ${cleanWorker} બેન, ${cleanPatient} ની વિગતો નોંધી લેવામાં આવી છે.`;
      break;

    case 'Punjabi':
      replyText = isEdit
        ? `${cleanWorker} ਜੀ, ${cleanPatient} ਦੇ ਵੇਰਵੇ ਬਦਲ ਦਿੱਤੇ ਗਏ ਹਨ।`
        : `ਠੀਕ ਹੈ ${cleanWorker} ਜੀ, ${cleanPatient} ਦੀ ਜਾਣਕਾਰੀ ਦਰਜ ਕਰ ਲਈ ਗਈ ਹੈ।`;
      break;

    case 'Odia':
      replyText = isEdit
        ? `${cleanWorker} ଅପା, ${cleanPatient} ବିବରଣୀ ବଦଳାଗଲା।`
        : `ଠିକ ଅଛି ${cleanWorker} ଅପା, ${cleanPatient} ବିବରଣୀ ରେକର୍ଡ କରାଯାଇଛି।`;
      break;

    default: // English
      replyText = isEdit
        ? `Done ${cleanWorker} garu, updated ${cleanPatient}'s details.`
        : `Done ${cleanWorker} garu, saved ${cleanPatient}'s record.`;
      break;
  }

  speakFemaleVoice(replyText, bcp47);
  return { replyText, detectedLang: lang };
}

/**
 * Speaks polite female AI greeting when the worker taps the microphone button
 */
export function speakFemaleMicGreeting(workerName: string, lastSpokenText: string = ''): string {
  const { lang, bcp47 } = detectSpokenLanguage(lastSpokenText);
  const cleanWorker = workerName.trim().split(/\s+/)[0] || 'Padma';

  let greeting = '';

  switch (lang) {
    case 'Hindi':
      greeting = `नमस्ते ${cleanWorker} जी, बताइए`;
      break;
    case 'Tamil':
      greeting = `வணக்கம் ${cleanWorker} அவர்கள், சொல்லுங்கள்`;
      break;
    case 'Kannada':
      greeting = `ನಮಸ್ಕಾರ ${cleanWorker} ಅವರೇ, ಹೇಳಿ`;
      break;
    case 'Malayalam':
      greeting = `നമസ്കാരം ${cleanWorker} ചേച്ചി, പറയൂ`;
      break;
    case 'Bengali':
      greeting = `নমস্কার ${cleanWorker} দিদি, বলুন`;
      break;
    case 'Marathi':
      greeting = `नमस्कार ${cleanWorker} ताई, बोला`;
      break;
    case 'English':
      greeting = `Hello ${cleanWorker} garu, please speak`;
      break;
    default: // Telugu (default frontline health setting)
      greeting = `నమస్కారం ${cleanWorker} గారు, చెప్పండి`;
      break;
  }

  speakFemaleVoice(greeting, bcp47);
  return greeting;
}
