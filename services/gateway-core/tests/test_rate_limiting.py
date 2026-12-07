from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from src.main import app
from src.core.security import verify_api_key
from src.api.v1.tenants import mock_usage_db
from src.api.v1 import chat as chat_module


@pytest.fixture
def rate_limit_environment(monkeypatch):
    tenant = {
        "id": "rate-test-tenant",
        "name": "Rate Test",
        "rate_limit": 1,
    }

    mock_usage_db.clear()

    async def fake_generate(**kwargs):
        return {
            "content": "test response",
            "usage": {
                "prompt_tokens": 10,
                "completion_tokens": 5,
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
        lambda prompt, **kwargs: None,
    )

    monkeypatch.setattr(
        chat_module.cache_engine,
        "set",
        lambda *args, **kwargs: None,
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


def test_missing_usage_record_is_initialized_and_rate_limit_enforced(
    rate_limit_environment,
):
    tenant = rate_limit_environment
    client = TestClient(app)

    assert tenant["id"] not in mock_usage_db

    payload = {
        "model": "auto",
        "messages": [
            {"role": "user", "content": "Hello"}
        ],
    }

    first_response = client.post(
        "/v1/chat/completions",
        json=payload,
    )

    assert first_response.status_code == 200
    assert tenant["id"] in mock_usage_db

    assert mock_usage_db[tenant["id"]]["requests"] == 1

    second_response = client.post(
        "/v1/chat/completions",
        json=payload,
    )

    assert second_response.status_code == 429