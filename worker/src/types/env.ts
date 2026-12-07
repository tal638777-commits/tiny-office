/**
 * Cloudflare Workers Environment Types
 */
export interface Env {
  DB: D1Database
  R2: R2Bucket
  TASK_QUEUE: Queue
  EMAIL_QUEUE: Queue
  OPENAI_API_KEY: string
  ANTHROPIC_API_KEY: string
  GEMINI_API_KEY: string
  DEEPSEEK_API_KEY: string
  QWEN_API_KEY: string
  NVIDIA_API_KEY: string
  SOVEREIGN_API_KEY: string
  OLLAMA_URL: string
  OLLAMA_API_KEY: string
  OLLAMA_MODEL: string
  OPENAI_API_KEY: string
  ANTHROPIC_API_KEY: string
  GEMINI_API_KEY: string
  DEEPSEEK_API_KEY: string
  QWEN_API_KEY: string
  NVIDIA_API_KEY: string
  SOVEREIGN_API_KEY: string
  OLLAMA_URL: string
  OLLAMA_API_KEY: string
  OLLAMA_MODEL: string
  LLM_PROVIDER: string
  PARALLEL: string
  BRAND_PROFILE: string
  AUTO_SEND: string
  PM_REVIEW: string
  COFFEE_SECONDS: string
  PROJECTS_DIR: string
  EMAIL_POLL_SECONDS: string
  SECRET_KEY: string
  ADMIN_PASSWORD_HASH: string
}

export interface CloudflareEnv {
  DB: D1Database
  R2: R2Bucket
  TASK_QUEUE: Queue
  EMAIL_QUEUE: Queue
}
