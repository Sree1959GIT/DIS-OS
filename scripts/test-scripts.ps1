# Regression checks for the Windows setup version gate; no external test framework.
. (Join-Path $PSScriptRoot 'common.ps1')
foreach ($supported in @('v22.12.0', 'v24.0.0', 'v25.1.0')) {
    Assert-NodeVersion $supported
}
foreach ($unsupported in @('v20.19.0', 'v22.11.0')) {
    $rejected = $false
    try { Assert-NodeVersion $unsupported } catch { $rejected = $true }
    if (-not $rejected) { throw "Unsupported Node version accepted: $unsupported" }
}
# Exercise the actual native invocation used by setup, without inline JS quoting.
$actualVersion = & node --version
if ($LASTEXITCODE -ne 0) { throw 'Native Node invocation failed.' }
Assert-NodeVersion $actualVersion
Write-Output 'PASS: PowerShell setup regression checks (five boundaries and native invocation).'
