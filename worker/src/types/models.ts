export interface Agent {
  id: string
  name: string
  role: string
  team: string
  personality: string
  avatar_config?: Record<string, unknown>
  ai_provider?: string
  ai_model?: string
  can_write_files: boolean
  is_custom: boolean
  skills: string[]
  mcp_tools: string[]
  memory: Record<string, unknown>
  status: 'idle' | 'busy' | 'offline'
  current_task_id?: number
  tasks_completed: number
  tasks_failed: number
  total_api_calls: number
  estimated_cost: number
  created_at: string
  updated_at: string
}

export interface Task {
  id: number
  agent_id: string
  kind: 'routine' | 'fix' | 'review' | 'chore' | 'collaboration' | 'subtask' | 'chat'
  title: string
  text: string
  project_slug?: string
  status: 'pending' | 'assigned' | 'in_progress' | 'delivered' | 'under_review' | 'approved' | 'rejected'
  meta: Record<string, unknown>
  assigned_at?: string
  started_at?: string
  delivered_at?: string
  reviewed_at?: string
  output?: string
  review_score?: number
  review_feedback?: string
  revision_of?: number
  parent_task_id?: number
  subtask_ids?: number[]
  api_calls: number
  prompt_tokens: number
  completion_tokens: number
  estimated_cost: number
  created_at: string
  updated_at: string
}

export interface Project {
  slug: string
  name: string
  description: string
  url: string
  files: Record<string, { content: string; size: number }>
  docs: Record<string, unknown>
  task_log: unknown[]
  meta: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: number
  agent_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  project_slug?: string
  task_id?: number
  meta?: Record<string, unknown>
  created_at: string
}
