# Tiny Office v2.0 - Modular AI Virtual Office

A multi-agent AI virtual office with 3D visualization, built with FastAPI and Three.js.

## Features

- **3D Office Visualization** - Low-poly 3D office with rooms, desks, and animated agents
- **Multi-Agent System** - 15+ built-in agents with specialized roles
- **Custom Agents** - Create your own agents with custom avatars, skills, and AI models
- **General Manager AI** - Oversees office operations, monitors health, balances workload
- **Collaboration System** - Inter-agent communication, task delegation, knowledge sharing
- **Multiple AI Providers** - Ollama, OpenAI, Anthropic, Gemini, DeepSeek, Qwen
- **Per-Agent Model Selection** - Different AI model for each agent
- **Persistent Storage** - JSON file storage with backup/restore
- **Project Management** - Kanban boards, timelines, calendars, file storage
- **Real-time Updates** - WebSocket-ready architecture
- **Docker Support** - Containerized deployment

## Quick Start

### Local Development (Python)

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn backend.main:app --port 8000
# Open http://localhost:8000
```

### With Ollama (Local AI)

```bash
ollama pull llama3.1:8b
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
LLM_PROVIDER=ollama
```

## Configuration
All settings via `.env` or the dashboard (Boto → Settings).

## API Documentation
Interactive API docs at: `http://localhost:8000/docs`

### Key Endpoints
- `GET /api/state` - Current office state
- `GET /api/agents` - List all agents
- `GET /api/tasks` - List tasks
- `GET /api/projects` - List projects
- `GET /api/settings` - Get settings (secrets masked)
- `GET /api/health` - Health check