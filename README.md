# Aegis Gateway | Token Guard AI

An API gateway project for integrating AI model providers through a unified backend, with tenant management, request security controls, caching, usage tracking, and a Next.js command center.

**Repository:** https://github.com/nh30073007/Token-Guard-AI

## Overview

Aegis Gateway (Token Guard AI) is a development-stage AI gateway project. Its backend provides an OpenAI-compatible chat completion endpoint, tenant management endpoints, and a WebSocket interface. The frontend provides a web-based command center.

The repository is organized as a monorepo containing the gateway backend, frontend application, and a shared Python package.

## Features

- Unified chat completion endpoint for supported AI providers.
- Provider routing through the gateway.
- Bearer-token authentication for protected API requests.
- Tenant management and tenant-specific usage tracking.
- Tenant-aware semantic cache isolation.
- Request security controls, including PII-related guardrails and prompt-injection checks.
- Configurable CORS origins with wildcard-origin rejection.
- Provider request and token usage tracking.
- Redis integration for caching and ephemeral data.
- WebSocket endpoint for gateway events.
- Next.js-based command center interface.

Feature availability and behavior depend on the current implementation and configuration.

## Architecture

```text
Aegis Gateway
|
|-- services/
|   |-- gateway-core/          FastAPI backend
|   |   |-- src/api/v1/        API routes
|   |   |-- src/core/          Configuration and security
|   |   |-- src/domain/        Gateway domain components
|   |   |-- tests/             Backend tests
|   |
|   |-- command-center-ui/     Next.js frontend
|
|-- packages/
|   |-- aegis-common/          Shared Python package
|
|-- deploy/
|   |-- docker/
|       |-- docker-compose.dev.yml
|
|-- database/
|-- README.md
|-- .gitignore
|-- Makefile
```

## Technology Stack

### Backend
- Python 3.11 or newer
- FastAPI
- Uvicorn
- Pydantic and Pydantic Settings
- Redis
- HTTPX

### Frontend
- Next.js 16.4.6
- React 19.3.0
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Three.js and React Globe GL
- Lucide React

### Infrastructure
- Docker and Docker Compose
- PostgreSQL development service
- Redis 7

## API Reference

The backend currently registers the following routes:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Gateway health check |
| POST | `/v1/chat/completions` | Chat completion |
| POST | `/v1/tenants` | Create a tenant |
| GET | `/v1/tenants` | List tenants |
| GET | `/v1/tenants/{tenant_id}/usage` | Tenant usage information |
| WebSocket | `/v1/ws` | WebSocket connection |

Interactive API documentation is available at `http://localhost:8000/docs` when the backend is running.

## Prerequisites

- Python 3.11 or newer
- Node.js 20 or newer
- npm
- Docker Desktop with Docker Compose, for containerized development
- Git

## Configuration

The backend uses Pydantic Settings and supports the following environment variable names:

| Variable | Purpose |
|---|---|
| `APP_NAME` | Application name |
| `APP_VERSION` | Application version |
| `ENVIRONMENT` | Runtime environment |
| `DEBUG` | Debug setting |
| `MASTER_API_KEY` | Gateway master authentication key |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins |
| `REDIS_URL` | Redis connection URL |
| `DATABASE_URL` | Database connection URL |
| `OPENAI_API_KEY` | OpenAI provider credential |
| `GROQ_API_KEY` | Groq provider credential |
| `ANTHROPIC_API_KEY` | Anthropic provider credential |

Configure credentials through local environment variables or an appropriate local `.env` file. Never commit real credentials.

The Docker Compose development configuration expects a root-level `.env` file for the gateway service. Do not copy real credentials into documentation or source control.

## Backend Setup

Open PowerShell at the repository root:

```powershell
$Root = "C:\path\to\aegis-gateway"
Set-Location $Root

python -m venv .venv
.\.venv\Scripts\Activate.ps1

$env:PYTHONPATH = "$Root\packages\aegis-common;$env:PYTHONPATH"

Set-Location "$Root\services\gateway-core"
python -m pip install -e .
python -m pip install -e "$Root\packages\aegis-common"
uvicorn src.main:app --reload --host 127.0.0.1 --port 8000
```

Configure the required environment variables and make the configured Redis service available before running the application.

## Frontend Setup

Open another PowerShell terminal:

```powershell
Set-Location "C:\path\to\aegis-gateway\services\command-center-ui"
npm ci
npm run dev
```

The Next.js development server normally runs at `http://localhost:3000`.

Some frontend API connections currently reference `http://localhost:8000` directly. The frontend API configuration should be reviewed before deploying to another environment.

## Docker Development

From the repository root, configure the required root-level `.env` file first. Then run:

```powershell
docker compose -f deploy/docker/docker-compose.dev.yml up --build -d
```

The development Compose configuration defines four services:

| Service | Purpose |
|---|---|
| `db` | PostgreSQL/TimescaleDB development database |
| `redis` | Redis service |
| `gateway-core` | FastAPI gateway |
| `command-center-ui` | Next.js frontend |

Default development ports:

- Frontend: `http://localhost:3001`
- Backend: `http://localhost:8000`
- PostgreSQL: `localhost:5433`
- Redis: `localhost:6379`

Useful commands:

```powershell
# View service status
docker compose -f deploy/docker/docker-compose.dev.yml ps

# View logs
docker compose -f deploy/docker/docker-compose.dev.yml logs -f

# Stop services without deleting persistent volumes
docker compose -f deploy/docker/docker-compose.dev.yml down
```

**Development warning:** The supplied Compose configuration contains default PostgreSQL development credentials. Change these before using any shared environment. Do not expose the development configuration publicly.

## Testing

Backend tests use pytest.

Run from PowerShell:

```powershell
$Root = "C:\path\to\aegis-gateway"
$env:PYTHONPATH = "$Root\packages\aegis-common;$env:PYTHONPATH"
Set-Location "$Root\services\gateway-core"
python -m pytest .\tests -v
```

### Latest verified backend test result

**25 passed, 1 warning in 1.72 seconds.**

| Test module | Tests passed |
|---|---:|
| Authentication | 12 |
| Cache isolation | 5 |
| CORS security | 4 |
| Rate limiting | 1 |
| Usage tracking | 3 |

This result reflects the recorded verification run, not a guarantee about future changes.

## Security Considerations

- Do not commit `.env` files, provider credentials, API keys, or private certificates.
- Use strong, unique authentication credentials.
- Configure explicit CORS origins for the intended environment.
- Avoid exposing development database credentials or internal services.
- Review tenant authorization and isolation before deploying to a shared environment.
- Review logging and sensitive-data handling before production use.
- Use HTTPS and appropriate infrastructure-level access controls outside local development.
- Review all dependencies and deployment settings before public exposure.

## Current Status and Limitations

Aegis Gateway is an actively developed project with backend security hardening and automated backend tests in place.

The current verified test suite covers authentication, cache isolation, CORS security, rate limiting, and usage tracking.

The following areas still require further verification before a production deployment:

- End-to-end integration testing across all services.
- Database persistence and tenant lifecycle behavior.
- Production-grade secret management and deployment configuration.
- Frontend-to-backend integration across deployment environments.
- Operational monitoring, logging, and recovery procedures.
- Comprehensive authorization and multi-tenant security review.

The presence of a PostgreSQL service and a `DATABASE_URL` setting does not by itself establish that application data is persisted in PostgreSQL.

## License

No license information has been verified for this repository. Contact the repository owner before redistributing or reusing the project.

---

Developed as the Aegis Gateway / Token Guard AI project.
