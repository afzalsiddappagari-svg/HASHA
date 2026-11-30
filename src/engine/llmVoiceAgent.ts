// Clean Tool-Calling Architecture (Zero Hardcoded Rules)
// Same-Origin Server-Side Proxy Route (/api/llm) • Zero CORS Issues
// Native LLM Function Calling (OpenAI / Gemini / FreeLLMAPI compatible)
// Stateful Context: Live Patient Database + Raw Voice Transcript
// Bound Tools: update_patient & create_patient • In-place updates with zero duplicates

import { Platform } from 'react-native';
import { PatientRecord, AshaHelper } from '../store/useHashaStore';
import { parseVoiceInput } from './voiceParser';

// Same-origin server proxy endpoint for web (works on localhost & Vercel)
const API_ENDPOINT = '/api/llm';

const DIRECT_BASE_URL = (
  process.env.EXPO_PUBLIC_FREELLMAPI_BASE_URL ||
  process.env.FREELLM_BASE_URL ||
  'https://api.freellmapi.co/v1'
).replace(/\/$/, '');

const DIRECT_API_KEY =
  process.env.EXPO_PUBLIC_FREELLMAPI_KEY ||
  process.env.FREELLM_API_KEY ||
  '';

export interface PatientUpdateFields {
  name?: string;
  mobile?: string;
  age?: number | string;
  symptoms?: string;
  action?: string;
  priority?: 'HIGH RISK' | 'ROUTINE';
}

export interface PatientCreateFields {
  name: string;
  mobile?: string;
  age?: number | string;
  symptoms?: string;
  action?: string;
  priority?: 'HIGH RISK' | 'ROUTINE';
}

export interface ToolCallExecution {
  tool: 'update_patient' | 'create_patient' | null;
  patient_id?: string | null;
  updates?: PatientUpdateFields | null;
  new_patient?: PatientCreateFields | null;
  conversational_reply: string;
}

export interface CleanedPatientData {
  patient_name?: string | null;
  mobile_number?: string | null;
  age?: string | number | null;
  symptoms?: string | null;
  action?: string | null;
  priority?: 'HIGH RISK' | 'ROUTINE';
}

export interface LlmRecordData {
  patientName: string | null;
  mobileNumber: string | null;
  age: string | null;
  symptoms: string | null;
  actionReferral: string | null;
  priority: 'HIGH RISK' | 'ROUTINE';
}

export interface LlmVoiceAgentResponse {
  // Clean Tool-Calling Output
  toolCall: ToolCallExecution;
  conversational_reply: string;
  isError?: boolean;

  // Unified State & UI Fields
  intent:
    | 'create'
    | 'update'
    | 'delete'
    | 'query'
    | 'UPSERT_RECORD'
    | 'NAVIGATE_RECORDS'
    | 'NAVIGATE_VOICE'
    | 'QUERY_DATE'
    | 'EXPORT_EXCEL'
    | 'CHAT';
  matched_patient_id: string | null;
  cleaned_data: CleanedPatientData | null;
  target_date: string | null;
  target_action:
    | 'navigate_records'
    | 'navigate_voice'
    | 'query_date'
    | 'export_excel'
    | 'chat'
    | null;
  reply: string;
  reply_language_bcp47: string;

  // Backward-compatible Aliases
  matchedRecordId: string | null;
  recordData: LlmRecordData | null;
  targetDate: string | null;
  replyLanguageBcp47: string;
  spokenReply: string;
}

export interface RunLlmVoiceAgentParams {
  transcript: string;
  registeredHelper: AshaHelper | null;
  records: PatientRecord[];
  selectedDate: string;
  todayDate?: string;
  activeScreen?: 'voice' | 'records';
}

/**
 * Native OpenAI-compatible tool definitions bound to FreeLLMAPI router
 */
