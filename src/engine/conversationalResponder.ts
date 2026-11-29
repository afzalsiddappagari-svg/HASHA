// ChatGPT-Style Conversational Responder Engine for HASHA
// 100% Local • Zero API Keys • Multilingual Dynamic Female Voice
// Handles: Greetings, Live Summaries, Hands-Free Navigation, Date Lookups,
// Excel Exports, Two-Step Record Updates, Single-Step Entries & Untouchable Onboarding

import { detectSpokenLanguage, speakFemaleVoice } from './femaleVoiceEngine';
import {
  parseVoiceInput,
  parseOnboardingSpeech,
  ParsedVoiceResult,
} from './voiceParser';

export interface ConversationalResponse {
  intent:
    | 'GREETING'
    | 'SUMMARY'
    | 'OPEN_RECORDS'
    | 'OPEN_VOICE'
    | 'QUERY_DATE'
    | 'EXPORT_EXCEL'
    | 'TWO_STEP_UPDATE_PROMPT'
    | 'RECORD_SAVED'
    | 'RECORD_UPDATED'
    | 'ONBOARDING'
    | 'UNKNOWN';
  replyText: string;
  detectedLang: string;
  bcp47: string;
  targetDate?: string;
  recordCount?: number;
  highRiskCount?: number;
  patientName?: string;
  fieldSummary?: string;
}

export interface TurnContext {
  rawTranscript: string;
  isLoggedIn: boolean;
  helperName: string;
  registeredHelper: any;
  records: any[];
  selectedDate: string;
  pendingTwoStepIntent?: string | null;
  onNavigateTab?: (tab: 'voice' | 'records') => void;
  onSetDate?: (date: string) => void;
  onAddRecord?: (record: any) => Promise<boolean>;
  onCompoundUpdate?: (params: {
    patientName?: string;
    mobileNumber?: string;
    updates: any;
  }) => Promise<{ found: boolean; record?: any }>;
  onExportExcel?: () => void;
  onRegisterHelper?: (payload: any) => Promise<boolean>;
  onSpeechStart?: () => void;
  onSpeechDone?: () => void;
}

/**
 * Main conversational dispatcher that processes speech turn-by-turn
 */
