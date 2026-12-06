"""Alibaba Qwen AI Provider (OpenAI-compatible)"""
from openai import AsyncOpenAI
from typing import List, Optional, Dict, Any
from .base import AIProvider, AIResponse


class QwenProvider(AIProvider):
    @property
    def provider_name(self) -> str:
        return "qwen"
    
    PRICING = {
        "qwen-max": {"prompt": 0.0016, "completion": 0.0064},
        "qwen-plus": {"prompt": 0.0004, "completion": 0.0012},
        "qwen-turbo": {"prompt": 0.00005, "completion": 0.0002},
    }
    
    DEFAULT_BASE_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
    
    def __init__(self, api_key: str = "", base_url: str = "", model: str = "qwen-plus", **kwargs):
        super().__init__(api_key, base_url, model, **kwargs)
        self.client = AsyncOpenAI(
            api_key=api_key,
            base_url=base_url if base_url else self.DEFAULT_BASE_URL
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
        if system:
            formatted_messages.append({"role": "system", "content": system})
        formatted_messages.extend(messages)
        
        kwargs = {
            "model": self.model,
            "messages": formatted_messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
        }
        
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        
        response = await self.client.chat.completions.create(**kwargs)
        
        content = response.choices[0].message.content or ""
        usage = response.usage
        
        prompt_tokens = usage.prompt_tokens if usage else 0
        completion_tokens = usage.completion_tokens if usage else 0
        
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
            await self.client.models.list()
            return True
        except Exception:
            return False
    
    def estimate_cost(self, prompt_tokens: int, completion_tokens: int) -> float:
        pricing = self.PRICING.get(self.model, {"prompt": 0.0004, "completion": 0.0012})
        return (prompt_tokens / 1000 * pricing["prompt"]) + (completion_tokens / 1000 * pricing["completion"])