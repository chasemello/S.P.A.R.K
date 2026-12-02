@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 echo Run SETUP-WINDOWS.bat first.
 pause
 exit /b 1
)
echo Starting SPARK. Keep this window open. Press Ctrl+C to stop.
.venv\Scripts\python.exe run_windows.py
pause