export async function handleConversationalTurn(ctx: TurnContext): Promise<ConversationalResponse> {
  const {
    rawTranscript,
    isLoggedIn,
    helperName,
    records,
    selectedDate,
    pendingTwoStepIntent,
    onNavigateTab,
    onSetDate,
    onAddRecord,
    onCompoundUpdate,
    onExportExcel,
    onRegisterHelper,
    onSpeechStart,
    onSpeechDone,
  } = ctx;

  const trimmed = rawTranscript.trim();
  const lower = trimmed.toLowerCase();
  const { lang, bcp47 } = detectSpokenLanguage(trimmed);
  const cleanHelper = (helperName || 'Padma').trim().split(/\s+/)[0] || 'Padma';

  const speak = (text: string) => {
    speakFemaleVoice(text, bcp47, {
      onStart: onSpeechStart,
      onDone: onSpeechDone,
    });
  };

  // =========================================================================
  // 1. UNTOUCHABLE ONBOARDING (When Helper is not logged in / not registered)
  // =========================================================================
  if (!isLoggedIn) {
    const onboarding = parseOnboardingSpeech(trimmed);
    if (onboarding.fullName && onboarding.mobileNumber && onboarding.uniqueId && onRegisterHelper) {
      const ok = await onRegisterHelper({
        fullName: onboarding.fullName,
        uniqueId: onboarding.uniqueId,
        mobileNumber: onboarding.mobileNumber,
        preferredLang: onboarding.detectedLang,
        primaryLang: onboarding.bcp47,
      });

      if (ok) {
        let reply = '';
        switch (onboarding.detectedLang) {
          case 'Telugu':
            reply = `నమస్కారం ${onboarding.fullName} గారు! మీ అకౌంట్ క్రియేట్ అయింది. హ్యాండ్స్-ఫ్రీ వాయిస్ ప్రారంభమైంది.`;
            break;
          case 'Hindi':
            reply = `नमस्ते ${onboarding.fullName} जी! आपका अकाउंट बन चुका है। अब आप बोलकर रिकॉर्ड्स लिखवा सकती हैं।`;
            break;
          case 'Tamil':
            reply = `வணக்கம் ${onboarding.fullName} அவர்களே! உங்கள் கணக்கு உருவாக்கப்பட்டது. நீங்கள் பேசலாம்.`;
            break;
          case 'Kannada':
            reply = `ನಮಸ್ಕಾರ ${onboarding.fullName} ಅವರೇ! ನಿಮ್ಮ ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ. ನೀವು ಮಾತನಾಡಬಹುದು.`;
            break;
          default:
            reply = `Welcome ${onboarding.fullName} garu! Your account is ready and hands-free voice is active.`;
            break;
        }

        speakFemaleVoice(reply, onboarding.bcp47, {
          onStart: onSpeechStart,
          onDone: onSpeechDone,
        });

        return {
          intent: 'ONBOARDING',
          replyText: reply,
          detectedLang: onboarding.detectedLang,
          bcp47: onboarding.bcp47,
          patientName: onboarding.fullName,
        };
      }
    }
  }

  // =========================================================================
  // 2. TOP-LEVEL GREETING & SMALL TALK INTENT ("Hello", "Namaskaram", "Ela unnav", "Kaise ho")
  // =========================================================================
  const lowerWithoutPunct = lower.replace(/[.,!?;:]/g, '').trim();
  const greetingTriggers = [
    'hello', 'hi', 'hey', 'namaskaram', 'namaskaramu', 'namaste', 'namaskar',
    'vanakkam', 'namaskara', 'nomoshkar', 'pranam',
    'ela unnav', 'ela unnaru', 'bagunnava', 'bagunnara', 'em chestunnav',
    'kaise ho', 'kaisi ho', 'kya haal hai', 'sab theek',
    'are you there', 'can you hear me', 'are you listening',
    'good morning', 'good afternoon', 'good evening',
    'eppadi irukkeenga', 'hegiddeera'
  ];

  const isGreeting = greetingTriggers.some(
    (g) =>
      lowerWithoutPunct === g ||
      lowerWithoutPunct.startsWith(g + ' ') ||
      lowerWithoutPunct.endsWith(' ' + g) ||
      lowerWithoutPunct.includes(g)
  );

  if (isGreeting) {
    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `నమస్కారం ${cleanHelper} గారు! నేను బాగున్నాను, మీ మాట స్పష్టంగా వినిపిస్తోంది. పేషెంట్ వివరాలు చెప్పండి.`;
        break;
      case 'Hindi':
        reply = `नमस्ते ${cleanHelper} जी! मैं आपकी बात सुन रही हूँ। बताइए किस मरीज़ की जानकारी दर्ज करनी है?`;
        break;
      case 'Tamil':
        reply = `வணக்கம் ${cleanHelper} அவர்களே! உங்கள் குரல் தெளிவாக கேட்கிறது. நோயாளி விவரங்களை சொல்லுங்கள்.`;
        break;
      case 'Kannada':
        reply = `ನಮಸ್ಕಾರ ${cleanHelper} ಅವರೇ! ನಿಮ್ಮ ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳುತ್ತಿದೆ. ರೋಗಿಯ ವಿವರಗಳನ್ನು ತಿಳಿಸಿ.`;
        break;
      case 'Bengali':
        reply = `নমস্কার ${cleanHelper} দিদি! আমি আপনার কথা স্পষ্ট শুনতে পাচ্ছি। রোগীর তথ্য বলুন।`;
        break;
      case 'Marathi':
        reply = `नमस्कार ${cleanHelper} ताई! मला तुमचा आवाज स्पष्ट येतो आहे. रुग्णाचे तपशील सांगा.`;
        break;
      default: // English
        reply = `Hello ${cleanHelper} garu! Yes, I can hear you clearly. Tell me patient details, or say Records open cheyyi.`;
        break;
    }

    speak(reply);
    return {
      intent: 'GREETING',
      replyText: reply,
      detectedLang: lang,
      bcp47,
    };
  }

  // =========================================================================
  // 3. TWO-STEP UPDATE RESUME (If previous turn asked "Whose record to update?")
  // =========================================================================
  if (pendingTwoStepIntent === 'UPDATE_PROMPT' && onCompoundUpdate) {
    const parsed = parseVoiceInput(trimmed, selectedDate);
    const candidateName = parsed.targetName || parsed.record?.patientName;
    const candidateMobile = parsed.targetMobile || parsed.record?.mobileNumber;

    if (candidateName) {
      const updateResult = await onCompoundUpdate({
        patientName: candidateName,
        mobileNumber: candidateMobile,
        updates: parsed.record || {},
      });

      let reply = '';
      if (updateResult.found) {
        switch (lang) {
          case 'Telugu':
            reply = `${cleanHelper} గారు, ${candidateName} వివరాలు మార్చాను.`;
            break;
          case 'Hindi':
            reply = `${cleanHelper} जी, ${candidateName} का रिकॉर्ड अपडेट हो गया है।`;
            break;
          case 'Tamil':
            reply = `${cleanHelper} அவர்களே, ${candidateName} விவரங்கள் மாற்றப்பட்டன.`;
            break;
          case 'Kannada':
            reply = `${cleanHelper} ಅವರೇ, ${candidateName} ವಿವರಗಳು ಬದಲಾಗಿವೆ.`;
            break;
          default:
            reply = `${cleanHelper} garu, updated records for ${candidateName}.`;
            break;
        }
      } else {
        switch (lang) {
          case 'Telugu':
            reply = `${cleanHelper} గారు, ఆ పేరుతో రికార్డు కనిపించలేదు.`;
            break;
          case 'Hindi':
            reply = `${cleanHelper} जी, उस नाम का रिकॉर्ड नहीं मिला।`;
            break;
          default:
            reply = `${cleanHelper} garu, record not found.`;
            break;
        }
      }

      speak(reply);
      return {
        intent: 'RECORD_UPDATED',
        replyText: reply,
        detectedLang: lang,
        bcp47,
        patientName: candidateName,
      };
    }
  }

  // =========================================================================
  // 3. HANDS-FREE TAB SWITCHING: OPEN RECORDS / OPEN VOICE
  // =========================================================================
  const openRecordsTriggers = [
    'open records', 'show records', 'go to records', 'view records',
    'records open cheyyi', 'records chupinchu', 'records choopinchu', 'records pettu',
    'records dikhao', 'records kholo', 'records dikha do',
    'records kaattu', 'records paaru',
    'records nodi', 'records thorisi',
  ];
  if (openRecordsTriggers.some((t) => lower.includes(t))) {
    onNavigateTab?.('records');
    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `రికార్డులు చూపిస్తున్నాను, ${cleanHelper} గారు.`;
        break;
      case 'Hindi':
        reply = `रिकॉर्ड्स दिखा रही हूँ, ${cleanHelper} जी।`;
        break;
      case 'Tamil':
        reply = `பதிவுகளை காட்டுகிறேன், ${cleanHelper} அவர்களே.`;
        break;
      case 'Kannada':
        reply = `ದಾಖಲೆಗಳನ್ನು ತೋರಿಸುತ್ತಿದ್ದೇನೆ, ${cleanHelper} ಅವರೇ.`;
        break;
      default:
        reply = `Opening your records, ${cleanHelper} garu.`;
        break;
    }
    speak(reply);
    return { intent: 'OPEN_RECORDS', replyText: reply, detectedLang: lang, bcp47 };
  }

  const openVoiceTriggers = [
    'open voice', 'back to voice', 'go to voice', 'voice assistant',
    'voice open cheyyi', 'voice chupinchu', 'mic open cheyyi', 'voice ki vellu',
    'voice screen dikhao', 'voice kholo',
    'voice screen kaattu',
  ];
  if (openVoiceTriggers.some((t) => lower.includes(t))) {
    onNavigateTab?.('voice');
    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `వాయిస్ అసిస్టెంట్‌కి వచ్చాము, ${cleanHelper} గారు. మీరు చెప్పే రోగి వివరాలు వింటున్నాను.`;
        break;
      case 'Hindi':
        reply = `वॉयस स्क्रीन पर आ गए हैं, ${cleanHelper} जी। मैं सुन रही हूँ।`;
        break;
      case 'Tamil':
        reply = `குரல் உதவியாளருக்கு வந்தாச்சு, ${cleanHelper} அவர்களே.`;
        break;
      case 'Kannada':
        reply = `ಧ್ವನಿ ಪರದೆಗೆ ಬಂದಿದ್ದೇವೆ, ${cleanHelper} ಅವರೇ.`;
        break;
      default:
        reply = `Switched back to voice assistant, ${cleanHelper} garu. I am listening.`;
        break;
    }
    speak(reply);
    return { intent: 'OPEN_VOICE', replyText: reply, detectedLang: lang, bcp47 };
  }

  // =========================================================================
  // 4. HANDS-FREE EXCEL EXPORT
  // =========================================================================
  const exportTriggers = [
    'export excel', 'excel export', 'download excel', 'excel download',
    'excel download cheyyi', 'sheet download cheyyi', 'excel pampinchu',
    'excel download karo', 'sheet download karo', 'excel bhejo',
    'excel download pannu',
  ];
  if (exportTriggers.some((t) => lower.includes(t))) {
    onExportExcel?.();
    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `ఎక్సెల్ షీట్ డౌన్‌లోడ్ చేస్తున్నాను, ${cleanHelper} గారు.`;
        break;
      case 'Hindi':
        reply = `एक्सेल फाइल डाउनलोड कर रही हूँ, ${cleanHelper} जी।`;
        break;
      case 'Tamil':
        reply = `எக்செல் பதிவிறக்கம் செய்யப்படுகிறது, ${cleanHelper} அவர்களே.`;
        break;
      case 'Kannada':
        reply = `ಎಕ್ಸೆಲ್ ಡೌನ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ, ${cleanHelper} ಅವರೇ.`;
        break;
      default:
        reply = `Downloading your Excel spreadsheet, ${cleanHelper} garu.`;
        break;
    }
    speak(reply);
    return { intent: 'EXPORT_EXCEL', replyText: reply, detectedLang: lang, bcp47 };
  }

  // =========================================================================
  // 5. HANDS-FREE DATE-FILTER LOOKUP
  // =========================================================================
  const parsedInput = parseVoiceInput(trimmed, selectedDate);
  if (parsedInput.mode === 'QUERY_DATE_RECORDS' && parsedInput.targetDate) {
    const targetDate = parsedInput.targetDate;
    onNavigateTab?.('records');
    onSetDate?.(targetDate);

    // Count records for date
    const count = records.filter((r) => r.date === targetDate).length;
    let reply = '';
    if (count > 0) {
      switch (lang) {
        case 'Telugu':
          reply = `${targetDate} తేదీన మొత్తం ${count} రికార్డులు ఉన్నాయి, ${cleanHelper} గారు.`;
          break;
        case 'Hindi':
          reply = `${targetDate} को कुल ${count} रिकॉर्ड्स मिले हैं, ${cleanHelper} जी।`;
          break;
        case 'Tamil':
          reply = `${targetDate} அன்று ${count} பதிவுகள் உள்ளன, ${cleanHelper} அவர்களே.`;
          break;
        case 'Kannada':
          reply = `${targetDate} ರಂದು ${count} ದಾಖಲೆಗಳು ಇವೆ, ${cleanHelper} ಅವರೇ.`;
          break;
        default:
          reply = `Found ${count} records for ${targetDate}, ${cleanHelper} garu.`;
          break;
      }
    } else {
      switch (lang) {
        case 'Telugu':
          reply = `${targetDate} తేదీకి ఎటువంటి రికార్డులు నమోదు కాలేదు, ${cleanHelper} గారు.`;
          break;
        case 'Hindi':
          reply = `${targetDate} के लिए कोई रिकॉर्ड उपलब्ध नहीं है, ${cleanHelper} जी।`;
          break;
        default:
          reply = `No records found for ${targetDate}, ${cleanHelper} garu.`;
          break;
      }
    }

    speak(reply);
    return {
      intent: 'QUERY_DATE',
      replyText: reply,
      detectedLang: lang,
      bcp47,
      targetDate,
      recordCount: count,
    };
  }

  // =========================================================================
  // 6. LIVE REGISTER COUNTS & HIGH-RISK SUMMARY
  // =========================================================================
  const summaryTriggers = [
    'summary', 'records count', 'total records', 'how many records', 'patient count',
    'enni records', 'recordlu enni', 'high risk summary', 'high risk enni',
    'kitne records', 'kitne mareez', 'high risk kitne',
    'ethanai records', 'ethanai per',
    'eshtu records',
  ];
  if (summaryTriggers.some((t) => lower.includes(t))) {
    const todayRecords = records.filter((r) => r.date === selectedDate || !selectedDate);
    const totalCount = todayRecords.length;
    const highRiskCount = todayRecords.filter(
      (r) => r.highRiskFlag || (r.bpSystolic && r.bpSystolic >= 140) || (r.hb && r.hb < 9)
    ).length;

    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `${cleanHelper} గారు, ఈరోజు మొత్తం ${totalCount} రికార్డులు ఉన్నాయి. ఇందులో ${highRiskCount} హై-రిస్క్ కేసులు ఉన్నాయి.`;
        break;
      case 'Hindi':
        reply = `${cleanHelper} जी, आज कुल ${totalCount} मरीज दर्ज हैं। इनमें ${highRiskCount} हाई-रिस्क मरीज हैं।`;
        break;
      case 'Tamil':
        reply = `${cleanHelper} அவர்களே, இன்று மொத்தம் ${totalCount} பதிவுகள் உள்ளன. இதில் ${highRiskCount} அதிக ஆபத்து நோயாளிகள்.`;
        break;
      case 'Kannada':
        reply = `${cleanHelper} ಅವರೇ, ಇಂದು ಒಟ್ಟು ${totalCount} ದಾಖಲೆಗಳಿವೆ. ಇದರಲ್ಲಿ ${highRiskCount} ಹೈ-ರಿಸ್ಕ್ ಪ್ರಕರಣಗಳಿವೆ.`;
        break;
      default:
        reply = `${cleanHelper} garu, today there are ${totalCount} total records, including ${highRiskCount} high-risk patients.`;
        break;
    }

    speak(reply);
    return {
      intent: 'SUMMARY',
      replyText: reply,
      detectedLang: lang,
      bcp47,
      recordCount: totalCount,
      highRiskCount,
    };
  }

  // =========================================================================
  // 7. TWO-STEP UPDATE INITIATION ("records update cheyyi" without patient name)
  // =========================================================================
  const bareUpdateTriggers = [
    'update records', 'update record', 'records update cheyyi', 'record marchu',
    'update cheyyi', 'record update karo', 'update karo', 'badlo', 'maatru',
  ];
  const isBareUpdate =
    bareUpdateTriggers.some((t) => lower.includes(t)) &&
    !lower.includes('age') &&
    !lower.includes('bp') &&
    !lower.includes('symptoms');

  if (isBareUpdate) {
    let reply = '';
    switch (lang) {
      case 'Telugu':
        reply = `ఎవరి రికార్డ్ మార్చాలి? పేషెంట్ పేరు మరియు మొబైల్ నంబర్ చెప్పండి, ${cleanHelper} గారు.`;
        break;
      case 'Hindi':
        reply = `किस मरीज का रिकॉर्ड अपडेट करना है? नाम और मोबाइल नंबर बताइए, ${cleanHelper} जी।`;
        break;
      case 'Tamil':
        reply = `யாரது பதிவை மாற்ற வேண்டும்? நோயாளியின் பெயரையும் மொபைல் எண்ணையும் சொல்லுங்கள்.`;
        break;
      case 'Kannada':
        reply = `ಯಾರ ದಾಖಲೆ ಬದಲಿಸಬೇಕು? ರೋಗಿಯ ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ತಿಳಿಸಿ.`;
        break;
      default:
        reply = `Whose record should I update? Please speak the patient name and mobile number, ${cleanHelper} garu.`;
        break;
    }

    speak(reply);
    return {
      intent: 'TWO_STEP_UPDATE_PROMPT',
      replyText: reply,
      detectedLang: lang,
      bcp47,
    };
  }

  // =========================================================================
  // 9. PATIENT ENTRY OR COMPOUND EDIT VIA VOICE PARSER
  // =========================================================================
  if (parsedInput.mode === 'EDIT_VISIT' && onCompoundUpdate) {
    const targetPatient = parsedInput.targetName || parsedInput.record?.patientName || 'Patient';
    const targetMobile = parsedInput.targetMobile || parsedInput.record?.mobileNumber;

    const editRes = await onCompoundUpdate({
      patientName: targetPatient,
      mobileNumber: targetMobile,
      updates: parsedInput.record || {},
    });

    let reply = '';
    if (editRes.found) {
      switch (lang) {
        case 'Telugu':
          reply = `${cleanHelper} గారు, ${targetPatient} వివరాలు మార్చాను.`;
          break;
        case 'Hindi':
          reply = `${cleanHelper} जी, ${targetPatient} का रिकॉर्ड अपडेट कर दिया है।`;
          break;
        case 'Tamil':
          reply = `${cleanHelper} அவர்களே, ${targetPatient} விவரங்கள் புதுப்பிக்கப்பட்டன.`;
          break;
        case 'Kannada':
          reply = `${cleanHelper} ಅವರೇ, ${targetPatient} ದಾಖಲೆ ನವೀಕರಿಸಲಾಗಿದೆ.`;
          break;
        default:
          reply = `${cleanHelper} garu, updated records for ${targetPatient}.`;
          break;
      }
    } else {
      switch (lang) {
        case 'Telugu':
          reply = `${cleanHelper} గారు, ${targetPatient} రికార్డు దొరకలేదు.`;
          break;
        case 'Hindi':
          reply = `${cleanHelper} जी, ${targetPatient} का रिकॉर्ड नहीं मिला।`;
          break;
        default:
          reply = `${cleanHelper} garu, could not find existing record for ${targetPatient}.`;
          break;
      }
    }

    speak(reply);
    return {
      intent: 'RECORD_UPDATED',
      replyText: reply,
      detectedLang: lang,
      bcp47,
      patientName: targetPatient,
    };
  }

  // Standard patient row addition
  if (parsedInput.record?.patientName && onAddRecord) {
    const targetPatient = parsedInput.record.patientName;
    const success = await onAddRecord(parsedInput.record);

    let reply = '';
    if (success) {
      switch (lang) {
        case 'Telugu':
          reply = `${cleanHelper} గారు, ${targetPatient} వివరాలు సేవ్ చేశాను.`;
          break;
        case 'Hindi':
          reply = `${cleanHelper} जी, ${targetPatient} का रिकॉर्ड दर्ज कर लिया है।`;
          break;
        case 'Tamil':
          reply = `${cleanHelper} அவர்களே, ${targetPatient} விவரங்கள் பதிவு செய்யப்பட்டன.`;
          break;
        case 'Kannada':
          reply = `${cleanHelper} ಅವರೇ, ${targetPatient} ದಾಖಲೆಯನ್ನು ಉಳಿಸಲಾಗಿದೆ.`;
          break;
        default:
          reply = `${cleanHelper} garu, saved patient record for ${targetPatient}.`;
          break;
      }
    } else {
      reply = `${cleanHelper} garu, please repeat patient details.`;
    }

    speak(reply);
    return {
      intent: 'RECORD_SAVED',
      replyText: reply,
      detectedLang: lang,
      bcp47,
      patientName: targetPatient,
    };
  }

  // Unknown fallback
  let unknownReply = '';
  switch (lang) {
    case 'Telugu':
      unknownReply = `${cleanHelper} గారు, దయచేసి మళ్ళీ చెప్పండి.`;
      break;
    case 'Hindi':
      unknownReply = `${cleanHelper} जी, कृपया दोबारा बताइए।`;
      break;
    default:
      unknownReply = `I am listening, ${cleanHelper} garu. Please speak patient details.`;
      break;
  }
  speak(unknownReply);

  return {
    intent: 'UNKNOWN',
    replyText: unknownReply,
    detectedLang: lang,
    bcp47,
  };
}
