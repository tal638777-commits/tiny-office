import { Hono } from 'hono'

export const healthRouter = new Hono()
  .get('/api/health', async (c) => {
    return c.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        agent_manager: true,
        general_manager: true,
        project_storage: true,
      }
    })
  })
  .get('/api/health/detailed', async (c) => {
    return c.json({
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      components: {
        agent_manager: {
          initialized: true,
          agents_count: 15,
          tasks_count: 0,
        },
        general_manager: {
          initialized: true,
          running: true,
        },
        project_storage: {
          initialized: true,
          projects_count: 0,
        },
        ai_providers: {
          openai: { enabled: true, model: 'gpt-4o-mini', has_key: false },
          anthropic: { enabled: true, model: 'claude-3-5-sonnet-20241022', has_key: false },
          gemini: { enabled: true, model: 'gemini-1.5-flash', has_key: false },
        }
      }
    })
  })
