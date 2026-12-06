export class AnthropicProvider {
  provider_name = 'anthropic'
  PRICING = {
    'claude-3-5-sonnet-20241022': { prompt: 0.003, completion: 0.015 },
    'claude-3-5-haiku-20241022': { prompt: 0.0008, completion: 0.004 },
    'claude-3-opus-20240229': { prompt: 0.015, completion: 0.075 },
    'claude-3-sonnet-20240229': { prompt: 0.003, completion: 0.015 },
    'claude-3-haiku-20240307': { prompt: 0.00025, completion: 0.00125 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://api.anthropic.com'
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

    const response = await fetch(`${this.base_url}/v1/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': this.api_key,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: options.max_tokens || 2500,
        temperature: options.temperature ?? 0.7,
        system: system,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
      })
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Anthropic API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const content = data.content?.[0]?.text || ''
    const usage = data.usage

    const prompt_tokens = usage?.input_tokens || 0
    const completion_tokens = usage?.output_tokens || 0

    return {
      content,
      usage: { prompt_tokens, completion_tokens },
      model: this.model,
      provider: 'anthropic',
      cost_estimate: this.estimate_cost(prompt_tokens, completion_tokens),
    }
  }

  async list_models(): Promise<string[]> {
    return Object.keys(this.PRICING)
  }

  async test_connection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.base_url}/v1/models`, {
        headers: { 'x-api-key': this.api_key, 'anthropic-version': '2023-06-01' }
      })
      return response.ok
    } catch {
      return false
    }
  }

  estimate_cost(prompt_tokens: number, completion_tokens: number): number {
    const pricing = this.PRICING[this.model] || { prompt: 0.003, completion: 0.015 }
    return (prompt_tokens / 1000 * pricing.prompt) + (completion_tokens / 1000 * pricing.completion)
  }

  PRICING = {
    'claude-3-5-sonnet-20241022': { prompt: 0.003, completion: 0.015 },
    'claude-3-5-haiku-20241022': { prompt: 0.0008, completion: 0.004 },
    'claude-3-opus-20240229': { prompt: 0.015, completion: 0.075 },
    'claude-3-sonnet-20240229': { prompt: 0.003, completion: 0.015 },
    'claude-3-haiku-20240307': { prompt: 0.00025, completion: 0.00125 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'https://api.anthropic.com'
    this.model = config.model
  }
}
