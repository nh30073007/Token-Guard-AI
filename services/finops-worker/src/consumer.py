import asyncio
import json
from .cost_calculator import CostCalculator
from .repository import FinOpsRepository

class FinOpsConsumer:
    """Listens to Redis Streams for usage events and calculates costs."""
    
    def __init__(self):
        self.repository = FinOpsRepository()
        # In production: self.redis = redis.from_url(settings.REDIS_URL)

    async def process_event(self, event_data: dict):
        """Processes a single usage event from the gateway."""
        try:
            model = event_data.get("model_used")
            prompt_tokens = event_data.get("prompt_tokens", 0)
            completion_tokens = event_data.get("completion_tokens", 0)
            
            # Calculate Cost
            cost = CostCalculator.calculate_cost(model, prompt_tokens, completion_tokens)
            
            # Save to Database
            await self.repository.save_usage_log(
                tenant_id=event_data.get("tenant_id"),
                request_id=event_data.get("request_id"),
                model=model,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                cost=cost,
                latency_ms=event_data.get("latency_ms", 0)
            )
            print(f"✅ Processed event: {model} | Cost: ${cost}")
            
        except Exception as e:
            print(f"❌ Failed to process event: {e}")

    async def start_listening(self):
        """Starts listening to the event stream (Mock implementation)."""
        print("🎧 FinOps Worker listening for events...")
        # In production: 
        # while True:
        #     events = await self.redis.xread({"usage_stream": "$"}, block=0)
        #     for event in events:
        #         await self.process_event(event)
        await asyncio.sleep(3600) # Keep alive