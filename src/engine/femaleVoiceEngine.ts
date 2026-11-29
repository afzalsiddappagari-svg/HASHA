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

  const teluguWords = [
    'cheyyi', 'marchu', 'marchandi', 'inti', 'perutho', 'unna', 'ammayi', 'manishi',
    'vayasu', 'jwaram', 'kaallu', 'vaapu', 'garbhini', 'nelala', 'ichamu', 'chupu',
    'na peru', 'peru', 'na mobile', 'na id', 'naa', 'chupinchu', 'choopinchu', 'ninna', 'eroju'
  ];
  const hindiWords = [
    'karo', 'kar do', 'badlo', 'badal', 'ghar', 'naam', 'umar', 'mahina',
    'bukhar', 'sujan', 'garbhvati', 'diya', 'bheja', 'hai', 'mera naam', 'mera', 'apna',
    'dikhao', 'kholo', 'kal', 'aaj'
  ];
  const tamilWords = ['sollunga', 'maatru', 'veedu', 'vayas', 'kaichal', 'veekkam', 'garpini', 'marundhu', 'kuduthen', 'en peyar', 'peyar', 'kaattu', 'netru'];
  const kannadaWords = ['heli', 'tiddhu', 'mane', 'jwara', 'oota', 'garbha', 'kaluhisidhevu', 'nanna hesaru', 'hesaru', 'thorisi'];
  const bengaliWords = ['bolun', 'poriborton', 'bari', 'boyosh', 'jor', 'fola', 'amar naam', 'dekhao'];
  const marathiWords = ['bola', 'badla', 'kholi', 'vaya', 'taap', 'sooj', 'dakhva'];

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
 * Waits for browser SpeechSynthesis voices to load asynchronously.
 * Prevents initial fallback to browser default male voice (e.g. Microsoft David).
 */
export function waitForVoices(timeoutMs: number = 800): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const current = window.speechSynthesis.getVoices();
  if (current && current.length > 0) {
    return Promise.resolve(current);
  }

  return new Promise((resolve) => {
    let resolved = false;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(window.speechSynthesis.getVoices());
      }
    }, timeoutMs);

    window.speechSynthesis.onvoiceschanged = () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timer);
        resolve(window.speechSynthesis.getVoices());
      }
    };
  });
}

/**
 * Picks an explicit female voice from window.speechSynthesis.
 * Prioritizes known Indian and international female voices and explicitly excludes male names.
 */
export function getFemaleWebVoice(voices: SpeechSynthesisVoice[], bcp47: string): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      voices = window.speechSynthesis.getVoices();
    }
    if (!voices || voices.length === 0) return null;
  }

  // Explicit male voice names to NEVER pick
  const maleKeywords = [
    'david', 'mark', 'ravi', 'hemant', 'prabhat', 'george', 'stefan',
    'male', 'guy', 'richard', 'sean', 'james', 'alex', 'fred', 'daniel'
  ];

  // Female voice name keywords & common Indian female TTS engines
  const femaleKeywords = [
    'female', 'woman', 'girl', 'lekha', 'swara', 'shruti', 'mohini',
    'heera', 'kalpana', 'sangeeta', 'veena', 'zira', 'samantha', 'kavya',
    'priya', 'aditi', 'geeta', 'meera', 'anamika', 'rani', 'neerja',
    'google हिन्दी', 'google తెలుగు', 'google தமிழ்', 'google ಕನ್ನಡ',
    'google uk english female', 'microsoft zira', 'microsoft swara',
    'microsoft heera', 'microsoft neerja', 'microsoft shruti'
  ];

  // 1. Filter by target language prefix (e.g. 'te', 'hi', 'ta', 'en')
  const langPrefix = bcp47.split('-')[0].toLowerCase();
  const langMatches = voices.filter(
    (v) => v.lang.toLowerCase().startsWith(langPrefix) || v.lang.toLowerCase().includes(langPrefix)
  );

  // Female voices matching language
  const femaleLangMatches = langMatches.filter((v) => {
    const vName = v.name.toLowerCase();
    const isMale = maleKeywords.some((m) => vName.includes(m));
    const isFemale = femaleKeywords.some((k) => vName.includes(k));
    return isFemale && !isMale;
  });

  if (femaleLangMatches.length > 0) {
    return femaleLangMatches[0];
  }

  // Non-male voices matching language
  const nonMaleLangMatches = langMatches.filter((v) => {
    const vName = v.name.toLowerCase();
    return !maleKeywords.some((m) => vName.includes(m));
  });

  if (nonMaleLangMatches.length > 0) {
    return nonMaleLangMatches[0];
  }

  // 2. Global female voices across all available languages
  const globalFemaleVoices = voices.filter((v) => {
    const vName = v.name.toLowerCase();
    const isMale = maleKeywords.some((m) => vName.includes(m));
    const isFemale = femaleKeywords.some((k) => vName.includes(k));
    return isFemale && !isMale;
  });

  if (globalFemaleVoices.length > 0) {
    return globalFemaleVoices[0];
  }

  // 3. Fallback to any non-male voice in language
  return nonMaleLangMatches[0] || null;
}

