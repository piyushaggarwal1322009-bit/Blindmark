param(
    [Parameter(Mandatory = $true)]
    [string]$CampaignId,
    [string]$BackendUrl = 'http://127.0.0.1:8000',
    [string]$LeaderUrl = 'http://127.0.0.1:8001',
    [string]$HelperUrl = 'http://127.0.0.1:8002',
    [string]$FrontendUrl = 'http://127.0.0.1:5173'
)

$ErrorActionPreference = 'Stop'

$backend = Invoke-RestMethod "$BackendUrl/readyz"
$leader = Invoke-RestMethod "$LeaderUrl/health"
$helper = Invoke-RestMethod "$HelperUrl/health"
$frontend = Invoke-WebRequest $FrontendUrl -UseBasicParsing
$status = Invoke-RestMethod "$BackendUrl/api/campaigns/$CampaignId/status"
$results = Invoke-RestMethod "$BackendUrl/api/campaigns/$CampaignId/results"

if ($backend.status -ne 'ready' -or $backend.database -ne 'reachable') { throw 'Backend readiness check failed' }
if ($leader.status -ne 'healthy' -or $leader.role -ne 'leader') { throw 'Leader health check failed' }
if ($helper.status -ne 'healthy' -or $helper.role -ne 'helper') { throw 'Helper health check failed' }
if ($frontend.StatusCode -ne 200) { throw 'Frontend health check failed' }

[PSCustomObject]@{
    Backend = 'ready'
    Leader = 'healthy'
    Helper = 'healthy'
    Frontend = $frontend.StatusCode
    Participants = "$($status.participant_count)/$($status.minimum_participants)"
    ThresholdReached = $status.threshold_reached
    ResultState = $results.release_status
} | Format-List
