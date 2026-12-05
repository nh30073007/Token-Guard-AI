import os
from typing import AsyncGenerator, Dict, Any
from .base import BaseLLMProvider

class OpenAIAdapter(BaseLLMProvider):
    """Adapter for OpenAI API (GPT-4o, GPT-3.5)."""

    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            print("⚠️ Warning: OPENAI_API_KEY is not set.")

    @property
    def provider_name(self) -> str:
        return "openai"

    async def generate(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7,
        max_tokens: int = 1024
    ) -> Dict[str, Any]:
        # এখানে আসল OpenAI API কল হবে (httpx বা openai sdk দিয়ে)
        return {
            "provider": self.provider_name,
            "model": model,
            "content": f"Mock response from OpenAI ({model}): You said '{prompt}'",
            "usage": {"prompt_tokens": 15, "completion_tokens": 25}
        }

    async def generate_stream(
        self, 
        prompt: str, 
        model: str, 
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        words = ["OpenAI ", "streaming ", "response ", "here."]
        for word in words:
            yield word