@echo off
echo ========================================
echo Redis Installation Helper for Windows
echo ========================================
echo.

echo Choose installation method:
echo.
echo 1. WSL2 (Recommended - Linux Redis)
echo 2. Memurai (Windows Native - Redis compatible)
echo 3. Docker (If you have Docker installed)
echo.
set /p choice="Enter choice (1-3): "

if "%choice%"=="1" goto wsl
if "%choice%"=="2" goto memurai
if "%choice%"=="3" goto docker
goto end

:wsl
echo.
echo ========================================
echo Installing Redis via WSL2
echo ========================================
echo.
echo Step 1: Installing WSL2 (if not already installed)...
wsl --install
echo.
echo Step 2: After restart, open WSL and run:
echo    sudo apt-get update
echo    sudo apt-get install redis-server -y
echo    sudo service redis-server start
echo    redis-cli ping
echo.
echo Step 3: To start Redis in WSL:
echo    wsl -e sudo service redis-server start
echo.
pause
goto end

:memurai
echo.
echo ========================================
echo Installing Memurai (Redis for Windows)
echo ========================================
echo.
echo 1. Opening Memurai download page...
start https://www.memurai.com/get-memurai
echo.
echo 2. Download and install Memurai
echo 3. It will start automatically as a Windows service
echo 4. Test with: redis-cli ping
echo.
pause
goto end

:docker
echo.
echo ========================================
echo Installing Redis via Docker
echo ========================================
echo.
echo Run this command:
echo    docker run -d -p 6379:6379 --name redis redis:latest
echo.
echo To start Redis:
echo    docker start redis
echo.
echo To test:
echo    docker exec -it redis redis-cli ping
echo.
pause
goto end

:end
echo.
echo After installing Redis, update your .env file:
echo    QUEUE_CONNECTION=redis
echo    REDIS_CLIENT=predis
echo.
echo Then test with:
echo    php artisan tinker
echo    >>> Redis::ping()
echo.
