import { AIProvider, AIResponse } from './base'

export class OpenAIProvider {
  provider_name = 'openai'
  
  PRICING: Record<string, { prompt: number; completion: number }> = {
    'gpt-4o': { prompt: 0.005, completion: 0.015 },
    'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
    'gpt-4-turbo': { prompt: 0.01, completion: 0.03 },
    'gpt-3.5-turbo': { prompt: 0.0005, completion: 0.0015 },
    'o1-preview': { prompt: 0.015, completion: 0.06 },
    'o1-mini': { prompt: 0.003, completion: 0.012 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://api.openai.com/v1'
    this.model = config.model
  }

  async chat(system: string, messages: Array<{ role: 'system' | 'user' | 'assistant', content: string }>, options: {
    max_tokens?: number
    temperature?: number
    json_mode?: boolean
  } = {}): Promise<{ content: string; usage?: { prompt_tokens: number; completion_tokens: number }; model: string; provider: string; cost_estimate: number }> {
    const messages = [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...messages.map(m => ({ role: m.role, content: m.content }))
    ]

    const response = await fetch(`${this.base_url}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        max_tokens: options.max_tokens || 2500,
        temperature: options.temperature ?? 0.7,
        response_format: options.json_mode ? { type: 'json_object' } : undefined,
      })
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenAI API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content || ''
    const usage = data.usage

    const prompt_tokens = usage?.prompt_tokens || 0
    const completion_tokens = usage?.completion_tokens || 0

    return {
      content,
      usage: { prompt_tokens, completion_tokens },
      model: this.model,
      provider: 'openai',
      cost_estimate: this.estimate_cost(prompt_tokens, completion_tokens),
    }
  }

  async list_models(): Promise<string[]> {
    try {
      const response = await fetch(`${this.base_url}/models`, {
        headers: { 'Authorization': `Bearer ${this.api_key}` }
      })
      const data = await response.json()
      return data.data?.map((m: any) => m.id) || Object.keys(this.PRICING)
    } catch {
      return Object.keys(this.PRICING)
    }
  }

  async test_connection(): Promise<boolean> {
    try {
      await fetch(`${this.base_url}/models`, {
        headers: { 'Authorization': `Bearer ${this.api_key}` }
      })
      return true
    } catch {
      return false
    }
  }

  estimate_cost(prompt_tokens: number, completion_tokens: number): number {
    const pricing = this.PRICING[this.model] || { prompt: 0.001, completion: 0.002 }
    return (prompt_tokens / 1000 * pricing.prompt) + (completion_tokens / 1000 * pricing.completion)
  }

  // Pricing per 1K tokens (USD)
  PRICING: Record<string, { prompt: number; completion: number }> = {
    'gpt-4o': { prompt: 0.005, completion: 0.015 },
    'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
    'gpt-4-turbo': { prompt: 0.01, completion: 0.03 },
    'gpt-3.5-turbo': { prompt: 0.0005, completion: 0.0015 },
    'o1-preview': { prompt: 0.015, completion: 0.06 },
    'o1-mini': { prompt: 0.003, completion: 0.012 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://api.openai.com/v1'
    this.model = config.model
  }
}
