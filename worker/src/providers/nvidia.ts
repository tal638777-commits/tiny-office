export class NVIDIAProvider {
  provider_name = 'nvidia'
  PRICING = {
    'nemotron-3-ultra': { prompt: 0.0008, completion: 0.0024 },
    'nemotron-3-ultra-chat': { prompt: 0.0008, completion: 0.0024 },
    'llama-3.1-nemotron-70b': { prompt: 0.0004, completion: 0.0012 },
    'llama-3.1-nemotron-70b-instruct': { prompt: 0.0004, completion: 0.0012 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://integrate.api.nvidia.com/v1'
    this.model = config.model
  }

  async chat(system: string, messages: Array<{ role: 'system' | 'user' | 'assistant', content: string }>, options: {
    max_tokens?: number
    temperature?: number
    json_mode?: boolean
  } = {}): Promise<{ content: string; usage?: { prompt_tokens: number; completion_tokens: number }; model: string; provider: string; cost_estimate: number }> {
    const formatted_messages = []
    if (system) {
      formatted_messages.push({ role: 'system', content: system })
    }
    formatted_messages.push(...messages.map(m => ({ role: m.role, content: m.content })))

    const response = await fetch(`${this.base_url}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: formatted_messages,
        max_tokens: options.max_tokens || 2500,
        temperature: options.temperature ?? 0.7,
        response_format: options.json_mode ? { type: 'json_object' } : undefined,
      })
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`NVIDIA API error: ${response.status} ${error}`)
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
      provider: this.provider_name,
      cost_estimate: this.estimate_cost(prompt_tokens, completion_tokens),
    }
  }

  async list_models(): Promise<string[]> {
    return Object.keys(this.PRICING)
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
    const pricing = this.PRICING[this.model] || { prompt: 0.0008, completion: 0.0024 }
    return (prompt_tokens / 1000 * pricing.prompt) + (completion_tokens / 1000 * pricing.completion)
  }

  PRICING = {
    'nemotron-3-ultra': { prompt: 0.0008, completion: 0.0024 },
    'nemotron-3-ultra-chat': { prompt: 0.0008, completion: 0.0024 },
    'llama-3.1-nemotron-70b': { prompt: 0.0004, completion: 0.0012 },
    'llama-3.1-nemotron-70b-instruct': { prompt: 0.0004, completion: 0.0012 },
  }

  provider_name = 'nvidia'
  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://integrate.api.nvidia.com/v1'
    this.model = config.model
  }
}
