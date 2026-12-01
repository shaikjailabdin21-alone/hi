# Fullness Labs — Database Schema (MongoDB / Mongoose)

## 1. `users` Collection (`User`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2–100 chars |
| `email` | String | Required, unique, lowercase, trimmed, validated email |
| `passwordHash` | String | Required, `select: false`, bcrypt hash |
| `emailVerified` | Boolean | Default `false` |
| `profile` | Subdocument | `avatarUrl`, `headline`, `defaultCareerCategory`, `phone`, `location`, `linkedin`, `github`, `website` |
| `preferences` | Subdocument | `emailNotifications` (bool), `productUpdates` (bool), `atsReminders` (bool), `defaultTemplateId` (string), `compactPreview` (bool) |
| `createdAt` | Date | Managed by Mongoose `timestamps: true` |
| `updatedAt` | Date | Managed by Mongoose `timestamps: true` |

**Indexes:**
- `{ email: 1 }` (`unique: true`)

---

## 2. `resumes` Collection (`Resume`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `title` | String | Required, trimmed, 1–140 chars |
| `category` | String | Required, enum of 21 career category slugs |
| `templateId` | String | Required, enum of 10 template slugs, default `'modern-professional'` |
| `status` | String | Enum `['draft', 'completed']`, default `'draft'` |
| `lastEditedStep` | Number | Integer 1–10, default `1` |
| `atsScore` | Number | Nullable 0–100 |
| `personalInformation` | Subdocument | `fullName`, `professionalTitle`, `email`, `phone`, `location`, `linkedin`, `github`, `website`, `profileSummary` |
| `summary` | Subdocument | `headline`, `careerObjective`, `description` |
| `education` | Array | `[{ id, institution, degree, fieldOfStudy, startDate, endDate, current, grade, description }]` |
| `experience` | Array | `[{ id, company, jobTitle, employmentType, location, startDate, endDate, current, responsibilities, achievements, teachingSubjects, teachingMethods, businessImpact }]` |
| `projects` | Array | `[{ id, name, role, description, technologies, url, contributions, metrics }]` |
| `skills` | Array | `[{ id, name, category, level }]` (`category` in `['technical', 'soft', 'programming_language', 'framework', 'tool', 'analytical', 'domain', 'other']`) |
| `certifications` | Array | `[{ id, name, issuer, issueDate, credentialId, credentialUrl }]` |
| `achievements` | Array | `[{ id, title, description, date }]` |
| `languages` | Array | `[{ id, name, proficiency }]` |
| `additionalSections` | Array | `[{ id, type, title, subtitle, organization, date, description, items }]` (`type` in `['internship', 'publication', 'volunteer', 'award', 'interest', 'reference', 'teaching_subject', 'custom']`) |
| `createdAt` | Date | Managed by Mongoose `timestamps: true` |
| `updatedAt` | Date | Managed by Mongoose `timestamps: true` |

**Indexes:**
- `{ userId: 1, updatedAt: -1 }`
- `{ userId: 1, status: 1 }`
- `{ userId: 1, category: 1 }`

---

## 3. `otps` Collection (`Otp`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `hashedOtp` | String | Required, bcrypt hash of 6-digit OTP |
| `purpose` | String | Required, enum `['email_verification', 'password_reset']` |
| `attempts` | Number | Default `0`, max `5` |
| `lastSentAt` | Date | Default `Date.now` (enforces 60s resend cooldown) |
| `usedAt` | Date | Nullable; prevents replay |
| `expiresAt` | Date | Required, TTL index (`expireAfterSeconds: 0`) |
| `createdAt` | Date | Default `Date.now` |

**Indexes:**
- `{ userId: 1, purpose: 1 }`
- `{ expiresAt: 1 }` (`expireAfterSeconds: 0`)

---

## 4. `sessions` Collection (`Session`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `refreshTokenHash` | String | Required, unique SHA-256 hash of refresh token |
| `rememberMe` | Boolean | Default `false` |
| `userAgent` | String | Max 300 chars |
| `ipAddress` | String | Max 64 chars |
| `revokedAt` | Date | Nullable; non-null indicates rotated/revoked token |
| `expiresAt` | Date | Required, TTL index (`expireAfterSeconds: 0`) |
| `createdAt` | Date | Default `Date.now` |

**Indexes:**
- `{ refreshTokenHash: 1 }` (`unique: true`)
- `{ userId: 1, revokedAt: 1 }`
- `{ expiresAt: 1 }` (`expireAfterSeconds: 0`)

---

## 5. `activities` Collection (`Activity`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `action` | String | Enum `['resume_created', 'resume_updated', 'resume_duplicated', 'resume_deleted', 'ats_checked', 'profile_updated', 'password_changed']` |
| `resumeId` | ObjectId | Optional ref `Resume` |
| `resumeTitle` | String | Snapshot title for display even after deletion |
| `details` | String | Optional descriptive summary |
| `createdAt` | Date | Default `Date.now` |

**Indexes:**
- `{ userId: 1, createdAt: -1 }`
