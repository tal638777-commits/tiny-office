/**
 * Data models for Tiny Office
 */

export enum AgentTeam {
  STAFF = 'staff',
  MARKETING = 'marketing',
  CREATIVE = 'creative',
  DEV = 'dev',
  MANAGEMENT = 'management'
}

export enum AgentRole {
  SECRETARY = 'secretary',
  PROJECT_MANAGER = 'project_manager',
  OFFICE_BOY = 'office_boy',
  GENERAL_MANAGER = 'general_manager',
  MARKETING_STRATEGIST = 'marketing_strategist',
  EMAIL_MANAGER = 'email_manager',
  WHATSAPP_SUPPORT = 'whatsapp_support',
  INSTAGRAM_CREATOR = 'instagram_creator',
  CONTENT_WRITER = 'content_writer',
  SEO_SPECIALIST = 'seo_specialist',
  ADS_ANALYTICS = 'ads_analytics',
  VIDEO_EDITOR = 'video_editor',
  GRAPHIC_DESIGNER = 'graphic_designer',
  MOBILE_DEVELOPER = 'mobile_developer',
  WEB_DEVELOPER = 'web_developer',
  CUSTOM = 'custom',
}

export enum AgentTeamValue {
  STAFF = 'staff',
  MARKETING = 'marketing',
  CREATIVE = 'creative',
  DEV = 'dev',
  MANAGEMENT = 'management',
}

export enum AgentRoleValue {
  SECRETARY = 'secretary',
  PROJECT_MANAGER = 'project_manager',
  OFFICE_BOY = 'office_boy',
  GENERAL_MANAGER = 'general_manager',
  MARKETING_STRATEGIST = 'marketing_strategist',
  EMAIL_MANAGER = 'email_manager',
  WHATSAPP_SUPPORT = 'whatsapp_support',
  INSTAGRAM_CREATOR = 'instagram_creator',
  CONTENT_WRITER = 'content_writer',
  SEO_SPECIALIST = 'seo_specialist',
  ADS_ANALYTICS = 'ads_analytics',
  VIDEO_EDITOR = 'video_editor',
  GRAPHIC_DESIGNER = 'graphic_designer',
  MOBILE_DEVELOPER = 'mobile_developer',
  WEB_DEVELOPER = 'web_developer',
  CUSTOM = 'custom',
}

export interface Agent {
  id: string
  name: string
  role: AgentRole
  team: AgentTeam
  personality: string
  avatar_config?: Record<string, any>
  ai_provider?: string
  ai_model?: string
  can_write_files: boolean
  is_custom: boolean
  skills: string[]
  mcp_tools: string[]
  memory: Record<string, any>
  status: 'idle' | 'working' | 'coffee_break' | 'paused'
  current_task_id?: number
  created_at: string
  updated_at: string
  tasks_completed: number
  tasks_failed: number
  total_api_calls: number
  estimated_cost: number
}

export enum TaskStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  DELIVERED = 'delivered',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  NEEDS_REVISION = 'needs_revision',
  FAILED = 'failed',
}

export enum TaskKind {
  ROUTINE = 'routine',
  FIX = 'fix',
  REVIEW = 'review',
  CHORE = 'chore',
  COLLABORATION = 'collaboration',
  SUBTASK = 'subtask',
}

