import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'

const TaskCreateSchema = z.object({
  agent_id: z.string(),
  kind: z.string(),
  title: z.string(),
  text: z.string(),
  project_slug: z.string().optional(),
  meta: z.record(z.any()).optional(),
})

const TaskKindEnum = ['routine', 'fix', 'review', 'chore', 'collaboration', 'subtask']

export const tasksRouter = new Hono<{ Bindings: any }>()
  .get('/api/tasks', async (c) => {
    // In a real implementation, this would fetch from D1 database
    return c.json({ tasks: [] })
  })
  .get('/api/tasks/:taskId', async (c) => {
    const taskId = c.req.param('taskId')
    // Fetch from database
    return c.json({ message: `Task ${taskId} not implemented yet` })
  })
  .post('/api/tasks', async (c) => {
    const body = await c.req.json()
    // Validate with zod
    const result = TaskCreateSchema.safeParse(body)
    if (!result.success) {
      return c.json({ error: 'Invalid task data', errors: result.error.errors }, 400)
    }
    // Create task in database
    return c.json({ message: 'Task created', task: { id: Date.now(), ...result.data } }, 201)
  })
  .post('/api/tasks/:taskId/approve', async (c) => {
    const taskId = c.req.param('taskId')
    // Approve task logic
    return c.json({ message: `Task ${taskId} approved` })
  })
  .post('/api/tasks/:taskId/reject', async (c) => {
    const taskId = c.req.param('taskId')
    const body = await c.req.json().catch(() => ({}))
    const feedback = body.feedback || ''
    // Reject task logic
    return c.json({ message: `Task rejected`, feedback })
  })
  .get('/api/tasks/:taskId/subtasks', async (c) => {
    const taskId = c.req.param('taskId')
    return c.json({ subtasks: [] })
  })

const TaskCreateSchema = {
  agent_id: z.string(),
  kind: z.string(),
  title: z.string(),
  text: z.string(),
  project_slug: z.string().optional(),
  meta: z.record(z.any()).optional(),
}

export const tasksRouter = new Hono()
  .get('/api/tasks', async (c) => c.json({ tasks: [] }))
  .get('/api/tasks/:taskId', (c) => c.json({ message: 'Task not implemented yet' }))
  .post('/api/tasks', async (c) => c.json({ message: 'Task created' }, 201))
  .post('/api/tasks/:taskId/approve', (c) => c.json({ message: 'Task approved' }))
  .post('/api/tasks/:taskId/reject', async (c) => c.json({ message: 'Task rejected' }))
  .get('/api/tasks/:taskId/subtasks', (c) => c.json({ subtasks: [] }))
