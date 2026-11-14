# All gates are mandatory. Stop development servers before running.
. (Join-Path $PSScriptRoot 'common.ps1')
& (Join-Path $PSScriptRoot 'test-scripts.ps1')
$python = Get-ProjectPython
Push-Location (Join-Path $ProjectRoot 'backend')
try {
    Invoke-Checked $python @('-m', 'ruff', 'format', '--check', '.', '../scripts')
    Invoke-Checked $python @('-m', 'ruff', 'check', '.', '../scripts')
    Invoke-Checked $python @('-m', 'mypy', 'src', 'tests', '../scripts/export_contract.py')
    Invoke-Checked $python @('-m', 'pytest')
    Invoke-Checked $python @('../scripts/export_contract.py', '--check')
} finally { Pop-Location }
Push-Location (Join-Path $ProjectRoot 'frontend')
try {
    foreach ($gate in @('format:check', 'lint', 'check:api', 'test:contracts', 'typecheck', 'test', 'build', 'test:e2e')) {
        Invoke-Checked 'npm' @('run', $gate)
    }
} finally { Pop-Location }
Write-Output 'PASS: all Sprint 0 gates completed.'
