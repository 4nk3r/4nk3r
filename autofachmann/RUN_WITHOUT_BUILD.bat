@echo off
cd /d "%~dp0"
if not exist ".venv" (
    python -m venv .venv || (echo Python 3.11+ not found. & pause & exit /b 1)
    .venv\Scripts\python -m pip install -r requirements.txt || (pause & exit /b 1)
    .venv\Scripts\python -m playwright install chromium || (pause & exit /b 1)
)
start "" .venv\Scripts\pythonw autofachmann_gui.py
