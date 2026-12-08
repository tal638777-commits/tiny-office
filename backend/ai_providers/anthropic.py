"""Anthropic AI Provider"""
import anthropic
from typing import List, Optional, Dict, Any
from .base import AIProvider, AIResponse


class AnthropicProvider(AIProvider):
    @property
    def provider_name(self) -> str:
        return "anthropic"

    PRICING = {
        "claude-3-5-sonnet-20241022": {"prompt": 0.003, "completion": 0.015},
        "claude-3-5-haiku-20241022": {"prompt": 0.0008, "completion": 0.004},
        "claude-3-opus-20240229": {"prompt": 0.015, "completion": 0.075},
        "claude-3-sonnet-20240229": {"prompt": 0.003, "completion": 0.015},
        "claude-3-haiku-20240307": {"prompt": 0.00025, "completion": 0.00125},
    }

    def __init__(self, api_key: str = "", base_url: str = "", model: str = "claude-3-5-sonnet-20241022", **kwargs):
        super().__init__(api_key, base_url, model, **kwargs)
        self.client = anthropic.AsyncAnthropic(
            api_key=api_key,
            base_url=base_url if base_url else None
        )

    async def chat(
        self,
        system: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2500,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> AIResponse:
        formatted_messages = []
        for msg in messages:
            formatted_messages.append({
                "role": msg["role"],
                "content": msg["content"]
            })

        kwargs = {
            "model": self.model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": formatted_messages,
        }

        if system:
            kwargs["system"] = system

        response = await self.client.messages.create(**kwargs)

        content = ""
        if response.content:
            for block in response.content:
                if block.type == "text":
                    content += block.text

        usage = response.usage
        prompt_tokens = usage.input_tokens if usage else 0
        completion_tokens = usage.output_tokens if usage else 0

        return AIResponse(
            content=content,
            usage={"prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens},
            model=self.model,
            provider=self.provider_name,
            cost_estimate=self.estimate_cost(prompt_tokens, completion_tokens),
        )

    async def list_models(self) -> List[str]:
        return list(self.PRICING.keys())

    async def test_connection(self) -> bool:
        try:
            await self.client.messages.create(
                model=self.model,
                max_tokens=10,
                messages=[{"role": "user", "content": "Hi"}]
            )
            return True
        except anthropic.APIError:
            return False
        except anthropic.APIConnectionError:
            return False
        except anthropic.RateLimitError:
            return False

    def estimate_cost(self, prompt_tokens: int, completion_tokens: int) -> float:
        pricing = self.PRICING.get(self.model, {"prompt": 0.003, "completion": 0.015})
        return (prompt_tokens / 1000 * pricing["prompt"]) + (completion_tokens / 1000 * pricing["completion"])
