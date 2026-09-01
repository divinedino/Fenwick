@echo off
echo ==========================================
echo   Starting Fenwick - Development Mode
echo ==========================================
echo.

echo Starting Fenwick Backend Server (Hot Reload Enabled)...
cd /d "%~dp0backend"
start "Fenwick Backend Server" cmd /k "venv\Scripts\python.exe server.py"

echo Starting Fenwick Frontend Dev Server (Hot Reload Enabled)...
cd /d "%~dp0frontend"
start "Fenwick Frontend Dev Server" cmd /k "npm run dev"

echo.
echo Fenwick Development Servers are starting!
echo Backend API: http://localhost:8000
echo Frontend UI: http://localhost:3001
echo.
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak > nul
start http://localhost:3001