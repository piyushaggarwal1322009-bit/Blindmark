$ErrorActionPreference = 'Stop'
$environment = $env:BLINDMARK_ENV
if ($environment -notin @('production', 'staging')) {
    Write-Output 'Production configuration audit skipped: development mode.'
    exit 0
}

$required = @(
    'BLINDMARK_ADMIN_API_KEY', 'BLINDMARK_ADMIN_SESSION_SECRET',
    'BLINDMARK_AGGREGATOR_API_KEY', 'BLINDMARK_VERIFY_KEY_HEX',
    'BLINDMARK_LEADER_URL', 'BLINDMARK_HELPER_URL',
    'BLINDMARK_MTLS_CA_FILE', 'BLINDMARK_MTLS_CERT_FILE', 'BLINDMARK_MTLS_KEY_FILE'
)
foreach ($name in $required) {
    $value = [Environment]::GetEnvironmentVariable($name)
    if ([string]::IsNullOrWhiteSpace($value)) { throw "$name is missing" }
}
foreach ($name in @('BLINDMARK_ADMIN_API_KEY', 'BLINDMARK_ADMIN_SESSION_SECRET', 'BLINDMARK_AGGREGATOR_API_KEY')) {
    if ([Environment]::GetEnvironmentVariable($name).StartsWith('dev-')) { throw "$name uses a development fallback" }
}
if ($env:BLINDMARK_REQUIRE_MTLS -ne 'true') { throw 'BLINDMARK_REQUIRE_MTLS must be true' }
if ($env:BLINDMARK_CORS_ORIGINS -eq '*') { throw 'Wildcard CORS is not allowed' }
foreach ($name in @('BLINDMARK_LEADER_URL', 'BLINDMARK_HELPER_URL')) {
    if (-not [Environment]::GetEnvironmentVariable($name).StartsWith('https://')) { throw "$name must use HTTPS" }
}
foreach ($name in @('BLINDMARK_MTLS_CA_FILE', 'BLINDMARK_MTLS_CERT_FILE', 'BLINDMARK_MTLS_KEY_FILE')) {
    $path = [Environment]::GetEnvironmentVariable($name)
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "$name file is missing" }
}
Write-Output "Production configuration audit passed for $environment."
