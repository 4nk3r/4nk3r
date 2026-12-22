@echo off
setlocal
cd /d "%~dp0"
set "NAME=AutoFACHMANN_Agent"
set "OUT=dist\%NAME%"

where python >nul 2>nul || (echo Python 3.11+ not found in PATH. & pause & exit /b 1)
if not exist ".venv" python -m venv .venv || goto :fail
call .venv\Scripts\activate.bat || goto :fail
python -m pip install --quiet --upgrade pip
python -m pip install --quiet -r requirements-dev.txt || goto :fail
python -m playwright install chromium || goto :fail

rem PyInstaller empties %OUT%. Keep the data of an earlier build first.
if exist "%OUT%" call :copydata "%OUT%" "build\userdata"

pyinstaller --noconfirm --onedir --windowed --name "%NAME%" ^
  --collect-all customtkinter --collect-all playwright --collect-all google.genai ^
  autofachmann_gui.py || goto :fail

call :copydata "%~dp0." "%OUT%"
if exist "build\userdata" call :copydata "build\userdata" "%OUT%"
if exist "build\userdata" rmdir /s /q "build\userdata"

echo.
echo Done: %OUT%\%NAME%.exe
if not defined CI pause
exit /b 0

:copydata
if not exist "%~2" mkdir "%~2"
for %%F in (app_config history_berichte filled_drafts_log hessen_ferien fes_11bm09_plan tagesnotizen) do (
  if exist "%~1\%%F.json" copy /y "%~1\%%F.json" "%~2\" >nul
)
if exist "%~1\browser_profile" xcopy /e /i /q /y "%~1\browser_profile" "%~2\browser_profile" >nul
exit /b 0

:fail
echo Build failed.
if not defined CI pause
exit /b 1
