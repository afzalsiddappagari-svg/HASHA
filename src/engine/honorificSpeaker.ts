import { Platform } from 'react-native';

export type RegionalLangCode = 'te' | 'hi' | 'ta' | 'kn' | 'mr' | 'bn' | 'or' | 'en' | 'auto';

export interface LanguageOption {
  code: RegionalLangCode;
  label: string;
  nativeLabel: string;
  honorific: string;
  greeting: string;
  bcp47: string;
}

export const REGIONAL_LANGUAGES: LanguageOption[] = [
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', honorific: 'garu', greeting: 'Namaskaram', bcp47: 'te-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी', honorific: 'ji', greeting: 'Namaste', bcp47: 'hi-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', honorific: 'avargal', greeting: 'Vanakkam', bcp47: 'ta-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', honorific: 'avare', greeting: 'Namaskara', bcp47: 'kn-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', honorific: 'ji', greeting: 'Namaskar', bcp47: 'mr-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', honorific: 'didi', greeting: 'Nomoshkar', bcp47: 'bn-IN' },
  { code: 'en', label: 'English', nativeLabel: 'Indian English', honorific: 'garu', greeting: 'Namaskaram', bcp47: 'en-IN' },
  { code: 'auto', label: 'Auto-Detect', nativeLabel: 'Pan-India Auto', honorific: 'garu', greeting: 'Namaskaram', bcp47: 'en-IN' },
];

/**
 * Extracts first name and appends the culturally respectful regional honorific
 */
export function formatRespectfulName(fullName: string, preferredLang: RegionalLangCode = 'te'): string {
  if (!fullName) return 'Padma garu';
  
  // Extract first name (e.g. "Padma Rani" -> "Padma")
  const firstName = fullName.trim().split(/\s+/)[0];
  const capitalized = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

  // If already contains honorific, avoid duplicate
  if (/\b(garu|ji|avargal|avare|didi|madam)\b/i.test(fullName)) {
    return fullName;
  }

  const langConfig = REGIONAL_LANGUAGES.find((l) => l.code === preferredLang) || REGIONAL_LANGUAGES[0];
  return `${capitalized} ${langConfig.honorific}`;
}

export function getRegionalGreeting(preferredLang: RegionalLangCode = 'te'): string {
  const langConfig = REGIONAL_LANGUAGES.find((l) => l.code === preferredLang) || REGIONAL_LANGUAGES[0];
  return langConfig.greeting;
}

// Global speech mute state
let isSpeechMuted = false;

export function setSpeechMuteState(muted: boolean) {
  isSpeechMuted = muted;
}

export function getSpeechMuteState(): boolean {
  return isSpeechMuted;
}

/**
 * Speaks aloud warm, polite clinical confirmations using expo-speech or Web SpeechSynthesis
 * Requires zero secret API keys.
 */
export function speakVoiceFeedback(text: string, preferredLang: RegionalLangCode = 'te') {
  if (isSpeechMuted || !text) return;

  const langConfig = REGIONAL_LANGUAGES.find((l) => l.code === preferredLang) || REGIONAL_LANGUAGES[0];

  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any pending speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langConfig.bcp47;
      utterance.rate = 0.95; // slightly slower, polite outdoor cadence
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
      return;
    }

    // Native Mobile (Android/iOS) via expo-speech
    try {
      const Speech = require('expo-speech');
      Speech.stop();
      Speech.speak(text, {
        language: langConfig.bcp47,
        pitch: 1.05,
        rate: 0.95,
      });
    } catch (e) {
      // Graceful fallback if native speech module fails
    }
  } catch (err) {
    console.warn('Text-to-speech feedback error:', err);
  }
}

/**
 * Pre-defined polite clinical spoken templates
 */
export const audioPrompts = {
  welcome: (fullName: string, preferredLang: RegionalLangCode = 'te') => {
    const respectful = formatRespectfulName(fullName, preferredLang);
    const greeting = getRegionalGreeting(preferredLang);
    return `${greeting} ${respectful}! Welcome to HASHA. Your register is ready.`;
  },
  visitAdded: (fullName: string, patientName: string, houseNo: string, isHighRisk: boolean, preferredLang: RegionalLangCode = 'te') => {
    const respectful = formatRespectfulName(fullName, preferredLang);
    const riskStatus = isHighRisk ? 'marked High Risk. Immediate referral recorded.' : 'marked Routine.';
    return `Thank you ${respectful}. Saved ${patientName}, ${houseNo}, ${riskStatus}`;
  },
  voiceEditApplied: (fullName: string, patientName: string, summary: string, preferredLang: RegionalLangCode = 'te') => {
    const respectful = formatRespectfulName(fullName, preferredLang);
    return `Done ${respectful}. Updated ${patientName}'s ${summary}.`;
  },
};
