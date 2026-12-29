@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  start "DIGICARD Local Server" /min cmd /k "cd /d ""%~dp0"" && node tools\serve-local.js"
  timeout /t 2 /nobreak >nul
  start "" "http://localhost:8000/"
  goto :eof
)
where py >nul 2>nul
if not errorlevel 1 (
  start "DIGICARD Local Server" /min cmd /k "cd /d ""%~dp0"" && py -m http.server 8000"
  timeout /t 2 /nobreak >nul
  start "" "http://localhost:8000/"
  goto :eof
)
where python >nul 2>nul
if not errorlevel 1 (
  start "DIGICARD Local Server" /min cmd /k "cd /d ""%~dp0"" && python -m http.server 8000"
  timeout /t 2 /nobreak >nul
  start "" "http://localhost:8000/"
  goto :eof
)
echo Node.js or Python 3 is not installed.
echo You can double-click index.html for the embedded offline storefront preview.
pause
