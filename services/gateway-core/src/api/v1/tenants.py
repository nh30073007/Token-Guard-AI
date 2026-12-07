import hashlib
import secrets
import uuid

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ...core.security import verify_admin_key


router = APIRouter()


class TenantCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class TenantCreated(BaseModel):
    id: str
    name: str
    api_key: str
    rate_limit: int
    created_at: str


class TenantResponse(BaseModel):
    id: str
    name: str
    rate_limit: int
    created_at: str


# Temporary in-memory storage. Not persistent across restarts.
# Only the hash is stored; the raw API key is returned once at creation.
mock_tenants_db = []
mock_usage_db = {}


@router.post("/tenants", response_model=TenantCreated)
async def create_tenant(
    tenant: TenantCreate,
    admin: dict = Depends(verify_admin_key)
):
    tenant_id = str(uuid.uuid4())
    api_key = "tg_sk_" + secrets.token_urlsafe(32)
    hashed_key = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    created_at = datetime.now(timezone.utc).isoformat()
    rate_limit = 1000

    stored_tenant = {
        "id": tenant_id,
        "name": tenant.name,
        "hashed_key": hashed_key,
        "rate_limit": rate_limit,
        "created_at": created_at
    }

    mock_tenants_db.append(stored_tenant)
    mock_usage_db[tenant_id] = {
        "requests": 0,
        "tokens": 0
    }

    # Raw key is returned only in this creation response.
    return {
        "id": tenant_id,
        "name": tenant.name,
        "api_key": api_key,
        "rate_limit": rate_limit,
        "created_at": created_at
    }


@router.get("/tenants", response_model=List[TenantResponse])
async def list_tenants(
    admin: dict = Depends(verify_admin_key)
):
    return [
        {
            "id": tenant["id"],
            "name": tenant["name"],
            "rate_limit": tenant["rate_limit"],
            "created_at": tenant["created_at"]
        }
        for tenant in mock_tenants_db
    ]


@router.get("/tenants/{tenant_id}/usage")
async def get_tenant_usage(
    tenant_id: str,
    admin: dict = Depends(verify_admin_key)
):
    if tenant_id not in mock_usage_db:
        raise HTTPException(status_code=404, detail="Tenant not found")

    tenant = next(
        (item for item in mock_tenants_db if item["id"] == tenant_id),
        None
    )

    return {
        "tenant_id": tenant_id,
        "requests_used": mock_usage_db[tenant_id]["requests"],
        "tokens_used": mock_usage_db[tenant_id]["tokens"],
        "rate_limit": tenant["rate_limit"] if tenant else 0
    }
