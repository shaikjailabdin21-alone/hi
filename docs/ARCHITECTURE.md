# Fullness Labs — Architecture Specification

## 1. Product Scope & Domain Boundaries

**Fullness Labs** is strictly an **AI-powered Resume Builder SaaS** platform. It does not include portfolio builders, personal website generators, or non-resume workflows.

Core capabilities:
- Authenticated multi-resume management in MongoDB
- Email + password authentication with hashed OTP verification, password reset, and rotating HTTP-only refresh token sessions
- 21 career-specific resume categories with tailored form schemas and recommendations
- 10+ live React resume rendering templates (plus matching multi-page A4 vector PDF export)
- Split-screen live A4 resume editor with zoom, multi-page navigation, print preview, and mobile edit/preview toggle
- Backend-hosted AI writing assistant (with strict non-fabrication guarantees and verification notices)
- Backend ATS resume checker and job-description keyword matcher

---

## 2. High-Level System Architecture

```
+-------------------------------------------------------------------+
|                        Frontend (React + Vite)                    |
|  - Design System (Deep Navy #101A35, Purple #7548F5, Cyan #20D9F2)|
|  - Auth & Session Context (In-memory Access Token + Cookie Refresh)|
|  - Pages: Landing, Auth, Onboarding, Dashboard, Editor, Templates |
|  - Live Resume Renderer (10 React Templates) & A4 PDF Exporter    |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON + Credentials Cookie
                                  v
+-------------------------------------------------------------------+
|                     Backend API (Node.js + Express)               |
|  - Security Layer: Helmet, CORS w/ Credentials, Rate Limiting     |
|  - Validation Layer: Zod request schemas & input sanitization     |
|  - Auth Layer: JWT Access + Rotating Refresh Cookie + Bcrypt OTP  |
|  - Domain Services: Auth, User, Resume, Template, AI, ATS, Email  |
+---------------------------------+---------------------------------+
                                  |
              +-------------------+-------------------+
              v                                       v
+---------------------------+           +---------------------------+
|    MongoDB + Mongoose     |           |   AI Provider / Engine    |
|  - Users, Sessions, Otps  |           |  - Gemini / OpenAI (env)  |
|  - Resumes, Activities    |           |  - Honest NLP Fallback    |
+---------------------------+           +---------------------------+
```

---

## 3. Repository Directory Structure

- `frontend/`: Single-page React application (Vite, React Router, Tailwind CSS, Lucide icons, jsPDF). Never embeds backend secrets or AI provider keys.
- `backend/`: Express REST API server, Mongoose schemas, Zod validators, rate limiters, email transport, AI/ATS services, and automated Vitest/Supertest suites.
- `docs/`: Architecture, database schema, API specification, and deployment manuals.

---

## 4. Authentication & Security Architecture

1. **Password Storage**: Passwords are hashed using `bcryptjs` (cost factor 12 in production, configurable for fast unit testing via env) and never returned in queries (`select: false` + DTO projection).
2. **Access & Refresh Tokens**:
   - Short-lived JWT Access Token (15m) held in memory in the React `AuthContext` and transmitted via `Authorization: Bearer <token>`.
   - Long-lived JWT Refresh Token (7d default, 30d with "Remember me") stored in an `httpOnly`, `SameSite=Lax` (or `None; Secure` in cross-origin prod), `Secure` (in production) cookie scoped to `/api/auth`.
   - Refresh tokens are SHA-256 hashed before persistence in the `Session` collection.
   - **Token Rotation & Reuse Detection**: Every `/api/auth/refresh` call revokes the old session token and issues a new pair. Presenting a previously revoked refresh token invalidates all active sessions for that user.
3. **Frontend Refresh Guard**: A single in-flight refresh promise prevents concurrent 401 responses from triggering multiple refresh calls or infinite retry loops.
4. **OTP Verification & Resend Cooldown**:
   - 6-digit cryptographically random OTP (`crypto.randomInt(100000, 1000000)`).
   - Hashed via `bcryptjs` before saving to the `Otp` collection.
   - Enforced 60-second resend cooldown (`lastSentAt`), 10-minute expiration (`expiresAt` with MongoDB TTL index), and max 5 verification attempts per OTP.
5. **Authorization & Ownership**:
   - Every `/api/resumes/*` route validates MongoDB ObjectId format and verifies `resume.userId.equals(req.user._id)`, returning `403`/`404` on cross-user access attempts.
6. **Rate Limiting & Hardening**:
   - Dedicated rate limits on `/api/auth/login`, `/api/auth/register`, `/api/auth/verify-otp`, `/api/auth/resend-otp`, `/api/auth/forgot-password`, and `/api/ai/*`.
   - `helmet` security headers, JSON payload size limits, and MongoDB query/key sanitization (`$` / `.` stripping) against NoSQL injection.

---

## 5. Career-Adaptive Resume Architecture

Rather than hardcoding 21 identical forms, the frontend defines a declarative `CAREER_CATEGORIES` configuration (`frontend/src/constants/careerCategories.js`) that tailors:
- Emphasized and recommended form steps (e.g., `student` promotes Education & Academic Projects; `teacher` promotes Teaching Experience & Subjects; `data-analyst` highlights SQL/Python/Excel/Power BI/Tableau skill groups & Business Impact metrics; `software-developer` highlights Languages/Frameworks/Tools/GitHub).
- Dynamic field labels, helper hints, and role-relevant skill suggestions.
- All user data persists cleanly into the unified `Resume` MongoDB schema so users can switch categories or templates without losing data.

---

## 6. Live Preview & Multi-Page A4 PDF Pipeline

- **Live Preview (`ResumeRenderer`)**: Renders the live React state directly inside a scaled A4 (`210mm x 297mm`) paper container using the selected template component (`ModernProfessionalTemplate`, `MinimalTemplate`, `CorporateTemplate`, `CreativeTemplate`, `ExecutiveTemplate`, `StudentTemplate`, `FresherTemplate`, `TechnicalTemplate`, `AcademicTemplate`, `AtsFriendlyTemplate`). Supports zoom (`50%` to `150%`), page navigation, and native `@media print` printing.
- **PDF Export (`pdfExporter.js`)**: Uses `jsPDF` vector layout primitives on exact A4 dimensions (`595.28pt x 841.89pt`) with template-matched palettes, typography, margins, word-wrapping, and proactive block-height page-break checks so text is never clipped across page boundaries.
