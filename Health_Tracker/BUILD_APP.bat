@echo off
cls
echo ========================================
echo    Build Development App for Notifications
echo ========================================
echo.
echo This will build your app so notifications work!
echo.
echo NOTE: You MUST use this built app (not Expo Go)
echo Notifications will NOT work in Expo Go.
echo.
echo ========================================
echo.

cd Health_Tracker\frontend

echo Checking EAS CLI...
where eas >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo EAS CLI not found. Installing...
    call npm install -g eas-cli
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo ERROR: Failed to install EAS CLI
        echo Please install manually: npm install -g eas-cli
        pause
        exit /b 1
    )
)

echo.
echo EAS CLI found!
echo.

echo Checking if logged in...
eas whoami >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Not logged in. Please login...
    call eas login
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo ERROR: Login failed
        pause
        exit /b 1
    )
)

echo.
echo Starting build process...
echo This will take 10-20 minutes for the first build.
echo.
echo IMPORTANT:
echo - You will get a download link when build completes
echo - Download the APK on your phone
echo - Install it and use THAT app (not Expo Go)
echo.
pause

echo.
echo Building for Android...
call eas build --profile development --platform android

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo    BUILD COMPLETE!
    echo ========================================
    echo.
    echo Next steps:
    echo 1. Check the link above for download
    echo 2. Download APK on your phone
    echo 3. Install it
    echo 4. Use that app instead of Expo Go
    echo 5. Notifications will now work! 
    echo.
) else (
    echo.
    echo ========================================
    echo    BUILD FAILED
    echo ========================================
    echo.
    echo Please check the error messages above.
    echo.
)

pause
