from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import uuid
import hashlib
from datetime import datetime

router = APIRouter()

class TenantCreate(BaseModel):
    name: str

class TenantResponse(BaseModel):
    id: str
    name: str
    api_key: str
    rate_limit: int
    created_at: str

# In-Memory Database (Replace with PostgreSQL in production)
mock_tenants_db = []
mock_usage_db = {}  # {tenant_id: {"requests": 0, "tokens": 0}}

@router.post("/tenants", response_model=TenantResponse)
async def create_tenant(tenant: TenantCreate):
    """Creates a new customer tenant with a unique API Key."""
    tenant_id = str(uuid.uuid4())
    api_key = f"tg_sk_{uuid.uuid4().hex[:24]}"
    hashed_key = hashlib.sha256(api_key.encode()).hexdigest()
    
    new_tenant = {
        "id": tenant_id,
        "name": tenant.name,
        "api_key": api_key,
        "hashed_key": hashed_key,
        "rate_limit": 1000,
        "created_at": datetime.now().isoformat()
    }
    mock_tenants_db.append(new_tenant)
    mock_usage_db[tenant_id] = {"requests": 0, "tokens": 0}
    
    return new_tenant

@router.get("/tenants", response_model=List[TenantResponse])
async def list_tenants():
    """Lists all active tenants."""
    return mock_tenants_db

@router.get("/tenants/{tenant_id}/usage")
async def get_tenant_usage(tenant_id: str):
    """Returns the total requests and tokens used by a tenant."""
    if tenant_id not in mock_usage_db:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return {
        "tenant_id": tenant_id,
        "requests_used": mock_usage_db[tenant_id]["requests"],
        "tokens_used": mock_usage_db[tenant_id]["tokens"],
        "rate_limit": 1000
    }