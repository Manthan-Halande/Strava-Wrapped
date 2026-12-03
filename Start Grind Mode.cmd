@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org/en/download then reopen this file.
  pause
  exit /b 1
)
echo YOUR GRIND MODE
echo 1. Use on this PC only
echo 2. Use on this PC and a phone on the same Wi-Fi
choice /c 12 /n /m "Choose 1 or 2: "
if errorlevel 2 (node scripts\launch.cjs phone) else (node scripts\launch.cjs start)
pause
