@echo off
setlocal
REM stop-all.bat
REM Stops backend, frontend, refresh tasks, Docker and WSL by default.
REM
REM Extra flags are passed through to stop-all.ps1:
REM   stop-all.bat -DevOnly      keep Docker and WSL running
REM   stop-all.bat -All          same as no flags (backward compatible)
REM   stop-all.bat -Wsl    just terminate the WSL VM (frees vmmemWSL RAM)
REM   stop-all.bat -DockerOnly   just stop the docker containers
REM
REM No -All flag is needed. Database and MinIO data are preserved.

"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -ExecutionPolicy Bypass -NoProfile -File "%~dp0stop-all.ps1" %*
set "result=%errorlevel%"
if not "%result%"=="0" (
    echo.
    echo Stop failed. Read the error above; some services may still be running.
    if "%~1"=="" pause
)
exit /b %result%
