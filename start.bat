@echo off
cd /d "%~dp0"

where node >nul 2>&1 || (
  echo Node.js is required. Install from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "app\package.json" (
  echo Missing app\package.json — open this script from the firecommand-mission-control folder.
  pause
  exit /b 1
)

cd /d "%~dp0app"

if not exist "node_modules\" (
  echo Installing npm packages ^(first run^)...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

REM Always pick port here — do not inherit a stale PORT from the environment (e.g. 3002).
if "%~1"=="" (set "PORT=3000") else (set "PORT=%~1")

REM If a previous dev server is still listening on this port, stop it so Node does not exit with EADDRINUSE.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$port=[int]$env:PORT; Get-NetTCPConnection -LocalPort $port -State Listen -EA SilentlyContinue | ForEach-Object { $p=Get-Process -Id $_.OwningProcess -EA SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force -EA SilentlyContinue } }"
timeout /t 1 /nobreak >nul

echo.
echo  FireCommand Mission Control
echo  http://localhost:%PORT%
echo  Keep this window open. Press Ctrl+C to stop.
echo.

set "NODE_ENV=development"
set "OPEN_BROWSER=1"
call npm run dev

set "EXITCODE=%ERRORLEVEL%"
if not "%EXITCODE%"=="0" (
  echo.
  echo Server exited with error.
  pause
)
exit /b %EXITCODE%
