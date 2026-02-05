@echo off
echo Starting Queue Worker...
echo.
echo Queue Connection: database
echo Timeout: 900 seconds (15 minutes)
echo.
echo Press Ctrl+C to stop the worker
echo.
cd /d "%~dp0"
php artisan queue:work database --timeout=900 --verbose
