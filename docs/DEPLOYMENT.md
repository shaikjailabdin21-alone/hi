# Deployment

## Requirements

- Node.js 20 or newer and npm.
- MongoDB connection string.
- HTTPS production origin and a strong JWT secret (32+ random bytes).
- Optional OpenAI-compatible API key and model for AI features.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, and `CORS_ORIGINS` (e.g., `http://localhost:5173,http://127.0.0.1:5173`). Leave `COOKIE_SAME_SITE` and `COOKIE_SECURE` unset unless overriding defaults.
2. Copy `frontend/.env.example` to `frontend/.env`. Leave `VITE_API_URL` unset in `.env` so `vite` uses `http://localhost:4000/api` on `localhost` (and Vite's `/api` proxy on `127.0.0.1` or LAN IPs) while `vite build` defaults to `/api` in production.
3. Run `npm install` in each package directory.
4. Run backend `npm run dev` and frontend `npm run dev` in separate terminals.

## Production CORS & Cookie Requirements

- Serve both frontend and backend over **HTTPS**.
- Set `NODE_ENV=production` on the backend.
- Set `CORS_ORIGINS` (or `CORS_ORIGIN`, `CLIENT_ORIGIN`, `FRONTEND_URL`) to your exact production frontend origin(s), e.g. `https://app.yourdomain.com,https://www.yourdomain.com`. Never use `*` with `credentials: true`. Same-origin requests behind a reverse proxy (`/api`) are also accepted when `Host` / `X-Forwarded-Host` and `X-Forwarded-Proto` (or `Sec-Fetch-Site: same-origin`) match.
- Leave `COOKIE_SAME_SITE` and `COOKIE_SECURE` unset in `.env` (or explicitly set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`) so `NODE_ENV=production` issues `SameSite=None; Secure` HttpOnly cookies for cross-origin deployments.
- Set `VITE_API_URL=https://api.yourdomain.com/api` in your frontend build environment or `.env.production` when frontend and backend are hosted on separate domains (if omitted in production, the frontend falls back to `/api` for same-origin reverse proxies, never `localhost`).
- AI endpoints remain unavailable until an API key is set.

PDF export opens the browser print dialog; users choose “Save as PDF”. The page uses A4 dimensions, print margins, and multi-page flow.
