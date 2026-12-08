# Tiny Office Deployment Guide

This guide covers deploying Tiny Office to various platforms.

## Prerequisites

- Node.js 20+
- Python 3.12+
- Docker (optional)
- Cloudflare account (for Worker deployment)
- Render account (for web service deployment)

## Local Development

```bash
# Install dependencies
npm install
cd "Team Hearth" && npm install && cd ..
cd worker && npm install && cd ..

# Start development servers
npm run dev          # Electron app with bundled backend
npm run start:server # Headless backend only
cd worker && npm run dev  # Cloudflare Worker dev
```

## Render Deployment (Web Service)

1. Connect this repository to Render
2. Create a new Web Service
3. Build command: `npm run build:render`
4. Start command: `npm run start:server`
5. Set environment variables:
   - `JWT_SECRET` (required, 32+ chars)
   - `ADMIN_USERNAME` (optional, for admin panel access)
   - `ALLOWED_ORIGINS` (comma-separated, include your Render URL)
   - `TURSO_DATABASE_URL` (optional, for persistent DB)
   - `TURSO_AUTH_TOKEN` (optional, for Turso)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_FOLDER_ID` (optional, for Drive uploads)

## Cloudflare Worker Deployment

```bash
cd worker
npm run deploy
```

Set secrets in Cloudflare Dashboard:
- `ADMIN_TOKEN` (required for API auth)
- `ALLOWED_ORIGINS`
- D1 database binding

## Docker Deployment

```bash
docker-compose up -d
```

## Android APK

GitHub Actions workflow `.github/workflows/android-apk.yml` builds APK on push to main.

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | JWT signing secret (32+ chars) |
| `ADMIN_USERNAME` | No | Username for admin panel access |
| `ALLOWED_ORIGINS` | Yes | CORS allowed origins |
| `TURSO_DATABASE_URL` | No | Turso database URL |
| `TURSO_AUTH_TOKEN` | No | Turso auth token |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | No | Google OAuth refresh token |
| `GOOGLE_DRIVE_FOLDER_ID` | No | Google Drive folder ID |
| `APP_CONFIG_SECRET` | No | Config encryption key |
| `REGISTRATION_TOKEN` | No | Token for user registration |
| `ADMIN_TOKEN` | Yes (Worker) | Worker API bearer token |
