"""Ollama AI Provider"""
import os
import httpx
from typing import List, Optional, Dict, Any
from urllib.parse import urlparse
import ipaddress
from .base import AIProvider, AIResponse


# SSRF Protection: Blocked IP ranges (private, loopback, link-local, metadata)
_BLOCKED_NETWORKS = [
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fe80::/10"),
    ipaddress.ip_network("fc00::/7"),
]


def _is_safe_url(url: str, allow_localhost: bool = False) -> bool:
    """Check if URL is safe from SSRF attacks."""
    try:
        parsed = urlparse(url)
        hostname = parsed.hostname

        if not hostname:
            return False

        # Allow localhost only for local development
        if hostname in ("localhost", "127.0.0.1", "::1"):
            return allow_localhost

        # Try to resolve IP
        import socket
        try:
            ip = ipaddress.ip_address(socket.gethostbyname(hostname))
            for network in _BLOCKED_NETWORKS:
                if ip in network:
                    return False
        except Exception:
            # If resolution fails, be cautious but allow (might be external DNS)
            pass

        # Block known metadata endpoints
        metadata_hosts = [
            "metadata.google.internal",
            "metadata.azure.com",
            "169.254.169.254",
            "metadata",
            "kubernetes.default.svc",
        ]
        if hostname in metadata_hosts:
            return False

        return True
    except Exception:
        return False


class OllamaProvider(AIProvider):
    @property
    def provider_name(self) -> str:
        return "ollama"

    def __init__(self, api_key: str = "", base_url: str = "http://localhost:11434", model: str = "llama3.1:8b", **kwargs):
        super().__init__(api_key, base_url, model, **kwargs)

        # SSRF Protection: Validate base_url
        allow_localhost = kwargs.get("allow_localhost", os.getenv("ENVIRONMENT", "development") != "production")
        if not _is_safe_url(base_url, allow_localhost=allow_localhost):
            raise ValueError(f"Ollama base_url failed SSRF validation: {base_url}")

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
