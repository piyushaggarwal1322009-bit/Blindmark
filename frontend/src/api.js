const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const urlCampaignId = new URLSearchParams(window.location.search).get('campaign')?.trim() || '';
const campaignId = urlCampaignId || import.meta.env.VITE_CAMPAIGN_ID || '';
const leaderUrl = (import.meta.env.VITE_LEADER_URL || '/leader').replace(/\/$/, '');
const helperUrl = (import.meta.env.VITE_HELPER_URL || '/helper').replace(/\/$/, '');

export const apiConfig = { backendEnabled: Boolean(baseUrl), enabled: Boolean(baseUrl && campaignId), baseUrl, campaignId, submissionEnabled: import.meta.env.VITE_SUBMISSION_ENABLED === 'true' };
async function request(path) { const response = await fetch(`${baseUrl}${path}`, { headers: { Accept: 'application/json' } }); if (!response.ok) throw new Error(`Backend returned HTTP ${response.status}`); return response.json(); }
export const getCampaign = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}`);
export const getResults = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}/results`);
export const getStatus = () => request(`/api/campaigns/${encodeURIComponent(campaignId)}/status`);

export async function adminLogin(apiKey) {
  const response = await fetch(`${baseUrl}/api/admin/session`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ api_key: apiKey }) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.detail || `Admin login returned HTTP ${response.status}`);
  return payload;
}
export const adminLogout = () => fetch(`${baseUrl}/api/admin/session`, { method: 'DELETE', credentials: 'include', headers: { Accept: 'application/json' } });
async function adminRequest(path, method, csrfToken, body) {
  const response = await fetch(`${baseUrl}${path}`, { method, credentials: 'include', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(body) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.detail || `Admin request returned HTTP ${response.status}`);
  return payload;
}
export const createCommunity = (csrfToken, body) => adminRequest('/api/communities', 'POST', csrfToken, body);
export const createCampaign = (csrfToken, body) => adminRequest('/api/campaigns', 'POST', csrfToken, body);
export const registerEligibility = (csrfToken, id, participantRef) => adminRequest(`/api/campaigns/${encodeURIComponent(id)}/eligibility`, 'POST', csrfToken, { participant_ref: participantRef });
export const issueToken = (id, participantRef) => adminRequest(`/api/campaigns/${encodeURIComponent(id)}/tokens/issue`, 'POST', '', { participant_ref: participantRef });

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
