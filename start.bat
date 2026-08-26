@echo off
setlocal

cd /d "%~dp0"

echo [1/3] Checking Frontend...
if not exist "frontend\node_modules\" (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

echo [2/3] Checking Backend...
if not exist "venv\" (
    echo Creating Python virtual environment...
    py -m venv venv
    call venv\Scripts\activate.bat
    pip install -r backend\requirements.txt
) else (
    call venv\Scripts\activate.bat
)

echo [3/3] Starting Services...
start cmd /c "cd frontend && npm run dev"
echo Starting FastAPI Backend...
uvicorn backend.main:app --reload
