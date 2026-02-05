@echo off
echo ========================================
echo Starting Redis Queue Worker
echo ========================================
echo.

REM Check if Redis is running
echo Checking Redis connection...
cd /d "%~dp0"
php artisan tinker --execute="echo Redis::ping();" >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: Redis is not running or not connected!
    echo.
    echo Please:
    echo 1. Start Redis server
    echo    - WSL: wsl -e sudo service redis-server start
    echo    - Or use Memurai/Docker
    echo.
    echo 2. Make sure .env has: QUEUE_CONNECTION=redis
    echo.
    pause
    exit /b 1
)

echo Redis is connected!
echo.
echo Queue Connection: redis
echo Timeout: 900 seconds (15 minutes)
echo.
echo Press Ctrl+C to stop the worker
echo.
echo ========================================
echo.

php artisan queue:work redis --timeout=900 --verbose
