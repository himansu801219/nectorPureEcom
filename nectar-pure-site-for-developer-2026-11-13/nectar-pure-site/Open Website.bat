@echo off
title Nectar Pure website
cd /d "%~dp0"
set "URL=http://localhost:3000"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist ".env.local" copy ".env.example" ".env.local" >nul

if not exist "node_modules\next" (
  echo First run: installing the website's packages. This takes a few minutes...
  call npm install
  if errorlevel 1 (
    echo Installing failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

rem Already running? Just open the browser.
curl -s --max-time 5 "%URL%/manifest.webmanifest" 2>nul | findstr /c:"Nectar Pure" >nul
if not errorlevel 1 (
  start "" "%URL%"
  exit /b 0
)

rem Open the browser as soon as the site answers (up to 2 minutes).
start "" /b powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "$u='%URL%'; for($i=0;$i -lt 120;$i++){try{Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 60|Out-Null;Start-Process $u;break}catch{Start-Sleep 1}}"

echo.
echo  Nectar Pure is starting at %URL%
echo  Your browser will open by itself in a moment.
echo  Keep this window open while you use the site. Close it to stop the site.
echo.
call npm run dev -- -p 3000

echo.
echo The website stopped. If it says port 3000 is in use, close the other program using it.
pause