/**
 * Speaks aloud using a strict female voice and specified locale.
 * Sets pitch = 1.15 and rate = 0.96 for a clear, sweet, polite female voice cadence.
 */
export function speakFemaleVoice(
  text: string,
  bcp47: string = 'te-IN',
  options?: { onStart?: () => void; onDone?: () => void; onError?: () => void }
) {
  if (!text) return;

  try {
    // 1. Web SpeechSynthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = bcp47;
      utterance.pitch = 1.15; // Unmistakably female pitch
      utterance.rate = 0.96;

      let started = false;
      let ended = false;

      utterance.onstart = () => {
        if (!started) {
          started = true;
          options?.onStart?.();
        }
      };
      utterance.onend = () => {
        if (!ended) {
          ended = true;
          options?.onDone?.();
        }
      };
      utterance.onerror = (e) => {
        console.warn('SpeechSynthesis error:', e);
        if (!ended) {
          ended = true;
          options?.onDone?.();
        }
      };

      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) {
        // Wait for voices to load before speaking so female voice is assigned
        waitForVoices(400).then((loadedVoices) => {
          const femaleVoice = getFemaleWebVoice(loadedVoices, bcp47);
          if (femaleVoice) {
            utterance.voice = femaleVoice;
          }
          window.speechSynthesis.speak(utterance);
        });
        return;
      }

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
        pitch: 1.15,
        rate: 0.96,
        onStart: options?.onStart,
        onDone: options?.onDone,
        onError: options?.onError,
      });
    } catch {}
  } catch (err) {
    console.warn('Female TTS error:', err);
  }
}

/**
 * Speaks dynamic confirmation in the exact same language the helper just spoke
 */
