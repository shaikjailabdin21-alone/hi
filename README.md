# Fullness Labs — AI Resume Builder SaaS

Fullness Labs is a dedicated, full-stack **AI-powered Resume Builder SaaS** designed strictly for professional resume creation, editing, ATS readiness analysis, and multi-page A4 PDF export.

> **Product Scope:** Strictly an AI Resume Builder platform. Does not include portfolio builders or unrelated website builders.

---

## Key Features

- **Landing Experience**: Deep Navy (`#101A35`), Dark Purple (`#7548F5`), and Electric Cyan (`#20D9F2`) theme with an interactive live resume preview mockup, 21 career tracks, template gallery, AI capabilities overview, and FAQ.
- **Real Authentication & Account Security**:
  - Signup, Login (`Remember me`), Email OTP Verification (6-digit hashed OTP with 60s resend cooldown & 5-attempt limit), Forgot Password, Reset Password, and Profile/Settings management.
  - Passwords hashed with `bcryptjs`; JWT Access Tokens paired with rotating HTTP-only Refresh Token cookies persisted as SHA-256 hashes in MongoDB `Session` records (with token reuse detection).
- **21 Career Categories Onboarding**: Tailored workflows for Students, Freshers, Experienced Professionals, Software / Frontend / Backend / Full Stack Developers, Data Analysts, Data Scientists, AI/ML Engineers, Teachers, Professors, Mechanical / Civil / Electrical Engineers, Business Analysts, Marketing, HR, Finance, Managers, and Custom Resumes.
- **10 Live Rendering Resume Templates**: `Modern Professional`, `Minimal`, `Corporate`, `Creative`, `Executive`, `Student`, `Fresher`, `Technical`, `Academic`, and `ATS-Friendly`. Switch templates anytime while preserving all entered resume content.
- **10-Step Career-Adaptive Resume Editor + Live A4 Preview**:
  - Split-screen live A4 preview on desktop (`Edit / Preview` tabs on mobile), zoom controls, multi-page navigation, print preview, and completion checklist.
  - Adapts step titles, career-specific fields (e.g., teaching subjects & pedagogy for Teachers; business impact for Data Analysts; GitHub & Languages/Frameworks/Tools for Developers), and skill suggestions.
- **Ethical AI Writing Assistant & ATS Checker**:
  - Improve, rewrite, shorten, expand, or professionalize summaries, experience bullets, and projects without fabricating credentials or employers. Includes mandatory verification reminders.
  - ATS Resume Checker evaluates contact info, section completeness, skill coverage, readability, and optional job-description keyword alignment.
- **Multi-Page A4 PDF Export**: Vector PDF generation preserving selected template typography, color system, margins, and automatic page breaks.

---

## Project Structure

```
fullness-labs/
├── frontend/          # React 18, Vite, Tailwind CSS, Lucide Icons, jsPDF
├── backend/           # Node.js, Express, MongoDB, Mongoose, Zod, JWT, Bcrypt
├── docs/              # Architecture, DB Schema, API Docs, Deployment Guide
├── AUDIT_REPORT.md    # Final verification & audit summary
└── README.md
```

---

## Quick Start

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit backend/.env with MongoDB URI, JWT secrets, and optional SMTP / AI API keys
npm install
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Running Tests & Production Build
```bash
# Backend unit, auth, and integration tests
cd backend && npm test

# Frontend unit/UI tests and production build
cd frontend && npm test && npm run build
```

---

## Documentation

- [Architecture Specification](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Audit Report](AUDIT_REPORT.md)
# Ego.
# ego
