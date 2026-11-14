# Run from any directory: powershell -File C:\DIS-OS\scripts\setup.ps1
. (Join-Path $PSScriptRoot 'common.ps1')
Push-Location $ProjectRoot
try {
    foreach ($tool in @('uv', 'node', 'npm')) {
        if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "Install $tool first; see README.md." }
    }
    $nodeVersion = & node --version
    if ($LASTEXITCODE -ne 0) { throw 'Unable to read Node version.' }
    Assert-NodeVersion $nodeVersion
    Invoke-Checked 'uv' @('sync', '--project', 'backend', '--locked')
    Push-Location (Join-Path $ProjectRoot 'frontend')
    try {
        Invoke-Checked 'npm' @('ci', '--no-fund', '--no-audit')
        Invoke-Checked 'npx' @('--no-install', 'playwright', 'install', 'chromium')
    } finally { Pop-Location }
    Write-Output 'Setup complete. Use two terminals: ./scripts/run.ps1 api and ./scripts/run.ps1 web'
} finally { Pop-Location }