export function speakDynamicConfirmation({
  helperName,
  patientName,
  isEdit,
  fieldSummary,
  spokenText,
}: {
  helperName: string;
  patientName: string;
  isEdit: boolean;
  fieldSummary?: string;
  spokenText: string;
}): { replyText: string; detectedLang: string } {
  const { lang, bcp47 } = detectSpokenLanguage(spokenText);
  const cleanHelper = helperName.trim().split(/\s+/)[0] || 'Padma';
  const cleanPatient = patientName.trim().split(/\s+/)[0] || 'Patient';

  let replyText = '';

  switch (lang) {
    case 'Telugu':
      replyText = isEdit
        ? `${cleanHelper} గారు, ${cleanPatient} వివరాలు మార్చాను.`
        : `సరే ${cleanHelper} గారు, ${cleanPatient} వివరాలు నమోదు చేశాను.`;
      break;

    case 'Hindi':
      replyText = isEdit
        ? `${cleanHelper} जी, ${cleanPatient} की जानकारी बदल दी गई है।`
        : `ठीक है ${cleanHelper} जी, ${cleanPatient} की जानकारी दर्ज कर दी गई है।`;
      break;

    case 'Tamil':
      replyText = isEdit
        ? `${cleanHelper} அவர்கள், ${cleanPatient} விவரங்கள் மாற்றப்பட்டுள்ளன.`
        : `சரி ${cleanHelper} அவர்கள், ${cleanPatient} விவரங்கள் பதிவு செய்யப்பட்டுள்ளன.`;
      break;

    case 'Kannada':
      replyText = isEdit
        ? `${cleanHelper} ಅವರೇ, ${cleanPatient} ವಿವರಗಳನ್ನು ಬದಲಾಯಿಸಲಾಗಿದೆ.`
        : `ಸರಿ ${cleanHelper} ಅವರೇ, ${cleanPatient} ವಿವರಗಳನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.`;
      break;

    case 'Malayalam':
      replyText = isEdit
        ? `${cleanHelper} ചേച്ചി, ${cleanPatient} വിവരങ്ങൾ മാറ്റി.`
        : `ശരി ${cleanHelper} ചേച്ചി, ${cleanPatient} വിവരങ്ങൾ രേഖപ്പെടുത്തി.`;
      break;

    case 'Bengali':
      replyText = isEdit
        ? `${cleanHelper} দিদি, ${cleanPatient} তথ্য পরিবর্তন করা হয়েছে।`
        : `ঠিক আছে ${cleanHelper} দিদি, ${cleanPatient} তথ্য সংরক্ষণ করা হয়েছে।`;
      break;

    case 'Marathi':
      replyText = isEdit
        ? `${cleanHelper} ताई, ${cleanPatient} माहिती बदलली आहे.`
        : `ठीक आहे ${cleanHelper} ताई, ${cleanPatient} माहिती नोंदवली आहे.`;
      break;

    case 'Gujarati':
      replyText = isEdit
        ? `${cleanHelper} બેન, ${cleanPatient} ની વિગતો બદલી છે.`
        : `બરાબર ${cleanHelper} બેન, ${cleanPatient} ની વિગતો નોંધી લેવામાં આવી છે.`;
      break;

    case 'Punjabi':
      replyText = isEdit
        ? `${cleanHelper} ਜੀ, ${cleanPatient} ਦੇ ਵੇਰਵੇ ਬਦਲ ਦਿੱਤੇ ਗਏ ਹਨ।`
        : `ਠੀਕ ਹੈ ${cleanHelper} ਜੀ, ${cleanPatient} ਦੀ ਜਾਣਕਾਰੀ ਦਰਜ ਕਰ ਲਈ ਗਈ ਹੈ।`;
      break;

    case 'Odia':
      replyText = isEdit
        ? `${cleanHelper} ଅପା, ${cleanPatient} ବିବରଣୀ ବଦଳାଗଲା।`
        : `ଠିକ ଅଛି ${cleanHelper} ଅପା, ${cleanPatient} ବିବରଣୀ ରେକର୍ଡ କରାଯାଇଛି।`;
      break;

    default: // English
      replyText = isEdit
        ? `Done ${cleanHelper} garu, updated ${cleanPatient}'s details.`
        : `Done ${cleanHelper} garu, saved ${cleanPatient}'s record.`;
      break;
  }

  speakFemaleVoice(replyText, bcp47);
  return { replyText, detectedLang: lang };
}

/**
 * Speaks polite female AI greeting when the helper taps the microphone button
 */
