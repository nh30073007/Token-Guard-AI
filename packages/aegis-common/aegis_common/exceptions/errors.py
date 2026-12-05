from typing import Any, Dict, Optional
from fastapi import HTTPException, status

class TokenGuardError(HTTPException):
    """Base exception for all Token Guard AI errors."""
    def __init__(
        self, 
        status_code: int, 
        message: str, 
        error_code: str, 
        details: Optional[Dict[str, Any]] = None
    ):
        super().__init__(
            status_code=status_code,
            detail={
                "error": {
                    "message": message,
                    "type": error_code,
                    "param": None,
                    "code": error_code,
                    "details": details or {}
                }
            }
        )

class ProviderError(TokenGuardError):
    """Raised when an upstream LLM provider fails."""
    def __init__(self, provider: str, message: str):
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            message=f"Provider {provider} error: {message}",
            error_code="provider_error"
        )

class RateLimitError(TokenGuardError):
    """Raised when tenant exceeds their rate limit."""
    def __init__(self):
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            message="Rate limit exceeded. Please try again later.",
            error_code="rate_limit_exceeded"
        )

class SecurityViolationError(TokenGuardError):
    """Raised when prompt injection or severe PII violation is detected."""
    def __init__(self, reason: str):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            message=f"Security violation: {reason}",
            error_code="security_violation"
        )