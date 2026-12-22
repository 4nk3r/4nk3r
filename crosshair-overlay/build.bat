@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe py -3 -m venv .venv || goto fail
.venv\Scripts\python -m pip install -r requirements.txt pyinstaller || goto fail
.venv\Scripts\python -m PyInstaller --noconfirm --clean --windowed --name CrosshairOverlay --paths . crosshair_overlay\__main__.py || goto fail
echo Done: dist\CrosshairOverlay\CrosshairOverlay.exe
pause
exit /b 0
:fail
echo Build failed.
pause
exit /b 1
