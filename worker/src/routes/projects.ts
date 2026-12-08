import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types/env'

export const projectsRouter = new Hono<{ Bindings: Env }>()
const CreateSchema = z.object({
  name: z.string().min(1).max(180),
  description: z.string().max(10000).default(''),
  url: z.string().max(2048).default(''),
}).strict()
const UpdateSchema = CreateSchema.partial().strict()

function makeSlug(name: string): string {
  const slug = name.normalize('NFKC').toLowerCase().trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 120)
  return slug || `project-${crypto.randomUUID().slice(0, 12)}`
}

projectsRouter.get('/', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT slug, name, description, url, created_at, updated_at FROM projects ORDER BY updated_at DESC').all()
  return c.json({ projects: results || [] })
})
projectsRouter.get('/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT data_json FROM projects WHERE slug = ?').bind(c.req.param('slug')).first<{ data_json: string }>()
  if (!row) return c.json({ error: 'Project not found' }, 404)
  try { return c.json(JSON.parse(row.data_json)) } catch { return c.json({ error: 'Stored project data is invalid' }, 500) }
})
projectsRouter.post('/', async (c) => {
  const parsed = CreateSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid project data', details: parsed.error.flatten() }, 400)
  const slug = makeSlug(parsed.data.name)
  const now = new Date().toISOString()
  const project = { slug, ...parsed.data, files: {}, docs: {}, task_log: [], meta: {}, created_at: now, updated_at: now }
  try {
    await c.env.DB.prepare('INSERT INTO projects (slug, name, description, url, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(slug, project.name, project.description, project.url, JSON.stringify(project), now, now).run()
    return c.json(project, 201)
  } catch { return c.json({ error: 'Project already exists or could not be saved' }, 409) }
})
projectsRouter.patch('/:slug', async (c) => {
  const slug = c.req.param('slug')
  const row = await c.env.DB.prepare('SELECT data_json FROM projects WHERE slug = ?').bind(slug).first<{ data_json: string }>()
  if (!row) return c.json({ error: 'Project not found' }, 404)
  const parsed = UpdateSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid project update', details: parsed.error.flatten() }, 400)
  try {
    const current = JSON.parse(row.data_json)
    if (!current || typeof current !== 'object' || Array.isArray(current)) return c.json({ error: 'Stored project data is invalid' }, 500)
    const updated = { ...current, ...parsed.data, updated_at: new Date().toISOString() }
    const result = await c.env.DB.prepare('UPDATE projects SET name = ?, description = ?, url = ?, data_json = ?, updated_at = ? WHERE slug = ?').bind(updated.name, updated.description, updated.url, JSON.stringify(updated), updated.updated_at, slug).run()
    if (!result.meta.changes) return c.json({ error: 'Project was not updated' }, 409)
    return c.json(updated)
  } catch { return c.json({ error: 'Stored project data is invalid' }, 500) }
})
projectsRouter.get('/:slug/files', async (c) => {
  const slug = c.req.param('slug')
  const row = await c.env.DB.prepare('SELECT data_json FROM projects WHERE slug = ?').bind(slug).first<{ data_json: string }>()
  if (!row) return c.json({ error: 'Project not found' }, 404)
  let legacyFiles: Record<string, any> = {}
  try { const project = JSON.parse(row.data_json); if (project && typeof project.files === 'object' && project.files && !Array.isArray(project.files)) legacyFiles = project.files } catch {}
  const { results } = await c.env.DB.prepare('SELECT path, size FROM project_files WHERE project_slug = ? ORDER BY path LIMIT 2000').bind(slug).all<{ path: string; size: number }>()
  const files = new Map<string, { path: string; size: number }>()
  for (const [path, file] of Object.entries(legacyFiles)) { if (file && typeof file === 'object') files.set(path, { path, size: Number((file as any).size) || new TextEncoder().encode(String((file as any).content || '')).length }) }
  for (const file of results || []) files.set(file.path, file)
  return c.json({ files: [...files.values()].slice(0, 2000) })
})
projectsRouter.get('/:slug/file', async (c) => {
  const slug = c.req.param('slug')
  const requested = c.req.query('path') || ''
  if (!requested || requested.length > 1024 || requested.startsWith('/') || requested.includes('\\') || requested.includes('\0') || requested.split('/').some(part => !part || part === '.' || part === '..')) { return c.json({ error: 'Invalid project file path' }, 400) }
  const project = await c.env.DB.prepare('SELECT data_json FROM projects WHERE slug = ?').bind(slug).first<{ data_json: string }>()
  if (!project) return c.json({ error: 'Project not found' }, 404)
  const stored = await c.env.DB.prepare('SELECT content, size, created_at, updated_at FROM project_files WHERE project_slug = ? AND path = ?').bind(slug, requested).first<{ content: string; size: number; created_at: string; updated_at: string }>()
  if (stored) return c.json({ path: requested, content: stored.content, size: stored.size, created_at: stored.created_at, updated_at: stored.updated_at })
  try { const legacy = JSON.parse(project.data_json); const file = legacy.files?.[requested]; return file ? c.json({ path: requested, content: file.content ?? '' }) : c.json({ error: 'File not found' }, 404) } catch { return c.json({ error: 'Stored project metadata is invalid' }, 500) }
})
projectsRouter.put('/:slug/file', async (c) => {
  const slug = c.req.param('slug')
  const body = await c.req.json().catch(() => null) as { path?: unknown; content?: unknown } | null
  if (!body || typeof body.path !== 'string' || typeof body.content !== 'string') return c.json({ error: 'Invalid file payload' }, 400)
  const requested = body.path
  const byteLength = new TextEncoder().encode(body.content).length
  if (byteLength > 1_000_000) return c.json({ error: 'File exceeds the 1 MB per-file limit' }, 413)
  if (!requested || requested.length > 1024 || requested.startsWith('/') || requested.includes('\\') || requested.includes('\0') || requested.split('/').some(part => !part || part === '.' || part === '..')) return c.json({ error: 'Invalid project file path' }, 400)
  const project = await c.env.DB.prepare('SELECT slug FROM projects WHERE slug = ?').bind(slug).first()
  if (!project) return c.json({ error: 'Project not found' }, 404)
  const now = new Date().toISOString()
  await c.env.DB.prepare(`INSERT INTO project_files (project_slug, path, content, size, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(project_slug, path) DO UPDATE SET content = excluded.content, size = excluded.size, updated_at = excluded.updated_at`).bind(slug, requested, body.content, byteLength, now, now).run()
  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE slug = ?').bind(now, slug).run()
  return c.json({ saved: true, path: requested, size: byteLength })
})
