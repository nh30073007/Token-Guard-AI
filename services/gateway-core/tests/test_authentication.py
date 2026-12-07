import asyncio
import hashlib

import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException

from src.main import app
from src.core.config import settings
from src.core.security import verify_api_key
from src.api.v1.tenants import mock_tenants_db, mock_usage_db


MASTER_KEY = "unit-test-master-key-never-use-in-production"

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_auth_state(monkeypatch):
    monkeypatch.setattr(settings, "MASTER_API_KEY", MASTER_KEY)

    mock_tenants_db.clear()
    mock_usage_db.clear()

    yield

    mock_tenants_db.clear()
    mock_usage_db.clear()


def create_test_tenant():
    response = client.post(
        "/v1/tenants",
        json={"name": "Test Tenant"},
        headers={"Authorization": f"Bearer {MASTER_KEY}"},
    )
    assert response.status_code == 200
    return response.json()


# ADMIN AUTHENTICATION

def test_admin_valid_key():
    response = client.get(
        "/v1/tenants",
        headers={"Authorization": f"Bearer {MASTER_KEY}"},
    )
    assert response.status_code == 200


def test_admin_invalid_key():
    response = client.get(
        "/v1/tenants",
        headers={"Authorization": "Bearer invalid-test-key"},
    )
    assert response.status_code == 401


def test_admin_missing_key():
    response = client.get("/v1/tenants")
    assert response.status_code == 401


# TENANT AUTHENTICATION

def test_tenant_valid_key():
    created = create_test_tenant()

    tenant = asyncio.run(
        verify_api_key(f"Bearer {created['api_key']}")
    )

    assert tenant["id"] == created["id"]
    assert tenant["name"] == "Test Tenant"


def test_tenant_invalid_key():
    with pytest.raises(HTTPException) as exc:
        asyncio.run(verify_api_key("Bearer invalid-tenant-key"))

    assert exc.value.status_code == 401


def test_tenant_missing_key():
    with pytest.raises(HTTPException) as exc:
        asyncio.run(verify_api_key(None))

    assert exc.value.status_code == 401


# TENANT ADMINORIZATION

def test_create_tenant_without_admin():
    response = client.post(
        "/v1/tenants",
        json={"name": "Unauthorized Tenant"},
    )
    assert response.status_code == 401


def test_list_tenants_without_admin():
    response = client.get("/v1/tenants")
    assert response.status_code == 401


def test_usage_without_admin():
    response = client.get("/v1/tenants/test-tenant-id/usage")
    assert response.status_code == 401


# TENANT LIFECYCLE

def test_authorized_tenant_lifecycle():
    created = create_test_tenant()

    tenant_id = created["id"]

    listing = client.get(
        "/v1/tenants",
        headers={"Authorization": f"Bearer {MASTER_KEY}"},
    )

    assert listing.status_code == 200
    assert any(t["id"] == tenant_id for t in listing.json())

    usage = client.get(
        f"/v1/tenants/{tenant_id}/usage",
        headers={"Authorization": f"Bearer {MASTER_KEY}"},
    )

    assert usage.status_code == 200
    assert usage.json()["tenant_id"] == tenant_id


def test_tenant_list_does_not_leak_raw_api_key():
    created = create_test_tenant()
    raw_key = created["api_key"]

    response = client.get(
        "/v1/tenants",
        headers={"Authorization": f"Bearer {MASTER_KEY}"},
    )

    assert response.status_code == 200

    response_text = response.text

    assert raw_key not in response_text
    assert all("api_key" not in tenant for tenant in response.json())


# FAIL-CLOSED CONFIGURATION

def test_missing_master_key_fails_closed(monkeypatch):
    monkeypatch.setattr(settings, "MASTER_API_KEY", "")

    response = client.get(
        "/v1/tenants",
        headers={"Authorization": "Bearer any-test-key"},
    )

    assert response.status_code == 503
