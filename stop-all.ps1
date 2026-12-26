# Stop project services and release WSL RAM; all data mounts/volumes are preserved.
# -DevOnly keeps infrastructure; -DockerOnly keeps native apps/WSL; -Wsl stops WSL only.
# -All is a backward-compatible alias for the default full stop.
param([switch]$All, [switch]$DevOnly, [switch]$DockerOnly, [switch]$Wsl)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$distro = 'Ubuntu-24.04'
. (Join-Path $root 'scripts\wsl-command.ps1')
. (Join-Path $root 'scripts\dev-stack.ps1')

function Stop-Dev {
    Write-Host '[dev] Stopping project applications and their workers...' -ForegroundColor Yellow
    try { Disable-ProjectTask -Name 'Stock-LH-DailyRefresh' }
    finally { Stop-ProjectDevProcesses -Root $root }
}

function Stop-Keepalive {
    # Disable reattachment first. Stop holder clients only AFTER Docker has flushed.
    $task = Get-ScheduledTask -TaskName 'WSL-Distro-Keepalive' -ErrorAction SilentlyContinue
    if ($task) { Disable-ScheduledTask -InputObject $task -ErrorAction Stop | Out-Null }
}

function Get-RunningDistros {
    $result = Invoke-ProjectWslOnce -Arguments '--list --running --quiet' -TimeoutSec 20
    if (-not $result.Ok) { throw "Cannot list running WSL distributions: $($result.Output -join ' ')" }
    @($result.Output | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notmatch '^Windows Subsystem' })
}

function Stop-Docker {
    if ($distro -notin @(Get-RunningDistros)) {
        Write-Host "[docker] $distro is already stopped." -ForegroundColor Green
        return
    }
    $wslRoot = '/mnt/' + $root.Substring(0, 1).ToLowerInvariant() + $root.Substring(2).Replace('\', '/')
    $quotedRoot = "'" + $wslRoot.Replace("'", "'\''") + "'"
    $command = @"
set -e
if ! docker info >/dev/null 2>&1; then
    if ! pgrep -x dockerd >/dev/null; then
        echo 'Docker daemon is stopped.'
        exit 0
    fi
    echo 'Docker daemon is running but unresponsive.' >&2
    exit 1
fi
python3 $quotedRoot/scripts/stop-project-containers.py
"@
    Write-Host '[docker] Stopping all project profiles and standalone Airflow batches...' -ForegroundColor Yellow
    $result = Invoke-ProjectWsl -Command $command -TimeoutSec 120 -Retries 0
    $result.Output | ForEach-Object { Write-Host "  $_" }
    if (-not $result.Ok) { throw "Container stop failed (timeout=$($result.TimedOut), exit=$($result.ExitCode))." }
}

function Stop-WslVm {
    $task = Get-ScheduledTask -TaskName 'WSL-Distro-Keepalive' -ErrorAction SilentlyContinue
    if ($task) {
        try { Stop-ScheduledTask -InputObject $task -ErrorAction Stop }
        catch { Write-Host "[wsl] Cannot stop keepalive task: $_. Continuing with holder/distro shutdown." -ForegroundColor Yellow }
    }
    try { Stop-ProjectDevProcesses -Root $root -KeepaliveOnly }
    catch { Write-Host "[wsl] Holder stop failed: $_. Continuing with distro shutdown." -ForegroundColor Yellow }
    $running = @(Get-RunningDistros)
    if ($distro -in $running) {
        Write-Host "[wsl] Terminating $distro..." -ForegroundColor Yellow
        $result = Invoke-ProjectWslOnce -Arguments "--terminate $distro" -TimeoutSec 45
        if (-not $result.Ok) { Write-Host '[wsl] Terminate failed; trying VM shutdown if no unrelated distro is active.' -ForegroundColor Yellow }
    }
    # Never stop an unrelated distro just to reclaim this project's RAM.
    $others = @(Get-RunningDistros | Where-Object { $_ -ne $distro })
    if ($others.Count -eq 0) {
        $result = Invoke-ProjectWslOnce -Arguments '--shutdown' -TimeoutSec 45
        if (-not $result.Ok) { throw "WSL shutdown failed: $($result.Output -join ' ')" }
    } else {
        Write-Host "[wsl] Keeping other distributions running: $($others -join ', '). Shared VM RAM will remain." -ForegroundColor Yellow
    }
    if ($distro -in @(Get-RunningDistros)) { throw "$distro is still running." }
    if (@(Get-ProjectDevProcesses -Root $root -KeepaliveOnly).Count) { throw 'Project WSL keepalive holders are still running.' }
    if ($others.Count -eq 0) {
        $timer = [Diagnostics.Stopwatch]::StartNew()
        while ((Get-Process -Name 'vmmemWSL' -ErrorAction SilentlyContinue) -and $timer.Elapsed.TotalSeconds -lt 60) {
            Start-Sleep -Seconds 2
        }
        $memory = Get-Process -Name 'vmmemWSL' -ErrorAction SilentlyContinue
        if ($memory) { throw "WSL stopped but vmmemWSL still holds $([int](($memory | Measure-Object WorkingSet64 -Sum).Sum / 1MB)) MB." }
        Write-Host '[wsl] vmmemWSL released.' -ForegroundColor Green
    }
}

$lock = $null
try {
    if (([int]$DevOnly.IsPresent + [int]$DockerOnly.IsPresent + [int]$Wsl.IsPresent) -gt 1) {
        throw 'Choose only one of -DevOnly, -DockerOnly or -Wsl.'
    }
    $lock = Enter-ProjectStackLock -Wait
    if (-not $lock) { throw 'Another start/stop operation did not finish within 20 minutes.' }
    $errors = @()
    if (-not $DockerOnly -and -not $Wsl) {
        try { Stop-Dev } catch { $errors += "Dev: $_"; Write-Host "[dev] $_" -ForegroundColor Red }
    }
    if (-not $DevOnly -and -not $DockerOnly) {
        try { Stop-Keepalive } catch { $errors += "Keepalive: $_"; Write-Host "[wsl] $_" -ForegroundColor Red }
    }
    $dockerError = $null
    if (-not $DevOnly -and -not $Wsl) {
        try { Stop-Docker } catch { $dockerError = $_; Write-Host "[docker] $_" -ForegroundColor Yellow }
    }
    if (-not $DevOnly -and -not $DockerOnly) {
        try { Stop-WslVm } catch { $errors += "WSL: $_" }
        # A verified distro shutdown stops containers even if graceful Docker stop timed out.
    } elseif ($dockerError) { $errors += "Docker: $dockerError" }
    if ($errors.Count) { throw ($errors -join "`n") }
    Write-Host 'Done. Project services stopped; data preserved.' -ForegroundColor Green
    exit 0
} catch {
    Write-Host "[FAIL] $_" -ForegroundColor Red
    exit 1
} finally {
    if ($lock) { $lock.ReleaseMutex(); $lock.Dispose() }
}
