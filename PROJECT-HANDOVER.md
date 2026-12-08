# Project Handover - Tiny Office

## Project Overview

Tiny Office is a virtual office platform for small teams, providing:
- Real-time presence and chat
- WebRTC screen sharing with remote control
- Collaborative tools (Tasks, Projects, Calendar, Whiteboard)
- 3D virtual office environment
- File sharing via Google Drive
- Agent orchestration API (Cloudflare Worker)

## Architecture

### Electron Desktop App
- **Main Process**: `main.js` - Window management, IPC, auto-updater, bundled backend
- **Preload**: `preload.js` - Secure context bridge
- **Backend**: `backend/` - Express + Socket.IO server
- **Frontend (Vanilla)**: `frontend/` - Single-page app
- **Frontend (React)**: `Team Hearth/` - Modern React 19 + Vite + Tailwind

### Cloudflare Worker API
- **Runtime**: Cloudflare Workers (Hono framework)
- **Database**: Cloudflare D1 (SQLite)
- **Features**: Agent management, task lifecycle, projects, file storage

## Key Files

| File | Purpose |
|------|---------|
| `main.js` | Electron entry point |
| `backend/server.js` | Express + Socket.IO server |
| `backend/socket.js` | Real-time signaling |
| `backend/database.js` | Database layer (SQLite/Turso) |
| `backend/config-store.js` | Encrypted runtime config |
| `frontend/js/app.js` | Vanilla frontend |
| `Team Hearth/src/main.tsx` | React frontend entry |
| `worker/src/index.ts` | Worker API entry |
| `render.yaml` | Render Blueprint |
| `wrangler.toml` | Worker config |

## Deployment

### Render (Web Service)
- Service: `virtual-office-clean`
- Build: `npm run build:render`
- Start: `npm run start:server`
- Required env: `JWT_SECRET`, `ALLOWED_ORIGINS`

### Cloudflare Worker
- Name: `tiny-office-api`
- Deploy: `cd worker && npm run deploy`
- Required secret: `ADMIN_TOKEN`

## Development

```bash
# Install all dependencies
npm install
cd "Team Hearth" && npm install && cd ..
cd worker && npm install && cd ..

# Run Electron app
npm start

# Run headless backend
npm run start:server

# Run Worker dev
cd worker && npm run dev
```

## Testing

```bash
npm test              # Root tests
cd worker && npm test # Worker tests
```

## Known Technical Debt

1. Vanilla frontend (82k LOC in single file) needs modularization
2. No `.env.example` file
3. Worker lacks RBAC
4. No E2E tests
5. Electron builds not in CI

## Contacts

- Repository: https://github.com/tal638777-commits/tiny-office
- Issues: GitHub Issues
