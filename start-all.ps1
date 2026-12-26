# start-all.ps1
# Start MySQL, MinIO and Airflow in WSL, with the API and web on Windows.
# The launcher exits after checking readiness. Services run in the background;
# their console output is in backend/logs/dev-backend.log and dev-frontend.log.
#
# CÁCH DÙNG:
#   cd D:\School\kltn\stock-lakehouse-ai
#   powershell -ExecutionPolicy Bypass -File .\start-all.ps1
# Hoặc double-click start-all.bat
#
# Use -RebuildBatch after changing code or dependencies packaged into the Airflow batch image.
# Opens http://127.0.0.1:5173 when ready. Stop everything: .\stop-all.ps1

# param khai báo đầu vào. Tham số kiểu switch được bật bằng cách ghi tên cờ khi chạy, ví dụ -NoBrowser.
param([switch]$RebuildBatch, [switch]$NoBrowser)

$ErrorActionPreference = "Stop"
$root      = $PSScriptRoot
$backend   = Join-Path $root "backend"
$frontend  = Join-Path $root "frontend"
$venvPy    = Join-Path $backend  ".venv\Scripts\python.exe"
$backendPort  = 8000
$frontendPort = 5173
$airflowUrl = "http://127.0.0.1:8088"
. (Join-Path $root "scripts\wsl-command.ps1")
. (Join-Path $root "scripts\dev-stack.ps1")

