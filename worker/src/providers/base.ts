/**
 * Base AI Provider Interface
 */

export interface AIResponse {
  content: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
  }
  model: string
  provider: string
  cost_estimate: number
}

export interface AIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AIProvider {
  provider_name: string
  chat(system: string, messages: Array<{ role: 'system' | 'user' | 'assistant', content: string }>, options?: {
    max_tokens?: number
    temperature?: number
    json_mode?: boolean
  }): Promise<{
    content: string
    usage?: { prompt_tokens: number; completion_tokens: number }
    model: string
    provider: string
    cost_estimate: number
  }>
  list_models(): Promise<string[]>
  test_connection(): Promise<boolean>
  estimate_cost(prompt_tokens: number, completion_tokens: number): number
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
