# Database schema

MongoDB uses Mongoose schemas with timestamps and indexes.

## User

`name`, normalized unique `email`, `passwordHash`, optional `profile` (avatar URL, preferences, notification preferences). Password hashes use bcrypt. The `passwordHash` is excluded from ordinary queries and JSON responses.

## Resume

`userId` (indexed owner reference), `title`, `category`, `templateId`, `status` (`draft` or `completed`), `personalInformation`, `summary`, and arrays for education, experience, projects, skills, certifications, achievements, languages, and additional sections. Each record has validation bounds and timestamps. An owner plus updated-time compound index supports dashboard listing.

## Session

`userId`, `refreshTokenHash`, `expiresAt`, and timestamps. Refresh token hashes are unique and TTL indexed. Logout revokes the current session.