export interface Task {
  id: number
  agent_id: string
  kind: string
  title: string
  text: string
  project_slug?: string
  status: string
  assigned_at?: string
  started_at?: string
  delivered_at?: string
  reviewed_at?: string
  output?: string
  review_score?: number
  review_feedback?: string
  revision_of?: number
  parent_task_id?: number
  subtask_ids: number[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
  api_calls: number
  prompt_tokens: number
  completion_tokens: number
  estimated_cost: number
}

export interface ProjectFile {
  path: string
  content: string
  size: number
  created_at: string
  updated_at: string
}

export interface Project {
  slug: string
  name: string
  description: string
  url: string
  files: Record<string, ProjectFile>
  docs: Record<string, string>
  task_log: any[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
}

export interface ProjectFile {
  path: string
  content: string
  size: number
  created_at: string
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface Settings {
  ai_providers: Record<string, AIProviderConfig>
  default_provider: string
  brand_profile: string
  auto_send: boolean
  pm_review: boolean
  coffee_seconds: number
  parallel_calls: number
  imap_host: string
  imap_user: string
  imap_pass: string
  smtp_host: string
  smtp_port: number
  smtp_user: string
  smtp_pass: string
  email_poll_seconds: number
  webhook_verify_token: string
  wa_token: string
  wa_phone_id: string
  ig_token: string
  ig_user_id: string
  projects_dir: string
  secret_key: string
  admin_password_hash: string
  session_timeout_hours: number
  rate_limit_requests: number
  rate_limit_window_seconds: number
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface ChatMessage {
  id: number
  agent_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  project_slug?: string
  task_id?: number
  meta: Record<string, any>
  created_at: string
}

export interface Task {
  id: number
  agent_id: string
  kind: string
  title: string
  text: string
  project_slug?: string
  status: string
  assigned_at?: string
  started_at?: string
  delivered_at?: string
  reviewed_at?: string
  output?: string
  review_score?: number
  review_feedback?: string
  revision_of?: number
  parent_task_id?: number
  subtask_ids: number[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
  api_calls: number
  prompt_tokens: number
  completion_tokens: number
  estimated_cost: number
}

export interface ProjectFile {
  path: string
  content: string
  size: number
  created_at: string
  updated_at: string
}

export interface Project {
  slug: string
  name: string
  description: string
  url: string
  files: Record<string, any>
  docs: Record<string, string>
  task_log: any[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
}

export interface ProjectFile {
  path: string
  content: string
  size: number
  created_at: string
  updated_at: string
}

export interface Project {
  slug: string
  name: string
  description: string
  url: string
  files: Record<string, any>
  docs: Record<string, string>
  task_log: any[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface Settings {
  ai_providers: Record<string, any>
  default_provider: string
  brand_profile: string
  auto_send: boolean
  pm_review: boolean
  coffee_seconds: number
  parallel_calls: number
  imap_host: string
  imap_user: string
  imap_pass: string
  smtp_host: string
  smtp_port: number
  smtp_user: string
  smtp_pass: string
  email_poll_seconds: number
  webhook_verify_token: string
  wa_token: string
  wa_phone_id: string
  ig_token: string
  ig_user_id: string
  projects_dir: string
  secret_key: string
  admin_password_hash: string
  session_timeout_hours: number
  rate_limit_requests: number
  rate_limit_window_seconds: number
  updated_at: string
}

export interface ChatMessage {
  id: number
  agent_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  project_slug?: string
  task_id?: number
  meta: Record<string, any>
  created_at: string
}

export interface Task {
  id: number
  agent_id: string
  kind: string
  title: string
  text: string
  project_slug?: string
  status: string
  assigned_at?: string
  started_at?: string
  delivered_at?: string
  reviewed_at?: string
  output?: string
  review_score?: number
  review_feedback?: string
  revision_of?: number
  parent_task_id?: number
  subtask_ids: number[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
  api_calls: number
  prompt_tokens: number
  completion_tokens: number
  estimated_cost: number
}

export interface ProjectFile {
  path: string
  content: string
  size: number
  created_at: string
  updated_at: string
}

export interface Project {
  slug: string
  name: string
  description: string
  url: string
  files: Record<string, any>
  docs: Record<string, string>
  task_log: any[]
  meta: Record<string, any>
  created_at: string
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface Settings {
  ai_providers: Record<string, any>
  default_provider: string
  brand_profile: string
  auto_send: boolean
  pm_review: boolean
  coffee_seconds: number
  parallel_calls: number
  imap_host: string
  imap_user: string
  imap_pass: string
  smtp_host: string
  smtp_port: number
  smtp_user: string
  smtp_pass: string
  email_poll_seconds: number
  webhook_verify_token: string
  wa_token: string
  wa_phone_id: string
  ig_token: string
  ig_user_id: string
  projects_dir: string
  secret_key: string
  admin_password_hash: string
  session_timeout_hours: number
  rate_limit_requests: number
  rate_limit_window_seconds: number
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface Settings {
  ai_providers: Record<string, any>
  default_provider: string
  brand_profile: string
  auto_send: boolean
  pm_review: boolean
  coffee_seconds: number
  parallel_calls: number
  imap_host: string
  imap_user: string
  imap_pass: string
  smtp_host: string
  smtp_port: number
  smtp_user: string
  smtp_pass: string
  email_poll_seconds: number
  webhook_verify_token: string
  wa_token: string
  wa_phone_id: string
  ig_token: string
  ig_user_id: string
  projects_dir: string
  secret_key: string
  admin_password_hash: string
  session_timeout_hours: number
  rate_limit_requests: number
  rate_limit_window_seconds: number
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}

export interface Settings {
  ai_providers: Record<string, any>
  default_provider: string
  brand_profile: string
  auto_send: boolean
  pm_review: boolean
  coffee_seconds: number
  parallel_calls: number
  imap_host: string
  imap_user: string
  imap_pass: string
  smtp_host: string
  smtp_port: number
  smtp_user: string
  smtp_pass: string
  email_poll_seconds: number
  webhook_verify_token: string
  wa_token: string
  wa_phone_id: string
  ig_token: string
  ig_user_id: string
  projects_dir: string
  secret_key: string
  admin_password_hash: string
  session_timeout_hours: number
  rate_limit_requests: number
  rate_limit_window_seconds: number
  updated_at: string
}

export interface AIProviderConfig {
  provider: string
  api_key: string
  base_url: string
  model: string
  available_models: string[]
  is_default: boolean
  enabled: boolean
}
