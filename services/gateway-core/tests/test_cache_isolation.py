import pytest

from src.domain.caching.semantic_cache import SemanticCacheEngine


def test_same_tenant_can_retrieve_cached_response():
    cache = SemanticCacheEngine()

    cache.set("hello", "response-a", tenant_id="tenant-a")

    assert cache.get("hello", tenant_id="tenant-a") == "response-a"


def test_different_tenant_cannot_access_cached_response():
    cache = SemanticCacheEngine()

    cache.set("hello", "private-response", tenant_id="tenant-a")

    assert cache.get("hello", tenant_id="tenant-b") is None


def test_identical_prompts_are_isolated_between_tenants():
    cache = SemanticCacheEngine()

    cache.set("hello", "response-a", tenant_id="tenant-a")
    cache.set("hello", "response-b", tenant_id="tenant-b")

    assert cache.get("hello", tenant_id="tenant-a") == "response-a"
    assert cache.get("hello", tenant_id="tenant-b") == "response-b"


def test_different_tenant_cannot_overwrite_another_cache_entry():
    cache = SemanticCacheEngine()

    cache.set("hello", "response-a", tenant_id="tenant-a")
    cache.set("hello", "response-b", tenant_id="tenant-b")

    assert cache.get("hello", tenant_id="tenant-a") == "response-a"


def test_cache_ttl_expiration(monkeypatch):
    import src.domain.caching.semantic_cache as cache_module

    current_time = [1000.0]
    monkeypatch.setattr(cache_module.time, "time", lambda: current_time[0])

    cache = SemanticCacheEngine()
    cache.set("hello", "response-a", tenant_id="tenant-a", ttl_seconds=10)

    current_time[0] = 1011.0

    assert cache.get("hello", tenant_id="tenant-a") is None
