import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types/env'

export const tasksRouter = new Hono<{ Bindings: Env }>()
const TaskCreateSchema = z.object({
  agent_id: z.string().min(1).max(64),
  kind: z.enum(['routine', 'fix', 'review', 'chore', 'collaboration', 'subtask', 'chat']),
  title: z.string().min(1).max(240),
  text: z.string().min(1).max(100000),
  project_slug: z.string().max(128).optional(),
  meta: z.record(z.unknown()).default({}),
}).strict()

const LIMIT = 200

tasksRouter.get('/', async (c) => {
  const rawLimit = Number(c.req.query('limit') || 100)
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > LIMIT) return c.json({ error: `limit must be between 1 and ${LIMIT}` }, 400)
  const status = c.req.query('status')
  const query = status ? c.env.DB.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY created_at DESC LIMIT ?').bind(status, rawLimit)
    : c.env.DB.prepare('SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?').bind(rawLimit)
  const { results } = await query.all()
  return c.json({ tasks: results || [] })
})

tasksRouter.get('/:taskId', async (c) => {
  const id = Number(c.req.param('taskId'))
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid task id' }, 400)
  const task = await c.env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first()
  return task ? c.json(task) : c.json({ error: 'Task not found' }, 404)
})

tasksRouter.post('/', async (c) => {
  const parsed = TaskCreateSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid task data', details: parsed.error.flatten() }, 400)
  const agent = await c.env.DB.prepare('SELECT id FROM agents WHERE id = ?').bind(parsed.data.agent_id).first()
  if (!agent) return c.json({ error: 'Agent not found' }, 404)
  if (parsed.data.project_slug) {
    const project = await c.env.DB.prepare('SELECT slug FROM projects WHERE slug = ?').bind(parsed.data.project_slug).first()
    if (!project) return c.json({ error: 'Project not found' }, 404)
  }
  const now = new Date().toISOString()
  const result = await c.env.DB.prepare(`INSERT INTO tasks (agent_id, kind, title, text, project_slug, status, meta_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`).bind(parsed.data.agent_id, parsed.data.kind, parsed.data.title, parsed.data.text, parsed.data.project_slug || null, JSON.stringify(parsed.data.meta), now, now).run()
  const id = Number(result.meta.last_row_id)
  return c.json({ id, ...parsed.data, status: 'pending', created_at: now, updated_at: now }, 201)
})

tasksRouter.post('/:taskId/approve', async (c) => transition(c, 'approved'))
tasksRouter.post('/:taskId/reject', async (c) => {
  const body = await c.req.json().catch(() => ({})) as { feedback?: unknown }
  const feedback = typeof body.feedback === 'string' ? body.feedback.slice(0, 10000) : ''
  return transition(c, 'rejected', feedback)
})

tasksRouter.get('/:taskId/subtasks', async (c) => {
  const parentId = Number(c.req.param('taskId'))
  if (!Number.isSafeInteger(parentId) || parentId <= 0) return c.json({ error: 'Invalid task id' }, 400)
  const { results } = await c.env.DB.prepare('SELECT * FROM tasks WHERE parent_task_id = ? ORDER BY created_at').bind(parentId).all()
  return c.json({ subtasks: results || [] })
})

async function transition(c: any, nextStatus: 'approved' | 'rejected', feedback = '') {
  const id = Number(c.req.param('taskId'))
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid task id' }, 400)
  const task = await c.env.DB.prepare('SELECT status FROM tasks WHERE id = ?').bind(id).first<{ status: string }>()
  if (!task) return c.json({ error: 'Task not found' }, 404)
  if (!['delivered', 'under_review'].includes(task.status)) return c.json({ error: 'Task is not awaiting review' }, 409)
  const now = new Date().toISOString()
  const result = await c.env.DB.prepare(`UPDATE tasks SET status = ?, review_feedback = ?, reviewed_at = ?, updated_at = ? WHERE id = ? AND status IN ('delivered', 'under_review')`).bind(nextStatus, feedback, now, now, id).run()
  if (Number(result.meta.changes || 0) !== 1) { return c.json({ error: 'Task was already reviewed or is no longer awaiting review' }, 409) }
  return c.json({ id, status: nextStatus, review_feedback: feedback, reviewed_at: now })
}
