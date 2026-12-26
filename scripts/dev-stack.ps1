# Shared ownership and locking for the Windows stack launchers (PowerShell 5.1).
function Enter-ProjectStackLock {
    param([switch]$Wait)
    $mutex = New-Object Threading.Mutex($false, 'Local\AnchorDevStack-8000-5173')
    try {
        try { $acquired = $mutex.WaitOne(0) }
        catch [Threading.AbandonedMutexException] { $acquired = $true }
        if (-not $acquired -and $Wait) {
            Write-Host '[stack] Waiting for the current start/stop operation...' -ForegroundColor Yellow
            try { $acquired = $mutex.WaitOne(1200000) }
            catch [Threading.AbandonedMutexException] { $acquired = $true }
        }
        if ($acquired) { return $mutex }
        $mutex.Dispose()
        return $null
    } catch {
        $mutex.Dispose()
        throw
    }
}

function Get-RunningDistros {
    $result = Invoke-ProjectWslOnce -Arguments '--list --running --quiet' -TimeoutSec 20
    if (-not $result.Ok) { throw "Cannot list running WSL distributions: $($result.Output -join ' ')" }
    $result.Output | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -notmatch '^Windows Subsystem' }
}

function Assert-ProjectServicesRunning {
    param([object[]]$Services)
    foreach ($service in $Services) {
        if ($service.Process.HasExited) {
            $log = $service.LogPath
            Write-Host "  [log] $log" -ForegroundColor Yellow
            try {
                $stream = [IO.File]::Open($log, 'Open', 'Read', 'ReadWrite')
                try {
                    $stream.Position = [Math]::Max([long]$service.LogOffset, $stream.Length - 8192L)
                    $reader = [IO.StreamReader]::new($stream)
                    try {
                        $reader.ReadToEnd().TrimEnd() -split '\r?\n' | Select-Object -Last 8 |
                            ForEach-Object { Write-Host "  $_" }
                    } finally { $reader.Dispose() }
                } finally { $stream.Dispose() }
            } catch { Write-Warning "Cannot read startup log: $_" }
            throw "$($service.Name) exited during startup (exit $($service.Process.ExitCode))."
        }
    }
}

function Get-ProjectDevProcesses {
    param([string]$Root, [switch]$KeepaliveOnly)
    $processes = @(Get-CimInstance Win32_Process -ErrorAction Stop)
    $rootPattern = [regex]::Escape($Root.Replace('\', '/').TrimEnd('/') + '/')
    $venv = Join-Path $Root 'backend\.venv\Scripts'
    $targets = New-Object 'System.Collections.Generic.HashSet[int]'
    $started = @{}
    foreach ($process in $processes) {
        $started[[int]$process.ProcessId] = $process.CreationDate
        if ($process.ProcessId -eq $PID) { continue }
        # Match only runtimes, never an editor/terminal merely viewing this repo.
        $command = ([string]$process.CommandLine).Replace('\', '/')
        $inProject = $command -match $rootPattern
        # The project venv is also used by tests, builds and one-off scripts.
        $python = $process.Name -in @('python.exe', 'pythonw.exe') -and
            ($inProject -or $process.ExecutablePath -in @("$venv\python.exe", "$venv\pythonw.exe")) -and
            $command -match '\buvicorn(?:\s+|\.run\(["''])app\.main:app\b|\b(daily_refresh|run_scheduled_job|auto_refresh|count_layer_objects)\.py\b|/app/agent/semantic\.py\b'
        $node = $process.Name -eq 'node.exe' -and $inProject -and
            $command -match '/frontend/.*/vite/bin/vite\.js\b' -and $command -notmatch '\bvite\.js"?\s+(build|preview)\b'
        $launcher = $process.Name -eq 'cmd.exe' -and $inProject -and $command -match 'title Stock-LH'
        $refresh = $process.Name -in @('powershell.exe', 'pwsh.exe') -and $inProject -and
            $command -match '\b(daily_refresh|run_scheduled_job|auto_refresh)\.(py|ps1)\b'
        $appShell = $process.Name -in @('powershell.exe', 'pwsh.exe', 'cmd.exe') -and $inProject -and
            $command -match '\bnpm(?:\.cmd)?\s+run\s+dev\b|\buvicorn\s+app\.main:app\b'
        $keepalive = $KeepaliveOnly -and $process.Name -in @('wscript.exe', 'cscript.exe') -and
            $inProject -and $command -match 'wsl_keepalive\.vbs'
        if (($KeepaliveOnly -and $keepalive) -or (-not $KeepaliveOnly -and ($python -or $node -or $launcher -or $refresh -or $appShell))) {
            [void]$targets.Add([int]$process.ProcessId)
        }
    }
    # Descendants include venv's real interpreter, npm, esbuild and worker pools.
    do {
        $added = $false
        foreach ($process in $processes) {
            if ($KeepaliveOnly -and $process.Name -notin @('wsl.exe', 'conhost.exe')) { continue }
            # A PID can be reused after an unrelated process has lost its parent.
            $parentId = [int]$process.ParentProcessId
            if ($targets.Contains($parentId) -and $process.CreationDate -ge $started[$parentId] -and
                $targets.Add([int]$process.ProcessId)) {
                $added = $true
            }
        }
    } while ($added)
    $processes | Where-Object { $targets.Contains([int]$_.ProcessId) -and $_.ProcessId -ne $PID }
}

function Stop-ProjectDevProcesses {
    param([string]$Root, [switch]$KeepaliveOnly)
    # Take another snapshot to catch children created while their parent exits.
    for ($attempt = 0; $attempt -lt 3; $attempt++) {
        $targets = @(Get-ProjectDevProcesses -Root $Root -KeepaliveOnly:$KeepaliveOnly)
        if ($targets.Count -eq 0) { return }
        foreach ($target in $targets) {
            $current = Get-CimInstance Win32_Process -Filter "ProcessId=$($target.ProcessId)" -ErrorAction Stop
            if (-not $current -or $current.CreationDate -ne $target.CreationDate) { continue }
            Write-Host "  Stopping $($target.Name) PID $($target.ProcessId)"
            Stop-Process -Id $target.ProcessId -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Milliseconds 500
    }
    $remaining = @(Get-ProjectDevProcesses -Root $Root -KeepaliveOnly:$KeepaliveOnly)
    if ($remaining.Count) { throw "Project processes still running: $($remaining.ProcessId -join ', ')" }
}

function Disable-ProjectTask {
    param([string]$Name)
    $task = Get-ScheduledTask -TaskName $Name -ErrorAction SilentlyContinue
    if ($task) {
        Disable-ScheduledTask -InputObject $task -ErrorAction Stop | Out-Null
        Stop-ScheduledTask -InputObject $task -ErrorAction Stop
    }
}
