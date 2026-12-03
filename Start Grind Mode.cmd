@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org/en/download then reopen this file.
  pause
  exit /b 1
)
echo YOUR GRIND MODE
node scripts\launch.cjs start
pause
