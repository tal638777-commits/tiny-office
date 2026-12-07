# Tiny Office API - Cloudflare Workers

This is the Cloudflare Workers (Python Workers) version of the Tiny Office API, built with Hono + TypeScript.

## Project Structure

```
worker/
├── src/
│   ├── index.ts          # Main entry point (Hono app)
│   ├── types/
│   │   ├── env.ts        # Environment types
│   │   └── models.ts     # Data models
│   ├── routes/
│   │   ├── agents.ts     # Agent management endpoints
│   │   ├── tasks.ts      # Task management
│   │   ├── projects.ts   # Project management
│   │   ├── settings.ts   # Settings & AI providers
│   │   └── health.ts     # Health checks
│   ├── types/
│   │   ├── env.ts        # Environment bindings
│   │   ├── models.ts     # Data models
│   │   └── api.ts        # API types
├── src/index.ts           # Main entry point
├── wrangler.toml          # Cloudflare Workers config
├── package.json
├── tsconfig.json
└── wrangler.toml
```

## Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Type checking
npm run build

# Run tests
npm test
```

## Deployment

### 1. Create Cloudflare resources

```bash
# Create D1 database
wrangler d1 create tiny-office-db

# Create KV namespace
wrangler kv namespace create "R2"

# Create queues
wrangler queues create tiny-office-tasks
wrangler queues create tiny-office-emails
```

### 2. Set secrets

```bash
# Set API keys as secrets (never in wrangler.toml!)
wrangler secret put OPENAI_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put GEMINI_API_KEY
wrangler secret put DEEPSEEK_API_KEY
wrangler secret put QWEN_API_KEY
wrangler secret put NVIDIA_API_KEY
wrangler secret put SOVEREIGN_API_KEY
wrangler secret put OLLAMA_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put GEMINI_API_KEY
wrangler secret put DEEPSEEK_API_KEY
wrangler secret put QWEN_API_KEY
wrangler secret put NVIDIA_API_KEY
wrangler secret put SOVEREIGN_API_KEY
wrangler secret put OLLAMA_API_KEY
```

### 4. Deploy

```bash
# Development
npm run dev

# Deploy to production
wrangler deploy --env production
```

## Project Structure

```
worker/
├── src/
│   ├── index.ts              # Main entry point
│   ├── types/
│   │   ├── env.ts           # Environment bindings
│   │   ├── models.ts        # Data models (Agent, Task, Project, etc.)
│   │   └── api.ts           # API types
│   ├── routes/
│   │   ├── agents.ts        # Agent management
│   │   ├── tasks.ts         # Task management
│   │   ├── projects.ts      # Project management
│   │   ├── settings.ts      # Settings & AI providers
│   │   └── health.ts        # Health checks
│   └── index.ts             # Main entry point
├── wrangler.toml
├── package.json
├── tsconfig.json
└── package-lock.json
```

## API Endpoints

### Agents
- `GET /api/agents` - List all agents
- `GET /api/agents/:id` - Get agent details
- `POST /api/agents` - Create custom agent
- `PATCH /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete custom agent
- `GET /api/agents/:id/stats` - Get agent statistics
- `GET /api/agents/:id/chat` - Get chat history
- `POST /api/agents/:id/pause` - Pause agent
- `POST /api/agents/:id/resume` - Resume agent

### Tasks
- `GET /api/tasks` - List tasks
- `GET /api/tasks/:id` - Get task details
- `POST /api/tasks` - Create task
- `POST /api/tasks/:id/approve` - Approve task
- `POST /api/tasks/:id/reject` - Reject task
- `GET /api/tasks/:id/subtasks` - Get subtasks

### Projects
- `GET /api/projects` - List projects
- `GET /api/projects/:slug` - Get project
- `POST /api/projects` - Create project
- `PATCH /api/projects/:slug` - Update project
- `GET /api/projects/:slug/files` - List project files
- `GET /api/projects/:slug/file?path=` - Get file content

