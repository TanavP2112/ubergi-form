@echo off
REM UberGI Development Startup Script for Windows
REM This script starts both the backend and frontend servers

echo Starting UberGI Development Environment...

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed. Please install Python 3.7+ first.
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js 14+ first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Start backend
echo 🔧 Starting backend server...
cd backend

REM Check if virtual environment exists
if not exist "venv" (
    echo 📦 Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Install requirements
echo 📦 Installing Python dependencies...
pip install -r requirements.txt

REM Start backend in background
echo 🚀 Starting Flask backend on http://localhost:5000
start "Backend Server" python backend.py

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Go back to root directory
cd ..

REM Start frontend
echo 🎨 Starting frontend server...
echo 🚀 Starting React frontend on http://localhost:3000
start "Frontend Server" npm start

echo.
echo 🎉 UberGI is starting up!
echo.
echo 📊 Backend: http://localhost:5000
echo 🎨 Frontend: http://localhost:3000
echo.
echo Press any key to stop both servers...
pause >nul

REM Stop the servers (this is a simple approach - in production you'd want more sophisticated process management)
taskkill /f /im python.exe >nul 2>&1
taskkill /f /im node.exe >nul 2>&1

echo ✅ Servers stopped
pause 