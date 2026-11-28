# HASHA Backend (Health Assistant for Social Health Activists)
### Nationwide 3-Tier Pan-India Voice & Structuring Engine (FastAPI + SQLite + openpyxl)

Production-grade FastAPI backend for **HASHA** — supporting all **22 scheduled Indian languages + Indian English** for India's frontline ASHA workers.

---

## ⚡ Zero Secret Keys Required (Guaranteed Hackathon Compliance)

The server runs out-of-the-box with **zero `.env` or API keys required**. Evaluators cloning the repository can start the server immediately.

### 🏛️ 3-Tier Hybrid Pan-India Voice Engine:
1. **Tier 1 (When `SARVAM_API_KEY` is configured)**: Live Sarvam AI `saaras:v4` (`mode="translate"`) auto-detecting all 22 Indian languages + Indian English and translating to standardized English.
2. **Tier 2 (When `OPENAI_API_KEY` is configured)**: OpenAI Whisper-1 Cloud ASR translation.
3. **Tier 3 (Zero-Key Instant Evaluation Fallback)**: Built-in Pan-India Unicode Script & Lexical Normalizer covering all major Indian scripts (Devanagari, Telugu, Tamil, Bengali, Gujarati, Kannada, Malayalam, Gurmukhi, Odia) + transliterated regional health dictionaries.

---

## 🚀 Quick Start (2 Steps)

### Step 1: Install Dependencies
```bash
cd hasha-backend
pip install -r requirements.txt
```

### Step 2: Start the FastAPI Server
```bash
uvicorn app.main:app --reload --port 8000
```
Open **[http://localhost:8000/docs](http://localhost:8000/docs)** to view the interactive Swagger API documentation.

---

## 📡 REST API Endpoints

### 1. Authentication (`/api/auth`)
- `POST /api/auth/demo-login` — **1-Click Demo Login** returning pre-seeded ASHA Worker (`Padma Rani • ASHA-1042 • Ward 4`) and starter records for instant evaluation.
- `POST /api/auth/login` — Sign in via `asha_id` + 4-digit numeric `pin`.
- `POST /api/auth/register` — Register a new frontline worker (`full_name`, `asha_id`, `state`, `district`, `ward_phc`, `pin`).

### 2. Dual-Intent Voice Processing (`/api/voice`)
- `POST /api/voice/process-audio` — Accepts `multipart/form-data` audio (webm, wav, mp3, m4a), runs 3-Tier Indic ASR, and executes either:
  - **`ADD_VISIT`**: Extracts structured fields (`house_no`, `patient_name`, `age`, `category`, `symptoms_english`, `action_taken`, `priority`). Automatically flags `HIGH RISK` for maternal danger signs (swelling/edema, severe headache, bleeding).
  - **`VOICE_EDIT`**: Hands-free correction (e.g., *"Update Kavitha, age is 29 and house number 24"*). Returns `updated_fields: ["age", "house_no"]` so frontend can flash cells in yellow.
- `POST /api/voice/process-text` — Accepts `{ asha_id, text }` for client-side Web Speech API, Wispr Flow dictation, or 1-tap demo chips.

### 3. Field Register & Govt Excel Export (`/api/register`)
- `GET /api/register/{asha_id}` — Lists all visit records for the worker.
- `PATCH /api/register/row/{row_id}` — Persists manual tap-to-edit cell updates.
- `DELETE /api/register/row/{row_id}` — Deletes a row.
- `GET /api/register/{asha_id}/export-xlsx` — Generates and streams official `HASHA_Register_YYYY-MM-DD.xlsx` with National Health Mission (NHM) metadata headers, bold column titles, red-highlighted HIGH RISK rows, and auto-fitted column widths.
