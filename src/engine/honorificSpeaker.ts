// Culturally Respectful AI Voice Engine for Frontline Health Helpers
// Covers all 22 Scheduled Indian Languages + Indian English

export type RegionalLangCode = string;

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  honorific: string;
  greeting: string;
  promptSuffix: string;
  bcp47: string;
}

export const ALL_INDIAN_LANGUAGES: LanguageOption[] = [
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', honorific: 'garu', greeting: 'Namaskaram', promptSuffix: 'cheppandi', bcp47: 'te-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी', honorific: 'ji', greeting: 'Namaste', promptSuffix: 'bataiye', bcp47: 'hi-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', honorific: 'avargal', greeting: 'Vanakkam', promptSuffix: 'sollunga', bcp47: 'ta-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', honorific: 'avare', greeting: 'Namaskara', promptSuffix: 'heli', bcp47: 'kn-IN' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', honorific: 'chechi', greeting: 'Namaskaram', promptSuffix: 'parayoo', bcp47: 'ml-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', honorific: 'tai', greeting: 'Namaskar', promptSuffix: 'bola', bcp47: 'mr-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', honorific: 'didi', greeting: 'Nomoshkar', promptSuffix: 'bolun', bcp47: 'bn-IN' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', honorific: 'ben', greeting: 'Namaste', promptSuffix: 'bolo', bcp47: 'gu-IN' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', honorific: 'ji', greeting: 'Sat Sri Akal', promptSuffix: 'dasso', bcp47: 'pa-IN' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', honorific: 'apa', greeting: 'Namaskar', promptSuffix: 'kahantu', bcp47: 'or-IN' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া', honorific: 'baideu', greeting: 'Nomoskar', promptSuffix: 'kok', bcp47: 'as-IN' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', honorific: 'sahiba', greeting: 'Adaab', promptSuffix: 'farmaiye', bcp47: 'ur-IN' },
  { code: 'mai', label: 'Maithili', nativeLabel: 'मैथिली', honorific: 'didi', greeting: 'Pranam', promptSuffix: 'kahu', bcp47: 'hi-IN' },
  { code: 'sat', label: 'Santali', nativeLabel: 'ᱥᱟᱱᱛᱟᱲᱤ', honorific: 'gomke', greeting: 'Johar', promptSuffix: 'lai me', bcp47: 'en-IN' },
  { code: 'ks', label: 'Kashmiri', nativeLabel: 'कॉशुर', honorific: 'ji', greeting: 'Salam', promptSuffix: 'waniv', bcp47: 'ur-IN' },
  { code: 'ne', label: 'Nepali', nativeLabel: 'नेपाली', honorific: 'didi', greeting: 'Namaste', promptSuffix: 'bhanus', bcp47: 'ne-NP' },
  { code: 'sd', label: 'Sindhi', nativeLabel: 'سنڌي', honorific: 'bhabhi', greeting: 'Pranam', promptSuffix: 'chavo', bcp47: 'hi-IN' },
  { code: 'kok', label: 'Konkani', nativeLabel: 'कोंकणी', honorific: 'tai', greeting: 'Namaskar', promptSuffix: 'sanga', bcp47: 'mr-IN' },
  { code: 'doi', label: 'Dogri', nativeLabel: 'डोगरी', honorific: 'ji', greeting: 'Namaste', promptSuffix: 'aakho', bcp47: 'hi-IN' },
  { code: 'mni', label: 'Manipuri', nativeLabel: 'ꯃꯩꯇꯩꯂꯣꯟ', honorific: 'cheche', greeting: 'Khurumjari', promptSuffix: 'haiyu', bcp47: 'en-IN' },
  { code: 'brx', label: 'Bodo', nativeLabel: 'बर’', honorific: 'aada', greeting: 'Kulumbai', promptSuffix: 'khona', bcp47: 'en-IN' },
  { code: 'sa', label: 'Sanskrit', nativeLabel: 'संस्कृतम्', honorific: 'mahodaye', greeting: 'Namaskara', promptSuffix: 'vadatu', bcp47: 'sa-IN' },
  { code: 'en', label: 'English', nativeLabel: 'English', honorific: 'garu', greeting: 'Hello', promptSuffix: 'please speak', bcp47: 'en-IN' },
];

export const REGIONAL_LANGUAGES = ALL_INDIAN_LANGUAGES;

/**
 * Finds language option by code or label name
 */
export function getLanguageOption(langIdentifier: string): LanguageOption {
  if (!langIdentifier) return ALL_INDIAN_LANGUAGES[0];
  const query = langIdentifier.trim().toLowerCase();
  const found = ALL_INDIAN_LANGUAGES.find(
    (l) => l.code.toLowerCase() === query || l.label.toLowerCase() === query || l.nativeLabel.toLowerCase() === query
  );
  return found || ALL_INDIAN_LANGUAGES[0];
}

/**
 * Returns regional greeting word (e.g. "Namaskaram" for te, "Namaste" for hi)
 */
export function getRegionalGreeting(langIdentifier: string = 'te'): string {
  return getLanguageOption(langIdentifier).greeting;
}

/**
 * Formats helper's name with their regional respectful honorific
 * (e.g. "Padma" -> "Padma garu" in Telugu, "Padma ji" in Hindi)
 */
export function formatRespectfulName(fullName: string, langIdentifier: string = 'te'): string {
  if (!fullName) return 'Padma garu';
  const firstName = fullName.trim().split(/\s+/)[0];
  const capitalized = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

  // If already contains honorific, avoid double honorific
  if (/\b(garu|ji|avargal|avare|didi|chechi|tai|ben|apa|baideu|sahiba|madam)\b/i.test(fullName)) {
    return fullName;
  }

  const lang = getLanguageOption(langIdentifier);
  return `${capitalized} ${lang.honorific}`;
}

/**
 * Speaks aloud warm, polite clinical voice prompts using expo-speech or Web SpeechSynthesis.
 * Requires 0 API keys.
 */
export function speakVoiceFeedback(text: string, langIdentifier: string = 'te') {
  if (!text) return;
  const langConfig = getLanguageOption(langIdentifier);

  try {
    // Web Speech API
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langConfig.bcp47;
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
      return;
    }

    // Native Mobile (Android/iOS via expo-speech)
    try {
      const Speech = require('expo-speech');
      Speech.stop();
      Speech.speak(text, {
        language: langConfig.bcp47,
        pitch: 1.05,
        rate: 0.95,
      });
    } catch {}
  } catch (err) {
    console.warn('TTS error:', err);
  }
}

/**
 * Polite greeting immediately spoken when helper taps the 🎙️ mic button
 * e.g. "Namaskaram Padma garu, cheppandi" (Telugu) or "Namaste Padma ji, bataiye" (Hindi)
 */
export function speakMicGreeting(fullName: string, langIdentifier: string = 'te') {
  const lang = getLanguageOption(langIdentifier);
  const respectful = formatRespectfulName(fullName, langIdentifier);
  const text = `${lang.greeting} ${respectful}, ${lang.promptSuffix}`;
  speakVoiceFeedback(text, langIdentifier);
  return text;
}

/**
 * Polite confirmation spoken after a successful compound voice edit
 */
export function speakCompoundEditConfirmation(
  fullName: string,
  patientName: string,
  summary: string,
  langIdentifier: string = 'te'
) {
  const respectful = formatRespectfulName(fullName, langIdentifier);
  const text = `Done ${respectful}, updated ${patientName}'s ${summary}.`;
  speakVoiceFeedback(text, langIdentifier);
  return text;
}
