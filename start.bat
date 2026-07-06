@echo off
echo ==========================================
echo   Starting Fenwick - Assessment Chatbot
echo ==========================================

echo.
echo [1/2] Starting Backend (FastAPI)...
start "Fenwick Backend" cmd /k "cd /d %~dp0backend && python server.py"

echo.
echo [2/2] Starting Frontend (React)...
timeout /t 2 /nobreak > nul
start "Fenwick Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers are starting...
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak > nul
start http://localhost:3000
