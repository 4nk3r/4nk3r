@echo off
cd /d "%~dp0"
if not exist .venv\ready (
    py -3 -m venv .venv || goto fail
    .venv\Scripts\python -m pip install -r requirements.txt || goto fail
    echo ok> .venv\ready
)
start "" .venv\Scripts\pythonw -m crosshair_overlay
exit /b 0
:fail
echo Installation failed. Python 3.10 or newer is required: https://www.python.org/downloads/
pause
exit /b 1
