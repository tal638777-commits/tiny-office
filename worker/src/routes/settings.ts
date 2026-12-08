import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types/env'

export const settingsRouter = new Hono<{ Bindings: Env }>()
const SettingsSchema = z.object({
  key: z.string().min(1).max(128),
  value: z.string().max(10000),
}).strict()

settingsRouter.get('/', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT key, value FROM settings ORDER BY key').all()
  return c.json({ settings: (results || []).reduce((acc, row) => { acc[row.key] = row.value; return acc }, {} as Record<string, string>) })
})

settingsRouter.get('/:key', async (c) => {
  const row = await c.env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(c.req.param('key')).first<{ value: string }>()
  if (!row) return c.json({ error: 'Setting not found' }, 404)
  return c.json({ key: c.req.param('key'), value: row.value })
})

settingsRouter.put('/:key', async (c) => {
  const parsed = SettingsSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid setting data', details: parsed.error.flatten() }, 400)
  const key = c.req.param('key')
  if (key !== parsed.data.key) return c.json({ error: 'Key mismatch' }, 400)
  await c.env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind(key, parsed.data.value).run()
  return c.json({ key, value: parsed.data.value })
})

settingsRouter.delete('/:key', async (c) => {
  const key = c.req.param('key')
  const result = await c.env.DB.prepare('DELETE FROM settings WHERE key = ?').bind(key).run()
  if (!result.meta.changes) return c.json({ error: 'Setting not found' }, 404)
  return c.json({ success: true })
})
