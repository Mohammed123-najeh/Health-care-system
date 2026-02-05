@echo off
echo ========================================
echo Enable Redis Queue
echo ========================================
echo.

cd /d "%~dp0"

REM Check if .env exists
if not exist .env (
    echo ERROR: .env file not found!
    echo Please create .env file first.
    pause
    exit /b 1
)

echo Step 1: Testing Redis connection...
php test-redis.php
echo.

echo Step 2: Updating .env file...
echo.

REM Backup .env
copy .env .env.backup >nul 2>&1
echo Created backup: .env.backup
echo.

REM Update QUEUE_CONNECTION
powershell -Command "(Get-Content .env) -replace '^QUEUE_CONNECTION=database', 'QUEUE_CONNECTION=redis' | Set-Content .env"
echo Updated: QUEUE_CONNECTION=redis
echo.

REM Update REDIS_CLIENT to predis (no extension needed)
powershell -Command "(Get-Content .env) -replace '^REDIS_CLIENT=phpredis', 'REDIS_CLIENT=predis' | Set-Content .env"
echo Updated: REDIS_CLIENT=predis
echo.

REM Add REDIS_DB if not exists
findstr /C:"REDIS_DB" .env >nul
if errorlevel 1 (
    echo REDIS_DB=0 >> .env
    echo Added: REDIS_DB=0
)

REM Add REDIS_CACHE_DB if not exists
findstr /C:"REDIS_CACHE_DB" .env >nul
if errorlevel 1 (
    echo REDIS_CACHE_DB=1 >> .env
    echo Added: REDIS_CACHE_DB=1
)

echo.
echo ========================================
echo Configuration Updated!
echo ========================================
echo.
echo Testing Redis connection again...
php test-redis.php
echo.

echo ========================================
echo Next Steps:
echo ========================================
echo.
echo 1. Make sure Redis server is running
echo    - WSL: wsl -e sudo service redis-server start
echo    - Memurai: Check Windows Services
echo.
echo 2. Start queue worker:
echo    php artisan queue:work redis --timeout=900 --verbose
echo.
echo    OR double-click: START_REDIS_QUEUE_WORKER.bat
echo.
echo 3. Verify:
echo    php artisan queue:check-status
echo.
pause