### Settings
- `GET /api/settings` - Get settings (secrets masked)
- `POST /api/settings` - Save settings
- `GET /api/models?provider=openai` - List models for provider
- `POST /api/test/:provider` - Test provider connection
- `POST /api/pull` - Pull Ollama model

### Health
- `GET /api/health` - Basic health check
- `GET /api/health/detailed` - Detailed health info

### State
- `GET /api/state` - Current office state

### Legacy endpoints (for backward compatibility)
- `GET /api/state` - Current office state
- `POST /api/secretary` - Secretary endpoint
- `POST /api/pm` - Project manager
- `POST /api/officeboy` - Office boy

## Environment Variables (set via `wrangler secret put`)

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | OpenAI API key |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `DEEPSEEK_API_KEY` | DeepSeek API key |
| `QWEN_API_KEY` | Qwen API key |
| `NVIDIA_API_KEY` | NVIDIA NIM API key |
| `SOVEREIGN_API_KEY` | Sovereign API key |
| `OLLAMA_URL` | Ollama server URL |
| `OLLAMA_API_KEY` | Ollama API key (if needed) |
| `OLLAMA_MODEL` | Default Ollama model |
| `LLM_PROVIDER` | Default provider (default: openai) |
| `SECRET_KEY` | JWT secret for auth |
| `ADMIN_PASSWORD_HASH` | Admin password hash |

## Frontend Configuration

The frontend (Three.js) is deployed separately on Cloudflare Pages:

```bash
# Deploy frontend
wrangler pages deploy ./static --project-name=tiny-office --branch=main
```

Update frontend API base URL:
```javascript
// In frontend code
const API_BASE = 'https://tiny-office-api.your-subdomain.workers.dev/api'
// or for custom domain
const API_BASE = 'https://api.yourdomain.com/api'
```

## Database Schema (D1)

```sql
-- Agents
CREATE TABLE agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  team TEXT NOT NULL,
  personality TEXT,
  avatar_config TEXT, -- JSON
  ai_provider TEXT,
  ai_model TEXT,
  can_write_files INTEGER DEFAULT 0,
  is_custom INTEGER DEFAULT 0,
  skills TEXT, -- JSON array
  mcp_tools TEXT, -- JSON array
  memory TEXT, -- JSON object
  status TEXT DEFAULT 'idle',
  current_task_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Tasks
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  project_slug TEXT,
  status TEXT DEFAULT 'pending',
  assigned_at TEXT,
  started_at TEXT,
  delivered_at TEXT,
  reviewed_at TEXT,
  output TEXT,
  review_score INTEGER,
  review_feedback TEXT,
  revision_of INTEGER,
  parent_task_id INTEGER,
  subtask_ids TEXT, -- JSON array
  meta TEXT, -- JSON
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  api_calls INTEGER DEFAULT 0,
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  estimated_cost REAL DEFAULT 0.0,
  FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Projects
CREATE TABLE projects (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  url TEXT DEFAULT '',
  files TEXT, -- JSON
  docs TEXT, -- JSON
  task_log TEXT, -- JSON
  meta TEXT, -- JSON
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

## Environment Variables (wrangler.toml)

```toml
[vars]
ENVIRONMENT = "production"
PYTHON_VERSION = "3.11"
LLM_PROVIDER = "openai"
PARALLEL = "3"
BRAND_PROFILE = "We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language."
AUTO_SEND = "false"
PM_REVIEW = "true"
COFFEE_SECONDS = "12"
PROJECTS_DIR = "./projects"
EMAIL_POLL_SECONDS = "60"
```

## Secrets (set via `wrangler secret put`)

```bash
wrangler secret put OPENAI_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put GEMINI_API_KEY
wrangler secret put DEEPSEEK_API_KEY
wrangler secret put QWEN_API_KEY
wrangler secret put NVIDIA_API_KEY
wrangler secret put SOVEREIGN_API_KEY
wrangler secret put OLLAMA_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put GEMINI_API_KEY
wrangler secret put DEEPSEEK_API_KEY
wrangler secret put QWEN_API_KEY
wrangler secret put NVIDIA_API_KEY
wrangler secret put SOVEREIGN_API_KEY
wrangler secret put OLLAMA_API_KEY
```

## Development

```bash
# Install dependencies
npm install

