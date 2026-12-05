import re
from enum import Enum
from dataclasses import dataclass

class ModelProvider(str, Enum):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GROQ = "groq"
    OLLAMA = "ollama"

@dataclass
class RoutingDecision:
    provider: ModelProvider
    model_name: str
    reason: str
    estimated_cost_tier: str # low, medium, high

class SmartModelRouter:
    """Intelligent Routing Logic for Token Guard AI.
    Determines the best LLM based on prompt complexity to optimize cost and latency.
    """

    def __init__(self, default_provider: ModelProvider = ModelProvider.GROQ):
        self.default_provider = default_provider

    def route(self, prompt: str) -> RoutingDecision:
        prompt_lower = prompt.lower()
        word_count = len(prompt.split())

        # 1. Check for complex reasoning or coding tasks
        code_keywords = ["def ", "class ", "import ", "function", "write code", "python", "react"]
        reasoning_keywords = ["analyze", "compare", "why", "explain step by step", "logic"]

        is_code = any(kw in prompt_lower for kw in code_keywords)
        is_complex = any(kw in prompt_lower for kw in reasoning_keywords) or word_count > 100

        # 2. Route based on complexity
        if is_code:
            return RoutingDecision(
                provider=ModelProvider.OPENAI,
                model_name="gpt-4o",
                reason="Code generation detected",
                estimated_cost_tier="high"
            )
        
        if is_complex:
            return RoutingDecision(
                provider=ModelProvider.ANTHROPIC,
                model_name="claude-3-5-sonnet",
                reason="Complex reasoning or long context detected",
                estimated_cost_tier="high"
            )

        # 3. Default to fast and cheap model for simple tasks
        return RoutingDecision(
            provider=ModelProvider.GROQ,
            model_name="llama3-8b-8192",
            reason="Simple prompt, routing to low-cost fast model",
            estimated_cost_tier="low"
        )