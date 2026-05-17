# CLAUDE.md — Security & Configuration Reference

This file documents security decisions, secret management, and configuration
for the WeekendTrip application. Do not commit secrets to this file.

---

## Environment Variables

All secrets live in `.env.local` (local) or Vercel Environment Variables (production).
`.env.local` is gitignored. Never commit it.

| Variable | Purpose | How to Get |
|---|---|---|
| `TIDB_HOST` | TiDB cluster hostname | TiDB Cloud → Connect |
| `TIDB_PORT` | TiDB port (default 4000) | TiDB Cloud → Connect |
| `TIDB_USER` | TiDB username | TiDB Cloud → Connect |
| `TIDB_PASSWORD` | TiDB password | TiDB Cloud → Connect |
| `TIDB_DATABASE` | Database name (`weekendtrip`) | Fixed |
| `GMAIL_USER` | Gmail address for sending OTP | Your Gmail account |
| `GMAIL_APP_PASSWORD` | 16-char Google App Password | Google Account → Security → App Passwords |
| `JWT_SECRET` | Signs session tokens | `openssl rand -base64 32` |
| `OPENAI_API_KEY` | OpenAI API for smart bot | platform.openai.com |
| `NEXTAUTH_URL` | App base URL | `http://localhost:3000` (dev) / Vercel URL (prod) |

---

## Authentication Model

- **OTP**: 6-digit numeric code, valid 10 minutes, single-use, stored hashed in `otp_codes` table
- **Session**: JWT signed with `HS256`, 7-day expiry, stored as `HttpOnly; Secure; SameSite=Lax` cookie
- **JWT Claims**: `jti` (unique ID for revocation), `sub` (participant_id), `tripId`, `email`, `exp`
- **Revocation**: Sessions table checked on every protected request; logout deletes the row

## OTP Security Rules

- Max 3 OTP requests per email per 15 minutes (enforced server-side)
- Codes are 6 digits (cryptographically random)
- Code stored as SHA-256 hash — plaintext never persisted
- Old unused codes for same email are invalidated on new request

## TiDB Connection Security

- TLS 1.2 minimum enforced (`ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }`)
- Connection pool size: 1 (serverless best practice)
- All queries use parameterized statements — no string interpolation in SQL

## HTTP Security Headers

Set in `next.config.ts`:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: script-src 'self', style-src 'self' 'unsafe-inline'

## Bot Security

- Anthropic API key is server-side only — never exposed to the client
- Bot messages are scoped to `trip_id` + `participant_id`
- Only the last 20 messages per participant are retained in DB
- Web search results are passed through Claude, not exposed raw to the user

## What to Never Commit

- `.env.local`
- Any file containing `TIDB_PASSWORD`, `GMAIL_APP_PASSWORD`, `JWT_SECRET`, `ANTHROPIC_API_KEY`
- Dump files from TiDB
- SSL certificates

## Gitignore Additions

Ensure `.gitignore` includes:
```
.env.local
.env*.local
*.pem
*.key
```
