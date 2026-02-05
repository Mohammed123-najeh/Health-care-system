@echo off
cls
echo ========================================
echo    Laravel Backend Server Startup
echo ========================================
echo.
echo Starting server on: http://0.0.0.0:8000
echo Accessible at: http://192.168.10.107:8000
echo.
echo IMPORTANT:
echo - Keep this window OPEN while using the app
echo - Your React Native app will connect to this server
echo - Press Ctrl+C to stop the server
echo ========================================
echo.

cd Health_Tracker\frontend\backend

php artisan serve --host=0.0.0.0 --port=8000

pause