export function speakFemaleMicGreeting(helperName: string, lastSpokenText: string = ''): string {
  const { lang, bcp47 } = detectSpokenLanguage(lastSpokenText);
  const cleanHelper = helperName.trim().split(/\s+/)[0] || 'Padma';

  let greeting = '';

  switch (lang) {
    case 'Hindi':
      greeting = `नमस्ते ${cleanHelper} जी, बताइए`;
      break;
    case 'Tamil':
      greeting = `வணக்கம் ${cleanHelper} அவர்கள், சொல்லுங்கள்`;
      break;
    case 'Kannada':
      greeting = `ನಮಸ್ಕಾರ ${cleanHelper} ಅವರೇ, ಹೇಳಿ`;
      break;
    case 'Malayalam':
      greeting = `നമസ്കാരം ${cleanHelper} ചേച്ചി, പറയൂ`;
      break;
    case 'Bengali':
      greeting = `নমস্কার ${cleanHelper} দিদি, বলুন`;
      break;
    case 'Marathi':
      greeting = `नमस्कार ${cleanHelper} ताई, बोला`;
      break;
    case 'English':
      greeting = `Hello ${cleanHelper} garu, please speak`;
      break;
    default: // Telugu (default frontline health setting)
      greeting = `నమస్కారం ${cleanHelper} గారు, చెప్పండి`;
      break;
  }

  speakFemaleVoice(greeting, bcp47);
  return greeting;
}

/**
 * Speaks polite female AI confirmation when navigating between screens hands-free
 */
export function speakNavigationConfirmation({
  helperName,
  targetTab,
  spokenText,
}: {
  helperName: string;
  targetTab: 'records' | 'voice';
  spokenText: string;
}): { replyText: string; detectedLang: string } {
  const { lang, bcp47 } = detectSpokenLanguage(spokenText);
  const cleanHelper = helperName.trim().split(/\s+/)[0] || 'Padma';

  let replyText = '';

  switch (lang) {
    case 'Telugu':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} గారు, మీ రికార్డులు తెరుస్తున్నాను.`
          : `${cleanHelper} గారు, వాయిస్ స్క్రీన్‌కి వచ్చాము.`;
      break;

    case 'Hindi':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} जी, आपके रिकॉर्ड्स खोल रही हूँ।`
          : `${cleanHelper} जी, वॉयस स्क्रीन खोल रही हूँ।`;
      break;

    case 'Tamil':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} அவர்கள், உங்கள் பதிவுகளைத் திறக்கிறேன்.`
          : `${cleanHelper} அவர்கள், குரல் திரையைத் திறக்கிறேன்.`;
      break;

    case 'Kannada':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} ಅವರೇ, ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`
          : `${cleanHelper} ಅವರೇ, ಧ್ವನಿ ಪರದೆಯನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`;
      break;

    case 'Malayalam':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} ചേച്ചി, റെക്കോർഡുകൾ തുറക്കുന്നു.`
          : `${cleanHelper} ചേച്ചി, വോയ്‌സ് സ്‌ക്രീൻ തുറക്കുന്നു.`;
      break;

    case 'Bengali':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} দিদি, আপনার রেকর্ড খুলছি।`
          : `${cleanHelper} দিদি, ভয়েস স্ক্রিন খুলছি।`;
      break;

    case 'Marathi':
      replyText =
        targetTab === 'records'
          ? `${cleanHelper} ताई, तुमचे रेकॉर्ड उघडत आहे.`
          : `${cleanHelper} ताई, व्हॉइस स्क्रीन उघडत आहे.`;
      break;

    default: // English
      replyText =
        targetTab === 'records'
          ? `Opening your records, ${cleanHelper} garu.`
          : `Opening voice screen, ${cleanHelper} garu.`;
      break;
  }

  speakFemaleVoice(replyText, bcp47);
  return { replyText, detectedLang: lang };
}

/**
 * Speaks polite female AI confirmation when querying past date records hands-free
 */