# Type checking
npm run build

# Local development
npm run dev

# Deploy to production
npm run deploy
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare Workers                         │
├─────────────────────────────────────────────────────────────┤
│  Worker (Python Workers) - API                              │
│  ├── Hono + TypeScript                                       │
│  ├── D1 Database (agents, tasks, projects)                   │
│  │── KV (R2) - Cache, sessions, cache                       │
│  │── Queues - Task queue, Email queue                       │
│  │── D1 Database - Persistent storage                       │
│  │── Cron Triggers - Scheduled tasks                        │
│  └── Python Workers (FastAPI via workers.asgi)              │
├─────────────────────────────────────────────────────────────┤
│  Pages (Static) - Frontend                                   │
│  ├── Three.js 3D Office                                     │
│  │── Static assets (HTML, JS, CSS, WASM)                    │
│  │── API calls to Worker API                                │
└─────────────────────────────────────────────────────────────┘
```

## AI Providers Supported

| Provider | Endpoint | Models | Notes |
|----------|----------|--------|-------|
| OpenAI | `https://api.openai.com/v1` | gpt-4o, gpt-4o-mini, etc. | Official SDK |
| Anthropic | `https://api.anthropic.com` | claude-3-5-sonnet, etc. | Official SDK |
| Google Gemini | `https://generativelanguage.googleapis.com` | gemini-1.5-pro, flash | OpenAI-compatible |
| DeepSeek | `https://api.deepseek.com` | deepseek-chat, coder | OpenAI-compatible |
| Qwen | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` | qwen-plus, qwen-max | OpenAI-compatible |
| NVIDIA NIM | `https://integrate.api.nvidia.com/v1` | nemotron-3-ultra, llama-3.1-nemotron | OpenAI-compatible |
| Sovereign | `https://backend.sovereigneg.com/v1` | kilo, kilo-pro, sovereign | Free tier |
| Ollama | Local/remote URL | Any pulled model | Local/remote |

## Adding a New Provider

1. Create provider class in `src/providers/<name>.ts`
2. Implement `AIProvider` interface
3. Register in `src/providers/factory.ts`
4. Add to `PROVIDER_REGISTRY`
5. Add environment variables to `wrangler.toml`
6. Add secrets via `wrangler secret put`

## Testing

```bash
# Health check
curl https://tiny-office-api.your-subdomain.workers.dev/api/health

# List agents
curl https://tiny-office-api.your-subdomain.workers.dev/api/agents

# Create task
curl -X POST https://tiny-office-api.your-subdomain.workers.dev/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"agent_id": "webb", "kind": "routine", "title": "Test task", "text": "Create a test page"}'
```

## Monitoring

- Workers logs: `wrangler tail`
- Metrics: Cloudflare Dashboard > Workers > Metrics
- Logs: `wrangler tail --format=pretty`

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `ModuleNotFoundError: fastapi` | Using Python Workers with FastAPI - ensure `workers` package is in requirements |
| `ModuleNotFoundError: anthropic` | Pyodide doesn't support C extensions - use Workers Python runtime |
| `ModuleNotFoundError: fastapi` | Use Cloudflare Workers Python runtime, not Pages Functions |
| `queues` config error | Use object format in wrangler.toml: `TASK_QUEUE = { binding = "TASK_QUEUE", queue_name = "..." }` |
| `pages_build_output_dir` missing | Add `pages_build_output_dir = "./static"` to `[pages]` section |

## License

MIT
