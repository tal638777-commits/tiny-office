"""Base AI Provider classes"""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional, Dict, Any, List, AsyncGenerator
import logging

logger = logging.getLogger(__name__)


@dataclass
class AIResponse:
    content: str
    usage: Optional[Dict[str, int]] = None
    model: str = ""
    provider: str = ""
    cost_estimate: float = 0.0


class AIProvider(ABC):
    """Abstract base class for AI providers"""
    
    def __init__(self, api_key: str = "", base_url: str = "", model: str = "", **kwargs):
        self.api_key = api_key
        self.base_url = base_url
        self.model = model
        self.config = kwargs
        self._client = None
    
    @property
    @abstractmethod
    def provider_name(self) -> str:
        pass
    
    @abstractmethod
    async def chat(
        self,
        system: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2500,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> AIResponse:
        pass
    
    @abstractmethod
    async def list_models(self) -> List[str]:
        pass
    
    @abstractmethod
    async def test_connection(self) -> bool:
        pass
    
    def estimate_cost(self, prompt_tokens: int, completion_tokens: int) -> float:
        """Estimate cost in USD - override in subclasses"""
        return 0.0
    
    async def stream_chat(
        self,
        system: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2500,
        temperature: float = 0.7,
    ) -> AsyncGenerator[str, None]:
        """Stream chat response - default implementation falls back to non-streaming"""
        response = await self.chat(system, messages, max_tokens, temperature)
        yield response.content