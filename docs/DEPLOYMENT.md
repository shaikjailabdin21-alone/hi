# Deployment

## Requirements

- Node.js 20 or newer and npm.
- MongoDB connection string.
- HTTPS production origin and a strong JWT secret (32+ random bytes).
- Optional OpenAI-compatible API key and model for AI features.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_ORIGIN` (`http://localhost:5173`).
2. Copy `frontend/.env.example` to `frontend/.env`. Leave `VITE_API_URL` unset locally so Vite uses `http://localhost:4000/api` on `localhost` (or `/api` proxy on `127.0.0.1`) while `vite build` defaults to `/api` unless `VITE_API_URL` is provided at build time.
3. Run `npm install` in each package directory.
4. Run backend `npm run dev` and frontend `npm run dev` in separate terminals.

## Production CORS & Cookie Requirements (Render + Netlify)

- Serve both frontend (Netlify) and backend (Render) over **HTTPS**.
- Set `NODE_ENV=production` on Render (`trust proxy` is enabled).
- Set `CLIENT_ORIGIN` on Render to your exact deployed Netlify origin (e.g., `https://your-site.netlify.app`). Never use `*` with `credentials: true`. Same-origin requests behind a reverse proxy (`/api`) are also accepted when `Host` / `X-Forwarded-Host` and `X-Forwarded-Proto` (or `Sec-Fetch-Site: same-origin`) match.
- Cookies are configured automatically from `NODE_ENV`: `SameSite=Lax; Secure=false` in development (`http://localhost`) and `SameSite=None; Secure=true` in production (`https://`), always `HttpOnly`.
- Set `VITE_API_URL=https://your-backend.onrender.com/api` in Netlify Environment Variables when frontend and backend are hosted on separate domains.
- AI endpoints remain unavailable until `OPENAI_API_KEY` is set on the backend.

PDF export opens the browser print dialog; users choose “Save as PDF”. The page uses A4 dimensions, print margins, and multi-page flow.
