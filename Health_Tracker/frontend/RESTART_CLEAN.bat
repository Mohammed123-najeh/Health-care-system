@echo off
echo Clearing Metro bundler cache...
if exist ".expo" rmdir /s /q ".expo"
if exist "node_modules\.cache" rmdir /s /q "node_modules\.cache"
echo.
echo Starting Expo with cleared cache...
npx expo start --clear
