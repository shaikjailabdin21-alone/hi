# Fullness Labs architecture

## Current repository audit

The supplied workspace contained no application source, package manifests, or documentation. This is therefore a greenfield implementation. There were no existing user records or features to migrate. The visible `.git` directory is empty and Git resolves to `/home/jailabdin`; repository-wide Git commands are intentionally avoided.

## Proposed and implemented boundaries

- `frontend/`: React + Vite browser application. UI, client-side form state, rendering, validation feedback, and PDF print layout live here.
- `backend/`: Express API, MongoDB/Mongoose persistence, request validation, authentication, ownership checks, and AI provider integration live here.
- `docs/`: architecture, data model, API contract, deployment guidance, and audit status.

The browser calls the API through a centralized `fetch` client using `VITE_API_URL`, with credentials enabled. Saved resumes are loaded and mutated through authenticated API endpoints; browser storage is not a persistence fallback. Resume editor state is kept in memory and saved through explicit API operations.

## Runtime flow

1. Registration creates a user with a bcrypt password hash and a hashed email OTP. Email delivery is delegated to configured SMTP; verification is required before login.
2. Login issues a short-lived access JWT in an HttpOnly cookie and rotates a random refresh token stored as a hash in a session record. Refresh is HttpOnly and SameSite protected.
3. Protected endpoints resolve the user from the access token. Resume queries include both the document ID and authenticated owner ID.
4. AI actions run only on the backend. Without `OPENAI_API_KEY`, they return a clear configuration error; no fake generated content is returned.
5. PDF export uses the browser print dialog with A4 print CSS, preserving the selected live template and supporting multiple pages.

## Main modules

- Frontend routes: landing, signup/login/verification, dashboard, onboarding/category selector, editor, template gallery, profile/settings/help, AI and ATS panels.
- Frontend resume rendering: ten data-driven layout variants all render the user's current resume object, so templates are functional and content-preserving.
- Backend modules: auth, users, resumes, templates, and AI routers; Mongoose models for users, resumes, OTPs, and sessions; centralized validation and error middleware.

## Key decisions and limits

- MongoDB is the source of truth; `MONGODB_URI` is required to run authenticated persistence.
- Email verification requires SMTP configuration. The API never returns OTPs in production responses.
- AI writing and analysis require an OpenAI-compatible server-side key and model configuration.
- PDF generation uses print-to-PDF in the browser, avoiding a server-side browser binary dependency.
- This repository starts without credentials or existing backend services. Deployment and integration requirements are listed in `DEPLOYMENT.md`.
