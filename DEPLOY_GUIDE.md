# TinyOffice Deployment Guide

## ✅ Current Status
- ✅ Frontend deployed on Cloudflare Pages: https://tiny-office-11q.pages.dev/
- ❌ Backend API needs deployment to Railway/Render

## 🚀 Quick Deploy to Railway (Recommended)

### 1. Prerequisites
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login
```

### 2. Prepare the project
```bash
cd /workspace/tiny-office-dev/dev-copy
# Files already prepared:
# - Dockerfile.api
# - requirements.txt
# - railway.json
# - .env.example
```

### 3. Deploy to Railway
```bash
# Login to Railway
railway login

# Create project (first time only)
railway init --name tiny-office-api

# Set environment variables in Railway dashboard or CLI
railway variables set LLM_PROVIDER=openai
railway variables set OPENAI_API_KEY=your_key_here
railway variables set ANTHROPIC_API_KEY=your_key_here
railway variables set GEMINI_API_KEY=your_key_here
# ... add other keys

# Deploy
railway up
```

### 3. Or use Docker directly
```bash
# Build and test locally
docker build -f Dockerfile.api -t tiny-office-api .
docker run -p 8000:8000 --env-file .env tiny-office-api
```

## 🌐 Current Deployed URLs

| Component | Platform | URL |
|-----------|----------|-----|
| **Frontend (Three.js)** | Cloudflare Pages | https://tiny-office-11q.pages.dev/ |
| **API (to be deployed)** | Railway/Render | https://your-api.railway.app |

## 🔧 Required Environment Variables

Set these in Railway Dashboard > Variables:

| Variable | Required | Example |
|----------|----------|---------|
| `LLM_PROVIDER` | Yes | `openai` |
| `OPENAI_API_KEY` | If using OpenAI | `sk-...` |
| `ANTHROPIC_API_KEY` | If using Claude | `sk-ant-...` |
| `GEMINI_API_KEY` | If using Gemini | `AIza...` |
| `DEEPSEEK_API_KEY` | If using DeepSeek | `sk-...` |
| `QWEN_API_KEY` | If using Qwen | `sk-...` |
| `NVIDIA_API_KEY` | If using NVIDIA NIM | `nvapi-...` |
| `SOVEREIGN_API_KEY` | Optional (free) | Get from backend.sovereigneg.com |
| `OLLAMA_URL` | If using Ollama | `http://host.docker.internal:11434` |
| `LLM_PROVIDER` | Yes | `openai` |
| `PARALLEL` | Optional | `3` |
| `BRAND_PROFILE` | Optional | `We are a friendly company...` |
| `AUTO_SEND` | Optional | `false` |
| `PM_REVIEW` | Optional | `true` |
| `COFFEE_SECONDS` | Optional | `12` |
| `SECRET_KEY` | Yes | Generate with: `openssl rand -hex 32` |
| `ADMIN_PASSWORD_HASH` | Yes | Generate with bcrypt |

## 🚀 Quick Deploy Commands

```bash
# 1. Go to project directory
cd /workspace/tiny-office-dev/dev-copy

# 2. Build and test locally
docker build -f Dockerfile.api -t tiny-office-api .
docker run -p 8000:8000 --env-file .env tiny-office-api

# 2. Deploy to Railway
railway login
railway init --name tiny-office-api
railway up

# 3. Set secrets in Railway dashboard or CLI
railway variables set OPENAI_API_KEY=sk-...
railway variables set ANTHROPIC_API_KEY=sk-ant-...
# ... add other keys

# 4. Deploy
railway up --detach
```

## 🔗 Expected URLs After Deployment

| Component | URL |
|-----------|-----|
| Frontend | `https://tiny-office-11q.pages.dev/` |
| API | `https://tiny-office-api.up.railway.app` |
| API Health | `https://tiny-office-api.up.railway.app/api/health` |
| API Docs | `https://tiny-office-api.up.railway.app/docs` |

## 🔗 Frontend Configuration

Update `static/index.html` or frontend config:
```javascript
// Change from localhost to production API
const API_BASE = 'https://tiny-office-api.up.railway.app/api';
// or for custom domain
// const API_BASE = 'https://api.yourdomain.com/api'
```

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| `ModuleNotFoundError: fastapi` | Ensure `requirements.txt` has all deps, rebuild |
| `ModuleNotFoundError: anthropic` | Add `anthropic>=0.125` to requirements.txt |
| `ModuleNotFoundError: fastapi` | Ensure `fastapi==0.115.6` in requirements.txt |
| Database errors | Run migrations: `railway run python -m alembic upgrade head` |
| CORS errors | Check CORS origins in `backend/main.py` |
| Health check fails | Ensure `/api/health` returns 200 |

## 📱 Testing Endpoints

```bash
# Health check
curl https://your-api.railway.app/api/health

# List agents
curl https://your-api.railway.app/api/agents

# Create task
curl -X POST https://your-api.railway.app/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"agent_id": "webb", "kind": "routine", "title": "Test", "text": "Test task"}'

# Health check
curl https://your-api.railway.app/api/health/detailed
```

## 📱 Frontend Integration

Update your frontend (static/index.html or JS) to use the production API:

```javascript
// Before (local)
const API_BASE = 'http://localhost:8000/api';

// After deployment
const API_BASE = 'https://tiny-office-api.up.railway.app/api';
// or your custom domain
// const API_BASE = 'https://api.yourdomain.com/api';
```

## 📞 Support

- Railway Docs: https://docs.railway.app
- Cloudflare Pages: https://developers.cloudflare.com/pages/
- FastAPI Docs: https://fastapi.tiangolo.com/
- Hono (for Workers): https://hono.dev/
EOF