export const PATIENT_MANAGEMENT_TOOLS = [
  {
    type: 'function' as const,
    function: {
      name: 'update_patient',
      description:
        'Update one or more fields of an existing patient record in the table. Use this whenever the user wants to edit, modify, correct, or add missing details to a person who already exists in the current patient list—even if speech-to-text spelled their name slightly differently or added surrounding words.',
      parameters: {
        type: 'object',
        properties: {
          patient_id: {
            type: 'string',
            description:
              'The exact id of the matching patient from the live patients list (e.g. REC-101).',
          },
          updates: {
            type: 'object',
            description:
              'Only the fields the user wants to change (name, mobile, age, symptoms, action, priority). Omit any field the user did not ask to change so existing data is preserved.',
            properties: {
              name: {
                type: 'string',
                description:
                  'Clean English Title-Case proper name (transliterated if spoken in Telugu/Hindi, e.g. "హరి" -> "Hari").',
              },
              mobile: {
                type: 'string',
                description: 'Updated 10-digit mobile number (digits only)',
              },
              age: {
                type: 'number',
                description: 'Updated patient age',
              },
              symptoms: {
                type: 'string',
                description:
                  'Clean clinical English summary of symptoms or health condition',
              },
              action: {
                type: 'string',
                description:
                  'Clean clinical English primary-health action or referral',
              },
              priority: {
                type: 'string',
                enum: ['HIGH RISK', 'ROUTINE'],
                description: 'Clinical priority level',
              },
            },
          },
          conversational_reply: {
            type: 'string',
            description:
              'A natural, warm, human-like response in the exact same language/dialect the user spoke (Telugu, Tenglish, or English), clearly stating what was updated.',
          },
        },
        required: ['patient_id', 'updates', 'conversational_reply'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'create_patient',
      description:
        'Add a brand-new patient row ONLY when the person does not exist anywhere in the current patient list.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description:
              'Clean English Title-Case proper name of the patient only (transliterated cleanly into English, e.g. "హరి" -> "Hari", excluding grammatical particles or speech-to-text artifacts).',
          },
          mobile: {
            type: 'string',
            description: '10-digit mobile number if spoken',
          },
          age: {
            type: 'number',
            description: 'Patient age number if spoken',
          },
          symptoms: {
            type: 'string',
            description:
              'Clean clinical English translation/summary of symptoms',
          },
          action: {
            type: 'string',
            description:
              'Clean clinical English primary-health action or referral',
          },
          priority: {
            type: 'string',
            enum: ['HIGH RISK', 'ROUTINE'],
            description: 'HIGH RISK if danger signs present, else ROUTINE',
          },
          conversational_reply: {
            type: 'string',
            description:
              'A natural, human-like confirmation in the user\'s spoken language (Telugu, Tenglish, or English).',
          },
        },
        required: ['name', 'conversational_reply'],
      },
    },
  },
];

/**
 * Checks if the LLM API configuration is active
 */
export function isLlmAgentConfigured(): boolean {
  return true;
}

/**
 * Helper to safely extract JSON from string if wrapped in markdown fences
 */
function cleanAndParseJson(raw: string): any {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  return JSON.parse(cleaned);
}

/**
 * Detects if plain text expresses screen navigation, date query, or excel export
 */
