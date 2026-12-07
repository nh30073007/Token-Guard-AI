from fastapi.testclient import TestClient

from src.main import app


def test_cors_does_not_allow_wildcard_origin():
    middleware = [
        item for item in app.user_middleware
        if item.cls.__name__ == "CORSMiddleware"
    ]

    assert middleware, "CORS middleware is missing"

    options = middleware[0].kwargs

    assert "*" not in options.get("allow_origins", [])


def test_cors_does_not_allow_all_methods():
    middleware = [
        item for item in app.user_middleware
        if item.cls.__name__ == "CORSMiddleware"
    ]

    options = middleware[0].kwargs

    assert "*" not in options.get("allow_methods", [])


def test_cors_does_not_allow_all_headers():
    middleware = [
        item for item in app.user_middleware
        if item.cls.__name__ == "CORSMiddleware"
    ]

    options = middleware[0].kwargs

    assert "*" not in options.get("allow_headers", [])


def test_untrusted_origin_is_not_granted_cors_access():
    client = TestClient(app)

    response = client.options(
        "/v1/chat/completions",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type"
        }
    )

    assert "access-control-allow-origin" not in response.headers
