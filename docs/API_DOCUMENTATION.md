# API contract

All endpoints are under `/api`. Success responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "message": ..., "errors"?: [...] }`.

## Authentication

- `POST /auth/register` — name, email, password, acceptedTerms.
- `POST /auth/verify-otp` — email, six-digit OTP.
- `POST /auth/resend-otp` — email; rate limited.
- `POST /auth/login` — email, password; sets HttpOnly access and refresh cookies.
- `POST /auth/refresh` — rotates refresh cookie.
- `POST /auth/logout` — revokes current refresh session and clears cookies.
- `GET /auth/me` — authenticated user profile.
- `POST /auth/forgot-password`, `POST /auth/reset-password` — hashed, expiring password reset token flow.

## Users

- `GET /users/profile`, `PATCH /users/profile`, `PATCH /users/password` — authenticated profile and password management.

## Resumes (all authenticated and owner-scoped)

- `GET /resumes` — list current user's resumes.
- `POST /resumes` — create.
- `GET /resumes/:id` — fetch own resume.
- `PATCH /resumes/:id` — update own resume.
- `POST /resumes/:id/duplicate` — duplicate own resume.
- `DELETE /resumes/:id` — delete own resume.

## Templates and AI

- `GET /templates`, `GET /templates/:id` — template metadata.
- `POST /ai/improve` — action and text; requires configured provider.
- `POST /ai/analyze` — resume data and optional job description; advisory ATS analysis.

AI output is not a claim of qualification and should be reviewed by the user. ATS analysis does not guarantee ATS acceptance or employment.
