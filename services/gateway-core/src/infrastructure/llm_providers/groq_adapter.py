import os
from typing import AsyncGenerator, Dict, Any
from .base import BaseLLMProvider

class GroqAdapter(BaseLLMProvider):
    """Adapter for Groq API (Ultra-low latency inference for Llama models)."""

    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        # In production: self.client = AsyncGroq(api_key=self.api_key)
        if not self.api_key:
            print("⚠️ Warning: GROQ_API_KEY is not set.")

    @property
    def provider_name(self) -> str:
        return "groq"

    async def generate(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7,
        max_tokens: int = 1024
    ) -> Dict[str, Any]:
        """Mock implementation for now. Real SDK will go here."""
        # এখানে আসল Groq API কল হবে
        return {
            "provider": self.provider_name,
            "model": model,
            "content": f"Mock response from Groq ({model}): You said '{prompt}'",
            "usage": {"prompt_tokens": 10, "completion_tokens": 20}
        }

    async def generate_stream(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """Mock streaming."""
        words = ["This ", "is ", "a ", "streamed ", "response ", "from ", "Groq."]
        for word in words:
            yield word