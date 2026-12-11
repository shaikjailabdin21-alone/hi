# Deployment

## Requirements

- Node.js 20 or newer and npm.
- MongoDB connection string.
- HTTPS production origin and a strong JWT secret (32+ random bytes).
- SMTP credentials or a Resend API key plus a verified sender/domain for verification and password reset email.
- Optional OpenAI-compatible API key and model for AI features.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS` (e.g., `http://localhost:5173,http://127.0.0.1:5173`), and an email provider. Leave `COOKIE_SAME_SITE` and `COOKIE_SECURE` unset unless overriding defaults.
2. Copy `frontend/.env.example` to `frontend/.env`. Leave `VITE_API_URL` unset in `.env` so `vite` uses `http://localhost:4000/api` on `localhost` (and Vite's `/api` proxy on `127.0.0.1` or LAN IPs) while `vite build` defaults to `/api` in production.
3. Run `npm install` in each package directory.
4. Run backend `npm run dev` and frontend `npm run dev` in separate terminals.

## Production CORS & Cookie Requirements

- Serve both frontend and backend over **HTTPS**.
- Set `NODE_ENV=production` on the backend.
- Set `CORS_ORIGINS` (or `CORS_ORIGIN`, `CLIENT_ORIGIN`, `FRONTEND_URL`) to your exact production frontend origin(s), e.g. `https://app.yourdomain.com,https://www.yourdomain.com`. Never use `*` with `credentials: true`. Same-origin requests behind a reverse proxy (`/api`) are also accepted when `Host` / `X-Forwarded-Host` and `X-Forwarded-Proto` (or `Sec-Fetch-Site: same-origin`) match.
- Leave `COOKIE_SAME_SITE` and `COOKIE_SECURE` unset in `.env` (or explicitly set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`) so `NODE_ENV=production` issues `SameSite=None; Secure` HttpOnly cookies for cross-origin deployments.
- Set `VITE_API_URL=https://api.yourdomain.com/api` in your frontend build environment or `.env.production` when frontend and backend are hosted on separate domains (if omitted in production, the frontend falls back to `/api` for same-origin reverse proxies, never `localhost`).
- Configure an email provider before enabling public registration. AI endpoints remain unavailable until an API key is set.

### Email provider

SMTP is selected when any `SMTP_*` variable is configured. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (or `SMTP_PASSWORD`), and `EMAIL_FROM`; set `SMTP_SECURE=true` for implicit TLS (normally port 465). The server verifies SMTP connectivity and authentication before accepting a send. Gmail requires an app password when two-step verification is enabled; use `smtp.gmail.com`, port 465 with `SMTP_SECURE=true` or port 587 with STARTTLS.

Alternatively, set `RESEND_API_KEY` and `EMAIL_FROM` (or `MAIL_FROM`). The sender domain must be verified in Resend for delivery to arbitrary recipients. Resend's sandbox sender only permits its approved test recipient. Provider rejection returns an error; the app never treats generated codes or terminal logs as successful delivery.

PDF export opens the browser print dialog; users choose “Save as PDF”. The page uses A4 dimensions, print margins, and multi-page flow.
