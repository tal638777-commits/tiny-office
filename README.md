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
- **Cloudflare Ready** - D1, R2, Queues, Workers deployment
- **Docker Support** - Containerized deployment

## Architecture

```
tiny-office/
├── backend/                 # FastAPI modular backend
│   ├── main.py             # Application entry point
│   ├── models/             # Data models (Agent, Task, Project, Settings, Chat)
│   ├── storage/            # Storage layer (JSON, Projects, Backup)
│   ├── ai_providers/       # AI provider abstractions
│   ├── agents/             # Agent management (Manager, GeneralManager, Collaboration)
│   ├── api_routes/         # REST API routes
│   └── utils/              # Utility functions
├── static/                 # Three.js 3D frontend
├── projects/               # Generated project folders
├── backups/                # Automatic backups
├── data/                   # JSON data files
├── schema.sql              # D1 database schema
├── wrangler.toml           # Cloudflare Workers config
├── Dockerfile              # Container image
├── docker-compose.yml      # Local development
└── requirements.txt        # Python dependencies
```

## Quick Start

### Local Development (Docker)

```bash
# Clone and enter
cd tiny-office

# Start with Docker Compose (includes Ollama)
docker-compose up -d

# Open http://localhost:8000
```

### Local Development (Python)

```bash
# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment config
cp .env.example .env
# Edit .env with your API keys

# Run
python -m backend.main

# Open http://localhost:8000
```

### With Ollama (Local AI)

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull a model
ollama pull llama3.1:8b

# Set in .env
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
LLM_PROVIDER=ollama
```

## Configuration

All settings can be configured via `.env` file or the dashboard (Boto → Settings).

### AI Providers

| Provider | Models | Notes |
|----------|--------|-------|
| Ollama | llama3.1, qwen2.5, etc. | Local/Cloud, free |
| OpenAI | gpt-4o, gpt-4o-mini | Requires API key |
| Anthropic | claude-3.5-sonnet, haiku | Requires API key |
| Google Gemini | gemini-1.5-pro, flash | Requires API key |
| DeepSeek | deepseek-chat | Requires API key |
| Qwen | qwen-plus, turbo | Requires API key |

### Built-in Agents

| Agent | Role | Team | Writes Files |
|-------|------|------|-------------|
| Sara | Secretary | Staff | No |
| Max | Project Manager | Staff | No |
| Ollie | Office Boy | Staff | Yes |
| Boto | General Manager | Management | No |
| Sam | Marketing Strategist | Marketing | No |
| Mira | Email Manager | Marketing | No |
| Wally | WhatsApp Support | Marketing | No |
| Iggy | Instagram Creator | Marketing | No |
| Wren | Content Writer | Marketing | Yes |
| Rex | SEO Specialist | Marketing | No |
| Dex | Ads & Analytics | Marketing | No |
| Vito | Video Editor | Creative | Yes |
| Gigi | Graphic Designer | Creative | Yes |
| Momo | Mobile Developer | Dev | Yes |
| Webb | Web Developer | Dev | Yes |

## API Documentation

Interactive API docs available at: `http://localhost:8000/docs`

### Key Endpoints

- `GET /api/state` - Current office state
- `GET /api/agents` - List all agents
- `POST /api/agents` - Create custom agent
- `GET /api/tasks` - List tasks
- `POST /api/tasks` - Create task
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/settings` - Get settings (secrets masked)
- `POST /api/settings` - Save settings
- `GET /api/health` - Health check

## Cloudflare Deployment

### Prerequisites

1. Cloudflare account with Workers paid plan
2. D1 database created
3. R2 bucket created
4. Queues created

### Setup

```bash
# Create D1 database
wrangler d1 create tiny-office-db

# Run schema
wrangler d1 execute tiny-office-db --file=schema.sql

# Create R2 bucket
wrangler r2 bucket create tiny-office-files

# Create queues
wrangler queues create tiny-office-tasks
wrangler queues create tiny-office-emails

# Set secrets
wrangler secret put OPENAI_API_KEY
wrangler secret put ANTHROPIC_API_KEY
# ... etc

# Deploy
wrangler deploy
```

### Worker Entry Point

Create `src/worker.ts` for Cloudflare Workers Python runtime.

## Development

### Project Structure

```
backend/
├── main.py                 # FastAPI app + lifespan
├── models/                 # Pydantic models
│   ├── agent.py           # Agent, AgentRole, AgentTeam
│   ├── task.py            # Task, TaskStatus, TaskKind
│   ├── project.py         # Project, ProjectFile
│   ├── settings.py        # Settings, AIProviderConfig
│   └── chat.py            # ChatMessage
├── storage/               # Storage layer
│   ├── json_storage.py    # Atomic JSON file storage
│   ├── project_storage.py # Project folder management
│   └── backup_manager.py  # Backup/restore
├── ai_providers/          # AI abstractions
│   ├── base.py           # Base provider class
│   ├── factory.py        # Provider factory
│   ├── ollama.py
│   ├── openai.py
│   ├── anthropic.py
│   ├── gemini.py
│   ├── deepseek.py
│   └── qwen.py
├── agents/                # Agent logic
│   ├── manager.py        # AgentManager
│   ├── general_manager.py # GeneralManager
│   └── collaboration.py  # CollaborationManager
├── api_routes/            # REST API
│   ├── main.py
│   ├── agents.py
│   ├── tasks.py
│   ├── projects.py
│   ├── settings.py
│   └── health.py
└── utils/                 # Utilities
```

### Adding a New Agent

1. Add to `backend/models/agent.py` BUILTIN_AGENTS
2. Define role in AgentRole enum
3. Add to FILE_ROLES if it writes files
4. Create avatar assets in static/

### Adding a New AI Provider

1. Create provider in `backend/ai_providers/`
2. Extend `AIProvider` base class
3. Register in `backend/ai_providers/factory.py`

## Testing

```bash
# Run tests
pytest tests/

# Health check
curl http://localhost:8000/api/health
```

## Backup & Restore

```bash
# Create backup
curl -X POST http://localhost:8000/api/backup/create

# List backups
curl http://localhost:8000/api/backup/list

# Restore backup
curl -X POST http://localhost:8000/api/backup/restore -d '{"filename": "backup_20241201_120000.zip", "confirm": true}'
```

## License

MIT License - see LICENSE file.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## Support

- Issues: GitHub Issues
- Discussions: GitHub Discussions
- Documentation: /docs folder