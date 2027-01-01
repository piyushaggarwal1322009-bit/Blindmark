$ErrorActionPreference = 'Stop'

Write-Host '1/4 Backend tests'
py -m pytest tests -q
if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed' }

Write-Host '2/4 Rust tests'
cargo test --manifest-path experiments/phase_6e/Cargo.toml --offline -q
if ($LASTEXITCODE -ne 0) { throw 'Rust tests failed' }

Write-Host '3/4 Frontend build'
Push-Location frontend
try { npm run build; if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' } }
finally { Pop-Location }

Write-Host '4/4 Secret scan'
powershell -ExecutionPolicy Bypass -File scripts/check-secrets.ps1
Write-Host 'Verification completed.'
