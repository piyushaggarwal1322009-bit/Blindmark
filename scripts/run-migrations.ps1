param(
    [string]$DatabaseUrl = $env:DATABASE_URL
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) {
    $DatabaseUrl = 'sqlite:///./blindmark.db'
}
$env:DATABASE_URL = $DatabaseUrl

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & py -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw "Alembic migration failed with exit code $LASTEXITCODE" }
    Write-Output "Database migrations applied to $DatabaseUrl"
} finally {
    Pop-Location
}
