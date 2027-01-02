param(
    [string]$OutputDirectory = "$PSScriptRoot\..\deploy\certs-dev"
)

$ErrorActionPreference = 'Stop'
$openssl = Get-Command openssl -ErrorAction SilentlyContinue
if (-not $openssl) { throw 'OpenSSL is required to generate disposable development certificates.' }

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$caKey = Join-Path $OutputDirectory 'ca.key'
$caCert = Join-Path $OutputDirectory 'ca.crt'
& $openssl.Source genrsa -out $caKey 4096
& $openssl.Source req -x509 -new -nodes -key $caKey -sha256 -days 365 -out $caCert -subj '/CN=BlindMark Development CA'

foreach ($name in @('gateway', 'leader', 'helper')) {
    $key = Join-Path $OutputDirectory "$name.key"
    $csr = Join-Path $OutputDirectory "$name.csr"
    $cert = Join-Path $OutputDirectory "$name.crt"
    $ext = Join-Path $OutputDirectory "$name.ext"
    $san = if ($name -eq 'leader') { 'DNS:leader-mtls' } elseif ($name -eq 'helper') { 'DNS:helper-mtls' } else { 'DNS:gateway' }
    "subjectAltName=$san`nextendedKeyUsage=serverAuth,clientAuth" | Set-Content -LiteralPath $ext
    & $openssl.Source genrsa -out $key 2048
    & $openssl.Source req -new -key $key -out $csr -subj "/CN=$name"
    & $openssl.Source x509 -req -in $csr -CA $caCert -CAkey $caKey -CAcreateserial -out $cert -days 365 -sha256 -extfile $ext
    Remove-Item -LiteralPath $csr, $ext -Force
}

Write-Output "Disposable development certificates generated in $OutputDirectory"
