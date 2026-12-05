import json
import uuid
from typing import Dict, Optional
# import redis.asyncio as redis

class EphemeralPIIVault:
    """Stores PII data temporarily (e.g., 60 seconds) in Redis.
    Ensures sensitive data is NEVER written to permanent databases.
    """

    def __init__(self, redis_url: str = "redis://localhost:6379/0"):
        self.redis_url = redis_url
        # In production: self.redis = redis.from_url(self.redis_url)
        # Using a mock dict for now to prevent runtime errors without Redis
        self._mock_db: Dict[str, str] = {}
        self.ttl = 60 # 60 seconds TTL

    async def store_pii(self, pii_data: Dict[str, str]) -> str:
        """Stores PII and returns a unique token (UUID) to retrieve it later."""
        token = str(uuid.uuid4())
        
        # Mock implementation (Replace with: await self.redis.setex(token, self.ttl, json.dumps(pii_data)))
        self._mock_db[token] = json.dumps(pii_data)
        
        return token

    async def retrieve_pii(self, token: str) -> Optional[Dict[str, str]]:
        """Retrieves PII using the token and immediately deletes it from memory."""
        # Mock implementation (Replace with: await self.redis.getdel(token))
        data = self._mock_db.pop(token, None)
        
        if data:
            return json.loads(data)
        return None