import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'

const ProjectCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(''),
  url: z.string().url().optional().or(z.literal('')),
})

export const projectsRouter = new Hono()
  .get('/api/projects', async (c) => {
    return c.json({ projects: [] })
  })
  .get('/api/projects/:slug', async (c) => {
    const slug = c.req.param('slug')
    return c.json({ message: `Project ${slug} not implemented yet` })
  })
  .post('/api/projects', async (c) => {
    const body = await c.req.json()
    const result = { name: 'test', slug: 'test', description: '', url: '' }
    return c.json({ project: result }, 201)
  })
  .patch('/api/projects/:slug', async (c) => {
    const slug = c.req.param('slug')
    return c.json({ message: `Project ${slug} updated` })
  })
  .get('/api/projects/:slug/files', async (c) => {
    const slug = c.req.param('slug')
    return c.json({ files: [] })
  })
  .get('/api/projects/:slug/file', async (c) => {
    const slug = c.req.param('slug')
    const path = new URL(c.req.url).searchParams.get('path') || ''
    return c.json({ content: '', path })
  })
