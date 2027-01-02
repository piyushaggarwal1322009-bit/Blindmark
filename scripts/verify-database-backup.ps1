param(
    [Parameter(Mandatory = $true)][string]$BackupPath
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $BackupPath -PathType Leaf)) { throw "Backup file not found: $BackupPath" }

if ($BackupPath.ToLower().EndsWith('.db')) {
    $sqlite = Get-Command sqlite3 -ErrorAction SilentlyContinue
    if ($sqlite) {
        $result = & $sqlite.Source $BackupPath 'PRAGMA integrity_check;'
        if ($result -ne 'ok') { throw "SQLite integrity check failed: $result" }
        Write-Output 'SQLite backup integrity: OK'
    } else {
        $bytes = (Get-Item -LiteralPath $BackupPath).Length
        if ($bytes -lt 100) { throw 'SQLite backup is unexpectedly small.' }
        Write-Output 'SQLite backup file exists; install sqlite3 for a full integrity check.'
    }
    exit 0
}

if ($BackupPath.ToLower().EndsWith('.sql')) {
    $content = Get-Content -LiteralPath $BackupPath -Raw
    if ($content -notmatch 'CREATE|INSERT|COPY') { throw 'PostgreSQL dump does not contain schema/data statements.' }
    Write-Output 'PostgreSQL dump contains schema/data statements.'
    exit 0
}

throw 'Unsupported backup format. Expected .db or .sql.'
