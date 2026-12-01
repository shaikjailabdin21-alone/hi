# Fullness Labs — API Documentation

Base URL: `/api`

All JSON responses follow a predictable envelope:

Success:
```json
{
  "success": true,
  "message": "Human-readable status",
  "data": { ... }
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Safe user-facing message",
    "details": []
  }
}
```

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register account, hash password, issue hashed email OTP |
| `POST` | `/api/auth/verify-otp` | Public | Verify 6-digit email OTP (`email_verification`), activate & issue tokens |
| `POST` | `/api/auth/resend-otp` | Public | Re-issue OTP respecting 60s cooldown |
| `POST` | `/api/auth/login` | Public | Authenticate email/password, return accessToken & set refresh cookie |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset OTP to registered email (constant-time safe response) |
| `POST` | `/api/auth/reset-password` | Public | Verify reset OTP + set new hashed password + revoke active sessions |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token cookie and return fresh access token |
| `POST` | `/api/auth/logout` | Cookie / Bearer | Revoke active refresh session and clear cookie |
| `POST` | `/api/auth/logout-all` | Bearer | Revoke all refresh sessions for current user |
| `GET` | `/api/auth/me` | Bearer | Return authenticated user profile |

---

## 2. Users (`/api/users`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users/profile` | Bearer | Fetch current user profile, preferences, and active sessions |
| `PATCH` | `/api/users/profile` | Bearer | Update user name, profile fields, and preferences |
| `PATCH` | `/api/users/change-password` | Bearer | Verify current password, update hash, revoke other sessions |
| `DELETE` | `/api/users/account` | Bearer | Confirm password and permanently delete user and all owned resumes/sessions |

---

## 3. Resumes (`/api/resumes`)

All resume endpoints enforce ownership (`resume.userId === req.user._id`) and ObjectId validation.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/resumes` | Bearer | List user's resumes with search, category, status filters & dashboard stats + recent activity |
| `POST` | `/api/resumes` | Bearer | Create a new resume |
| `GET` | `/api/resumes/:id` | Bearer | Retrieve single resume owned by current user |
| `PATCH` | `/api/resumes/:id` | Bearer | Partially or fully update resume sections, template, or status |
| `POST` | `/api/resumes/:id/duplicate` | Bearer | Clone an existing resume as a new draft |
| `DELETE` | `/api/resumes/:id` | Bearer | Permanently delete an owned resume |

---

## 4. Templates (`/api/templates`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/templates` | Public | List all 10+ resume template definitions with career suitability & layout metadata |
| `GET` | `/api/templates/:id` | Public | Get template metadata by slug (`modern-professional`, etc.) |

---

## 5. AI Writing Assistant & ATS Checker (`/api/ai`)

All AI endpoints require authentication (`Bearer`) and rate limiting. API keys stay strictly on the server.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ai/improve-summary` | Bearer | Improve, rewrite, shorten, expand, or professionalize summary/objective |
| `POST` | `/api/ai/rewrite-experience` | Bearer | Rewrite responsibilities & suggest measurable achievement framing without fabricating credentials |
| `POST` | `/api/ai/generate-suggestions` | Bearer | Improve project descriptions, suggest role-specific skills, grammar polish, missing section tips |
| `POST` | `/api/ai/ats-analysis` | Bearer | Score resume completeness, formatting consistency, contact details, readability, and job description relevance |
