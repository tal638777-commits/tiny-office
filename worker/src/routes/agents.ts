import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types/env'

export const agentsRouter = new Hono<{ Bindings: Env }>()

const BUILTIN_AGENTS = [
  ['sara', 'Sara', 'secretary', 'staff', 'You are warm, organised and quick. You talk with the boss and hand work to the right teammate.'],
  ['max', 'Max', 'project_manager', 'staff', 'Track every project and task. Report what is done, in progress, waiting, blocked, and next.'],
  ['ollie', 'Ollie', 'office_boy', 'staff', 'Organise files and folders, checklists, cleanup plans and small chores. Be practical and brief.'],
  ['boto', 'Boto', 'general_manager', 'management', 'Manage settings, hire agents, configure providers and oversee office operations.'],
  ['sam', 'Sam', 'marketing_strategist', 'marketing', 'Plan campaigns, content calendars and growth ideas with concrete steps.'],
  ['mira', 'Mira', 'email_manager', 'marketing', 'Write email replies and newsletters. Return only the email body.'],
  ['wally', 'Wally', 'whatsapp_support', 'marketing', 'Answer customers on WhatsApp in at most three short, friendly sentences.'],
  ['iggy', 'Iggy', 'instagram_creator', 'marketing', 'Write concise social replies, captions and relevant hashtags.'],
  ['wren', 'Wren', 'content_writer', 'marketing', 'Write structured articles, website copy, scripts and product descriptions.'],
  ['rex', 'Rex', 'seo_specialist', 'marketing', 'Prepare keyword research, on-page audits and technical SEO checklists.'],
  ['dex', 'Dex', 'ads_analytics', 'marketing', 'Plan and analyse paid campaigns, audiences, budgets and KPIs.'],
  ['vito', 'Vito', 'video_editor', 'creative', 'Prepare scripts, shot lists, storyboards, edit lists and subtitles.'],
  ['gigi', 'Gigi', 'graphic_designer', 'creative', 'Prepare design briefs, layouts, palettes, typography and SVG assets.'],
  ['momo', 'Momo', 'mobile_developer', 'dev', 'Build mobile apps and provide runnable architecture and code files.'],
  ['webb', 'Webb', 'web_developer', 'dev', 'Build web apps and provide runnable project structures and code files.'],
] as const

async function ensureBuiltinAgents(db: D1Database) {
  const now = new Date().toISOString()
  await Promise.all(BUILTIN_AGENTS.map(([id, name, role, team, personality]) => {
    const agent = { id, name, role, team, personality, can_write_files: ['ollie', 'wren', 'vito', 'gigi', 'momo', 'webb'].includes(id), is_custom: false, skills: [], mcp_tools: [], memory: {}, status: 'idle', created_at: now, updated_at: now, tasks_completed: 0, tasks_failed: 0, total_api_calls: 0, estimated_cost: 0 }
    return db.prepare('INSERT OR IGNORE INTO agents (id, data_json, updated_at) VALUES (?, ?, ?)').bind(id, JSON.stringify(agent), now).run()
  }))
}

const AgentSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string().min(1).max(120),
  role: z.string().min(1).max(80),
  team: z.string().min(1).max(80),
  personality: z.string().max(20000).default(''),
  ai_provider: z.string().max(40).optional(),
  ai_model: z.string().max(160).optional(),
  can_write_files: z.boolean().default(false),
  skills: z.array(z.string().max(120)).max(100).default([]),
  mcp_tools: z.array(z.string().max(120)).max(100).default([]),
})
const AgentPatchSchema = AgentSchema.omit({ id: true }).partial().strict()

agentsRouter.get('/', async (c) => {
  await ensureBuiltinAgents(c.env.DB)
  const { results } = await c.env.DB.prepare('SELECT data_json FROM agents ORDER BY name').all<{ data_json: string }>()
  return c.json({ agents: (results || []).flatMap(row => { try { return [JSON.parse(row.data_json)] } catch { return [] } }) })
})

agentsRouter.get('/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT data_json FROM agents WHERE id = ?').bind(c.req.param('id')).first<{ data_json: string }>()
  if (!row) return c.json({ error: 'Agent not found' }, 404)
  try { return c.json(JSON.parse(row.data_json)) } catch { return c.json({ error: 'Stored agent data is invalid' }, 500) }
})

agentsRouter.post('/', async (c) => {
  const parsed = AgentSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid agent data', details: parsed.error.flatten() }, 400)
  const now = new Date().toISOString()
  const agent = { ...parsed.data, is_custom: true, memory: {}, status: 'idle', created_at: now, updated_at: now }
  try {
    await c.env.DB.prepare('INSERT INTO agents (id, data_json, updated_at) VALUES (?, ?, ?)').bind(agent.id, JSON.stringify(agent), now).run()
    return c.json(agent, 201)
  } catch { return c.json({ error: 'Agent already exists or could not be saved' }, 409) }
})

agentsRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT data_json FROM agents WHERE id = ?').bind(id).first<{ data_json: string }>()
  if (!row) return c.json({ error: 'Agent not found' }, 404)
  const patch = AgentPatchSchema.safeParse(await c.req.json().catch(() => null))
  if (!patch.success) return c.json({ error: 'Invalid agent update', details: patch.error.flatten() }, 400)
  try {
    const current = JSON.parse(row.data_json)
    const updated = { ...current, ...patch.data, id, updated_at: new Date().toISOString() }
    await c.env.DB.prepare('UPDATE agents SET data_json = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(updated), updated.updated_at, id).run()
    return c.json(updated)
  } catch { return c.json({ error: 'Stored agent data is invalid' }, 500) }
})

agentsRouter.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const agentRow = await c.env.DB.prepare('SELECT data_json FROM agents WHERE id = ?').bind(id).first<{ data_json: string }>()
  if (!agentRow) return c.json({ error: 'Agent not found' }, 404)
  try { if (!JSON.parse(agentRow.data_json).is_custom) return c.json({ error: 'Built-in agents cannot be deleted' }, 403) } catch { return c.json({ error: 'Stored agent data is invalid' }, 500) }
  const history = await c.env.DB.prepare('SELECT COUNT(*) AS count FROM tasks WHERE agent_id = ?').bind(id).first<{ count: number }>()
  if ((history?.count ?? 0) > 0) return c.json({ error: 'Agent has task history; archive or reassign its tasks before deletion' }, 409)
  const result = await c.env.DB.prepare('DELETE FROM agents WHERE id = ?').bind(id).run()
  if (!result.meta.changes) return c.json({ error: 'Agent not found' }, 404)
  return c.json({ success: true })
})
