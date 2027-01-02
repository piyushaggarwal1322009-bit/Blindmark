param(
    [string]$Environment = $env:BLINDMARK_ENV
)

$ErrorActionPreference = 'Stop'

if ($Environment -notin @('production', 'staging')) {
    Write-Output 'mTLS check skipped for development.'
    exit 0
}

$required = @('BLINDMARK_MTLS_CA_FILE', 'BLINDMARK_MTLS_CERT_FILE', 'BLINDMARK_MTLS_KEY_FILE')
foreach ($name in $required) {
    $path = [Environment]::GetEnvironmentVariable($name)
    if ([string]::IsNullOrWhiteSpace($path)) { throw "$name is required outside development." }
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "$name does not point to a readable file: $path" }
}

Write-Output 'mTLS certificate files are present.'
