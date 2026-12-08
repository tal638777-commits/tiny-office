import { Hono } from 'hono'
import type { Env } from '../types/env'

export const healthRouter = new Hono<{ Bindings: Env }>()

healthRouter.get('/', async (c) => {
  try {
    await c.env.DB.prepare('SELECT 1').first()
    return c.json({ status: 'healthy', database: 'connected', timestamp: new Date().toISOString() })
  } catch {
    return c.json({ status: 'unhealthy', database: 'disconnected', timestamp: new Date().toISOString() }, 503)
  }
})
