// LLM Voice Intelligence Engine for HASHA
// Uses FreeLLMAPI (multi-model router with automatic failover across Groq, Gemini, Mistral, Qwen, DeepSeek, Llama, etc.)
// Standard OpenAI-compatible /v1/chat/completions endpoint • 100% structured JSON output
// Graceful fallback to local key-value parser when API key is empty, gateway is offline, or rate limited

import { PatientRecord, AshaHelper } from '../store/useHashaStore';

const BASE_URL = (
  process.env.EXPO_PUBLIC_FREELLMAPI_BASE_URL || 'http://localhost:3001/v1'
).replace(/\/$/, '');
const API_KEY = process.env.EXPO_PUBLIC_FREELLMAPI_KEY || '';
const MODEL = process.env.EXPO_PUBLIC_FREELLMAPI_MODEL || 'auto';

export interface LlmRecordData {
  patientName: string | null;
  mobileNumber: string | null;
  age: string | null;
  symptoms: string | null;
  actionReferral: string | null;
  priority: 'HIGH RISK' | 'ROUTINE';
}

export interface LlmVoiceAgentResponse {
  intent:
    | 'UPSERT_RECORD'
    | 'NAVIGATE_RECORDS'
    | 'NAVIGATE_VOICE'
    | 'QUERY_DATE'
    | 'EXPORT_EXCEL'
    | 'CHAT';
  matchedRecordId: string | null;
  recordData: LlmRecordData | null;
  targetDate: string | null;
  replyLanguageBcp47: string;
  spokenReply: string;
}

/**
 * Checks if the FreeLLMAPI key is configured
 */
export function isLlmAgentConfigured(): boolean {
  return Boolean(
    API_KEY &&
    API_KEY.trim().length > 0 &&
    API_KEY !== 'your_freellmapi_key_here'
  );
}

/**
 * Helper to strip accidental markdown fences (```json ... ```) or non-JSON wrapper text
 */
function cleanAndParseJson(raw: string): any {
  if (!raw) return null;
  let cleaned = raw.trim();
  // Strip markdown code fences if a routed model wraps its JSON
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  // Isolate outermost JSON braces if wrapper text is present
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  return JSON.parse(cleaned);
}

/**
 * Runs the OpenAI-compatible FreeLLMAPI Voice Intelligence Agent
 */
