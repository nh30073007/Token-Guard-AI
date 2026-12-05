from dataclasses import dataclass
from typing import Dict

@dataclass
class TokenPricing:
    input_cost_per_1k: float
    output_cost_per_1k: float

class CostCalculator:
    """Calculates real-time USD costs based on token usage for Token Guard AI."""
    
    # Real-world pricing approximations (per 1,000 tokens)
    PRICING_TABLE: Dict[str, TokenPricing] = {
        "gpt-4o": TokenPricing(0.005, 0.015),
        "gpt-3.5-turbo": TokenPricing(0.0005, 0.0015),
        "claude-3-5-sonnet": TokenPricing(0.003, 0.015),
        "llama3-8b-8192": TokenPricing(0.0001, 0.0002), # Groq pricing
        "cache": TokenPricing(0.0, 0.0) # Cache hit = Free
    }

    @classmethod
    def calculate_cost(cls, model: str, prompt_tokens: int, completion_tokens: int) -> float:
        """Returns the exact cost in USD."""
        pricing = cls.PRICING_TABLE.get(model, TokenPricing(0.001, 0.002)) # default fallback
        
        input_cost = (prompt_tokens / 1000.0) * pricing.input_cost_per_1k
        output_cost = (completion_tokens / 1000.0) * pricing.output_cost_per_1k
        
        return round(input_cost + output_cost, 6)