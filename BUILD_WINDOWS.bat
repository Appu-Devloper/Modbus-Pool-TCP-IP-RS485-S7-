@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0build_windows.ps1"
if errorlevel 1 (
    echo.
    echo Build failed. Read the error above and try again.
    pause
    exit /b 1
)
echo.
echo Share release\ModbusUtility-Windows-Installer.zip with users.
start "" "%~dp0release"
pause
