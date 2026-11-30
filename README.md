# HASHA (Health Assistant for Social Health Activists)
> **Voice-First, Multi-Language Clinical Assistant & Automated Excel Register for India's Frontline ASHA Workers**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20Web-pink.svg)](https://expo.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Expo](https://img.shields.io/badge/Expo-SDK%2052-black.svg)](https://expo.dev)
[![Architecture](https://img.shields.io/badge/Architecture-Offline--Resilient%20Multi--Model-teal.svg)](#-visual-system-architecture)

---

## ⚡ 10-Second Judge Quick Access

| Resource | Link / Instructions | Notes |
|:---|:---|:---|
| 🌐 **Live Web Application** | **[Open HASHA Live Web App](https://hasha-healthcare.vercel.app)** *(Replace with your deployed URL)* | Works on Desktop & Mobile Chrome with full HTTPS mic support |
| 📲 **Direct Android App (.apk)** | **[Download HASHA v1.0.0 (.apk)](https://github.com/afzalsiddappagari-svg/HASHA/releases/tag/v1.0.0)** *(Replace with your release URL)* | Standalone installation on Android — zero Expo Go or API setup needed |
| 🎬 **End-to-End Walkthrough** | **[Watch Demo Video (`hasha-demo-walkthrough.webm`)](hasha-demo-walkthrough.webm)** | 60–90s demo: Onboarding, Telugu/English voice entry, in-place edit, .xlsx export |

---

## 🩺 The Ground Reality & Problem Statement

Across rural and semi-urban India, over **10+ lakh Accredited Social Health Activists (ASHAs)** serve as the vital frontline bridge between rural communities and the formal healthcare system (Primary Health Centres / PHCs). During daily home visits, an ASHA worker tracks pregnant mothers, newborns, immunization cycles, malnutrition, and non-communicable diseases.

Today, this crucial healthcare delivery is crippled by three systemic frictions:

1. **Language & Literacy Friction**:
   Frontline ASHAs think and speak naturally in their regional languages (**Telugu, Hindi, Tamil, Kannada, Bengali, Marathi**). However, official National Health Mission (NHM) and PHC documentation mandates standardized clinical English. Converting colloquial symptom descriptions into technical medical terminology on the fly creates severe documentation delays.

2. **Cluttered, Touch-Heavy Forms**:
   Navigating multi-field forms and typing into tiny spreadsheet cells on a mobile phone under outdoor sunlight while attending to patients is slow and error-prone. Critical danger signs often get missed or recorded days late.

3. **Rural Low-Bandwidth & API Fragility**:
   Villages often have erratic cellular connectivity. Single-provider cloud AI setups fail completely when network drops or API rate limits are hit. A field tool must function deterministically regardless of connectivity.

**HASHA** eliminates these barriers with a **voice-first, order-independent conversational interface**, an **offline-resilient multi-model gateway**, and an **automatic government-ready Excel register generator**.

---

## 💡 Core Capabilities (How HASHA Solves It)

### 1. Order-Independent Regional Voice Entry (7 Indian Languages)
ASHAs can speak patient details in any natural sequence without following rigid form fields:
> *"పేరు అఫ్జల్ వయసు 26 మొబైల్ 9983480331 లక్షణాలు తీవ్రమైన జ్వరం మరియు దగ్గు"*  
> *(Spoken in Telugu: "Name Afzal, age 26, mobile 9983480331, symptoms high fever and cough")*

The engine automatically parses and standardizes:
- **Patient Name**: Standardized into clean Title-Case English (`Afzal`).
- **Mobile Number**: Normalized to 10 contiguous digits (`9983480331`).
- **Age**: Clean numeric value (`26`).
- **Symptoms**: Translated into clinical English (`High fever and cough`).
- **Action / Referral**: Automatically mapped to PHC referral protocol.
- **Priority**: Categorized as `HIGH RISK` or `ROUTINE`.

### 2. Smart In-Place Updates (Zero Duplicate Rows)
If an ASHA worker revisits an existing patient or clarifies information later in the day:
> *"రవికి జ్వరం తగ్గింది కానీ బీపీ పెరిగింది"*  
> *(Telugu: "Ravi's fever reduced but BP increased")*

HASHA matches the existing patient record by mobile number or name. Rather than creating a duplicate row, it performs a stateful in-place update while preserving all previously recorded history.

### 3. Automatic Danger Sign Triage & Clinical Standardization
High-risk maternal and pediatric symptoms (e.g., pedal edema in 8th month of pregnancy, elevated blood pressure, severe neonatal fever) are immediately triaged as **`HIGH RISK`** with recommended Primary Health Centre (PHC) referral actions.

### 4. Hands-Free Voice Navigation & Date Filtering
ASHAs can navigate screens hands-free using voice commands:
- *"Open Records"* / *"రిజిస్టర్ చూపించు"* ➔ Transitions directly to the Records Register screen.
- *"Yesterday records"* / *"November 27 records"* ➔ Instant date-wise register filtering.
- *"Open Voice"* / *"వాయిస్ అసిస్టెంట్"* ➔ Returns to the Voice Studio orb.

### 5. Government-Ready Black & White Excel (.xlsx) Export
With one tap or voice trigger (*"Export Excel"*), HASHA compiles the day's field activity into an official National Health Mission (NHM) formatted `.xlsx` workbook. Designed specifically in clean, neutral monochrome (black & white) for direct printing and official PHC database uploads.

### 6. Respectful Female Voice Feedback
Spoken confirmations respond in a natural, polite female voice addressing the worker with regional cultural honorifics (`Padma garu` in Telugu, `Padma ji` in Hindi, `Padma didi` in Bengali).

---

## 🏛️ Visual System Architecture

```mermaid
graph TD
    subgraph Input["1. Frontline Input Layer"]
        A["ASHA Worker Voice Input<br/>(Web Speech API / Android Native Speech)"]
        B["Preferred Language Profile<br/>(te-IN, hi-IN, en-IN, ta-IN, kn-IN, bn-IN, mr-IN)"]
    end

    subgraph Intelligence["2. Multi-Model Intelligence Layer"]
        C{"Network Available?"}
        D["FreeLLMAPI Multi-Model Router<br/>(Auto cross-provider failover: Llama / Mistral / Qwen / Gemini)"]
        E["Offline Indic Transliteration & Fallback Engine<br/>(voiceParser.ts)"]
        F["Structured Tool Calling Engine<br/>(create_patient / update_patient)"]
    end

    subgraph Storage["3. State & Deduplication Layer"]
        G["Local-First Zustand Store<br/>(useHashaStore)"]
        H["Smart In-Place Matcher<br/>(Matches Mobile Number / Name • Zero Duplicates)"]
        I["Date-Indexed Patient Registers<br/>(YYYY-MM-DD Partitioning)"]
    end

    subgraph Output["4. Clinical Output & Feedback Layer"]
        J["Black & White Government Excel Register<br/>(RecordsTableView)"]
        K["Binary .xlsx Generator<br/>(SheetJS Export)"]
        L["Culturally Respectful Female TTS<br/>(femaleVoiceEngine.ts)"]
    end

    A --> C
    B --> C
    C -- "Online" --> D
    C -- "Offline / Low Signal" --> E
    D --> F
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    I --> K
    F --> L
```

### Architecture Highlights
1. **Server-Side Proxy Architecture (`/api/llm`)**:
   In production and local environments, speech-to-text transcripts flow through the server-side API proxy `app/api/llm+api.ts`. This ensures private LLM gateway keys are never exposed to the client browser and prevents CORS conflicts.
2. **Deterministic Offline Fallback**:
   If internet connection drops completely, `voiceParser.ts` uses local phonetic pattern matching across Indic scripts (Telugu, Devanagari, Tamil, Kannada, Bengali) to maintain full operational capability without data loss.

---

## 🛠️ Tech Stack & Key Technologies

| Layer | Technologies Used | Description |
|:---|:---|:---|
| **Frontend Framework** | React Native, Expo SDK 52, Expo Router | Universal codebase targeting Mobile Web and Native Android (.apk) |
| **Language** | TypeScript 5.3 | 100% type-safe compilation (`npx tsc --noEmit` clean) |
| **State Management** | Zustand (`useHashaStore.ts`) | Local-first persistence, date-indexed partitioning, in-place deduplication |
| **Speech-to-Text (STT)**| Web Speech API / Android Native Speech | Continuous real-time voice streaming across 7 Indian languages |
| **Text-to-Speech (TTS)**| Web SpeechSynthesis / Expo Speech | Culturally respectful female vocal feedback |
| **Intelligence Engine** | FreeLLMAPI (Multi-Model Gateway) | Structured tool calling (`create_patient`, `update_patient`) |
| **Spreadsheet Generation**| SheetJS (`xlsx`) | Client-side & native binary generation of NHM-compliant Excel files |
| **Design System** | Custom Blush Rose & Crisp White (#D84B78) | High-contrast, clean healthcare UI tailored for outdoor daylight usability |

---

## 📂 Repository File & Directory Map

```text
HASHA/
├── app/                                    # Expo Router File-Based Navigation Layer
│   ├── _layout.web.tsx                    # Web Root Layout (SVG Favicon + Meta Header Injection)
│   ├── +html.tsx                          # Root HTML Template for Web
│   ├── index.web.tsx                      # Web Entry Guard (Redirects to Login / Workspace)
│   ├── api/
│   │   └── llm+api.ts                     # Server-Side FreeLLMAPI Proxy Route (CORS & Key Shield)
│   ├── (android)/                         # Android-Specific Native Navigation Group
│   │   ├── _layout.native.tsx             # Native Bottom Tabs & Header Bar
│   │   ├── voice.native.tsx               # Native Android Voice Studio Screen
│   │   ├── register.native.tsx            # Native Android Records Register Screen
│   │   └── login.native.tsx               # Native Android Helper Authentication
│   └── (web)/                             # Web-Specific Navigation Group
│       ├── web-login.web.tsx              # Web Login & Account Creation Screen
│       └── web-workspace.web.tsx          # Web Mobile Shell (Voice Studio + Records Register)
│
├── src/                                   # Core Application Business Logic
│   ├── components/
│   │   ├── HashaLogo.tsx                  # Vector SVG Stethoscope-Mic Shield Emblem
│   │   ├── VoiceStudioView.tsx            # Interactive Tap-to-Speak Orb & Live Transcript View
│   │   ├── RecordsTableView.tsx           # Monochrome Black & White Patient Register Table
│   │   ├── SingleHelperAuthCard.tsx       # Helper Authentication & Language Dropdown
│   │   └── EditProfileModal.tsx           # Profile Management & Preferred Language Switcher
│   │
│   ├── engine/
│   │   ├── llmVoiceAgent.ts               # FreeLLMAPI Client & Structured Tool-Calling Pipeline
│   │   ├── voiceParser.ts                 # 7-Language Offline Deterministic Parsing Engine
│   │   ├── femaleVoiceEngine.ts           # Respectful Multi-Language Female Voice TTS
│   │   ├── excelExporter.ts               # SheetJS Excel Register Exporter (.xlsx)
│   │   └── conversationalResponder.ts    # Conversational Clarification & Greeting Generator
│   │
│   ├── hooks/
│   │   ├── useVoiceEngine.web.ts          # Web Continuous Microphone Hook & Speech Recognition
│   │   └── useVoiceEngine.native.ts       # Android Native Microphone Hook
│   │
│   └── store/
│       └── useHashaStore.ts               # Zustand Store with In-Place Deduplication Logic
│
├── hasha-backend/                         # Optional Python FastAPI Backend
│   └── app/services/excel_service.py      # Server-Side openpyxl Black & White Excel Exporter
│
├── scripts/
│   ├── e2e-multilang-audit.ts             # Automated 7-Language End-to-End Verification Suite
│   └── run-e2e.js                         # Babel Runner for TypeScript E2E Execution
│
├── public/                                # Web Static Assets (Favicons & App Icons)
└── assets/                                # Native Application Icons & Splash Screens
```

---

## 🚀 Local Setup & Quickstart Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Step 1: Clone the Repository
```bash
git clone https://github.com/afzalsiddappagari-svg/HASHA.git
cd HASHA
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Copy the example environment file:
```bash
cp .env.example .env
```
Configure your gateway credentials in `.env`:
```env
# Server-Side FreeLLMAPI Configuration (Never exposed to the browser client)
FREELLM_BASE_URL=http://127.0.0.1:31415/v1
FREELLM_API_KEY=your_freellmapi_key_here
FREELLM_MODEL=auto
```
*(Note: If no gateway is configured, HASHA automatically uses its deterministic offline Indic parsing engine with zero crashes).*

### Step 4: Start the Application
Run the Expo web server:
```bash
npx expo start --web --port 8081
```
Open **[http://localhost:8081](http://localhost:8081)** in Google Chrome or Microsoft Edge.

---

## 🧪 Automated 7-Language End-to-End Verification

HASHA includes an automated verification script that simulates a human ASHA worker across all **7 supported Indian languages**:
- **Telugu (`te-IN`)**
- **Hindi (`hi-IN`)**
- **English (`en-IN`)**
- **Tamil (`ta-IN`)**
- **Kannada (`kn-IN`)**
- **Bengali (`bn-IN`)**
- **Marathi (`mr-IN`)**

To run the verification suite:
```bash
npm run test:e2e
```

### What the Test Suite Asserts:
1. **Scenario A (Create Patient)**: Validates order-independent speech extraction into clinical English with clean names, collapsed 10-digit phone numbers, and correct risk priority.
2. **Scenario B (In-Place Update)**: Verifies that updating an existing record modifies the row in-place without duplicate row creation.
3. **Scenario C (Real Excel .xlsx Binary Verification)**: Inspects the generated SheetJS `.xlsx` buffer cell-by-cell to guarantee column and data integrity.
4. **Scenario D (Voice Navigation & Date Queries)**: Tests voice-triggered transitions between Voice and Records screens and specific date filters.
5. **Scenario E (Female Voice Selection)**: Ensures that only respectful female voices are matched for speech synthesis.

---

## 📱 Building the Standalone Android .apk

To compile a direct, installable Android APK without Expo Go:

1. Install EAS CLI:
   ```bash
   npm install -g eas-cli
   ```
2. Build the Android preview package:
   ```bash
   eas build -p android --profile preview
   ```
The resulting `.apk` file can be directly sideloaded onto any Android device running Android 8.0+.

---

## 🔒 Security & Privacy by Design

- **Zero Hardcoded Secrets**: All API tokens are strictly isolated in server-side environment variables (`.env`).
- **No Third-Party Cloud Leaks**: Patient health data resides in the device's local state storage and only syncs via direct user-initiated government Excel exports.
- **Microphone Privacy**: Audio streams are processed strictly during active user speech engagement with visible UI feedback.

---

## 📄 License
This project is open-source under the [MIT License](LICENSE). Built for the dedicated frontline health workers of India.
