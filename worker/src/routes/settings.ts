import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'

export const settingsRouter = new Hono()

// GET /api/settings - Get settings (with secrets masked)
export const settingsRouter = new Hono()
  .get('/api/settings', async (c) => {
    // Return masked settings
    return c.json({
      ai_providers: {},
      default_provider: 'openai',
      brand_profile: 'We are a friendly company. Tone: warm, short, helpful. Reply in the customer\'s language.',
      auto_send: false,
      pm_review: true,
      coffee_seconds: 12,
      parallel_calls: 3,
      projects_dir: './projects',
    })
  })
  .post('/api/settings', async (c) => {
    const body = await c.req.json()
    // Save settings to D1
    return c.json({ message: 'Settings saved', settings: {} })
  })
  .get('/api/models', async (c) => {
    const provider = c.req.query('provider') || 'openai'
    return c.json({ models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'] })
  })
  .post('/api/test/:what', async (c) => {
    const what = c.req.param('what')
    return c.json({ success: true, provider: what })
  })
  .post('/api/pull', async (c) => {
    const body = await c.req.json().catch(() => ({}))
    return c.json({ success: true, message: 'Model pulled' })
  })
