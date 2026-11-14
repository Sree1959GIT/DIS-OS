Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$env:UV_CACHE_DIR = Join-Path $ProjectRoot '.cache/uv'
$env:npm_config_cache = Join-Path $ProjectRoot '.cache/npm'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $ProjectRoot '.cache/playwright'

function Invoke-Checked {
    param([string]$Tool, [string[]]$ToolArguments)
    & $Tool @ToolArguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Tool failed with exit code $LASTEXITCODE"
    }
}

function Get-ProjectPython {
    $candidate = Join-Path $ProjectRoot 'backend/.venv/Scripts/python.exe'
    if (-not (Test-Path -LiteralPath $candidate)) {
        $candidate = Join-Path $ProjectRoot 'backend/.venv/bin/python'
    }
    if (-not (Test-Path -LiteralPath $candidate)) {
        throw 'Python environment missing. Run ./scripts/setup.ps1 first.'
    }
    return $candidate
}

function Assert-NodeVersion {
    param([string]$Version)
    $parsed = [version]$Version.Trim().TrimStart('v')
    if ($parsed.Major -lt 22 -or ($parsed.Major -eq 22 -and $parsed.Minor -lt 12)) {
        throw 'Node 22.12+ required; Node 24 LTS recommended.'
    }
}
