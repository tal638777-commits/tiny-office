export class OllamaProvider {
  provider_name = 'ollama'
  PRICING = {
    'llama3.1:8b': { prompt: 0.0, completion: 0.0 },
    'llama3.1:70b': { prompt: 0.0, completion: 0.0 },
    'qwen2.5:7b': { prompt: 0.0, completion: 0.0 },
    'nemotron-3-ultra': { prompt: 0.0, completion: 0.0 },
  }

  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'http://localhost:11434/v1'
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

    const payload: any = {
      model: this.model,
      messages: formatted_messages,
      stream: false,
      options: {
        temperature: options.temperature ?? 0.7,
        num_predict: options.max_tokens || 2500,
      }
    }

    if (options.json_mode) {
      // Ollama doesn't have native JSON mode, but we can use format
      // For now we'll just add a note to the system prompt
    }

    const response = await fetch(`${this.base_url}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Ollama API error: ${response.status} ${error}`)
    }

    const data = await response.json()
    const content = data.message?.content || ''

    // Ollama doesn't return token usage in the same way
    // We'll estimate based on character count
    const prompt_tokens = Math.ceil((system?.length || 0 + messages.reduce((sum, m) => sum + m.content.length, 0)) / 4)
    const completion_tokens = Math.ceil(content.length / 4)

    return {
      content,
      usage: { prompt_tokens, completion_tokens },
      model: this.model,
      provider: this.provider_name,
      cost_estimate: 0, // Free/local
    }
  }

  async list_models(): Promise<string[]> {
    try {
      const response = await fetch(`${this.base_url}/api/tags`)
      const data = await response.json()
      return data.models?.map((m: any) => m.name) || Object.keys(this.PRICING)
    } catch {
      return Object.keys(this.PRICING)
    }
  }

  async test_connection(): Promise<boolean> {
    try {
      await fetch(`${this.base_url}/api/tags`)
      return true
    } catch {
      return false
    }
  }

  async pull_model(model_name: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.base_url}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: model_name })
      })
      return response.ok
    } catch {
      return false
    }
  }

  estimate_cost(prompt_tokens: number, completion_tokens: number): number {
    return 0 // Free/local
  }

  PRICING = {
    'llama3.1:8b': { prompt: 0.0, completion: 0.0 },
    'llama3.1:70b': { prompt: 0.0, completion: 0.0 },
    'qwen2.5:7b': { prompt: 0.0, completion: 0.0 },
    'nemotron-3-ultra': { prompt: 0.0, completion: 0.0 },
  }

  provider_name = 'ollama'
  private api_key: string
  private base_url: string
  model: string

  constructor(config: { api_key: string; base_url: string; model: string }) {
    this.api_key = config.api_key
    this.base_url = config.base_url || 'http://localhost:11434'
    this.model = config.model
  }
}
