/**
 * Tiny Office - Cloudflare Workers API
 * Hono + TypeScript + Cloudflare Workers
 */
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'

// Routes
import { agentsRouter } from './routes/agents'
import { tasksRouter } from './routes/tasks'
import { projectsRouter } from './routes/projects'
import { settingsRouter } from './routes/settings'
import { healthRouter } from './routes/health'

type Env = {
  DB: D1Database
  R2: R2Bucket
  TASK_QUEUE: Queue
  EMAIL_QUEUE: Queue
  OPENAI_API_KEY: string
  ANTHROPIC_API_KEY: string
  GEMINI_API_KEY: string
  DEEPSEEK_API_KEY: string
  QWEN_API_KEY: string
  NVIDIA_API_KEY: string
  SOVEREIGN_API_KEY: string
  OLLAMA_URL: string
  OLLAMA_API_KEY: string
  OLLAMA_MODEL: string
  OPENAI_API_KEY: string
  ANTHROPIC_API_KEY: string
  GEMINI_API_KEY: string
  DEEPSEEK_API_KEY: string
  QWEN_API_KEY: string
  NVIDIA_API_KEY: string
  SOVEREIGN_API_KEY: string
  OLLAMA_URL: string
  OLLAMA_API_KEY: string
  OLLAMA_MODEL: string
  LLM_PROVIDER: string
  PARALLEL: string
  BRAND_PROFILE: string
  AUTO_SEND: string
  PM_REVIEW: string
  COFFEE_SECONDS: string
  PROJECTS_DIR: string
  EMAIL_POLL_SECONDS: string
  SECRET_KEY: string
  ADMIN_PASSWORD_HASH: string
}

const app = new Hono<{ Bindings: Env }>()

// Middleware
app.use('*', logger())
app.use('*', cors({
  origin: ['https://tiny-office-11q.pages.dev', 'https://*.tiny-office-11q.pages.dev', 'http://localhost:*'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use('*', prettyJSON())

// Health check
app.get('/api/health', (c) => c.json({ status: 'healthy', timestamp: new Date().toISOString() }))

// API Routes
const api = app.basePath('/api')

api.route('/agents', agentsRouter)
api.route('/tasks', tasksRouter)
api.route('/projects', projectsRouter)
api.route('/settings', settingsRouter)
api.route('/health', healthRouter)

// Legacy routes for backward compatibility
app.get('/api/secretary', (c) => c.json({ status: 'ok', message: 'Use /api/agents/sara for secretary' }))
app.get('/pm', (c) => c.json({ status: 'ok', message: 'Use /api/agents/max for PM' }))
app.get('/officeboy', (c) => c.json({ status: 'ok', message: 'Use /api/agents/ollie for office boy' }))

// State endpoint for UI
app.get('/api/state', (c) => {
  return c.json({
    status: 'ok',
    timestamp: Date.now(),
    version: '2.0.0'
  })
}

export default {
  fetch: app.fetch,
  scheduled: async (controller: ScheduledController, env: Env, ctx: ExecutionContext) => {
    console.log('Scheduled task triggered')
  },
  queue: async (batch: MessageBatch<any>, env: Env, ctx: ExecutionContext) => {
    console.log('Queue batch received')
  }
}

export { Env } from './types/env'
export * from './types/models'
export * from './types/api'
