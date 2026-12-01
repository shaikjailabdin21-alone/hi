# Fullness Labs — Deployment Guide

## 1. Prerequisites

- Node.js 20+ (LTS or v22/v24/v26)
- MongoDB 6+ (MongoDB Atlas or self-hosted replica set)
- SMTP credentials for transactional OTP & password reset emails (e.g., Resend SMTP, Postmark, SES, or SendGrid)
- Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY` for external LLM generation (a truthful rule-based fallback engine is included when unset)

---

## 2. Backend Environment (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:
- `NODE_ENV=production`
- `PORT=5000`
- `MONGODB_URI=mongodb+srv://...`
- `JWT_ACCESS_SECRET=<64-char random hex>`
- `JWT_REFRESH_SECRET=<64-char random hex>`
- `CLIENT_URL=https://app.your-domain.com`
- `CORS_ORIGINS=https://app.your-domain.com,https://www.your-domain.com` (comma-separated allowed frontend origins; wildcard `*` is automatically rejected when credentials are enabled)
- `COOKIE_DOMAIN=.your-domain.com` (optional; if frontend and API share parent domain)
- `COOKIE_SAME_SITE=none` (auto-defaults to `none` in production with `Secure=true`; use `lax` if served from the exact same origin)
- `COOKIE_SECURE=true`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `GEMINI_API_KEY` or `OPENAI_API_KEY` (optional)

---

## 3. Frontend Environment (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_BASE_URL=https://api.your-domain.com/api`

---

## 4. Build & Run Commands

### Backend
```bash
cd backend
npm ci --omit=dev
npm start
```

### Frontend
```bash
cd frontend
npm ci
npm run build
```
Serve `frontend/dist` behind Nginx, Cloudflare Pages, or Vercel with SPA fallback to `/index.html`.

---

## 5. Production Security Checklist

1. Serve both frontend and backend over HTTPS so `Secure` HTTP-only refresh cookies transmit properly.
2. Configure `CLIENT_URL` explicitly; never use wildcard `*` with `credentials: true`.
3. Verify `NODE_ENV=production` so stack traces and dev OTP preview hooks are disabled.
4. Enable MongoDB Atlas automated backups and IP access rules.
5. Rotate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` periodically.