function Start-Keepalive {
    $task = Get-ScheduledTask -TaskName 'WSL-Distro-Keepalive' -ErrorAction SilentlyContinue
    if ($task) {
        if ($task.State -eq 'Disabled') {
            Enable-ScheduledTask -InputObject $task -ErrorAction Stop | Out-Null
        }
        if ($task.State -ne 'Running') {
            Start-ScheduledTask -InputObject $task -ErrorAction Stop
        }
    } elseif (-not @(Get-ProjectDevProcesses -Root $root -KeepaliveOnly).Count) {
        Start-Process -FilePath 'wscript.exe' -ArgumentList "`"$(Join-Path $backend 'scripts\wsl_keepalive.vbs')`"" -WindowStyle Hidden -ErrorAction Stop
    }
}

# Đổi tên nhật ký cũ trước khi dịch vụ mở nhật ký mới, kể cả khi tiến trình cũ còn giữ tệp.
function Release-LogFiles {
    <#
    The dev logs are opened in APPEND mode by the backend and the frontend.
    A worker process that outlived its parent keeps that handle open, and
    Windows then refuses to let the next process open the same file for
    appending - the new service dies silently with no error in any log.

    Symptom seen on 23/11/2026: `start-all.ps1` printed
    "[WARN] Backend did not start within 120s" while `dev-backend.log` had
    not been touched since two days earlier and no error was logged anywhere.
    The cause was 17 orphaned `multiprocessing.spawn` workers still holding
    the file.

    Rotating the log to a timestamped sibling and starting a fresh file
    releases the handle without losing any history.
    #>
    param([string]$LogDir)

    foreach ($name in @("dev-backend.log", "dev-frontend.log")) {
        $path = Join-Path $LogDir $name
        if (-not (Test-Path -LiteralPath $path)) { continue }

        $locked = $false
        try {
            $fs = [System.IO.File]::Open($path, 'Open', 'ReadWrite', 'None')
            $fs.Close()
        } catch {
            $locked = $true
        }
        if (-not $locked) { continue }

        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
        $backup = Join-Path $LogDir ("{0}.{1}.old" -f $name, $stamp)
        try {
            Move-Item -LiteralPath $path -Destination $backup -Force -ErrorAction Stop
            Write-Host "  [log] '$name' was held by an old process - rotated to $(Split-Path $backup -Leaf)" -ForegroundColor Yellow
        } catch {
            throw "Cannot release '$name' for the new service: $_"
        }
    }
}

# Tìm tên tiến trình đang lắng nghe ở cổng được hỏi. param([int]$Port) nhận số cổng dưới dạng số nguyên.
function Get-PortOwner {
    # Returns the name of the process listening on $Port, or $null.
    # Used to tell "our uvicorn is up" apart from "something else already
    # holds this port" (e.g. the backend container publishing 8000:8000).
    param([int]$Port)
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if (-not $conns) { return $null }
        $names = @()
        foreach ($c in $conns) {
            $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
            if ($p) { $names += $p.ProcessName }
        }
        if (-not $names) { return $null }
        return ($names | Select-Object -Unique) -join ","
    } catch {
        return $null
    }
}

# Thử kết nối đến cổng trong khoảng thời gian cho phép. Khi người gọi truyền tên tiến trình, kiểm tra cả
# tiến trình sở hữu cổng.
function Wait-Port {
    param([int]$Port, [string]$Name, [int]$TimeoutSec = 30, [string]$ExpectProcess = "")
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    while ($sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
        Assert-ProjectServicesRunning -Services $services
        $client = New-Object System.Net.Sockets.TcpClient
        try {
            $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
            $ok = $iar.AsyncWaitHandle.WaitOne(500, $false)
            if ($ok) {
                # A completed async connect may have FAILED. EndConnect must
                # succeed before the port can be reported as listening.
                $client.EndConnect($iar)
                $client.Close()
                if ($ExpectProcess) {
                    $owner = Get-PortOwner -Port $Port
                    if ($owner -and $owner -notmatch $ExpectProcess) {
                        # Something else already owns this port - almost always
                        # a container. The local service cannot have bound it.
                        Write-Host "  [FAIL] :$Port is held by '$owner', not $ExpectProcess" -ForegroundColor Red
                        return $false
                    }
                }
                Write-Host "  [OK] $Name listening on :$Port ($([int]$sw.Elapsed.TotalSeconds)s)" -ForegroundColor Green
                return $true
            }
            $client.Close()
        } catch { try { $client.Close() } catch {} }
        Start-Sleep -Milliseconds 500
    }
    Write-Host "  [WARN] $Name did not start within ${TimeoutSec}s" -ForegroundColor Red
    return $false
}

# Chờ backend báo sẵn sàng trước khi mở giao diện.
function Wait-Ready {
    param([int]$TimeoutSec = 120)
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $lastError = "API not responding"
    while ($sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
        Assert-ProjectServicesRunning -Services $services
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 5
            $storage = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/pipeline/storage/status" -TimeoutSec 10
            if ($storage.backend -ne "minio") {
                Write-Host "  [FAIL] API is using '$($storage.backend)' storage; MinIO is required. Check backend/logs/." -ForegroundColor Red
                return $false
            }
            $status = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/system/status" -TimeoutSec 30
            $web = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -UseBasicParsing -TimeoutSec 5
            $proxy = Invoke-RestMethod -Uri "http://127.0.0.1:5173/api/v1/health" -TimeoutSec 5
            if ($health.data.status -eq "ok" -and $status.data.mysql.status -eq "connected" -and $storage.available -and $web.StatusCode -eq 200 -and $proxy.data.status -eq "ok") {
                Write-Host "  [OK] API, MySQL, MinIO and web (including API proxy) are ready" -ForegroundColor Green
                return $true
            }
            $lastError = "MySQL=$($status.data.mysql.status), storage=$($storage.available)"
        } catch {
            $lastError = $_.Exception.Message
        }
        Start-Sleep -Seconds 2
    }
    Write-Host "  [FAIL] Backend dependencies are not ready: $lastError" -ForegroundColor Red
    return $false
}

# Thử đọc trạng thái Airflow nhiều lần để chờ dịch vụ sẵn sàng.
function Wait-Airflow {
    param([int]$TimeoutSec = 120)
    $checkDags = Get-Content -LiteralPath (Join-Path $root 'orchestration\check_dags.py') -Raw -Encoding UTF8
    $lastError = 'Airflow is not responding'
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    while ($timer.Elapsed.TotalSeconds -lt $TimeoutSec) {
        Assert-ProjectServicesRunning -Services $services
        try {
            $health = Invoke-RestMethod -Uri "$airflowUrl/health" -TimeoutSec 5 -ErrorAction Stop
            if ($health.metadatabase.status -eq "healthy" -and $health.scheduler.status -eq "healthy") {
                $check = Invoke-ProjectWsl -Command "docker exec -i stock-lakehouse-airflow python - <<'PY'`n$checkDags`nPY" -TimeoutSec 30 -Retries 0
                if ($check.Ok) {
                    if ($check.Output -contains 'lakehouse_daily paused') {
                        Write-Warning 'lakehouse_daily is paused. Scheduled price updates are disabled in Airflow.'
                    }
                    Write-Host "  [OK] Airflow scheduler, metadata, DAG imports and lakehouse_daily are ready." -ForegroundColor Green
                    return $true
                }
                $lastError = if ($check.TimedOut) { 'DAG import check timed out' } else { ($check.Output | Select-Object -Last 3) -join ' ' }
                # A broken source file will not recover by waiting for the scheduler.
                if ($check.ExitCode -eq 2) { break }
            } else {
                $lastError = "metadata=$($health.metadatabase.status), scheduler=$($health.scheduler.status)"
            }
        } catch {
            $lastError = $_.Exception.Message
        }
        Start-Sleep -Seconds 2
    }
    Write-Host "  [FAIL] Airflow is not ready: $lastError" -ForegroundColor Red
    return $false
}

# Khởi chạy các dịch vụ hạ tầng bằng Docker Compose, có kiểm tra trạng thái tác vụ Airflow trước khi
# thay đổi.
function Start-ComposeInfra {
    Write-Host "[docker] Starting MySQL, MinIO and Airflow..." -ForegroundColor Cyan
    $probe = Invoke-ProjectWsl -Command 'true' -TimeoutSec 20 -Retries 1
    if (-not $probe.Ok) {
        if ($probe.TimedOut) {
            throw 'WSL is not responding. Retry start-all later. Use stop-all only when it is safe to interrupt jobs in Ubuntu-24.04.'
        }
        throw "WSL startup failed: $($probe.Output -join ' ')"
    }
    # A fresh monitor snapshot means Compose must preserve the active scheduler and its dependencies.
    $preserve = ''
    $monitor = Get-Item -LiteralPath (Join-Path $backend 'logs\monitor\airflow.json') -ErrorAction SilentlyContinue
    if (-not $startedInfra -and $monitor -and $monitor.LastWriteTimeUtc -gt [DateTime]::UtcNow.AddMinutes(-1)) {
        $run = Get-Content -LiteralPath $monitor.FullName -Raw | ConvertFrom-Json
        if ($run.state -in 'running','queued') {
            if ($RebuildBatch) { throw "Airflow run $($run.run_id) is active. Retry -RebuildBatch after it finishes." }
            $preserve = '--no-recreate'
        }
    }
    $wslRoot = "/mnt/" + $root.Substring(0, 1).ToLowerInvariant() + $root.Substring(2).Replace('\', '/')
    $wslRoot = "'" + $wslRoot.Replace("'", "'\''") + "'"
    # Use one WSL session for Compose and address discovery to avoid flaky reconnects.
    $buildBatch = if ($RebuildBatch) { 'docker compose --profile orchestration build batch-init' } else {
        'docker image inspect stock-lakehouse-backend:latest >/dev/null 2>&1 || docker compose --profile orchestration build batch-init'
    }
    $startInfra = @"
set -e
cd $wslRoot
systemctl start docker
timeout 30 sh -c 'until docker info >/dev/null 2>&1; do sleep 1; done'
docker compose --profile '*' stop --timeout 20 backend frontend scheduler
$buildBatch
docker compose --profile orchestration up -d $preserve airflow airflow-status
ip -4 -o addr show eth0 | tr -s ' ' | cut -d' ' -f4 | cut -d/ -f1
hostname -I
"@
    $infraStart = Invoke-ProjectWsl -Command $startInfra -TimeoutSec 900 -Retries 0
    if (-not $infraStart.Ok) {
        $infraStart.Output | ForEach-Object { Write-Host "  $_" -ForegroundColor DarkGray }
        if ($infraStart.TimedOut) {
            Write-Host "  [FAIL] Compose timed out starting Airflow and its dependencies." -ForegroundColor Red
        } else {
            Write-Host "  [FAIL] Compose up returned exit $($infraStart.ExitCode)." -ForegroundColor Red
        }
        throw 'Infrastructure startup failed; see Compose output above.'
    }

    # Prefer eth0 for host-networked MinIO, then fall back to non-Docker addresses.
    $wslHostIp = $infraStart.Output | Where-Object { $_ -match '^\d+\.\d+\.\d+\.\d+$' } | Select-Object -First 1
    if (-not $wslHostIp) {
        $wslHostIp = (($infraStart.Output -join " ") -split '\s+' |
            Where-Object { $_ -match '^\d+\.\d+\.\d+\.\d+$' -and $_ -notmatch '^172\.(1[0-9]|2[0-9])\.' } |
            Select-Object -First 1)
    }
    if (-not $wslHostIp) {
        throw 'Cannot determine the current WSL IP address.'
    }
    Write-Host "  [OK] WSL host address: $wslHostIp" -ForegroundColor Green

    # MinIO has no Compose healthcheck. Confirm it is reachable from Windows
    # before starting an API which would otherwise cache a local-storage fallback.
    $minioReady = $false
    $minioWait = [System.Diagnostics.Stopwatch]::StartNew()
    while ($minioWait.Elapsed.TotalSeconds -lt 60) {
        try {
            $response = Invoke-WebRequest -Uri "http://${wslHostIp}:9000/minio/health/ready" -UseBasicParsing -TimeoutSec 4
            if ($response.StatusCode -eq 200) { $minioReady = $true; break }
        } catch {}
        Start-Sleep -Seconds 2
    }
    if (-not $minioReady) {
        throw "MinIO is not reachable at ${wslHostIp}:9000 from Windows."
    }
    Write-Host "  [OK] MinIO is ready at ${wslHostIp}:9000" -ForegroundColor Green
    return $wslHostIp
}

# Khởi chạy dịch vụ ở nền và chuyển đầu ra cùng thông báo lỗi vào tệp nhật ký được truyền vào.
function Start-Window {
    param(
        [string]$Title,
        [string]$Command,
        [string]$LogPath
    )
    # Only show errors appended during this launch, even when reusing a log.
    $offset = 0
    if (Test-Path -LiteralPath $LogPath) { $offset = (Get-Item -LiteralPath $LogPath).Length }
    $process = Start-Process -FilePath "cmd.exe" -PassThru `
        -ArgumentList "/D", "/C", "title $Title && $Command >> `"$LogPath`" 2>&1" `
        -WindowStyle Hidden -ErrorAction Stop
    return [pscustomobject]@{ Name = $Title; Process = $process; LogPath = $LogPath; LogOffset = $offset }
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Anchor - Dev Stack Launcher  " -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Backend:  http://127.0.0.1:$backendPort"      -ForegroundColor Gray
Write-Host "  Frontend: http://127.0.0.1:$frontendPort"     -ForegroundColor Gray
Write-Host "  Agent UI: http://127.0.0.1:$frontendPort/agent" -ForegroundColor Gray
Write-Host "  Airflow:  $airflowUrl" -ForegroundColor Gray
Write-Host ""

if (-not (Test-Path $venvPy)) {
    Write-Host "[ERROR] Backend venv not found: $venvPy" -ForegroundColor Red
    Write-Host "        Create it first: cd backend && python -m venv .venv && .venv\Scripts\pip install -r requirements.txt" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue) -or
    -not (Test-Path -LiteralPath (Join-Path $frontend "node_modules\.bin\vite.cmd"))) {
    Write-Host "[ERROR] npm or Vite missing. Check Node.js and run 'npm install' in frontend/." -ForegroundColor Red
    exit 1
}

# Both launchers would otherwise stop each other's new processes on the same ports.
$launcherLock = Enter-ProjectStackLock
if (-not $launcherLock) {
    Write-Host '[stack] Another start/stop is in progress. Wait until it finishes and retry.' -ForegroundColor Yellow
    exit 1
}
$services = @()
$startedInfra = $false
try {
    # Catch syntax errors before shutting down a working session or starting WSL.
    Write-Host '[check] Checking backend syntax...' -ForegroundColor Cyan
    & $venvPy -m compileall -q (Join-Path $backend 'app')
    if ($LASTEXITCODE -ne 0) { throw 'Backend syntax check failed. See the Python error above.' }

    $startedInfra = 'Ubuntu-24.04' -notin @(Get-RunningDistros)
    Start-Keepalive

    Disable-ProjectTask -Name 'Stock-LH-DailyRefresh'
    # Always reconcile Compose: a health-only shortcut misses cron and stopped services.
    # Compose up preserves healthy infra; Windows applications are restarted each time.
    $wslHostIp = Start-ComposeInfra
    Stop-ProjectDevProcesses -Root $root
    foreach ($port in @($backendPort, $frontendPort)) {
        $owner = Get-PortOwner -Port $port
        if ($owner) { throw "Port $port is still held by '$owner'; refusing to stop an unrelated application." }
    }
    $airflowUrl = "http://${wslHostIp}:8088"
    $logDir = Join-Path $backend "logs"
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null
    Release-LogFiles -LogDir $logDir

    # ---- Start the backend in the background ----
    Write-Host "[1/2] Starting backend (uvicorn on :$backendPort)..." -ForegroundColor Cyan
    # Khởi động Uvicorn với địa chỉ WSL để backend trên Windows kết nối được các dịch vụ lưu trữ.
    $backendCmd = "cd /d `"$backend`" && set `"STOCK_LH_WSL_IP=$wslHostIp`" && set `"ORCHESTRATOR=airflow`" && set `"ANCHOR_CATALOG=1`" && title Stock-LH Backend :$backendPort && `"$venvPy`" -m uvicorn app.main:app --host 127.0.0.1 --port $backendPort"
    $services += Start-Window -Title "Stock-LH-Backend" -Command $backendCmd -LogPath (Join-Path $logDir "dev-backend.log")

    # ---- Start the frontend in the background ----
    Write-Host "[2/2] Starting frontend (vite on :$frontendPort)..." -ForegroundColor Cyan
    # Khởi động Vite ở cổng đã định để đường dẫn mở trình duyệt trỏ đúng tiến trình.
    $frontendCmd = "cd /d `"$frontend`" && title Stock-LH Frontend :$frontendPort && npm run dev -- --host 127.0.0.1 --port $frontendPort --strictPort"
    $services += Start-Window -Title "Stock-LH-Frontend" -Command $frontendCmd -LogPath (Join-Path $logDir "dev-frontend.log")

    Write-Host ""
    Write-Host "[wait] Waiting for services to come up..." -ForegroundColor Yellow
    if (-not (Wait-Port -Port $backendPort -Name "Backend" -TimeoutSec 120 -ExpectProcess "^pythonw?$")) {
        throw 'Backend startup failed. Check backend/logs/dev-backend.log.'
    }
    if (-not (Wait-Port -Port $frontendPort -Name "Frontend" -TimeoutSec 45 -ExpectProcess "^node$")) {
        throw 'Frontend startup failed. Check backend/logs/dev-frontend.log.'
    }
    if (-not (Wait-Ready)) { throw 'Application readiness checks failed.' }
    if (-not (Wait-Airflow)) { throw 'Airflow readiness check failed.' }
    Assert-ProjectServicesRunning -Services $services
    Write-Host "All services are up." -ForegroundColor Green
    Write-Host "  - Web: http://127.0.0.1:$frontendPort" -ForegroundColor Green
    Write-Host "  - Airflow: $airflowUrl/dags/lakehouse_daily/grid" -ForegroundColor Green
    Write-Host "  - MinIO console: http://${wslHostIp}:9001" -ForegroundColor Green
    Write-Host "  - Stop everything: .\stop-all.ps1" -ForegroundColor Green
    if (-not $NoBrowser) {
        try { Start-Process "http://127.0.0.1:$frontendPort" }
        catch { Write-Warning "Could not open the browser. Open http://127.0.0.1:$frontendPort manually." }
    }
    Write-Host ""
    exit 0
} catch {
    Write-Host "[FAIL] $_" -ForegroundColor Red
    if ($startedInfra -or $services.Count) {
        Write-Host '[cleanup] Stopping partially started services...' -ForegroundColor Yellow
        & (Join-Path $root 'stop-all.ps1') -DevOnly:(-not $startedInfra)
        if ($LASTEXITCODE -ne 0) { Write-Warning 'Cleanup incomplete. Run stop-all to check remaining services.' }
    }
    exit 1
} finally {
    foreach ($service in $services) { $service.Process.Dispose() }
    $launcherLock.ReleaseMutex()
    $launcherLock.Dispose()
}
