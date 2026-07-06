@echo off
echo ==========================================
echo   Fenwick Setup Script
echo ==========================================

echo.
echo [1/3] Setting up Python backend...
cd /d %~dp0backend

if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing Python dependencies...
pip install -r requirements.txt

echo.
echo [2/3] Setting up Frontend...
cd /d %~dp0frontend

echo Installing Node.js dependencies...
npm install

echo.
echo [3/3] Checking Ollama...
ollama --version >nul 2>&1
if %errorlevel% == 0 (
    echo Ollama found! Pulling recommended models...
    ollama pull llama3.2:3b
    ollama pull nomic-embed-text
) else (
    echo WARNING: Ollama not found. Install from https://ollama.com
)

echo.
echo ==========================================
echo   Setup complete!
echo   Run start.bat to launch Fenwick
echo ==========================================
pause
