param([Parameter(Mandatory = $true)][ValidateSet('api', 'web')][string]$Service)
. (Join-Path $PSScriptRoot 'common.ps1')
if ($Service -eq 'api') {
    $python = Get-ProjectPython
    Push-Location (Join-Path $ProjectRoot 'backend')
    try {
        Invoke-Checked $python @('-m', 'uvicorn', 'dis_os.api:create_app', '--factory', '--host', '127.0.0.1', '--port', '8000')
    } finally { Pop-Location }
} else {
    Push-Location (Join-Path $ProjectRoot 'frontend')
    try { Invoke-Checked 'npm' @('run', 'dev') } finally { Pop-Location }
}
