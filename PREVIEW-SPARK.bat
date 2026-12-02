@echo off
cd /d "%~dp0"
echo SPARK - React interface preview only. This does not build the FL Studio plugin.
echo First use downloads the npm dependencies listed in ui/package-lock.json.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\dev-ui.ps1"
pause
