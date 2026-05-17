# WeekendTrip — Local Dev Setup

## Prerequisites

- Node.js 18+
- A TiDB Serverless cluster (SAADB) — get connection string from TiDB Cloud console
- Gmail account with 2FA enabled
- Anthropic API key

## 1. Clone & Install

```bash
git clone https://github.com/SujoyAbraham/WeekendTrip.git
cd WeekendTrip
npm install
```

## 2. Environment Variables

```bash
cp .env.example .env.local
```

## 3. Database Setup

1. Log in to TiDB Cloud console → connect to SAADB cluster
2. Open SQL Editor
3. Run the full DDL from `docs/schema.md` top to bottom
4. Verify: `SHOW TABLES IN weekendtrip;` should return 6 tables

## 4. Gmail App Password

1. Go to https://myaccount.google.com/security
2. Enable 2-Step Verification
3. Search "App Passwords" → Create one → Name it "WeekendTrip"
4. Copy the 16-character password → paste into `.env.local` as `GMAIL_APP_PASSWORD`

## 5. Generate JWT Secret

```bash
openssl rand -base64 32
```

## 6. Run Dev Server

```bash
npm run dev
# App runs at http://localhost:3000
```

## 7. Vercel Deployment

Add all env vars from `.env.local` to Vercel project dashboard:
`Settings → Environment Variables`

Then push to main — Vercel auto-deploys.
