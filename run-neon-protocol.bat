@echo off
setlocal
cd /d "%~dp0"

set "PYTHON_CMD="
where py >nul 2>nul
if not errorlevel 1 set "PYTHON_CMD=py"
if not defined PYTHON_CMD (
    where python >nul 2>nul
    if not errorlevel 1 set "PYTHON_CMD=python"
)

if not defined PYTHON_CMD (
    echo Python was not found.
    echo Install Python from python.org, then run this file again.
    pause
    exit /b 1
)

start "Neon Protocol Server" /min %PYTHON_CMD% -m http.server 4173

timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:4173/"

echo Neon Protocol is running in your browser.
echo Keep the server window open while you play.
echo Close the "Neon Protocol Server" window to stop the game server.
