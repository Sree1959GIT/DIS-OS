param([Parameter(Mandatory = $true)][ValidateSet('api', 'web')][string]$Service,
    [ValidateSet('memory', 'sqlite')][string]$Storage = 'sqlite',
    [string]$DataPath)
. (Join-Path $PSScriptRoot 'common.ps1')
if ($Service -eq 'api') {
    $env:DIS_OS_STORAGE = $Storage
    if ($DataPath) { $env:DIS_OS_DATA_PATH = [IO.Path]::GetFullPath($DataPath) }
    elseif (-not $env:DIS_OS_DATA_PATH) { $env:DIS_OS_DATA_PATH = Join-Path $ProjectRoot 'data/dis-os.sqlite3' }
    $python = Get-ProjectPython
    Push-Location (Join-Path $ProjectRoot 'backend')
    try {
        Invoke-Checked $python @('-m', 'uvicorn', 'dis_os.api:create_app', '--factory', '--host', '127.0.0.1', '--port', '8000')
    } finally { Pop-Location }
} else {
    Push-Location (Join-Path $ProjectRoot 'frontend')
    try { Invoke-Checked 'npm' @('run', 'dev') } finally { Pop-Location }
}
