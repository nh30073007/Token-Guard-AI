from abc import ABC, abstractmethod
from typing import AsyncGenerator, Dict, Any

class BaseLLMProvider(ABC):
    """Abstract Base Class for all LLM Providers (OpenAI, Anthropic, Groq, etc.)."""
    
    @property
    @abstractmethod
    def provider_name(self) -> str:
        pass

    @abstractmethod
    async def generate(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7,
        max_tokens: int = 1024
    ) -> Dict[str, Any]:
        """Generate a complete response (non-streaming)."""
        pass

    @abstractmethod
    async def generate_stream(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """Generate a streaming response (Server-Sent Events)."""
        pass