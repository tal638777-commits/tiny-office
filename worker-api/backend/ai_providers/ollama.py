"""Ollama AI Provider"""
import httpx
from typing import List, Optional, Dict, Any
from .base import AIProvider, AIResponse


class OllamaProvider(AIProvider):
    @property
    def provider_name(self) -> str:
        return "ollama"
    
    def __init__(self, api_key: str = "", base_url: str = "http://localhost:11434", model: str = "llama3.1:8b", **kwargs):
        super().__init__(api_key, base_url, model, **kwargs)
        self.base_url = base_url.rstrip("/")
        self.headers = {}
        if api_key:
            self.headers["Authorization"] = f"Bearer {api_key}"
    
    async def chat(
        self,
        system: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2500,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> AIResponse:
        # Prepare messages for Ollama format
        ollama_messages = []
        if system:
            ollama_messages.append({"role": "system", "content": system})
        ollama_messages.extend(messages)
        
        payload = {
            "model": self.model,
            "messages": ollama_messages,
            "stream": False,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
            }
        }
        
        if json_mode:
            payload["format"] = "json"
        
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.base_url}/api/chat",
                json=payload,
                headers=self.headers
            )
            response.raise_for_status()
            data = response.json()
        
        content = data.get("message", {}).get("content", "")
        
        # Estimate usage (Ollama doesn't always return usage)
        prompt_tokens = sum(len(m.get("content", "")) for m in ollama_messages) // 4
        completion_tokens = len(content) // 4
        
        return AIResponse(
            content=content,
            usage={"prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens},
            model=self.model,
            provider=self.provider_name,
            cost_estimate=0.0,  # Local inference is free
        )
    
    async def list_models(self) -> List[str]:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(f"{self.base_url}/api/tags", headers=self.headers)
            response.raise_for_status()
            data = response.json()
        
        return [model["name"] for model in data.get("models", [])]
    
    async def test_connection(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.base_url}/api/version", headers=self.headers)
                return response.status_code == 200
        except Exception:
            return False
    
    async def pull_model(self, model_name: str) -> bool:
        """Pull a model from Ollama registry"""
        try:
            async with httpx.AsyncClient(timeout=300.0) as client:
                response = await client.post(
                    f"{self.base_url}/api/pull",
                    json={"name": model_name},
                    headers=self.headers
                )
                return response.status_code == 200
        except Exception:
            return False