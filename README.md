# HASHA (Health Assistant for Social Health Activists)
### Voice-First Community Healthcare Field Register • Universal Codebase + Platform-Isolated Routing

HASHA is a voice-first community healthcare field register engineered specifically for frontline ASHA workers in India. Built with React Native (Expo SDK 52 + Expo Router) and TypeScript, it features **100% shared core business logic, voice parsing, culturally respectful AI voice greetings, and SheetJS Excel generation**, while enforcing **platform-isolated routing** (`.native.tsx` for Android mobile tabs and `.web.tsx` for responsive desktop/tablet split workspaces).

---

## 🏛️ Architecture: Shared Core + Platform-Isolated Routing

```text
hasha-app/
├── app/                                  # ROUTING LAYER (Strictly Platform-Split)
│   ├── _layout.native.tsx                # ANDROID ROOT: Native Stack Navigator + Auth Guard
│   ├── _layout.web.tsx                   # WEB ROOT: Browser Viewport Shell + Auth Guard
│   ├── index.native.tsx                  # ANDROID ENTRY: Native Splash -> Redirects to /(android)/voice
│   ├── index.web.tsx                     # WEB ENTRY: Web Landing/Auth Gate -> Redirects to /web-workspace
│   │
│   ├── (android)/                        # ANDROID-ONLY ROUTE GROUP (Never bundled/routed on Web)
│   │   ├── _layout.native.tsx            # Native Bottom Tab Bar (Voice | Register | Export)
│   │   ├── _layout.web.tsx               # Defensive Web Shield -> Redirects to /web-workspace
│   │   ├── login.native.tsx              # Android Voice Onboarding + Saved Worker Cards
│   │   ├── voice.native.tsx              # Android Screen 1: Thumb-Zone Voice Capture Studio
│   │   ├── register.native.tsx           # Android Screen 2: Mobile Excel Grid + Voice Edit
│   │   └── export.native.tsx             # Android Screen 3: Native ShareSheet & .xlsx Download
│   │
│   └── (web)/                            # WEB-ONLY ROUTE GROUP (Never bundled/routed on Android)
│       ├── _layout.native.tsx            # Defensive Native Shield -> Redirects to /(android)/voice
│       ├── _layout.web.tsx               # Web Top Clinical Navbar + Responsive Container
│       ├── web-login.web.tsx             # Web Voice Onboarding + Saved Worker Cards (/web-login)
│       └── web-workspace.web.tsx         # Web All-in-One Split Dashboard Route (/web-workspace)
│
├── src/                                  # 100% SHARED CORE (Business Logic, UI & Storage)
│   ├── components/
│   │   ├── HashaLogo.tsx                 # Custom SVG Logo (Mic + Stethoscope/Heart Curve)
│   │   ├── VoiceOnboardingCard.tsx       # Voice Onboarding + Saved Profile Cards + Voice Passphrase
│   │   ├── VoiceCaptureCard.tsx          # Shared Mic Button (96px), Waveform, Auto-Lang Pill & Sample Chips
│   │   ├── EditableExcelGrid.tsx         # Shared Interactive Register Table + Yellow Flash on Voice Edit
│   │   └── AuthFormCard.tsx              # Backward-compatible wrapper for VoiceOnboardingCard
│   ├── engine/
│   │   ├── honorificSpeaker.ts           # Culturally Respectful AI Voice Greeting & Spoken Feedback ("Padma garu" / "Padma ji")
│   │   ├── voiceParser.ts                # Auto-Language Detection (Telugu/Hindi/English) + Add/Edit Intent Engine
│   │   └── excelExporter.ts              # SheetJS (.xlsx) Generator (Native FileSystem/Sharing on Android, Blob on Web)
│   └── store/
│       └── useHashaStore.ts              # Per-Employee Keyed Storage (`hasha_records_<asha_id>` & `hasha_workers_index`)
```

---

## 🌸 Culturally Respectful AI Greeting & Spoken Feedback (`honorificSpeaker.ts`)

