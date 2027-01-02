param(
    [string]$DatabaseUrl = $env:DATABASE_URL,
    [string]$OutputDirectory = "$PSScriptRoot\..\backups"
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) { $DatabaseUrl = 'sqlite:///./blindmark.db' }
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'

if ($DatabaseUrl.StartsWith('sqlite:///')) {
    $relative = $DatabaseUrl.Substring('sqlite:///'.Length)
    $source = [IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $PSScriptRoot) $relative))
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "SQLite database not found: $source" }
    $destination = Join-Path $OutputDirectory "blindmark-$stamp.db"
    Copy-Item -LiteralPath $source -Destination $destination
    Write-Output "SQLite backup created: $destination"
    exit 0
}

if ($DatabaseUrl.StartsWith('postgresql')) {
    $pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
    if (-not $pgDump) { throw 'pg_dump is required for PostgreSQL backups.' }
    $destination = Join-Path $OutputDirectory "blindmark-$stamp.sql"
    & $pgDump.Source '--dbname' $DatabaseUrl '--file' $destination '--no-password'
    if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
    Write-Output "PostgreSQL backup created: $destination"
    exit 0
}

throw "Unsupported DATABASE_URL scheme: $DatabaseUrl"
