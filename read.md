# Tiny Office - Quick Reference

## Commands

```bash
# Development
npm start              # Electron app with bundled backend
npm run start:server   # Headless backend only
cd worker && npm run dev  # Cloudflare Worker dev

# Build
npm run build          # Current OS
npm run build:win      # Windows
npm run build:linux    # Linux AppImage

# Test
npm test               # Root tests
cd worker && npm test  # Worker tests
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | JWT signing secret (32+ chars) |
| `ADMIN_USERNAME` | No | Admin username for Settings panel |
| `ALLOWED_ORIGINS` | Yes | CORS allowed origins |
| `TURSO_DATABASE_URL` | No | Turso database URL |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | No | Google OAuth refresh token |
| `GOOGLE_DRIVE_FOLDER_ID` | No | Google Drive folder ID |
| `APP_CONFIG_SECRET` | No | Config encryption key |
| `ADMIN_TOKEN` | Yes (Worker) | Worker API bearer token |

## Project Structure

```
main.js              # Electron entry
backend/server.js    # Express + Socket.IO
backend/socket.js    # Real-time signaling
backend/database.js  # SQLite/Turso
frontend/js/app.js   # Vanilla frontend
Team Hearth/         # React frontend
worker/              # Cloudflare Worker
```

## Deployment

- Render: `render.yaml` blueprint
- Worker: `wrangler.toml` + `npm run deploy`
- Docker: `docker-compose.yml`
