@echo off
echo ========================================
echo Install and Start Redis in WSL
echo ========================================
echo.

echo This will:
echo 1. Install Redis in WSL (if not installed)
echo 2. Start Redis service
echo 3. Test Redis connection
echo.
pause

echo.
echo Step 1: Checking if Redis is installed...
wsl -e which redis-server >nul 2>&1
if errorlevel 1 (
    echo Redis not found. Installing...
    echo.
    echo This may take a few minutes...
    wsl -e bash -c "sudo apt-get update && sudo apt-get install redis-server -y"
    if errorlevel 1 (
        echo.
        echo ERROR: Installation failed!
        echo.
        echo Please run manually in WSL:
        echo   wsl
        echo   sudo apt-get update
        echo   sudo apt-get install redis-server -y
        pause
        exit /b 1
    )
    echo.
    echo Redis installed successfully!
) else (
    echo Redis is already installed!
)

echo.
echo Step 2: Starting Redis service...
wsl -e sudo service redis-server start

echo.
echo Step 3: Testing Redis connection...
wsl -e redis-cli ping

echo.
echo Step 4: Enabling Redis to start automatically...
wsl -e sudo systemctl enable redis-server >nul 2>&1

echo.
echo ========================================
echo Redis Setup Complete!
echo ========================================
echo.
echo Redis should now be running.
echo.
echo Next steps:
echo 1. Update .env: QUEUE_CONNECTION=redis
echo 2. Test: php test-redis.php
echo 3. Start queue worker: php artisan queue:work redis --timeout=900
echo.
pause
