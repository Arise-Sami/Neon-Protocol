@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required to build the desktop app.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm install
  if errorlevel 1 exit /b 1
)
call npm run dist:win
if errorlevel 1 exit /b 1
echo.
echo The portable Windows executable is in the dist folder.
pause