export function speakDateQueryConfirmation({
  helperName,
  date,
  count,
  spokenText,
}: {
  helperName: string;
  date: string;
  count: number;
  spokenText: string;
}): { replyText: string; detectedLang: string } {
  const { lang, bcp47 } = detectSpokenLanguage(spokenText);
  const cleanHelper = helperName.trim().split(/\s+/)[0] || 'Padma';

  let replyText = '';

  switch (lang) {
    case 'Telugu':
      replyText =
        count > 0
          ? `${cleanHelper} గారు, ${date} నాటికి ${count} రికార్డులు ఉన్నాయి. చూపిస్తున్నాను.`
          : `${cleanHelper} గారు, ${date} తేదీకి ఎటువంటి రికార్డులు లేవు.`;
      break;

    case 'Hindi':
      replyText =
        count > 0
          ? `${cleanHelper} जी, ${date} के ${count} रिकॉर्ड मिले हैं। दिखा रही हूँ।`
          : `${cleanHelper} जी, ${date} की तारीख में कोई रिकॉर्ड नहीं मिले।`;
      break;

    case 'Tamil':
      replyText =
        count > 0
          ? `${cleanHelper} அவர்கள், ${date} தேதிக்கான ${count} பதிவுகள் உள்ளன.`
          : `${cleanHelper} அவர்கள், ${date} தேதிக்கு பதிவுகள் எதுவும் இல்லை.`;
      break;

    case 'Kannada':
      replyText =
        count > 0
          ? `${cleanHelper} ಅವರೇ, ${date} ದಿನಾಂಕದ ${count} ದಾಖಲೆಗಳು ಇವೆ.`
          : `${cleanHelper} ಅವರೇ, ${date} ದಿನಾಂಕದ ಯಾವುದೇ ದಾಖಲೆಗಳು ಇಲ್ಲ.`;
      break;

    case 'Malayalam':
      replyText =
        count > 0
          ? `${cleanHelper} ചേച്ചി, ${date} തീയതിയിലെ ${count} റെക്കോർഡുകൾ ഉണ്ട്.`
          : `${cleanHelper} ചേച്ചി, ${date} തീയതിയിൽ റെക്കോർഡുകൾ ഇല്ല.`;
      break;

    case 'Bengali':
      replyText =
        count > 0
          ? `${cleanHelper} দিদি, ${date} তারিখের ${count}টি রেকর্ড পাওয়া গেছে।`
          : `${cleanHelper} দিদি, ${date} তারিখে কোনো রেকর্ড নেই।`;
      break;

    case 'Marathi':
      replyText =
        count > 0
          ? `${cleanHelper} ताई, ${date} तारखेचे ${count} रेकॉर्ड सापडले आहेत.`
          : `${cleanHelper} ताई, ${date} तारखेचे कोणतेही रेकॉर्ड सापडले नाहीत.`;
      break;

    default: // English
      replyText =
        count > 0
          ? `Found ${count} records for ${date}, ${cleanHelper} garu. Displaying them now.`
          : `No records found for ${date}, ${cleanHelper} garu.`;
      break;
  }

  speakFemaleVoice(replyText, bcp47);
  return { replyText, detectedLang: lang };
}

/**
 * Speaks polite female AI confirmation when triggering hands-free Excel export
 */
export function speakExportConfirmation({
  helperName,
  date,
  spokenText,
}: {
  helperName: string;
  date: string;
  spokenText: string;
}): { replyText: string; detectedLang: string } {
  const { lang, bcp47 } = detectSpokenLanguage(spokenText);
  const cleanHelper = helperName.trim().split(/\s+/)[0] || 'Padma';

  let replyText = '';

  switch (lang) {
    case 'Telugu':
      replyText = `${cleanHelper} గారు, ${date} నాటి ఎక్సెల్ ఫైల్ డౌన్‌లోడ్ చేశాను.`;
      break;

    case 'Hindi':
      replyText = `${cleanHelper} जी, ${date} की एक्सेल फ़ाइल डाउनलोड कर दी गई है।`;
      break;

    case 'Tamil':
      replyText = `${cleanHelper} அவர்கள், ${date} எக்செல் கோப்பு பதிவிறக்கம் செய்யப்பட்டது.`;
      break;

    case 'Kannada':
      replyText = `${cleanHelper} ಅವರೇ, ${date} ಎಕ್ಸೆಲ್ ಫೈಲ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ.`;
      break;

    case 'Malayalam':
      replyText = `${cleanHelper} ചേച്ചി, ${date} എക്സെൽ ഫയൽ ഡൗൺലോഡ് ചെയ്തു.`;
      break;

    case 'Bengali':
      replyText = `${cleanHelper} দিদি, ${date} তারিখের এক্সেল ফাইল ডাউনলোড করা হয়েছে।`;
      break;

    case 'Marathi':
      replyText = `${cleanHelper} ताई, ${date} ची एक्सेल फाईल डाऊनलोड केली आहे.`;
      break;

    default: // English
      replyText = `Exported Excel file for ${date}, ${cleanHelper} garu.`;
      break;
  }

  speakFemaleVoice(replyText, bcp47);
  return { replyText, detectedLang: lang };
}

