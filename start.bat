@echo off
REM Double-click launcher: bypasses PowerShell script-execution policy for this one run only.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
pause
