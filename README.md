# eSaral — AI-Powered Medical Report Analyzer & Health Assistant

**eSaral** is a full-stack MERN web application that enables users to upload medical laboratory reports (PDF, PNG, JPG/JPEG), extract and deterministically validate lab values, view plain-language explanations and possible health-condition associations, ask follow-up questions in English or Hindi, compare reports over time, and download organized PDF summaries.

> **Medical Disclaimer:** eSaral is an educational health-information assistant and does not provide confirmed medical diagnoses, prescribe medications, recommend dosages, or replace a qualified healthcare professional.

---

## Key Features

- **Guest-First Access (No Login Wall):** Open the app and immediately upload reports, view analyses, chat with the AI assistant, and compare history. Optional JWT authentication endpoints are also included in the backend.
- **PDF & Image Report Upload:** Drag-and-drop or browse PDF, PNG, and JPG/JPEG reports up to 10 MB with upload progress tracking, image preview, and optional patient age/sex context.
- **Independent OCR & PDF Extraction:**
  - Modern PDF text extraction via `pdfjs-dist` (supports compressed PDF XRef streams).
  - Image OCR via `tesseract.js` with confidence checking—if OCR confidence is low or values are unclear, eSaral prompts for manual confirmation rather than guessing.
- **Deterministic Medical Safety & Reference Validation:**
  - Prioritizes laboratory-provided reference ranges; uses age/sex-aware standard ranges only when missing (tagged as `standard_reference`).
  - Deterministically classifies every test as `normal`, `borderline_low`, `borderline_high`, `low`, `high`, `critical_low`, `critical_high`, or `uncertain`, and enforces urgency levels (`routine`, `prompt`, `urgent`) independently of the LLM.
- **7-Section Structured Report Analysis:**
  1. Overall Report Summary
  2. Color-Coded Test Results Table
  3. Abnormal Test Explanations
  4. Possible Health Condition Associations (never presented as confirmed diagnoses)
  5. Associated Symptoms (with asymptomatic note)
  6. Precautions & Lifestyle Guidance
  7. Actionable Next Steps & Questions to Ask Your Doctor
- **Bilingual AI Health Assistant (English & Hindi):** Grounded conversational Q&A using the analyzed report as context, powered by Google Gemini (`gemini-3.5-flash-lite`) with an offline deterministic fallback if `GEMINI_API_KEY` is not set.
- **Report History, Comparison & PDF Export:** Compare multiple reports side-by-side with Recharts trend lines, delete reports, and download doctor-ready PDF summaries generated with `pdfkit`.

---

## Tech Stack

- **Frontend (`frontend/`):** React 18, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React
- **Backend (`backend/`):** Node.js, Express.js, MongoDB, Mongoose, Multer, `pdfjs-dist`, `tesseract.js`, `pdfkit`, Zod, `@google/generative-ai`

---

## Project Structure

```text
Esaral/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment and MongoDB connection (URI or in-memory)
│   │   ├── controllers/     # Auth/profile, reports, and chat handlers
│   │   ├── middleware/      # Guest/JWT auth, Multer temp upload, error handling
│   │   ├── models/          # User, MedicalReport, Chat schemas
│   │   ├── routes/          # Express REST API routes
│   │   ├── services/
│   │   │   ├── ai/          # Provider-agnostic AI interface (Gemini + fallback)
│   │   │   ├── analysis/    # Lab parser & deterministic reference validator
│   │   │   ├── ocr/         # Tesseract.js OCR service
│   │   │   └── pdf/         # pdfjs-dist text extractor & pdfkit report generator
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Unit & integration test suite (node:test + supertest)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Fetch & XHR upload/PDF download client
│   │   ├── components/      # Navbar, StatusBadge, MedicalDisclaimer, ProtectedRoute
│   │   ├── context/         # AuthContext (guest-first session)
│   │   ├── pages/           # Landing, Dashboard, Upload, Analysis, Assistant, History, Profile
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v22.13.1) and **npm**
- **MongoDB** (local MongoDB instance, MongoDB Atlas URI, **or** use the built-in `USE_IN_MEMORY_DB=true` mode for zero-setup local testing)
- **Google Gemini API Key** (optional—if omitted, eSaral runs in deterministic fallback mode)

---

## Running Locally

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd Esaral
```

### 2. Configure & Start the Backend

Open a terminal in `backend/`:

```bash
cd backend
npm install
```

Create `backend/.env` from the example file:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Edit `backend/.env` as needed:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Option A: Connect to a persistent MongoDB instance
MONGODB_URI=mongodb://127.0.0.1:27017/esaral
USE_IN_MEMORY_DB=false

# Option B: Use in-memory MongoDB for local testing without installing MongoDB
# USE_IN_MEMORY_DB=true

JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d

AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

MAX_FILE_SIZE_MB=10
```

Start the backend development server:

```bash
npm run dev
```

Verify the backend is running at `http://localhost:5000/api/health` (`{"status":"ok","service":"eSaral API"}`).

### 3. Configure & Start the Frontend

Open a **second terminal** in `frontend/`:

```bash
cd frontend
npm install
```

Create `frontend/.env` from the example file:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

`frontend/.env` defaults to:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the Vite development server:

```bash
npm run dev
```

Open **http://localhost:5173/** in your browser.

---

## Running Tests & Production Build

### Backend Unit & Integration Tests

```bash
cd backend
npm test
```

Runs `node --test tests/*.test.js` against `MongoMemoryServer` (testing lab parsing, deterministic reference classification, guest access, PDF extraction, report comparison, AI chat, PDF download, and report deletion).

### Frontend Production Build

```bash
cd frontend
npm run build
```

---

## Main API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API health check |
| `GET` / `PUT` | `/api/auth/profile` | Get or update current (guest or authenticated) profile |
| `POST` | `/api/reports/upload` | Upload PDF/PNG/JPG report, extract text, validate, and analyze |
| `POST` | `/api/reports/:id/confirm` | Confirm or edit low-confidence extracted test values and analyze |
| `GET` | `/api/reports/dashboard` | Dashboard counts, recent reports, and health insights |
| `GET` | `/api/reports` | List all reports |
| `GET` | `/api/reports/compare?reportIds=...` | Compare biomarkers across 2+ reports |
| `GET` | `/api/reports/:id` | Get full analysis for a single report |
| `GET` | `/api/reports/:id/pdf` | Download organized PDF summary |
| `DELETE` | `/api/reports/:id` | Delete a report and its chat history |
| `GET` / `POST` / `DELETE` | `/api/chat/:reportId` | Get, send (English/Hindi), or clear report-grounded AI chat |