/**
 * Speaks polite female cultural greeting immediately after Helper account creation
 * (e.g. Telugu: "నమస్కారం రవి గారు", Hindi: "नमस्ते रवि जी", English: "Namaskaram Ravi garu")
 */
export function speakOnboardingWelcome(
  helperName: string,
  lang: string = 'Telugu',
  bcp47: string = 'te-IN'
): string {
  const cleanName = helperName.trim().split(/\s+/)[0] || 'Padma';
  let greeting = '';

  switch (lang) {
    case 'Hindi':
      greeting = `नमस्ते ${cleanName} जी`;
      break;
    case 'Tamil':
      greeting = `வணக்கம் ${cleanName} அவர்கள்`;
      break;
    case 'Kannada':
      greeting = `ನಮಸ್ಕಾರ ${cleanName} ಅವರೇ`;
      break;
    case 'Bengali':
      greeting = `নমস্কার ${cleanName} দিদি`;
      break;
    case 'Marathi':
      greeting = `नमस्कार ${cleanName} ताई`;
      break;
    case 'English':
      greeting = `Namaskaram ${cleanName} garu`;
      break;
    default: // Telugu
      greeting = `నమస్కారం ${cleanName} గారు`;
      break;
  }

  speakFemaleVoice(greeting, bcp47);
  return greeting;
}

/**
 * Full warm startup greeting spoken when the app opens or existing Helper returns.
 * Never just "Padma", but a full polite greeting in her preferred language.
 */
export function speakStartupGreeting(
  helperName: string,
  lang: string = 'Telugu',
  bcp47: string = 'te-IN',
  options?: { onStart?: () => void; onDone?: () => void }
): string {
  const cleanName = helperName.trim().split(/\s+/)[0] || 'Padma';
  let greeting = '';

  switch (lang) {
    case 'Hindi':
      greeting = `नमस्ते ${cleanName} जी! मैं तैयार हूँ, बताइए आज क्या मदद करूँ?`;
      break;
    case 'Tamil':
      greeting = `வணக்கம் ${cleanName} அவர்களே! நான் தயாராக உள்ளேன், சொல்லுங்கள் இன்று என்ன உதவி செய்ய வேண்டும்?`;
      break;
    case 'Kannada':
      greeting = `ನಮಸ್ಕಾರ ${cleanName} ಅವರೇ! ನಾನು ಸಿದ್ಧವಾಗಿದ್ದೇನೆ, ತಿಳಿಸಿ ಇಂದು ಏನು ಸಹಾಯ ಮಾಡಬೇಕು?`;
      break;
    case 'Bengali':
      greeting = `নমস্কার ${cleanName} দিদি! আমি প্রস্তুত, বলুন আজ কি সাহায্য করতে পারি?`;
      break;
    case 'Marathi':
      greeting = `नमस्कार ${cleanName} ताई! मी तयार आहे, सांगा आज काय मदत करू?`;
      break;
    case 'English':
      greeting = `Namaskaram ${cleanName} garu! I am ready. Tell me how I can help you today.`;
      break;
    default: // Telugu
      greeting = `నమస్కారం ${cleanName} గారు! నేను సిద్ధంగా ఉన్నాను, చెప్పండి ఏమి సహాయం చేయాలి?`;
      break;
  }

  speakFemaleVoice(greeting, bcp47, options);
  return greeting;
}
