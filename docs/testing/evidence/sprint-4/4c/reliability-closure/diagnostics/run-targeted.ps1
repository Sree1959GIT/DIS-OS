param([int]$Attempt)
$ErrorActionPreference='Stop'
$root='C:\DIS-OS'
$out=Join-Path $root ".cache/windows-reliability-20261128/attempt-$Attempt"
New-Item -ItemType Directory $out -ErrorAction Stop | Out-Null
$env:PLAYWRIGHT_BROWSERS_PATH=Join-Path $root '.cache/playwright'
$env:PATH="$root\.cache\node24-tools;$root\.cache\node24\node_modules\node\bin;"+$env:PATH
$node=Join-Path $root '.cache/node24/node_modules/node/bin/node.exe'
$arguments=@('node_modules/@playwright/test/cli.js','test','--grep','"SMART history supports|team edits, verified completion|inspects exact history"','--workers=2','--trace=on','--reporter=line',"--output=$out/results")
$start=Get-Date
$p=Start-Process -FilePath $node -ArgumentList $arguments -WorkingDirectory "$root/frontend" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$out/stdout.txt" -RedirectStandardError "$out/stderr.txt"
$ownedHandle=$p.Handle
$samples=@()
do {
 $procs=@(Get-Process -Name chrome,node,python -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,CPU,WorkingSet64,HandleCount,@{Name='Threads';Expression={$_.Threads.Count}})
 $samples+=@{elapsedSeconds=((Get-Date)-$start).TotalSeconds;processes=$procs}
 if (((Get-Date)-$start).TotalSeconds -gt 180) { throw 'Targeted attempt exceeded180s; inspect owned process tree before cleanup' }
 Start-Sleep -Seconds 3
 $p.Refresh()
} while (!$p.HasExited)
$p.WaitForExit()
@{attempt=$Attempt;exitCode=$p.ExitCode;elapsedSeconds=((Get-Date)-$start).TotalSeconds;runnerPid=$p.Id;samples=$samples;note='Host-wide chrome/node/python counters; ownership and causality must not be inferred from these alone.'} | ConvertTo-Json -Depth 7 | Set-Content "$out/processes.json"
Get-Content "$out/stdout.txt" -Tail 14
Write-Output "Attempt exit: $($p.ExitCode)"
