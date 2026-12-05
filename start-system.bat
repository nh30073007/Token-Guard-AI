@echo off
echo ==================================================
echo   Token Guard AI - Starting Full System
echo ==================================================

:: Go to project root directory
cd /d "%~dp0"

:: Stop any existing containers and remove volumes to ensure a clean state
echo [1/2] Stopping old containers and cleaning up...
docker-compose -f deploy/docker/docker-compose.dev.yml down -v

:: Build and start all services in detached mode
echo [2/2] Building and starting all services...
docker-compose -f deploy/docker/docker-compose.dev.yml up --build -d

echo ==================================================
echo   System is starting!
echo   Frontend: http://localhost:3001
echo   Backend API: http://localhost:8000/docs
echo ==================================================
pause