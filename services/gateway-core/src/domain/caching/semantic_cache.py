import time
import hashlib
from typing import Optional, Dict, Any
from dataclasses import dataclass

@dataclass
class CacheEntry:
    response: str
    created_at: float
    ttl: int # Time to live in seconds

class SemanticCacheEngine:
    """Enterprise Semantic Caching for Token Guard AI.
    Saves massive LLM costs by returning cached responses for similar prompts.
    """

    def __init__(self, similarity_threshold: float = 0.95):
        self.similarity_threshold = similarity_threshold
        # In production, this is a Redis Vector Store. 
        # Here we simulate the exact-match hash layer.
        self._cache_store: Dict[str, CacheEntry] = {}

    def _generate_hash(self, prompt: str) -> str:
        """Creates a unique hash for exact prompt matching."""
        return hashlib.sha256(prompt.strip().lower().encode()).hexdigest()

    def get(self, prompt: str) -> Optional[str]:
        """Retrieve a response from cache if it exists and is not expired."""
        prompt_hash = self._generate_hash(prompt)
        
        if prompt_hash in self._cache_store:
            entry = self._cache_store[prompt_hash]
            
            # Check TTL (Time to Live)
            if time.time() - entry.created_at < entry.ttl:
                return entry.response
            
            # Expired, remove it
            del self._cache_store[prompt_hash]
            
        return None

    def set(self, prompt: str, response: str, ttl_seconds: int = 3600):
        """Save a new response to the cache."""
        prompt_hash = self._generate_hash(prompt)
        self._cache_store[prompt_hash] = CacheEntry(
            response=response,
            created_at=time.time(),
            ttl=ttl_seconds
        )