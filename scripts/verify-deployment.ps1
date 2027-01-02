param(
    [Parameter(Mandatory = $true)][string]$FrontendUrl,
    [Parameter(Mandatory = $true)][string]$ApiUrl,
    [string]$CampaignId,
    [string]$ExpectedOrigin = $FrontendUrl
)

$ErrorActionPreference = 'Stop'
$frontend = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing
if ($frontend.StatusCode -ne 200) { throw "Frontend returned HTTP $($frontend.StatusCode)" }

$ready = Invoke-RestMethod "$($ApiUrl.TrimEnd('/'))/readyz"
if ($ready.status -ne 'ready' -or $ready.database -ne 'reachable') { throw 'API readiness check failed' }

$cors = Invoke-WebRequest -Uri "$($ApiUrl.TrimEnd('/'))/healthz" -Headers @{ Origin = $ExpectedOrigin } -UseBasicParsing
$allowOrigin = $cors.Headers['Access-Control-Allow-Origin']
if ($allowOrigin -ne $ExpectedOrigin) { throw "CORS origin mismatch. Expected '$ExpectedOrigin', received '$allowOrigin'" }

if ($CampaignId) {
    $campaign = Invoke-RestMethod "$($ApiUrl.TrimEnd('/'))/api/campaigns/$CampaignId"
    if ($campaign.id -ne $CampaignId) { throw 'Campaign lookup returned an unexpected ID' }
}

[PSCustomObject]@{
    Frontend = $frontend.StatusCode
    ApiReadiness = $ready.status
    Database = $ready.database
    CorsOrigin = $allowOrigin
    Campaign = if ($CampaignId) { 'loaded' } else { 'not requested' }
} | Format-List