export async function runLlmVoiceAgent(params: {
  transcript: string;
  registeredHelper: AshaHelper | null;
  records: PatientRecord[];
  selectedDate: string;
}): Promise<LlmVoiceAgentResponse | null> {
  if (!isLlmAgentConfigured()) {
    return null;
  }

  const { transcript, registeredHelper, records, selectedDate } = params;
  if (!transcript || !transcript.trim()) {
    return null;
  }

  const helperName = (registeredHelper?.fullName || 'Padma').trim();
  const helperLang = registeredHelper?.preferredLang || 'Telugu';
  const helperBcp47 = registeredHelper?.primaryLang || 'te-IN';

  // Compact representation of existing records for active date to minimize token usage
  const relevantRecords = records
    .filter((r) => !r.date || r.date === selectedDate)
    .slice(0, 20)
    .map((r) => ({
      id: r.id,
      patientName: r.patientName,
      mobileNumber: r.mobileNumber,
      age: r.age,
      symptoms: r.symptoms,
      action: r.action,
      priority: r.priority,
    }));

  const systemPrompt = `You are HASHA, an empathetic, highly intelligent AI voice assistant for Indian ASHA (Accredited Social Health Activist) healthcare helpers in rural and semi-urban primary healthcare centres.
The helper's name is ${helperName}. Her preferred language is ${helperLang} (${helperBcp47}).
Active register date is: ${selectedDate}.

CRITICAL UNDERSTANDING FOR INDIAN SPEECH RECOGNITION:
The speech recognizer may be listening in an Indian language (like Telugu, Hindi, Tamil, Kannada, Bengali, Marathi, or English), so English words spoken by the helper are often transcribed phonetically into Indian scripts or regional words:
- "name" -> "నేమ్", "నేం", "పేరు", "peru", "naam", "नेम", "नाम", "peyar", "hesaru"
- "age" -> "ఏజ్", "ఏజీ", "ఎజ్", "వయసు", "umar", "एज", "उम्र", "vayasu"
- "mobile" / "number" -> "మొబైల్", "నెంబర్", "నంబర్", "ఫోన్", "mobile", "phone", "number", "मोबाइल", "नंबर"
- "symptoms" -> "సింప్టమ్స్", "లక్షణాలు", "సమస్య", "लक्षण"
Understand these naturally and flexibly in ANY spoken order, mixed languages, or code-switching.

SCHEMA REQUIREMENTS:
Respond with a strict JSON object with this EXACT structure (no markdown fences, pure JSON):
{
  "intent": "UPSERT_RECORD | NAVIGATE_RECORDS | NAVIGATE_VOICE | QUERY_DATE | EXPORT_EXCEL | CHAT",
  "matchedRecordId": "existing record id if updating an existing patient, else null",
  "recordData": {
    "patientName": "Clean English Title-Case name (transliterated from Telugu/Hindi/etc., never 'Beneficiary' if a name was spoken)",
    "mobileNumber": "Digits only (collapsed from spaced/spoken digits)",
    "age": "Numeric age string or null",
    "symptoms": "Clean clinical English summary of symptoms or null",
    "actionReferral": "Appropriate ASHA primary-health action/referral in English or null",
    "priority": "HIGH RISK | ROUTINE"
  },
  "targetDate": "YYYY-MM-DD if QUERY_DATE, else null",
  "replyLanguageBcp47": "te-IN | hi-IN | en-IN | ta-IN | kn-IN | bn-IN | mr-IN",
  "spokenReply": "Warm, natural ChatGPT-style female assistant response in the exact language the Helper spoke on this turn, addressing her by name + respectful honorific (e.g., Padma garu)"
}

INTENT RULES:
1. "UPSERT_RECORD":
   - Helper is logging a new patient, or updating an existing patient's details (name, age, mobile, symptoms, fever, etc.).
   - If mobile or patientName matches a record in existingRecords, set "matchedRecordId" to that record's id so it updates in-place. Otherwise set null.
   - If priority is "HIGH RISK" (high fever 103+, pedal edema, severe headache in pregnancy, convulsions, bleeding, preeclampsia), explicitly mark "HIGH RISK".
2. "NAVIGATE_RECORDS":
   - Helper wants to view register or see records ("records open cheyyi", "show records", "view register", "records dikhao").
3. "NAVIGATE_VOICE":
   - Helper wants to return to the voice studio ("voice open cheyyi", "back to voice", "voice studio", "voice dikhao").
4. "QUERY_DATE":
   - Helper asks for records of a particular date ("yesterday records", "ninna records", "show records for 25th November", "kal ke records"). Set targetDate to YYYY-MM-DD.
5. "EXPORT_EXCEL":
   - Helper wants to export/download register to Excel ("export excel", "download excel", "sheet download cheyyi", "excel bhejo").
6. "CHAT":
   - Greetings ("hello", "namaskaram"), small talk, or summaries ("how many records today?", "enni records unnayi?").`;

  const userPayload = {
    transcript: transcript.trim(),
    preferredLang: helperLang,
    preferredBcp47: helperBcp47,
    selectedDate,
    existingRecords: relevantRecords,
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9500);

    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(userPayload) },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`FreeLLMAPI error: ${response.status} ${response.statusText}`);
      return null;
    }

    const json = await response.json();
    const rawContent =
      typeof json?.choices?.[0]?.message?.content === 'string'
        ? json.choices[0].message.content
        : json?.choices?.[0]?.message?.content
        ? JSON.stringify(json.choices[0].message.content)
        : null;

    if (!rawContent) {
      return null;
    }

    const parsed: LlmVoiceAgentResponse = cleanAndParseJson(rawContent);

    // Validate required fields
    if (!parsed || !parsed.intent || !parsed.spokenReply) {
      return null;
    }

    // Default reply language fallback if missing
    if (!parsed.replyLanguageBcp47) {
      parsed.replyLanguageBcp47 = helperBcp47 || 'te-IN';
    }

    return parsed;
  } catch (err) {
    console.warn('FreeLLMAPI gateway error or unreachable, falling back to local engine:', err);
    return null;
  }
}
