import time
from enum import Enum
from typing import Dict, Optional
from dataclasses import dataclass

class CircuitState(str, Enum):
    CLOSED = "CLOSED"       
    OPEN = "OPEN"           
    HALF_OPEN = "HALF_OPEN" 

@dataclass
class CircuitConfig:
    failure_threshold: int = 3      
    recovery_timeout: int = 30      
    half_open_max_calls: int = 1    

class CircuitBreaker:
    def __init__(self, provider_name: str, config: Optional[CircuitConfig] = None):
        self.provider_name = provider_name
        self.config = config or CircuitConfig()
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_failure_time = 0.0

    def can_execute(self) -> bool:
        if self.state == CircuitState.CLOSED:
            return True
        if self.state == CircuitState.OPEN:
            if time.time() - self.last_failure_time >= self.config.recovery_timeout:
                self.state = CircuitState.HALF_OPEN
                return True
            return False
        if self.state == CircuitState.HALF_OPEN:
            return True
        return False

    def record_success(self):
        self.failure_count = 0
        self.state = CircuitState.CLOSED

    def record_failure(self):
        self.failure_count += 1
        self.last_failure_time = time.time()
        if self.failure_count >= self.config.failure_threshold:
            self.state = CircuitState.OPEN