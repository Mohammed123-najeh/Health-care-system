@echo off
echo ========================================
echo Starting Redis in WSL
echo ========================================
echo.

echo Starting Redis server in WSL...
wsl -e sudo service redis-server start

echo.
echo Testing Redis connection...
wsl -e redis-cli ping

echo.
echo ========================================
echo Redis Status
echo ========================================
echo.
echo If you see "PONG" above, Redis is running!
echo.
echo To check Redis status:
echo   wsl -e sudo service redis-server status
echo.
echo To stop Redis:
echo   wsl -e sudo service redis-server stop
echo.
pause
