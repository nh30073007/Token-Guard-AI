import hashlib
import hmac

from fastapi import Header, HTTPException

from .config import settings


def _read_bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Authorization header required."
        )

    scheme, separator, token = authorization.partition(" ")

    if not separator or scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(
            status_code=401,
            detail="Invalid authorization header."
        )

    return token.strip()


async def verify_admin_key(
    authorization: str | None = Header(default=None)
) -> dict:
    token = _read_bearer_token(authorization)
    expected = settings.MASTER_API_KEY

    if not expected:
        raise HTTPException(
            status_code=503,
            detail="Admin authentication is not configured."
        )

    if not hmac.compare_digest(token, expected):
        raise HTTPException(
            status_code=401,
            detail="Invalid admin API key."
        )

    return {
        "id": "admin",
        "name": "Admin",
        "rate_limit": 999999
    }


async def verify_api_key(
    authorization: str | None = Header(default=None)
) -> dict:
    token = _read_bearer_token(authorization)
    expected = settings.MASTER_API_KEY

    if expected and hmac.compare_digest(token, expected):
        return {
            "id": "admin",
            "name": "Admin",
            "rate_limit": 999999
        }

    # Lazy import avoids a circular import during module initialization.
    from ..api.v1.tenants import mock_tenants_db

    hashed_token = hashlib.sha256(token.encode("utf-8")).hexdigest()

    for tenant in mock_tenants_db:
        stored_hash = tenant.get("hashed_key", "")

        if stored_hash and hmac.compare_digest(stored_hash, hashed_token):
            return {
                "id": tenant["id"],
                "name": tenant["name"],
                "rate_limit": tenant["rate_limit"]
            }

    raise HTTPException(
        status_code=401,
        detail="Invalid API key."
    )
