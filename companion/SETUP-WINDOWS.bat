@echo off
cd /d "%~dp0"
echo SPARK - one-time setup
echo Requires Python 3.10 or newer from python.org, with the Python launcher installed.
echo This creates a local virtual environment and installs the listed dependencies.
py -3 --version
if errorlevel 1 goto missing
py -3 -m venv .venv
if errorlevel 1 goto failed
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto failed
echo Setup finished. Run START-WINDOWS.bat next.
pause
exit /b 0
:missing
echo Python launcher not found. Install Python 3.10+ from python.org first.
pause
exit /b 1
:failed
echo Setup failed. Read the error above. No app has been started.
pause
exit /b 1
