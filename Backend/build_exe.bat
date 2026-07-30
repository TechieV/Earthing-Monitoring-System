@echo off
REM Builds EarthingMonitorBackend.exe from the FastAPI backend.
REM Run this from inside the Backend/ folder, in a Windows environment
REM with Python 3.10+ installed and on PATH.

python --version >nul 2>&1
if errorlevel 1 (
    echo Python is not installed or not available on PATH.
    echo Install Python 3.10+ and rerun this script.
    pause
    exit /b 1
)

python -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if errorlevel 1 (
    echo Python 3.10+ is required. Please install Python 3.10 or newer.
    pause
    exit /b 1
)

setlocal enabledelayedexpansion
set PACKAGE_DIR=%~dp0packages

echo Installing dependencies...
if exist "%PACKAGE_DIR%" (
    echo Found local wheel cache: "%PACKAGE_DIR%"
    python -m pip install --no-index --find-links "%PACKAGE_DIR%" -r requirements.txt
) else (
    python -m pip install -r requirements.txt
)

echo.
echo Building EarthingMonitorBackend.exe ...
python -m PyInstaller earthing_backend.spec

echo.
echo Done. Find the executable at: dist\EarthingMonitorBackend.exe
pause
