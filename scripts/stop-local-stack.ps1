$ErrorActionPreference = 'Stop'
$ports = 5173, 8000, 8001, 8002
$owned = @()
foreach ($port in $ports) {
    $owned += Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
}
$owned = $owned | Sort-Object -Unique
foreach ($processId in $owned) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($process) {
        Stop-Process -Id $processId -Force
        Write-Output "Stopped $($process.ProcessName) on a BlindMark port."
    }
}