- **Respectful Regional Honorifics**:
  - **Telugu (`te`)**: `{FirstName} garu` (e.g., *"Padma garu"*)
  - **Hindi / Marathi (`hi` / `mr`)**: `{FirstName} ji` (e.g., *"Sunita ji"*)
  - **Tamil (`ta`)**: `{FirstName} avargal`
  - **Kannada (`kn`)**: `{FirstName} avare`
  - **Bengali / Odia (`bn` / `or`)**: `{FirstName} didi`
  - **English / Other (`en-IN`)**: `{FirstName} garu`
- **Spoken Confirmations (TTS)**:
  - *Onboarding/Login*: "Namaskaram Padma garu! Welcome to HASHA. Your register is ready."
  - *After Adding a Visit*: "Thank you Padma garu. Saved Kavitha, House 22, marked High Risk."
  - *After Voice Editing a Row*: "Done Padma garu. Updated Kavitha's age to 29 and house to 24."
  - Includes a mute/unmute speaker toggle in the top header for quiet field visits.

---

## 🔒 Per-Employee Data Isolation (`useHashaStore.ts`)

- Every ASHA worker’s past records are stored in dedicated storage buckets keyed by her unique ID: `hasha_records_<asha_id>`.
- Multiple ASHA workers sharing the same Android device or laptop can switch accounts using saved profile cards or voice passphrase lookup (*"Open Padma"*), and each worker only sees her own past Excel rows.

---

## 🎨 Healthcare Design System & Outdoor Palette

Designed for frontline healthcare workers operating outdoors under bright sunlight:
- **Background**: Soft Off-White / Slate (`#F8FAFC`)
- **Surface Cards**: Crisp White (`#FFFFFF`) with subtle clinical borders (`#E2E8F0`)
- **Primary Brand Color**: Deep Medical Teal (`#0F766E`)
- **Excel & Completed States**: Emerald Green (`#047857`)
- **Voice-Edit Flash Accent**: Warm Amber (`#D97706` / `#FEF08A` 2-second highlight)
- **High-Risk Flags & Active Mic**: Alert Red (`#DC2626` / `#FEF2F2` tinted rows)

---

## 🎙️ Multilingual Voice Engine (`src/engine/voiceParser.ts`)

- **Zero Manual Dropdowns**: Automatically detects spoken Telugu, Hindi, English, and code-switched variations (Hinglish / Teluglish) and standardizes them into official Government English.
- **Danger Sign & High Risk Auto-Flagging**:
  - Automatically correlates gestational age with warning symptoms (e.g., `8 nelala garbhini + kaallu vaapu` -> Maternal ANC + Pedal Edema -> **FLAGGED HIGH RISK: Immediate PHC referral for preeclampsia risk**).
- **Dual-Mode Voice Intelligence**:
  - **Mode A (Add Visit)**: Converts regional terms (`inti/ghar` → House, `vayasu/umar` → Age, `garbhini` → Pregnant, `jwaram/bukhar` → Fever, `mandulu/goliya` → Tablets) and creates a standardized register row.
  - **Mode B (Hands-Free Voice Edit)**: Saying *"Update Kavitha, age is 29 and house number 24"* finds her row in the spreadsheet, updates the mentioned fields, and flashes the row in warm yellow for 2 seconds.

---

## 📊 Government-Ready Excel Export (`src/engine/excelExporter.ts`)

Generates `HASHA_<Name>_<Date>.xlsx` with official National Health Mission (NHM) metadata headers:
- Worker Name, ASHA ID, Village/Ward, and PHC Centre
- Standardized columns: `#`, `Date`, `House No`, `Patient Name`, `Age`, `Category`, `Clinical Notes / Symptoms (English)`, `Action / Referral`, `Risk Priority`
- **On Android**: Triggers native Android ShareSheet using `expo-file-system` and `expo-sharing`.
- **On Web**: Triggers instant browser `.xlsx` Blob file download.

---

## 🚀 Running the App

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Web App (Split View Dashboard)
```bash
npx expo start --web
# or
npm run web
```
Visit `http://localhost:8081` to experience the Web Split Workspace.

### 3. Run Android App (Native Tabs)
```bash
npx expo start --android
# or
npm run android
```

### ⚡ Instant Hackathon Demo Login
Click the **"⚡ 1-Click Demo Login (Padma garu • Ward 4)"** button on the login screen to enter immediately with preloaded field data and test all voice commands instantly.
