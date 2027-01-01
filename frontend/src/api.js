const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const campaignId = import.meta.env.VITE_CAMPAIGN_ID || '';
const leaderUrl = (import.meta.env.VITE_LEADER_URL || '/leader').replace(/\/$/, '');
const helperUrl = (import.meta.env.VITE_HELPER_URL || '/helper').replace(/\/$/, '');

export const apiConfig = { enabled: Boolean(baseUrl && campaignId), baseUrl, campaignId, submissionEnabled: import.meta.env.VITE_SUBMISSION_ENABLED === 'true' };
async function request(path) { const response = await fetch(`${baseUrl}${path}`, { headers: { Accept: 'application/json' } }); if (!response.ok) throw new Error(`Backend returned HTTP ${response.status}`); return response.json(); }
export const getCampaign = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}`);
export const getResults = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}/results`);
export const getStatus = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}/status`);

export async function submitCampaignReport(token, shares) {
  const response = await fetch(`${baseUrl}/api/campaigns/${encodeURIComponent(campaignId)}/submissions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ token, ...shares }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.detail || `Submission gateway returned HTTP ${response.status}`);
  return payload;
}

async function postAggregator(url, path, body) {
  const response = await fetch(`${url}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.detail || `Aggregator returned HTTP ${response.status}`);
  return payload;
}

export async function submitPrivateShares(taskId, shares) {
  const base = `/tasks/${encodeURIComponent(taskId)}/reports`;
  const helper = await postAggregator(helperUrl, `${base}/1`, { report_id: shares.report_id, nonce: shares.nonce, public_share: shares.public_share, input_share: shares.helper_input_share });
  await postAggregator(leaderUrl, `${base}/0`, { report_id: shares.report_id, nonce: shares.nonce, public_share: shares.public_share, input_share: shares.leader_input_share });
  const leader = await postAggregator(leaderUrl, `${base}/${encodeURIComponent(shares.report_id)}/helper-verifier`, { report_id: shares.report_id, verifier_share: helper.verifier_share });
  return postAggregator(helperUrl, `${base}/${encodeURIComponent(shares.report_id)}/verify`, { report_id: shares.report_id, verifier_message: leader.verifier_message });
}
