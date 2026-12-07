"""AI Provider Factory"""
from typing import Dict, Type, Optional
from .base import AIProvider
from .ollama import OllamaProvider
from .openai import OpenAIProvider
from .anthropic import AnthropicProvider
from .gemini import GeminiProvider
from .deepseek import DeepSeekProvider
from .qwen import QwenProvider
from .nvidia import NVIDIAProvider
from .sovereign import SovereignProvider
from .kilo import KiloProvider


PROVIDER_REGISTRY: Dict[str, Type[AIProvider]] = {
    "ollama": OllamaProvider,
    "openai": OpenAIProvider,
    "anthropic": AnthropicProvider,
    "gemini": GeminiProvider,
    "deepseek": DeepSeekProvider,
    "qwen": QwenProvider,
    "nvidia": NVIDIAProvider,
    "sovereign": SovereignProvider,
    "kilo": KiloProvider,
}


class AIProviderFactory:
    """Factory for creating AI provider instances"""

    _instances: Dict[str, AIProvider] = {}

    @classmethod
    def register_provider(cls, name: str, provider_class: Type[AIProvider]):
        """Register a new provider"""
        PROVIDER_REGISTRY[name.lower()] = provider_class

    @classmethod
    def create(
        cls,
        provider_name: str,
        api_key: str = "",
        base_url: str = "",
        model: str = "",
        **kwargs
    ) -> AIProvider:
        """Create a provider instance"""
        provider_name = provider_name.lower()
        if provider_name not in PROVIDER_REGISTRY:
            raise ValueError(f"Unknown provider: {provider_name}. Available: {list(PROVIDER_REGISTRY.keys())}")

        provider_class = PROVIDER_REGISTRY[provider_name]
        return provider_class(
            api_key=api_key,
            base_url=base_url,
            model=model,
            **kwargs
        )

    @classmethod
    def get_instance(
        cls,
        provider_name: str,
        api_key: str = "",
        base_url: str = "",
        model: str = "",
        **kwargs
    ) -> AIProvider:
        """Get or create a singleton provider instance"""
        key = f"{provider_name}:{model}:{base_url}"
        if key not in cls._instances:
            cls._instances[key] = cls.create(provider_name, api_key, base_url, model, **kwargs)
        return cls._instances[key]

    @classmethod
    def list_providers(cls) -> list:
        return list(PROVIDER_REGISTRY.keys())

    @classmethod
    def clear_instances(cls):
        cls._instances.clear()