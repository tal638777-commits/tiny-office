# Tiny Office Worker API

Cloudflare Worker API for Tiny Office agent orchestration.

## Features

- Agent management (16 built-in agents + custom agents)
- Task lifecycle management
- Project management with file storage
- Chat history
- Settings management
- Health checks

## Development

```bash
npm install
npm run dev
```

## Deployment

```bash
npm run deploy
```

## Environment Variables

Set in Cloudflare Dashboard:
- `ADMIN_TOKEN` - Bearer token for API authentication
- `ALLOWED_ORIGINS` - Comma-separated list of allowed CORS origins
- D1 Database binding

## API Endpoints

- `GET /api/agents` - List all agents
- `GET /api/agents/:id` - Get agent by ID
- `POST /api/agents` - Create custom agent
- `PATCH /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete custom agent
- `GET /api/tasks` - List tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task
- `POST /api/tasks/:id/approve` - Approve task
- `POST /api/tasks/:id/reject` - Reject task
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:slug` - Get project
- `PATCH /api/projects/:slug` - Update project
- `GET /api/settings` - Get all settings
- `PUT /api/settings/:key` - Set setting
- `GET /api/health` - Health check
- `GET /api/state` - System state

## Built-in Agents

16 built-in agents across teams:
- **Staff**: Sara (secretary), Max (project_manager), Ollie (office_boy)
- **Management**: Boto (general_manager)
- **Marketing**: Sam (marketing_strategist), Mira (email_manager), Wally (whatsapp_support), Iggy (instagram_creator), Wren (content_writer), Rex (seo_specialist), Dex (ads_analytics)
- **Creative**: Vito (video_editor), Gigi (graphic_designer)
- **Dev**: Momo (mobile_developer), Webb (web_developer)
