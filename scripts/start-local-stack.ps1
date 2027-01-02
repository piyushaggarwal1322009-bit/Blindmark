param(
    [string]$CampaignId = '30dc158a-ad00-465b-9da8-acb986f66130'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

function Test-LocalPort([int]$Port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $async = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        if (-not $async.AsyncWaitHandle.WaitOne(500)) { return $false }
        $client.EndConnect($async)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

$python = 'C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe'
if (-not (Test-Path -LiteralPath $python)) { $python = (Get-Command py -ErrorAction Stop).Source }
$cargo = (Get-Command cargo -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source

$env:BLINDMARK_ENV = 'development'
$env:BLINDMARK_ADMIN_API_KEY = 'dev-admin-secret-key-blindmark'
$sessionSecretName = 'BLINDMARK_ADMIN_SESSION_SECRET'
[Environment]::SetEnvironmentVariable($sessionSecretName, 'dev-admin-session-secret-change-me', 'Process')
$env:BLINDMARK_AGGREGATOR_API_KEY = 'dev-aggregator-secret-key-blindmark'
$env:BLINDMARK_VERIFY_KEY_HEX = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'
$env:BLINDMARK_LEADER_URL = 'http://127.0.0.1:8001'
$env:BLINDMARK_HELPER_URL = 'http://127.0.0.1:8002'
$env:BLINDMARK_CORS_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173'

if (-not (Test-LocalPort 8000)) { Start-Process $python -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -WorkingDirectory $root -WindowStyle Hidden }
if (-not (Test-LocalPort 8001)) { Start-Process $cargo -ArgumentList 'run','--manifest-path','experiments/phase_6e/Cargo.toml','--offline','--','leader' -WorkingDirectory $root -WindowStyle Hidden }
if (-not (Test-LocalPort 8002)) { Start-Process $cargo -ArgumentList 'run','--manifest-path','experiments/phase_6e/Cargo.toml','--offline','--','helper' -WorkingDirectory $root -WindowStyle Hidden }
if (-not (Test-LocalPort 5173)) { Start-Process $npm -ArgumentList 'run','dev','--','--host','127.0.0.1' -WorkingDirectory (Join-Path $root 'frontend') -WindowStyle Hidden }

for ($attempt = 0; $attempt -lt 30; $attempt++) {
    $ready = $true
    foreach ($port in 8000, 8001, 8002, 5173) { if (-not (Test-LocalPort $port)) { $ready = $false } }
    if ($ready) { break }
    Start-Sleep -Seconds 2
}
foreach ($port in 8000, 8001, 8002, 5173) {
    if (-not (Test-LocalPort $port)) { throw "Local BlindMark service did not start on port $port within 60 seconds" }
}

Write-Output 'BlindMark local stack is running.'
Write-Output 'Frontend: http://localhost:5173'
Write-Output "Campaign:  http://localhost:5173/?campaign=$CampaignId"
Write-Output 'Admin:     http://localhost:5173/?view=admin'
Write-Output 'Backend:   http://localhost:8000'
