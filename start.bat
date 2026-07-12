@echo off
echo ==========================================
echo   Starting Fenwick - Assessment Chatbot
echo ==========================================
echo.

REM Check if frontend build exists, build it if not
if not exist "%~dp0frontend\dist\index.html" (
    echo Frontend build not found. Building now...
    pushd "%~dp0frontend"
    call npm run build
    popd
    echo.
)

echo Starting Fenwick server...
cd /d "%~dp0backend"
start "Fenwick Server" cmd /k "venv\Scripts\python.exe server.py"

echo.
echo Fenwick is starting at http://localhost:8000
echo.
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak > nul
start http://localhost:8000