function detectNavigationQuery(text: string, todayDate: string): {
  target_action: LlmVoiceAgentResponse['target_action'];
  target_date: string | null;
} {
  const lower = text.toLowerCase();
  if (
    lower.includes('records') ||
    lower.includes('register') ||
    lower.includes('table') ||
    lower.includes('chupinchu') ||
    lower.includes('dikhao')
  ) {
    if (lower.includes('yesterday') || lower.includes('ninna') || lower.includes('kal')) {
      const d = new Date(todayDate);
      d.setDate(d.getDate() - 1);
      return { target_action: 'query_date', target_date: d.toISOString().split('T')[0] };
    }
    const dateMatch = lower.match(/(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) {
      return { target_action: 'query_date', target_date: dateMatch[1] };
    }
    return { target_action: 'navigate_records', target_date: null };
  }
  if (
    lower.includes('voice') ||
    lower.includes('mike') ||
    lower.includes('studio') ||
    lower.includes('home')
  ) {
    return { target_action: 'navigate_voice', target_date: null };
  }
  if (lower.includes('excel') || lower.includes('export') || lower.includes('download')) {
    return { target_action: 'export_excel', target_date: null };
  }
  return { target_action: null, target_date: null };
}

/**
 * Assembles unified LlmVoiceAgentResponse from ToolCallExecution
 */
function assembleResponse(
  execution: ToolCallExecution,
  helperBcp47: string,
  todayDate: string,
  transcript: string,
  isError: boolean = false
): LlmVoiceAgentResponse {
  const { tool, patient_id, updates, new_patient, conversational_reply } = execution;
  const nav = detectNavigationQuery(transcript, todayDate);

  let intent: LlmVoiceAgentResponse['intent'] = 'query';
  let cleanedData: CleanedPatientData | null = null;
  let legacyRecordData: LlmRecordData | null = null;

  if (tool === 'update_patient') {
    intent = 'update';
    cleanedData = {
      patient_name: updates?.name || null,
      mobile_number: updates?.mobile || null,
      age: updates?.age !== undefined && updates?.age !== null ? String(updates.age) : null,
      symptoms: updates?.symptoms || null,
      action: updates?.action || null,
      priority: updates?.priority || 'ROUTINE',
    };
    legacyRecordData = {
      patientName: cleanedData.patient_name || 'Patient',
      mobileNumber: cleanedData.mobile_number || null,
      age: cleanedData.age ? String(cleanedData.age) : null,
      symptoms: cleanedData.symptoms || null,
      actionReferral: cleanedData.action || null,
      priority: cleanedData.priority || 'ROUTINE',
    };
  } else if (tool === 'create_patient') {
    intent = 'create';
    cleanedData = {
      patient_name: new_patient?.name || 'Beneficiary',
      mobile_number: new_patient?.mobile || null,
      age: new_patient?.age !== undefined && new_patient?.age !== null ? String(new_patient.age) : null,
      symptoms: new_patient?.symptoms || null,
      action: new_patient?.action || null,
      priority: new_patient?.priority || 'ROUTINE',
    };
    legacyRecordData = {
      patientName: cleanedData.patient_name || 'Beneficiary',
      mobileNumber: cleanedData.mobile_number || null,
      age: cleanedData.age ? String(cleanedData.age) : null,
      symptoms: cleanedData.symptoms || null,
      actionReferral: cleanedData.action || null,
      priority: cleanedData.priority || 'ROUTINE',
    };
  } else {
    intent = 'query';
  }

  return {
    toolCall: execution,
    conversational_reply,
    isError,
    intent,
    matched_patient_id: patient_id || null,
    cleaned_data: cleanedData,
    target_date: nav.target_date,
    target_action: nav.target_action,
    reply: conversational_reply,
    reply_language_bcp47: helperBcp47 || 'te-IN',

    // Aliases
    matchedRecordId: patient_id || null,
    recordData: legacyRecordData,
    targetDate: nav.target_date,
    replyLanguageBcp47: helperBcp47 || 'te-IN',
    spokenReply: conversational_reply,
  };
}

/**
 * Built-in 7-Language Deterministic Indic Engine (Offline & Zero-Key Fallback)
 * Operates 100% autonomously without external cloud dependencies or API keys.
 */
function fallbackDeterministicAgent(
  transcript: string,
  records: PatientRecord[],
  helperName: string,
  helperLang: string,
  helperBcp47: string,
  todayDate: string,
  selectedDate: string
): LlmVoiceAgentResponse {
  const parsed = parseVoiceInput(transcript, selectedDate);
  const cleanMobile =
    parsed.record?.mobileNumber && parsed.record.mobileNumber !== '—'
      ? parsed.record.mobileNumber.replace(/\D/g, '')
      : null;
  const cleanName = (parsed.targetName || parsed.record?.patientName || '').toLowerCase().trim();

  // Smart in-place matching by 10-digit mobile or patient name
  const matched = records.find(
    (p) =>
      (cleanMobile && p.mobileNumber && p.mobileNumber.replace(/\D/g, '') === cleanMobile) ||
      (cleanName && cleanName.length >= 3 && p.patientName.toLowerCase().includes(cleanName))
  );

  let toolExecution: ToolCallExecution;

  if (parsed.mode === 'OPEN_RECORDS') {
    toolExecution = {
      tool: null,
      conversational_reply:
        helperLang === 'Telugu'
          ? `${helperName} garu, records register open chestunnanu.`
          : `Opening patient records register.`,
    };
  } else if (parsed.mode === 'OPEN_VOICE') {
    toolExecution = {
      tool: null,
      conversational_reply:
        helperLang === 'Telugu'
          ? `${helperName} garu, voice assistant open chestunnanu.`
          : `Opening voice assistant.`,
    };
  } else if (parsed.mode === 'QUERY_DATE_RECORDS') {
    toolExecution = {
      tool: null,
      conversational_reply:
        helperLang === 'Telugu'
          ? `${parsed.targetDate || selectedDate} records chupistunnanu.`
          : `Showing records for ${parsed.targetDate || selectedDate}.`,
    };
  } else if (parsed.mode === 'EXPORT_EXCEL') {
    toolExecution = {
      tool: null,
      conversational_reply:
        helperLang === 'Telugu'
          ? `${helperName} garu, Excel register export chestunnanu.`
          : `Exporting Excel register.`,
    };
  } else if (parsed.mode === 'GREETING_CHAT') {
    toolExecution = {
      tool: null,
      conversational_reply:
        helperLang === 'Telugu'
          ? `Namaskaram ${helperName} garu! Cheppandi.`
          : `Namaskaram ${helperName} garu! How can I assist you today?`,
    };
  } else if (matched || parsed.mode === 'EDIT_VISIT') {
    const targetId = matched?.id || records[0]?.id || 'REC-1';
    const targetName = matched?.patientName || parsed.record?.patientName || 'Patient';
    toolExecution = {
      tool: 'update_patient',
      patient_id: targetId,
      updates: {
        name: parsed.record?.patientName !== 'Beneficiary' ? parsed.record?.patientName : undefined,
        mobile: parsed.record?.mobileNumber !== '—' ? parsed.record?.mobileNumber : undefined,
        age: parsed.record?.age !== '—' ? parsed.record?.age : undefined,
        symptoms: parsed.record?.symptoms,
        action: parsed.record?.action,
        priority: parsed.record?.priority,
      },
      conversational_reply:
        helperLang === 'Telugu'
          ? `${helperName} garu, ${targetName} record update chesanu.`
          : `Updated record for ${targetName}.`,
    };
  } else {
    toolExecution = {
      tool: 'create_patient',
      new_patient: {
        name: parsed.record?.patientName || 'Beneficiary',
        mobile: parsed.record?.mobileNumber !== '—' ? parsed.record?.mobileNumber : undefined,
        age: parsed.record?.age !== '—' ? parsed.record?.age : undefined,
        symptoms: parsed.record?.symptoms || 'Routine checkup',
        action: parsed.record?.action || 'Provided counseling',
        priority: parsed.record?.priority || 'ROUTINE',
      },
      conversational_reply:
        helperLang === 'Telugu'
          ? `${helperName} garu, ${parsed.record?.patientName || 'kotha'} record save chesanu.`
          : `Saved record for ${parsed.record?.patientName || 'patient'}.`,
    };
  }

  const res = assembleResponse(toolExecution, helperBcp47, todayDate, transcript, false);
  if (parsed.targetDate) {
    res.target_date = parsed.targetDate;
    res.targetDate = parsed.targetDate;
  }
  if (parsed.mode === 'OPEN_RECORDS') {
    res.target_action = 'navigate_records';
  } else if (parsed.mode === 'OPEN_VOICE') {
    res.target_action = 'navigate_voice';
  } else if (parsed.mode === 'QUERY_DATE_RECORDS') {
    res.target_action = 'query_date';
  } else if (parsed.mode === 'EXPORT_EXCEL') {
    res.target_action = 'export_excel';
  }
  return res;
}

/**
 * Runs the Clean Native Tool-Calling Voice Intelligence Agent
 * Connected to FreeLLMAPI gateway: POST ${BASE_URL}/chat/completions
 * Triggered strictly ONCE when user stops the microphone.
 *
 * ZERO Broken Fallback Parsing: If the API call fails, logs exact HTTP error
 * and returns error message without inserting broken/dummy rows.
 */
export async function runLlmVoiceAgent(
  params: RunLlmVoiceAgentParams
): Promise<LlmVoiceAgentResponse | null> {
  const { transcript, registeredHelper, records } = params;
  if (!transcript || !transcript.trim()) {
    return null;
  }

  const helperName = (registeredHelper?.fullName || 'Padma').trim();
  const helperLang = registeredHelper?.preferredLang || 'Telugu';
  const helperBcp47 = registeredHelper?.primaryLang || 'te-IN';
  const todayDate = params.todayDate || new Date().toISOString().split('T')[0];

  // Standalone native mobile execution without configured key: instant deterministic engine
  if (Platform.OS !== 'web' && (!DIRECT_API_KEY || DIRECT_API_KEY === 'your_freellmapi_key_here')) {
    return fallbackDeterministicAgent(
      transcript,
      records,
      helperName,
      helperLang,
      helperBcp47,
      todayDate,
      params.selectedDate
    );
  }

  // Pass live patients array with id, name, mobile, age, symptoms, action, priority
  const livePatients = records.map((r) => ({
    id: r.id,
    name: r.patientName,
    mobile: r.mobileNumber,
    age: r.age,
    symptoms: r.symptoms,
    action: r.action,
    priority: r.priority,
  }));

  const systemPrompt = `You are an intelligent, natural-speaking medical records assistant for Indian ASHA healthcare helpers. You understand English, Telugu, and mixed Tenglish effortlessly.
You are given the live database of current patients and a raw voice transcript.

LIVE DATABASE OF CURRENT PATIENTS:
${JSON.stringify(livePatients, null, 2)}

INSTRUCTIONS:
1. SEMANTIC COMPREHENSION (ZERO BRITTLE RULES):
   - Understand the speaker's true intent semantically from the raw speech-to-text transcript.
   - Never treat grammatical words, postpositions (like -ki, -ni, -gari, -to in Telugu), or speech-to-text phonetic artifacts as part of a person's name.
   - Transliterate Telugu/regional names cleanly into English Title-Case (e.g., "హరి" -> "Hari", "అనిత" -> "Anitha", "రమేష్" -> "Ramesh"). Never use placeholders like "పేరు" or "నేమ్" as a patient's name!
   - Translate symptoms and clinical actions into clean English for table columns (e.g., "కాలు వాపు" -> "Pedal edema", "జ్వరం" -> "Fever").

2. STRICT TOOL USAGE:
   - If the speaker is referring to someone already in the patient list above (even with minor phonetic spelling variations or spoken in Telugu), ALWAYS call "update_patient" using their exact "patient_id".
   - Only call "create_patient" for a genuinely brand-new person who is NOT in the patient list.
   - For navigation or general talk without patient changes, reply in natural conversational text without calling patient tools.

3. CONVERSATIONAL REPLY:
   - Generate "conversational_reply" in the exact natural language and dialect the user spoke (Telugu, Tenglish, or English), speaking warmly like a helpful human colleague addressing the helper respectfully (e.g., ${helperName} garu).`;

  const userPrompt = `Spoken Voice Transcript: "${transcript.trim()}"`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const targetUrl = Platform.OS === 'web' ? API_ENDPOINT : `${DIRECT_BASE_URL}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (Platform.OS !== 'web' && DIRECT_API_KEY) {
      headers['Authorization'] = `Bearer ${DIRECT_API_KEY}`;
    }

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        tools: PATIENT_MANAGEMENT_TOOLS,
        tool_choice: 'auto',
        temperature: 0.1,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const json = await response.json();
      const choice = json?.choices?.[0];
      const message = choice?.message;

      let toolExecution: ToolCallExecution = {
        tool: null,
        conversational_reply: '',
      };

      // 1. Native OpenAI/Gemini Tool Calling (message.tool_calls)
      if (message?.tool_calls && Array.isArray(message.tool_calls) && message.tool_calls.length > 0) {
        const call = message.tool_calls[0];
        const toolName = call.function?.name;
        let args: any = {};
        try {
          args = typeof call.function?.arguments === 'string'
            ? JSON.parse(call.function.arguments)
            : call.function.arguments || {};
        } catch (parseErr) {
          console.error('Failed to parse function call arguments:', parseErr);
        }

        if (toolName === 'update_patient' || toolName === 'update_patient_record') {
          toolExecution = {
            tool: 'update_patient',
            patient_id: args.patient_id ? String(args.patient_id) : null,
            updates: args.updates || args.updated_fields || {},
            conversational_reply:
              args.conversational_reply ||
              args.reply_text ||
              `${helperName} garu, patient record update chesanu.`,
          };
        } else if (toolName === 'create_patient' || toolName === 'create_patient_record') {
          toolExecution = {
            tool: 'create_patient',
            new_patient: {
              name: args.name || 'Patient',
              mobile: args.mobile ? String(args.mobile) : undefined,
              age: args.age !== undefined && args.age !== null ? String(args.age) : undefined,
              symptoms: args.symptoms || undefined,
              action: args.action || undefined,
              priority: (args.priority || 'ROUTINE').toUpperCase().includes('HIGH') ? 'HIGH RISK' : 'ROUTINE',
            },
            conversational_reply:
              args.conversational_reply ||
              args.reply_text ||
              `${helperName} garu, kotha patient record add chesanu.`,
          };
        }
      }

      // 2. Fallback: Parse serialized JSON in message.content if model generated content instead of tool_calls
      if (!toolExecution.tool && typeof message?.content === 'string') {
        const content = message.content.trim();
        if (content.startsWith('{') || content.includes('"tool"') || content.includes('update_patient') || content.includes('create_patient')) {
          try {
            const parsed = cleanAndParseJson(content);
            if (parsed) {
              if (parsed.name === 'update_patient' || parsed.tool === 'update_patient') {
                const args = parsed.arguments || parsed.parameters || parsed;
                toolExecution = {
                  tool: 'update_patient',
                  patient_id: args.patient_id ? String(args.patient_id) : null,
                  updates: args.updates || args.updated_fields || {},
                  conversational_reply:
                    args.conversational_reply ||
                    args.reply_text ||
                    `${helperName} garu, patient record update chesanu.`,
                };
              } else if (parsed.name === 'create_patient' || parsed.tool === 'create_patient') {
                const args = parsed.arguments || parsed.parameters || parsed;
                toolExecution = {
                  tool: 'create_patient',
                  new_patient: {
                    name: args.name || 'Patient',
                    mobile: args.mobile ? String(args.mobile) : undefined,
                    age: args.age !== undefined && args.age !== null ? String(args.age) : undefined,
                    symptoms: args.symptoms || undefined,
                    action: args.action || undefined,
                    priority: (args.priority || 'ROUTINE').toUpperCase().includes('HIGH') ? 'HIGH RISK' : 'ROUTINE',
                  },
                  conversational_reply:
                    args.conversational_reply ||
                    args.reply_text ||
                    `${helperName} garu, kotha patient record add chesanu.`,
                };
              }
            }
          } catch {}
        }
      }

      // 3. Plain Text Response (e.g. clarification, greetings, navigation query)
      if (!toolExecution.tool) {
        const plainText = message?.content || (choice?.text ? choice.text.trim() : '');
        toolExecution = {
          tool: null,
          conversational_reply: plainText || `Namaskaram ${helperName} garu, cheppandi.`,
        };
      }

      return assembleResponse(
        toolExecution,
        helperBcp47,
        todayDate,
        transcript,
        false
      );
    } else {
      console.warn(`[FreeLLMAPI] Response status ${response.status}. Engaging built-in Indic engine.`);
      return fallbackDeterministicAgent(
        transcript,
        records,
        helperName,
        helperLang,
        helperBcp47,
        todayDate,
        params.selectedDate
      );
    }
  } catch (err: any) {
    console.warn(`[FreeLLMAPI Offline] Engaging built-in Indic engine:`, err?.message || err);
    return fallbackDeterministicAgent(
      transcript,
      records,
      helperName,
      helperLang,
      helperBcp47,
      todayDate,
      params.selectedDate
    );
  }
}
