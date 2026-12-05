# ==========================================
# Token Guard AI - Developer Makefile
# ==========================================

.PHONY: up down logs build test clean

# Start all services in development mode
up:
	docker-compose -f deploy/docker/docker-compose.dev.yml up --build -d

# Stop all services
down:
	docker-compose -f deploy/docker/docker-compose.dev.yml down

# View logs for all services
logs:
	docker-compose -f deploy/docker/docker-compose.dev.yml logs -f

# Build all Docker images without starting
build:
	docker-compose -f deploy/docker/docker-compose.dev.yml build

# Run backend tests (when we add them later)
test:
	docker-compose -f deploy/docker/docker-compose.dev.yml exec gateway-core pytest

# Clean up volumes (Warning: deletes database data)
clean:
	docker-compose -f deploy/docker/docker-compose.dev.yml down -v