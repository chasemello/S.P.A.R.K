@echo off
cd /d "%~dp0"
echo SPARK - build React and the Windows x64 VST3
echo Read README.md and review scripts/build-windows.ps1 before running.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\build-windows.ps1"
if errorlevel 1 echo Build failed. Read the first error above.
pause
