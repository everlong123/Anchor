@echo off
setlocal
REM start-all.bat
REM Launch MySQL, MinIO, Airflow, backend and frontend, then open the web UI.
REM Services run in the background; see backend/logs/dev-*.log for output.

"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -ExecutionPolicy Bypass -NoProfile -File "%~dp0start-all.ps1" %*
set "result=%errorlevel%"
if not "%result%"=="0" (
    echo.
    echo Start failed. Read the error above and backend\logs\dev-*.log.
    if "%~1"=="" pause
)
exit /b %result%
