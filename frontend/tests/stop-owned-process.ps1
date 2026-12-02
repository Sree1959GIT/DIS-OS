param([Parameter(Mandatory=$true)][int]$RootPid)
$ErrorActionPreference = 'Stop'
# Capture handles before killing the launcher. PID reuse cannot change these objects.
$all = @(Get-CimInstance Win32_Process)
$ids = @($RootPid)
do {
    $next = @($all | Where-Object { $_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids } | Select-Object -ExpandProperty ProcessId)
    $ids += $next
} while ($next.Count -gt 0)
$handles = @()
foreach ($ownedId in $ids) {
    try {
        $process = [System.Diagnostics.Process]::GetProcessById($ownedId)
        $null = $process.Handle
        $handles += $process
    } catch [System.ArgumentException] { } # Already exited before handle acquisition.
}
try {
    if ($handles.Count -eq 0) { return }
    $ErrorActionPreference = 'Continue'
    $message = & taskkill.exe /PID $RootPid /T /F 2>&1 | Out-String
    $result = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    foreach ($process in $handles) {
        if (-not $process.WaitForExit(5000)) { throw "Owned process $($process.Id) remains alive: $message" }
    }
    Write-Output "Verified owned tree root=$RootPid; captured=$($ids -join ' ,'); taskkill=$result; all handles exited"
    # A nonzero taskkill is acceptable only after every captured process exited.
    if ($result -ne 0) { Write-Output "Already exited; verified all captured handles: $message" }
} finally { foreach ($process in $handles) { $process.Dispose() } }
