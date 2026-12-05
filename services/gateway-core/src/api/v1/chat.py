import hashlib
from fastapi import APIRouter, Depends, Header
from fastapi.responses import StreamingResponse
from typing import List, Dict, Any

# Shared Contracts
from aegis_common.schemas.chat import ChatCompletionRequest, ChatCompletionResponse, ChatCompletionChoice, ChatMessage, Usage
from aegis_common.exceptions.errors import ProviderError, SecurityViolationError, RateLimitError

# Domain Logic
from ...domain.guardrails.pii_engine import PIIGuardrailEngine
from ...domain.routing.model_router import SmartModelRouter
from ...domain.resilience.circuit_breaker import CircuitBreaker
from ...domain.caching.semantic_cache import SemanticCacheEngine

# Infrastructure Adapters
from ...infrastructure.llm_providers.groq_adapter import GroqAdapter
from ...infrastructure.llm_providers.openai_adapter import OpenAIAdapter
from ...infrastructure.redis_vault.vault import EphemeralPIIVault

# Core Config & WebSocket Manager
from ...core.config import settings
from .ws import manager
from .tenants import mock_tenants_db, mock_usage_db  # <-- ইমপোর্ট ডাটাবেস

router = APIRouter()

# Initialize Engines
pii_engine = PIIGuardrailEngine()
router_engine = SmartModelRouter()
cache_engine = SemanticCacheEngine()
pii_vault = EphemeralPIIVault(redis_url=settings.REDIS_URL)

# Initialize Providers
providers = {
    "groq": GroqAdapter(),
    "openai": OpenAIAdapter()
}

# Initialize Circuit Breakers
circuit_breakers = {
    "groq": CircuitBreaker(provider_name="groq"),
    "openai": CircuitBreaker(provider_name="openai")
}

async def verify_api_key(authorization: str = Header(...)):
    """Validates the API Key and returns the Tenant info."""
    if not authorization.startswith("Bearer "):
        raise SecurityViolationError("Invalid authorization header format.")
    
    token = authorization.split(" ")[1]
    
    # Master Key (Admin) check
    if token == settings.MASTER_API_KEY:
        return {"id": "admin", "name": "Admin", "rate_limit": 999999}
    
    # Tenant API Key check
    hashed_token = hashlib.sha256(token.encode()).hexdigest()
    for tenant in mock_tenants_db:
        if tenant["hashed_key"] == hashed_token:
            return tenant
    
    raise SecurityViolationError("Invalid API Key.")

@router.post("/chat/completions", response_model=ChatCompletionResponse)
async def chat_completion(
    request: ChatCompletionRequest,
    tenant: dict = Depends(verify_api_key)
):
    """Drop-in OpenAI Replacement Endpoint."""
    
    tenant_id = tenant.get("id")
    
    # 1. Rate Limiting Check
    if tenant_id and tenant_id != "admin":
        usage = mock_usage_db.get(tenant_id)
        if usage and usage["requests"] >= tenant["rate_limit"]:
            raise RateLimitError() # Custom Error (429)
    
    # 2. Extract the user's prompt
    user_prompt = request.messages[-1].content
    
    # 3. PII & Prompt Injection Detection
    pii_result = pii_engine.redact(user_prompt)
    safe_prompt = pii_result.redacted_text
    
    if pii_result.has_injection:
        await manager.broadcast({
            "event": "security_alert",
            "type": "PROMPT_INJECTION",
            "reason": pii_result.injection_reason,
            "timestamp": "now"
        })
        raise SecurityViolationError(pii_result.injection_reason)
    
    vault_token = None
    if pii_result.has_pii:
        pii_data = {str(i): entity["value"] for i, entity in enumerate(pii_result.detected_entities)}
        vault_token = await pii_vault.store_pii(pii_data)

    # 4. Check Semantic Cache
    cached_response = cache_engine.get(safe_prompt)
    if cached_response:
        await manager.broadcast({
            "event": "request_completed",
            "model": "cache",
            "cost": 0.0,
            "pii_intercepted": pii_result.has_pii
        })
        return ChatCompletionResponse(
            id="chatcmpl-cached",
            created=0,
            model="cache",
            choices=[ChatCompletionChoice(index=0, message=ChatMessage(role="assistant", content=cached_response), finish_reason="stop")],
            usage=Usage(prompt_tokens=0, completion_tokens=0, total_tokens=0)
        )

    # 5. Smart Routing
    decision = router_engine.route(safe_prompt)
    provider_name = decision.provider.value
    
    # 6. Circuit Breaker Check
    breaker = circuit_breakers.get(provider_name)
    if breaker and not breaker.can_execute():
        raise ProviderError(provider_name, "Circuit is OPEN. Provider is currently down.")
    
    provider = providers.get(provider_name)
    if not provider:
        raise ProviderError(provider_name, "Provider adapter not found.")
    
    try:
        llm_response = await provider.generate(
            prompt=safe_prompt,
            model=decision.model_name,
            temperature=request.temperature or 0.7
        )
        if breaker:
            breaker.record_success()
    except Exception as e:
        if breaker:
            breaker.record_failure()
        raise ProviderError(provider_name, str(e))

    # 7. De-anonymize PII
    final_content = llm_response["content"]
    if vault_token:
        original_pii = await pii_vault.retrieve_pii(vault_token)
        if original_pii:
            for placeholder, original_value in original_pii.items():
                final_content = final_content.replace(f"<{placeholder}>", original_value)

    # 8. Save to Cache
    cache_engine.set(safe_prompt, final_content)

    # 9. Update Usage in Database
    if tenant_id and tenant_id != "admin":
        if tenant_id in mock_usage_db:
            mock_usage_db[tenant_id]["requests"] += 1
            mock_usage_db[tenant_id]["tokens"] += (
                llm_response["usage"]["prompt_tokens"] + 
                llm_response["usage"]["completion_tokens"]
            )

    # 10. Live Broadcast
    await manager.broadcast({
        "event": "request_completed",
        "model": decision.model_name,
        "cost": 0.0045,
        "pii_intercepted": pii_result.has_pii
    })

    # 11. Return Response
    return ChatCompletionResponse(
        id="chatcmpl-123",
        created=1700000000,
        model=decision.model_name,
        choices=[ChatCompletionChoice(index=0, message=ChatMessage(role="assistant", content=final_content), finish_reason="stop")],
        usage=Usage(
            prompt_tokens=llm_response["usage"]["prompt_tokens"],
            completion_tokens=llm_response["usage"]["completion_tokens"],
            total_tokens=llm_response["usage"]["prompt_tokens"] + llm_response["usage"]["completion_tokens"]
        )
    )