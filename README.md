<<<<<<< HEAD
<div align="center">

# 🧱 Tiny Office: Open-Source Virtual AI Agency in 3D

**A multi-agent AI office you can watch work.** A secretary routes your request, a project manager assigns and reviews it, and a team of AI agents (developers, designers, writers, SEO and ads specialists) builds it, walking desk to desk in a cute 3D office.

[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](#quick-start)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![three.js](https://img.shields.io/badge/three.js-3D%20office-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![AI providers](https://img.shields.io/badge/AI-Ollama%20%C2%B7%20ChatGPT%20%C2%B7%20Claude%20%C2%B7%20Gemini%20%C2%B7%20DeepSeek%20%C2%B7%20Qwen-ff7a59)](#which-ai-models-does-tiny-office-support)
[![Self-hosted](https://img.shields.io/badge/self--hosted-no%20database-2d3047)](#quick-start)

**[🌐 Website](https://inats.github.io/tiny-office/) · [🚀 Quick start](#quick-start) · [❓ FAQ](#faq) · [⭐ Star this repo](https://github.com/iNATS/tiny-office/stargazers)**

<img src="docs/media/tiny-office-cover.jpg" alt="Tiny Office: a 3D virtual AI agency with AI agents working at desks" width="820">

https://github.com/user-attachments/assets/REPLACE-WITH-UPLOADED-VIDEO-ID

<sub>45-second tour · file: <a href="docs/media/tiny-office-demo.mp4">docs/media/tiny-office-demo.mp4</a></sub>

</div>

---

## What is Tiny Office?

**Tiny Office is a self-hosted, open-source multi-agent AI system that runs a whole digital agency as a 3D virtual office.** You describe a job in plain language. **Sara**, the AI secretary, decides which AI agent should do it. **Max**, the AI project manager, walks over to brief them, reviews the finished work and asks for fixes. The agents write **real files** (websites, mobile app code, SVG graphics, articles, video scripts) into a project folder on your disk.

It is built with **Python (FastAPI)** and **three.js**, needs no database, and works with **Ollama (local or cloud), OpenAI ChatGPT, Anthropic Claude, Google Gemini, DeepSeek and Alibaba Qwen**. You can give every agent a different AI model.

### Key facts

| | |
|---|---|
| **What it is** | A multi-agent AI orchestration app with a 3D office user interface |
| **Who it's for** | Freelancers, marketing agencies, small businesses, indie developers, AI hobbyists |
| **What it produces** | Landing pages, web apps, Flutter/mobile code, SVG logos and icons, blog posts, SEO audits, ad plans, email and social replies |
| **AI models** | Ollama (local + cloud), ChatGPT, Claude, Gemini, DeepSeek, Qwen, chosen per agent |
| **Stack** | Python 3.9+, FastAPI, httpx, three.js (no build step), JSON files for storage |
| **Channels** | Web dashboard, Email (IMAP/SMTP), WhatsApp Cloud API, Instagram Graph API |
| **Runs on** | Any machine that runs Python: macOS, Linux, Windows. A local model works on CPU via Ollama |

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Meet the team](#meet-the-team)
- [Quick start](#quick-start)
- [Which AI models does Tiny Office support?](#which-ai-models-does-tiny-office-support)
- [Configuration](#configuration)
- [Connect email, WhatsApp and Instagram](#connect-email-whatsapp-and-instagram)
- [Project folders and output files](#project-folders-and-output-files)
- [REST API](#rest-api)
- [Project structure](#project-structure)
- [Use cases](#use-cases)
- [FAQ](#faq)
- [Security and privacy](#security-and-privacy)
- [Contributing](#contributing)
- [نبذة بالعربية](#نبذة-بالعربية)

---

## Features

### 🛎️ AI secretary that routes every task
Talk to **Sara** in plain language ("build a landing page for our Maldives hotel and make it SEO-friendly"). She replies, creates or picks the project, and splits the job across the right specialists automatically, for example *Webb builds the page, Gigi designs the UI, Rex does SEO*.

<img src="docs/media/sara-secretary.jpg" alt="AI secretary Sara routing a landing page request to the web developer, designer and SEO agents" width="820">

### 📊 AI project manager with review loop
**Max** briefs each agent in person, then reviews the delivered work and gives it a score (e.g. *approved 9/10*). If it isn't good enough, he creates one **"Fix:" revision task** with concrete feedback. Ask Max at any time for a **plain-language status summary** of every project.

### 🚶 Agents that walk, talk and take coffee breaks
The office is alive: Max walks to a developer's desk to assign work, the developer carries the result back to Max for review, and finished agents chat in the lounge. Every hand-off is a visible walk with speech bubbles, so you can *see* your AI workflow.

### 📋 Kanban board and project timelines
Click the board on the wall for a full **kanban board** (To do · In progress · Needs approval · Done · Problems) and a **timeline per project** showing who did what and when.

<img src="docs/media/kanban-board.jpg" alt="Kanban board of AI agent tasks with project manager approval scores" width="410"> <img src="docs/media/project-timeline.jpg" alt="Per-project timeline of AI agent tasks" width="410">

### 📅 Wall calendar
A monthly **calendar of tasks and project progress**, for all projects or one project at a time.

<img src="docs/media/wall-calendar.jpg" alt="Wall calendar showing AI tasks and project progress" width="820">

### 🗄️ Archive room with real project folders
Every project is a real folder with an auto-maintained **README.md** (description, URL, task log), a file browser, the folder path and the live URL. **Ollie**, the office boy, cleans up, refreshes READMEs and tidies folders on request.

### 🧠 Bring any AI brain, per agent
Connect **Ollama, ChatGPT, Claude, Gemini, DeepSeek or Qwen** from the settings drawer. Each provider card has an API key field, a **Load models** button that lists the models your account can use, and a **Test** button. Pick a default brain for the office and override it per person, e.g. Claude for the web developer and DeepSeek for the content writer.

<img src="docs/media/ai-providers.jpg" alt="AI provider settings: Ollama, ChatGPT, Claude, Gemini, DeepSeek, Qwen" width="820">

### 🏗️ Build new offices and hire custom AI agents
Add new departments (each new office gets 4 desks) and **hire your own AI agents** with a live 3D avatar builder: base character, colours, hat, held item and size. Write their instructions, choose whether they write real files, and pick their AI model. Sara starts routing work to them immediately.

<img src="docs/media/hire-agent.jpg" alt="Hire a custom AI agent with a live 3D avatar preview" width="820">

### ✉️ Email, WhatsApp and Instagram replies
Incoming emails, WhatsApp messages and Instagram DMs/comments become tasks. Replies wait for your **Approve / Edit / Reject** unless you switch on auto-send.

### 🎭 Editable personalities
Every built-in employee's system prompt can be edited from the dashboard. A shared **brand profile** keeps every reply on-voice.

---

## How it works

```mermaid
flowchart LR
    U([You]) -->|plain-language request| S[Sara · Secretary]
    S -->|JSON routing plan| P[(Project folder)]
    S --> M[Max · Project Manager]
    M -->|walks over + briefs| A1[Webb · Web dev]
    M --> A2[Gigi · Designer]
    M --> A3[Rex · SEO]
    A1 & A2 & A3 -->|real files| P
    A1 & A2 & A3 -->|deliver for review| M
    M -->|approved ✓ or Fix: task| B[Kanban board · Timeline · Calendar]
    O[Ollie · Office boy] -->|clean · README · tidy| P
```

1. **Routing.** Sara turns your message into a structured plan: a reply, a project, and one task per agent.
2. **Assignment.** Each task goes into that agent's queue. Max walks over and briefs them (you see it in 3D).
3. **Work.** The agent calls its AI model. File-writing agents output `### FILE: path` blocks that are saved into the project folder; everything else is saved as a Markdown doc.
4. **Review.** Max scores the result. Below the bar, he adds one revision task with specific fixes.
5. **Tracking.** The board, timeline, calendar and the project README update live.

---

## Meet the team

| Agent | Role | Office | Writes files |
|---|---|---|:-:|
| 🦉 **Sara** | Secretary: talks to you and routes every request | Front office | |
| 🦁 **Max** | Project manager: briefs, reviews, summarises | PM office | |
| 🐹 **Ollie** | Office boy: cleanup, README refresh, tidying | Roams | ✓ |
| 🤖 **Boto** | General manager: your settings console | GM office | |
| 🦊 **Sam** | Marketing strategist | Marketing | |
| 🐰 **Mira** | Email manager | Marketing | |
| 🐸 **Wally** | WhatsApp support | Marketing | |
| 🐼 **Iggy** | Instagram creator | Marketing | |
| ✍️ **Wren** | Content writer (blogs, articles) | Marketing | ✓ |
| 🔎 **Rex** | SEO specialist | Marketing | |
| 📈 **Dex** | Ads and analytics | Marketing | |
| 🎬 **Vito** | Video editor (scripts, shot lists) | Creative | ✓ |
| 🎨 **Gigi** | Graphic designer (SVG, UI) | Creative | ✓ |
| 📱 **Momo** | Mobile app developer (Flutter) | Dev | ✓ |
| 💻 **Webb** | Web developer (HTML/CSS/JS) | Dev | ✓ |
| ➕ **You decide** | Hire custom agents into any office | Any | optional |

---

## Quick start

**Requirements:** Python 3.9 or newer, plus an API key for one AI provider (or a local [Ollama](https://ollama.com) install).

```bash
git clone https://github.com/iNATS/tiny-office.git
cd tiny-office
python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # optional: you can also set keys in the UI
uvicorn app:app --port 8000
```

Open **http://localhost:8000**, then click **Boto (⚙️) → 🧠 AI brains**, paste a key, press **Test**, and say hi to Sara.

**Fully local and free:** install Ollama, run `ollama pull qwen2.5:3b` (or any model), and set `OLLAMA_URL=http://localhost:11434` with no API key.

---

## Which AI models does Tiny Office support?

| Provider | Default model | Where to get a key | Notes |
|---|---|---|---|
| **Ollama** (local or cloud) | `gpt-oss:20b` | [ollama.com/settings/keys](https://ollama.com/settings/keys) (cloud only) | Local needs no key; download models from the UI |
| **OpenAI ChatGPT** | `gpt-5-mini` | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | |
| **Anthropic Claude** | `claude-opus-5-5` | [console.anthropic.com](https://console.anthropic.com/) | Official `anthropic` SDK |
| **Google Gemini** | `gemini-2.5-flash` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | OpenAI-compatible endpoint |
| **DeepSeek** | `deepseek-chat` | [platform.deepseek.com](https://platform.deepseek.com/) | |
| **Alibaba Qwen** | `qwen-plus` | [DashScope / Model Studio](https://www.alibabacloud.com/en/product/modelstudio) | Region endpoint is configurable |

Any model your account can use can be picked with **Load models**. Set one **default brain** and override it per agent in **🏢 Offices & people**.

---

## Configuration

Settings can live in `.env` or be changed in the dashboard (saved to `settings.json`, which overrides `.env`). API keys are never sent back to the browser.

| Variable | Default | What it does |
|---|---|---|
| `LLM_PROVIDER` | `ollama` | Default brain: `ollama`, `openai`, `anthropic`, `gemini`, `deepseek`, `qwen` |
| `OLLAMA_URL` / `OLLAMA_MODEL` / `OLLAMA_API_KEY` | `https://ollama.com` / `gpt-oss:20b` / – | Ollama Cloud or a local server |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | – / `gpt-5-mini` | ChatGPT |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | – / `claude-opus-5-5` | Claude |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | – / `gemini-2.5-flash` | Gemini |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` | – / `deepseek-chat` | DeepSeek |
| `QWEN_API_KEY` / `QWEN_MODEL` / `QWEN_URL` | – / `qwen-plus` / international endpoint | Qwen |
| `PARALLEL` | `3` | AI calls running at the same time |
| `PM_REVIEW` | `true` | Max reviews finished work and can request one revision |
| `PROJECTS_DIR` | `./projects` | Where project folders are written |
| `BRAND_PROFILE` | friendly, short, helpful | Tone shared by every reply |
| `AUTO_SEND` | `false` | `false` = customer replies wait for your approval |
| `COFFEE_SECONDS` | `12` | Length of an agent's coffee break after a task |
| `IMAP_*`, `SMTP_*`, `EMAIL_POLL_SECONDS` | – | Email inbox and sending |
| `WA_TOKEN`, `WA_PHONE_ID`, `IG_TOKEN`, `IG_USER_ID`, `WEBHOOK_VERIFY_TOKEN` | – | WhatsApp and Instagram via Meta |

---

## Connect email, WhatsApp and Instagram

- **Email:** fill `IMAP_*` and `SMTP_*`. For Gmail use `imap.gmail.com` / `smtp.gmail.com` and an [App Password](https://myaccount.google.com/apppasswords). Unread mail is polled and Mira drafts the reply.
- **WhatsApp / Instagram:** in your Meta developer app, set the webhook to `https://<public-host>/webhook` with your `WEBHOOK_VERIFY_TOKEN`. Subscribe WhatsApp `messages` and Instagram `messages` + `comments`.
- **Local testing:** expose the app with `cloudflared tunnel --url http://localhost:8000`.
- Every connection has a **Test** button in **Boto → 🔌 Connections**.

---

## Project folders and output files

```
projects/
└── hotel-landing/
    ├── README.md            # description, URL, auto task log
    ├── project.json
    ├── public/index.html    # written by Webb
    ├── design/icons/logo.svg  # written by Gigi
    └── docs/
        ├── 013-rex-seo-optimization.md
        └── ...
```

Agents only write inside their project folder (paths are validated against traversal). Open any folder from the **Archive** room or reveal it in your file manager.

---

## REST API

The dashboard is a thin client over a JSON API, so you can script the office too.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/secretary` | Send a request to Sara (routes it into tasks) |
| `POST` | `/api/pm` | Ask Max for a status summary |
| `POST` | `/api/officeboy` | Give Ollie a chore (clean, README, tidy) |
| `POST` | `/api/tasks` | Assign a task to a specific agent |
| `POST` | `/api/tasks/{id}/approve` · `/reject` | Approve or reject a reply |
| `GET` | `/api/state` | Agents, tasks and office events |
| `GET` | `/api/board` | Kanban and timeline data |
| `GET` `POST` `PATCH` | `/api/projects[/{slug}]` | List, create and update projects |
| `GET` | `/api/projects/{slug}/file?path=` | Read a project file |
| `GET` `POST` `PATCH` `DELETE` | `/api/team`, `/api/offices`, `/api/agents/{id}` | Offices and custom agents |
| `PUT` | `/api/brains` | Per-agent AI provider |
| `GET` | `/api/models?provider=` | Models available to a provider key |
| `GET` `POST` | `/api/settings` | Read (keys masked) and save settings |
| `GET` | `/api/health` | Provider, model and channel status |
| `GET` `POST` | `/webhook` | Meta (WhatsApp / Instagram) webhook |

Interactive docs: **http://localhost:8000/docs** (FastAPI / OpenAPI).

---

## Project structure

```
app.py              # FastAPI backend: agents, queues, AI providers, review loop, channels
static/index.html   # the whole 3D office UI (three.js, no build step)
requirements.txt
.env.example
docs/media/         # README images and demo video
projects/           # generated work (git-ignored)
data.json           # tasks + chats (git-ignored, created at runtime)
settings.json       # dashboard settings and keys (git-ignored)
team.json           # your custom offices and agents (git-ignored)
```

---

## Use cases

- **Marketing agency in a box:** campaign plans, blog posts, SEO audits, ad ideas and social replies from one request.
- **Landing page and website generator:** Webb codes it, Gigi designs the assets, Rex optimises it for search.
- **Mobile app prototyping:** Momo writes a Flutter app skeleton while Gigi makes the app icon.
- **Customer support inbox:** AI-drafted email, WhatsApp and Instagram replies with human approval.
- **Teaching multi-agent AI:** a visual, hackable example of routing, delegation, review loops and per-agent models.

---

## FAQ

### What is a virtual AI agency?
A virtual AI agency is a set of AI agents with specialised roles (writer, designer, developer, SEO, project manager) that work together on client-style projects. Tiny Office shows that agency as a 3D office where each agent has a desk.

### Is Tiny Office free and open source?
Yes. The code is free to use and modify. You pay only your AI provider for API usage, or nothing if you run a local model with Ollama.

### Can I run it 100% locally and offline?
Yes. Install [Ollama](https://ollama.com), pull a model, and point `OLLAMA_URL` at `http://localhost:11434`. No data leaves your machine.

### Can each agent use a different AI model?
Yes. Set a default provider, then give any agent its own brain, e.g. Claude for coding, Gemini for writing and DeepSeek for SEO.

### Does it produce real files or just chat?
Real files. File-writing agents save code, SVGs and documents into `projects/<project>/`, and every result is also stored as a Markdown doc in the project's `docs/` folder.

### How is Tiny Office different from CrewAI or AutoGen?
CrewAI and AutoGen are developer frameworks for building agent pipelines in code. Tiny Office is a ready-to-run application with a visual office, a secretary that routes requests, a project-manager review loop, a kanban board, a calendar and real project folders, aimed at people who want results without writing orchestration code.

### Can I add my own agents and departments?
Yes. Use **➕ Team** to build a new office and hire agents with a custom avatar, instructions, file-writing permission and AI model. Sara routes to them automatically.

### Which languages does it support?
Agents reply in the language you write in (any language your model supports, including Arabic). The interface is in English.

### Where are my API keys stored?
In `settings.json` on your machine (or `.env`). They are masked in the API and never sent to the browser. Both files are git-ignored.

---

## Security and privacy

- Self-hosted: your prompts go only to the AI provider you choose (or nowhere, with local Ollama).
- `settings.json`, `.env`, `data.json`, `team.json` and `projects/` are in `.gitignore`. **Never commit them.**
- File writes are restricted to the project folder (path-traversal protected).
- Customer-facing replies require approval unless you set `AUTO_SEND=true`.
- Run it on a trusted network. The dashboard has no login, so don't expose port 8000 to the internet without a reverse proxy and authentication.

---

## Contributing

Issues and pull requests are welcome: new agent roles, avatar accessories, AI providers and translations especially. Keep the existing design system (rounded ink-bordered cards and blocky creature avatars) when adding UI.

---

## نبذة بالعربية

**Tiny Office (المكتب الصغير)** هو وكالة ذكاء اصطناعي افتراضية مفتوحة المصدر على شكل مكتب ثلاثي الأبعاد. تكتب طلبك لـ**سارة** (السكرتيرة) فتوزّعه على الموظف المناسب: مطوّر ويب، مطوّر تطبيقات جوال، مصمم جرافيك، كاتب محتوى، أخصائي SEO وإعلانات، ومحرر فيديو. يتولى **ماكس** (مدير المشاريع) شرح المهمة ومراجعة النتيجة وطلب التعديلات، بينما يكتب الموظفون ملفات حقيقية داخل مجلد كل مشروع.

- يعمل مع **Ollama وChatGPT وClaude وGemini وDeepSeek وQwen**، ويمكن تخصيص نموذج مختلف لكل موظف.
- لوحة مهام (Kanban) وجدول زمني وتقويم وأرشيف للمشاريع.
- إنشاء مكاتب جديدة وتوظيف موظفين بشخصيات ثلاثية الأبعاد خاصة بهم.
- ربط البريد الإلكتروني وواتساب وإنستغرام مع موافقة قبل الإرسال.
- التشغيل: `pip install -r requirements.txt` ثم `uvicorn app:app --port 8000` وافتح `http://localhost:8000`.

---

<div align="center">

**Tiny Office**: a virtual AI agency · multi-agent AI · AI secretary · AI project manager · 3D AI office · self-hosted AI agents

If this project is useful, please ⭐ star it so others can find it.

</div>
=======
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
>>>>>>> 9868f3507c94bcbf3e0c029f19a925bc004a46a2
