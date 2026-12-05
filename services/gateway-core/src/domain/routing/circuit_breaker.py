import time
from enum import Enum
from typing import Dict, Optional
from dataclasses import dataclass

class CircuitState(str, Enum):
    CLOSED = "CLOSED"       # সব ঠিক আছে, রিকোয়েস্ট যাচ্ছে
    OPEN = "OPEN"           # মডেল ডাউন, রিকোয়েস্ট ব্লক করা হচ্ছে
    HALF_OPEN = "HALF_OPEN" # টেস্ট করা হচ্ছে মডেল ঠিক হয়েছে কি না

@dataclass
class CircuitConfig:
    failure_threshold: int = 3      # কতবার ফেইল করলে সার্কিট ওপেন হবে
    recovery_timeout: int = 30      # কত সেকেন্ড পর আবার চেষ্টা করবে
    half_open_max_calls: int = 1    # রিকভারির সময় কতটা টেস্ট কল যাবে

class CircuitBreaker:
    """Enterprise Circuit Breaker for Token Guard AI.
    Prevents cascading failures by stopping requests to unhealthy LLM providers.
    """

    def __init__(self, provider_name: str, config: Optional[CircuitConfig] = None):
        self.provider_name = provider_name
        self.config = config or CircuitConfig()
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_failure_time = 0.0

    def can_execute(self) -> bool:
        """Check if the request should be allowed to pass through."""
        if self.state == CircuitState.CLOSED:
            return True

        if self.state == CircuitState.OPEN:
            # Check if recovery timeout has passed
            if time.time() - self.last_failure_time >= self.config.recovery_timeout:
                self.state = CircuitState.HALF_OPEN
                return True
            return False

        if self.state == CircuitState.HALF_OPEN:
            return True # Allow test requests

        return False

    def record_success(self):
        """Called when an LLM call is successful."""
        self.failure_count = 0
        self.state = CircuitState.CLOSED

    def record_failure(self):
        """Called when an LLM call fails."""
        self.failure_count += 1
        self.last_failure_time = time.time()
        
        if self.failure_count >= self.config.failure_threshold:
            self.state = CircuitState.OPEN