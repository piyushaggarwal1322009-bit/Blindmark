$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$files = rg --files $root -g '!**/node_modules/**' -g '!**/target/**' -g '!**/dist/**' -g '!.git/**' -g '!*.lock'
$patterns = @(
    '-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----',
    'AKIA[0-9A-Z]{16}',
    'sk-[A-Za-z0-9]{20,}',
    '(?i)(password|secret|private[_-]?key)\s*[:=]\s*["''][^"'']{16,}["'']'
)
$matches = @()
foreach ($file in $files) {
    $matches += Select-String -LiteralPath $file -Pattern $patterns -AllMatches -ErrorAction SilentlyContinue
}
if ($matches.Count -gt 0) {
    $matches | Select-Object Path,LineNumber,Line | Format-Table -AutoSize
    throw "Potential credential material found. Review before committing."
}
Write-Output 'No production-style credential patterns found.'
