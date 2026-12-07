"""Sovereign AI Provider (OpenAI-compatible API for local/self-hosted models)"""
from openai import AsyncOpenAI
from typing import List, Optional, Dict, Any
from .base import AIProvider, AIResponse


class SovereignProvider(AIProvider):
    """Sovereign provider for self-hosted OpenAI-compatible APIs (vLLM, TGI, Ollama, etc.)"""

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "http://localhost:8000/v1",
        model: str = "sovereign",
        **kwargs
    ):
        super().__init__(api_key, base_url, model, **kwargs)
        # API key optional for local servers
        self.client = AsyncOpenAI(
            api_key=api_key or "local",
            base_url=base_url or "http://localhost:8000/v1",
        )

    async def chat(
        self,
        system: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2500,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> AIResponse:
        """Chat completion using OpenAI-compatible API"""
        formatted_messages = []
        if system:
            formatted_messages.append({"role": "system", "content": system})
        formatted_messages.extend(messages)

        kwargs = {
            "model": self.model,
            "messages": formatted_messages,
            "temperature": temperature,
        }
        if max_tokens:
            kwargs["max_tokens"] = max_tokens
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        response = await self.client.chat.completions.create(**kwargs)
        return AIResponse(
            content=response.choices[0].message.content or "",
            usage={
                "prompt_tokens": response.usage.prompt_tokens if response.usage else 0,
                "completion_tokens": response.usage.completion_tokens if response.usage else 0,
                "total_tokens": response.usage.total_tokens if response.usage else 0,
            },
            model=self.model,
            provider=self.provider_name,
            cost_estimate=self.estimate_cost(
                response.usage.prompt_tokens if response.usage else 0,
                response.usage.completion_tokens if response.usage else 0,
            ),
        )

    async def complete(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> AIResponse:
        """Legacy complete method - delegates to chat"""
        return await self.chat(
            system="",
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            **kwargs
        )

    async def test_connection(self) -> bool:
        try:
            await self.client.models.list()
            return True
        except Exception:
            return False

    async def list_models(self) -> List[str]:
        try:
            models = await self.client.models.list()
            return [m.id for m in models.data]
        except Exception:
            return [self.model]