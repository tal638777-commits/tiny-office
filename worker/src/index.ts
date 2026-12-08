/** Tiny Office Cloudflare Worker API. */
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'
import { agentsRouter } from './routes/agents'
import { tasksRouter } from './routes/tasks'
import { projectsRouter } from './routes/projects'
import { settingsRouter } from './routes/settings'
import { healthRouter } from './routes/health'
import type { Env } from './types/env'

const app = new Hono<{ Bindings: Env }>()

app.use('*', logger())
app.use('*', cors({
  origin: (origin, c) => {
    if (!origin) return '*'
    const configured = (c.env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
    if (configured.includes(origin)) return origin
    try {
      const url = new URL(origin)
      return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
        ? origin
        : url.protocol === 'https:' && (url.hostname === 'tiny-office-11q.pages.dev' || url.hostname.endsWith('.tiny-office-11q.pages.dev'))
          ? origin
          : ''
    } catch {
      return ''
    }
  },
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use('*', prettyJSON())

// Constant-time token comparison to prevent timing attacks
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let result = 0
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return result === 0
}

app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/health') return next()
  const expected = c.env.ADMIN_TOKEN || ''
  const authorization = c.req.header('Authorization') || ''
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!expected) return c.json({ error: 'Worker ADMIN_TOKEN secret is not configured' }, 503)
  if (!constantTimeCompare(supplied, expected)) return c.json({ error: 'Authentication required' }, 401)
  return next()
})

app.get('/healthz', (c) => c.json({ status: 'healthy', timestamp: new Date().toISOString() }))
const api = app.basePath('/api')
api.route('/agents', agentsRouter)
api.route('/tasks', tasksRouter)
api.route('/projects', projectsRouter)
api.route('/settings', settingsRouter)
api.route('/health', healthRouter)
api.get('/state', async (c) => {
  // Require authentication for /api/state to prevent data leakage
  const expected = c.env.ADMIN_TOKEN || ''
  const authorization = c.req.header('Authorization') || ''
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!expected || !constantTimeCompare(supplied, expected)) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  const db = c.env.DB
  try {
    const [agents, tasks, projects] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS count FROM agents').first<{ count: number }>(),
      db.prepare('SELECT COUNT(*) AS count FROM tasks').first<{ count: number }>(),
      db.prepare('SELECT COUNT(*) AS count FROM projects').first<{ count: number }>(),
    ])
    return c.json({ status: 'ok', timestamp: new Date().toISOString(), version: '2.1.0', counts: { agents: agents?.count ?? 0, tasks: tasks?.count ?? 0, projects: projects?.count ?? 0 } })
  } catch {
    return c.json({ error: 'Database unavailable' }, 503)
  }
})

app.notFound((c) => c.json({ error: 'Not found' }, 404))
app.onError((error, c) => {
  console.error('Worker request failed:', error)
  return c.json({ error: 'Internal server error' }, 500)
})

export default {
  fetch: app.fetch,
  scheduled: async (_controller: ScheduledController, env: Env, _ctx: ExecutionContext) => {
    await env.DB.prepare(`DELETE FROM tasks WHERE status IN ('approved','rejected') AND updated_at < datetime('now', '-180 days') AND id NOT IN (SELECT DISTINCT parent_task_id FROM tasks WHERE parent_task_id IS NOT NULL)`).run()
  },
}

export type { Env } from './types/env'
export * from './types/models'
