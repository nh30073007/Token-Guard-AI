from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from src.main import app
from src.core.security import verify_api_key
from src.api.v1.tenants import mock_usage_db
from src.api.v1 import chat as chat_module


@pytest.fixture
def usage_environment(monkeypatch):
    tenant = {
        "id": "usage-test-tenant",
        "name": "Usage Test",
        "rate_limit": 100,
    }

    mock_usage_db.clear()
    mock_usage_db[tenant["id"]] = {
        "requests": 0,
        "tokens": 0,
    }

    async def fake_generate(**kwargs):
        return {
            "content": "provider response",
            "usage": {
                "prompt_tokens": 12,
                "completion_tokens": 8,
            },
        }

    async def fake_broadcast(message):
        return None

    monkeypatch.setattr(
        chat_module.pii_engine,
        "redact",
        lambda prompt: SimpleNamespace(
            redacted_text=prompt,
            has_injection=False,
            injection_reason=None,
            has_pii=False,
            detected_entities=[],
        ),
    )

    monkeypatch.setattr(
        chat_module.cache_engine,
        "get",
        lambda prompt, **kwargs: "cached response",
    )

    monkeypatch.setattr(
        chat_module.router_engine,
        "route",
        lambda prompt: SimpleNamespace(
            provider=SimpleNamespace(value="groq"),
            model_name="test-model",
        ),
    )

    monkeypatch.setitem(
        chat_module.providers,
        "groq",
        SimpleNamespace(generate=fake_generate),
    )

    monkeypatch.setattr(
        chat_module.manager,
        "broadcast",
        fake_broadcast,
    )

    app.dependency_overrides[verify_api_key] = lambda: tenant

    yield tenant

    app.dependency_overrides.pop(verify_api_key, None)
    mock_usage_db.clear()


def test_cache_hit_counts_successful_request_without_provider_tokens(
    usage_environment,
):
    tenant = usage_environment
    client = TestClient(app)

    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "auto",
            "messages": [
                {"role": "user", "content": "Hello"}
            ],
        },
    )

    assert response.status_code == 200
    assert response.json()["choices"][0]["message"]["content"] == "cached response"

    usage = mock_usage_db[tenant["id"]]

    assert usage["requests"] == 1
    assert usage["tokens"] == 0


def test_provider_usage_is_recorded_accurately(usage_environment, monkeypatch):
    tenant = usage_environment
    client = TestClient(app)

    monkeypatch.setattr(
        chat_module.cache_engine,
        "get",
        lambda prompt, **kwargs: None,
    )

    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "auto",
            "messages": [
                {"role": "user", "content": "Hello"}
            ],
        },
    )

    assert response.status_code == 200

    response_usage = response.json()["usage"]

    assert response_usage["prompt_tokens"] == 12
    assert response_usage["completion_tokens"] == 8
    assert response_usage["total_tokens"] == 20

    usage = mock_usage_db[tenant["id"]]

    assert usage["requests"] == 1
    assert usage["tokens"] == 20


def test_missing_usage_record_is_initialized_and_provider_usage_recorded(
    usage_environment,
    monkeypatch,
):
    tenant = usage_environment
    tenant_id = tenant["id"]

    mock_usage_db.pop(tenant_id)

    monkeypatch.setattr(
        chat_module.cache_engine,
        "get",
        lambda prompt, **kwargs: None,
    )

    client = TestClient(app)

    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "auto",
            "messages": [
                {"role": "user", "content": "Hello"}
            ],
        },
    )

    assert response.status_code == 200
    assert tenant_id in mock_usage_db

    assert mock_usage_db[tenant_id]["requests"] == 1
    assert mock_usage_db[tenant_id]["tokens"] == 20