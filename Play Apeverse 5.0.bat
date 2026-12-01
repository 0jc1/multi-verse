@echo off
rem Apeverse 5.0 - double-click to play offline (no internet needed).
rem Starts a local game server on port 8150 and opens the game in your browser. Close this window to stop the server.
cd /d "%~dp0"
powershell -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort 8150 -ErrorAction SilentlyContinue) { Start-Process http://localhost:8150/index.html; exit 1 }"
if errorlevel 1 exit /b
echo Starting Apeverse 5.0 ... keep this window open while you play.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\serve.ps1" -Port 8150
