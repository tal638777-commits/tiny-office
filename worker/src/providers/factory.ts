import { AIProvider, AIProviderConfig } from './base'
import { OpenAIProvider } from './openai'
import { AnthropicProvider } from './anthropic'
import { GeminiProvider } from './gemini'
import { DeepSeekProvider } from './deepseek'
import { QwenProvider } from './qwen'
import { NVIDIAProvider } from './nvidia'
import { SovereignProvider } from './sovereign'
import { OllamaProvider } from './ollama'

export const PROVIDER_REGISTRY: Record<string, new (config: any) => any> = {
  'ollama': (await import('./ollama')).OllamaProvider,
  'openai': (await import('./openai')).OpenAIProvider,
  'anthropic': (await import('./anthropic')).AnthropicProvider,
  'gemini': (await import('./gemini')).GeminiProvider,
  'deepseek': (await import('./deepseek')).DeepSeekProvider,
  'qwen': (await import('./qwen')).QwenProvider,
  'nvidia': (await import('./nvidia')).NVIDIAProvider,
  'sovereign': (await import('./sovereign')).SovereignProvider,
}

export class AIProviderFactory {
  private static instances: Map<string, any> = new Map()

  static register_provider(name: string, provider_class: any) {
    // Registry is handled by dynamic imports
  }

  static async create(config: {
    provider: string
    api_key: string
    base_url: string
    model: string
    available_models?: string[]
  }): Promise<any> {
    const provider_key = config.provider.toLowerCase()
    const module = await import(`./${config.provider}`)
    const ProviderClass = (module as any)[Object.keys(module).find(k => k.endsWith('Provider')) || `${config.provider.charAt(0).toUpperCase() + config.provider.slice(1)}Provider`]
    
    if (!ProviderClass) {
      throw new Error(`Unknown provider: ${config.provider}`)
    }

    return new ProviderClass({
      api_key: config.api_key,
      base_url: config.base_url,
      model: config.model,
    })
  }

  static get_default_base_url(provider: string): string {
    const urls: Record<string, string> = {
      'ollama': 'http://localhost:11434/v1',
      'openai': 'https://api.openai.com/v1',
      'anthropic': 'https://api.anthropic.com',
      'gemini': 'https://generativelanguage.googleapis.com/v1beta/openai',
      'deepseek': 'https://api.deepseek.com/v1',
      'qwen': 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
      'nvidia': 'https://integrate.api.nvidia.com/v1',
      'sovereign': 'https://backend.sovereigneg.com/v1',
    }
    return urls[provider] || ''
  }

  static async get_instance(config: {
    provider: string
    api_key: string
    base_url: string
    model: string
  }): Promise<any> {
    const key = `${config.provider}:${config.model}:${config.base_url}`
    // In a real implementation, you'd cache instances
    const ProviderClass = (await import(`./${config.provider}`))[Object.keys(await import(`./${config.provider}`)).find(k => k.endsWith('Provider'))!]
    return new ProviderClass({
      api_key: config.api_key,
      base_url: config.base_url,
      model: config.model,
    })
  }

  static list_providers(): string[] {
    return ['ollama', 'openai', 'anthropic', 'gemini', 'deepseek', 'qwen', 'nvidia', 'sovereign']
  }
}
