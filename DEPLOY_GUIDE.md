# Render deployment

This repository contains two applications and the Render Blueprint deploys them as separate services so their runtimes and existing features remain isolated.

## ⚠️ Required environment variables (set before first deploy)

Set these in the **Render Dashboard → Environment page** for each service. Do not commit them to Git.

### tiny-office-ai (Python/FastAPI)

| Variable | Required | Description |
|----------|----------|-------------|
| `APP_USERNAME` | Yes | HTTP Basic auth username for the office UI and API |
| `APP_PASSWORD` | Yes | HTTP Basic auth password (min 12 chars, no colons) |
| `APP_SECRET_KEY` | Yes | Key to encrypt provider API keys entered in Settings UI. Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"` (min 32 chars). Keep it stable — changing it makes previously encrypted UI-stored keys unreadable. |
| `NVIDIA_API_KEY` | Optional | Render-managed key for NVIDIA NIM provider |
| `GEMINI_API_KEY` | Optional | Render-managed key for Google Gemini provider |
| `SOVEREIGN_API_KEY` | Optional | Render-managed key for SovereignEG provider |
| `DATA_DIR` | Optional | Defaults to `.`. Render Free filesystems are ephemeral; attach a persistent disk and set `DATA_DIR=/var/data` if encrypted UI keys, tasks, projects, and settings must survive deploys/restarts. |
| `WEBHOOK_VERIFY_TOKEN` | Optional | Required for Meta webhooks |
| `META_APP_SECRET` | Optional | Required for Meta webhook signature verification |

### virtual-office-clean (Node.js/Express)

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | Session token signing key. **Must be stable across deploys** — otherwise all user sessions are invalidated on every restart. Generate with `openssl rand -hex 48`. |
| `TURSO_DATABASE_URL` | Optional | Turso/libSQL database URL for durable state (recommended over local SQLite) |
| `TURSO_AUTH_TOKEN` | Optional | Auth token for Turso database |
| `ALLOWED_ORIGINS` | Optional | Comma-separated list of allowed CORS origins. Add your exact deployed frontend origins. Do not use a wildcard. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REFRESH_TOKEN` / `GOOGLE_DRIVE_FOLDER_ID` | Optional | Google Drive integration for file uploads |

---

## 1. Tiny Office AI (FastAPI)

- Runtime: Python 3.12
- Build: `pip install --upgrade pip && pip install -r requirements.txt`
- Start: `uvicorn app:app --host 0.0.0.0 --port $PORT`
- Health check: `/api/healthz`
- Providers: NVIDIA NIM, Google Gemini, and SovereignEG only.

Model names are deliberately not hard-coded. Open **AI brains**, enter the provider key, click **Load models**, and select the model yourself.

## 2. Virtual Office (Node.js + React + Socket.IO)

The `virtual-office-clean` service remains separate and uses the existing `server-only.js` entry point. Set `JWT_SECRET`, `ALLOWED_ORIGINS`, and Turso credentials in Render. Add the exact deployed frontend origins to `ALLOWED_ORIGINS`; do not use a wildcard.

## 3. Important operational notes

- Never commit `.env`, API keys, or tokens. Set secrets in Render's Environment page.
- The two services are independent. The Tiny Office AI service does not implicitly share the Node Virtual Office database or sessions; deploy both only if you need both application surfaces.
- Render Free instances may spin down and have ephemeral storage. Tiny Office JSON state is not durable across deploys/restarts unless you attach a persistent disk and set `DATA_DIR=/var/data`. Virtual Office should use Turso (`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`) instead of its local SQLite fallback for durable state.
- Rotate any API credentials that were previously pasted into chat, logs, or source files.