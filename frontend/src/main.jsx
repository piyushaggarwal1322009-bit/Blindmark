import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './theme.css';
import { adminLogin, adminLogout, apiConfig, createCampaign, createCommunity, getCampaign, getResults, getStatus, issueToken, registerEligibility, submitCampaignReport } from './api';
import { createPrivateShares } from './wasmClient';

const previewCampaign = { name: 'Software internship compensation', community: 'BlindMark community', participants: 37, minimum: 50, unit: 'USD per month' };
const previewBuckets = ['Below $1,000', '$1,000–$1,499', '$1,500–$1,999', '$2,000–$2,499', '$2,500–$2,999', '$3,000–$3,499', '$3,500–$3,999', '$4,000–$4,499', '$4,500–$4,999', '$5,000–$5,999', '$6,000–$7,499', '$7,500+'];
const historyKey = 'blindmark.participant-history.v1';

function newReceipt() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `bm-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readHistory() {
  try { return JSON.parse(localStorage.getItem(historyKey) || '[]'); }
  catch { return []; }
}

function saveHistory(entry) {
  try { localStorage.setItem(historyKey, JSON.stringify([entry, ...readHistory()].slice(0, 10))); }
  catch { /* Private browsing can disable local storage; submission still works. */ }
}

function ReleasedResults({ result, buckets }) {
  if (result?.release_status !== 'released' || !Array.isArray(result.histogram)) return null;
  const maximum = Math.max(...result.histogram, 1);
  return <section className="results-card">
    <div className="status-heading"><div><p className="card-kicker">ANONYMOUS GROUP RESULTS</p><h2>What the community shared</h2></div><span className="released-pill">Released</span></div>
    <p className="muted">These are aggregate counts only. BlindMark never shows which participant selected a bucket.</p>
    <div className="bars" aria-label="Anonymous result distribution">
      {result.histogram.map((count, index) => <div className="bar-row" key={`${buckets[index] || index}-${count}`}><span className="bar-label">{buckets[index] || `Bucket ${index + 1}`}</span><div className="bar-track"><i style={{ width: `${count / maximum * 100}%` }} /></div><strong>{count}</strong></div>)}
    </div>
    <p className="results-footnote">{result.participant_count} participants included · Released only after the privacy threshold was reached.</p>
  </section>;
}

function AdminDashboard({ campaign, status, result, onRefresh, refreshing, error }) {
  const [adminKey, setAdminKey] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [communityName, setCommunityName] = useState('');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignCategory, setCampaignCategory] = useState('');
  const [campaignBuckets, setCampaignBuckets] = useState('Below target,Target,Above target');
  const [minimumParticipants, setMinimumParticipants] = useState('3');
  const [participantRef, setParticipantRef] = useState('');
  const [issuedToken, setIssuedToken] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const [adminError, setAdminError] = useState('');
  const [working, setWorking] = useState(false);
  const [createdCampaignId, setCreatedCampaignId] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  if (!apiConfig.backendEnabled) return <div className="admin-empty"><p className="eyebrow">ADMIN OPERATIONS</p><h1>Connect the backend.</h1><p className="lede">Set VITE_API_BASE_URL to use the admin console. No admin secret is embedded in this frontend.</p></div>;
  const name = campaign?.title || campaign?.name || 'Campaign operations';
  const participantLink = createdCampaignId ? `${window.location.origin}/?campaign=${encodeURIComponent(createdCampaignId)}` : '';
  async function run(action) { setWorking(true); setAdminError(''); setAdminMessage(''); try { await action(); } catch (e) { setAdminError(e instanceof Error ? e.message : 'Admin operation failed.'); } finally { setWorking(false); } }
  function login() { return run(async () => { const result = await adminLogin(adminKey); setCsrfToken(result.csrf_token); setAdminKey(''); setAdminMessage('Admin session active.'); }); }
  function logout() { return run(async () => { await adminLogout(); setCsrfToken(''); setAdminMessage('Admin session ended.'); }); }
  function makeCommunity() { return run(async () => { const result = await createCommunity(csrfToken, { name: communityName, description: 'Created from the BlindMark admin console.' }); setCommunityId(result.id); setAdminMessage(`Community created: ${result.name}`); }); }
  function makeCampaign() { return run(async () => { const result = await createCampaign(csrfToken, { community_id: communityId, title: campaignTitle, description: 'Created from the BlindMark admin console.', category: campaignCategory, bucket_configuration: campaignBuckets.split(',').map((value) => value.trim()).filter(Boolean), minimum_participants: Number(minimumParticipants) }); setCreatedCampaignId(result.id); setAdminMessage(`Campaign created: ${result.id}`); }); }
  function makeToken() { return run(async () => { await registerEligibility(csrfToken, apiConfig.campaignId, participantRef); const result = await issueToken(apiConfig.campaignId, participantRef); setIssuedToken(result.token); setAdminMessage('Participant token issued. Copy it securely; it cannot be recovered.'); }); }
  async function copyParticipantLink() { try { await navigator.clipboard.writeText(participantLink); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 1800); } catch { setAdminError('Could not copy the link. Select and copy it manually.'); } }
  return <div className="admin-panel">
    <div className="admin-heading"><div><p className="eyebrow">ADMIN OPERATIONS</p><h1>{name}</h1><p className="lede">Operational status only. Participant answers and identities are never displayed here.</p></div><button className="secondary" onClick={onRefresh} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh'}</button></div>
    {error && <div className="notice error">{error}</div>}
    <div className="admin-card"><p className="card-kicker">PROTECTED ACTIONS</p><h2>Admin session</h2><p className="muted">The key is used once to start a signed HttpOnly session. It is cleared from memory after login.</p>{csrfToken ? <button className="secondary" onClick={logout} disabled={working}>Log out admin session</button> : <div className="login-row"><input className="token-input" type="password" value={adminKey} onChange={(event) => setAdminKey(event.target.value)} placeholder="Development admin key" autoComplete="off" /><button className="secondary" onClick={login} disabled={working || !adminKey}>Log in</button></div>}</div>
    {(adminMessage || adminError) && <div className={`notice${adminError ? ' error' : ''}`}>{adminError || adminMessage}</div>}
    <div className="admin-actions"><div className="admin-card"><p className="card-kicker">NEW COMMUNITY</p><input className="token-input" value={communityName} onChange={(event) => setCommunityName(event.target.value)} placeholder="Community name" /><button className="secondary full" disabled={working || !csrfToken || communityName.length < 2} onClick={makeCommunity}>Create community</button>{communityId && <small className="form-note">Community ID: {communityId}</small>}</div><div className="admin-card"><p className="card-kicker">NEW CAMPAIGN</p><input className="token-input" value={campaignTitle} onChange={(event) => setCampaignTitle(event.target.value)} placeholder="Campaign title" /><input className="token-input" value={campaignCategory} onChange={(event) => setCampaignCategory(event.target.value)} placeholder="Category" /><input className="token-input" value={campaignBuckets} onChange={(event) => setCampaignBuckets(event.target.value)} placeholder="Buckets separated by commas" /><input className="token-input" type="number" min="3" value={minimumParticipants} onChange={(event) => setMinimumParticipants(event.target.value)} placeholder="Minimum participants" /><button className="secondary full" disabled={working || !csrfToken || !communityId || campaignTitle.length < 3 || campaignCategory.length < 2} onClick={makeCampaign}>Create campaign</button>{participantLink && <div className="share-output"><small>Participant invitation link</small><code>{participantLink}</code><button className="secondary full" onClick={copyParticipantLink}>{copiedLink ? 'Copied' : 'Copy participant link'}</button></div>}</div><div className="admin-card"><p className="card-kicker">PARTICIPANT ACCESS</p><input className="token-input" value={participantRef} onChange={(event) => setParticipantRef(event.target.value)} placeholder="Participant reference" autoComplete="off" /><button className="secondary full" disabled={working || !csrfToken || !apiConfig.campaignId || participantRef.length < 3} onClick={makeToken}>Issue token</button>{!apiConfig.campaignId && <small className="form-note">Open an existing campaign link to issue a token for it.</small>}{issuedToken && <div className="token-output"><small>Copy this once:</small><code>{issuedToken}</code></div>}</div></div>
    <div className="admin-grid"><Metric label="Participation" value={status ? `${status.participant_count}/${status.minimum_participants}` : '—'} detail={status?.threshold_reached ? 'Privacy threshold reached' : 'Waiting for threshold'} /><Metric label="Campaign state" value={campaign?.status || '—'} detail={campaign?.category || 'No category'} /><Metric label="Results" value={result?.release_status || 'withheld'} detail={result?.release_status === 'released' ? 'Public aggregate available' : 'Aggregate remains protected'} /></div>
    <div className="admin-card"><p className="card-kicker">RELEASE CONTROL</p><h2>{result?.release_status === 'released' ? 'Aggregate results are released' : 'Results are still protected'}</h2><p className="muted">BlindMark releases only aggregate results after the configured participant threshold is met. Result collection and campaign-management actions remain protected backend operations.</p><div className="progress admin-progress"><i style={{ width: `${status ? Math.min(100, status.participant_count / status.minimum_participants * 100) : 0}%` }} /></div></div>
  </div>;
}

function Metric({ label, value, detail }) { return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }

function App() {
  const [step, setStep] = useState('home');
  const [bucket, setBucket] = useState('');
  const [token, setToken] = useState('');
  const [liveCampaign, setLiveCampaign] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState(null);
  const [apiError, setApiError] = useState('');
  const [campaignLoading, setCampaignLoading] = useState(apiConfig.enabled);
  const [sharding, setSharding] = useState(false);
  const [shardError, setShardError] = useState('');
  const [sharesReady, setSharesReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [history, setHistory] = useState(() => readHistory());
  const [adminMode, setAdminMode] = useState(() => new URLSearchParams(window.location.search).get('view') === 'admin');
  const active = liveCampaign || previewCampaign;
  const buckets = liveCampaign?.bucket_configuration || previewBuckets;

  useEffect(() => { if (!apiConfig.enabled) return; Promise.all([getCampaign(), getResults(), getStatus()]).then(([c, r, s]) => { setLiveCampaign(c); setResult(r); setStatus(s); setApiError(''); }).catch((error) => setApiError(error instanceof Error ? error.message : 'Could not load this campaign.')).finally(() => setCampaignLoading(false)); }, []);

  async function refreshResults() {
    if (!apiConfig.enabled) return;
    setRefreshing(true);
    try { const [r, s] = await Promise.all([getResults(), getStatus()]); setResult(r); setStatus(s); setApiError(''); }
    catch (error) { setApiError(error instanceof Error ? error.message : 'Could not refresh campaign status.'); }
    finally { setRefreshing(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (bucket === '') return;
    setSharding(true); setShardError('');
    try {
      const shares = await createPrivateShares(Number(bucket));
      if (apiConfig.submissionEnabled) await submitCampaignReport(token, shares);
      const entry = { receipt: newReceipt(), campaign: active.title || active.name, range: buckets[Number(bucket)], createdAt: new Date().toISOString(), delivered: apiConfig.submissionEnabled };
      saveHistory(entry); setHistory(readHistory()); setReceipt(entry.receipt); setSharesReady(true); setStep('submitted');
    }
    catch (error) { setShardError(error instanceof Error ? error.message : 'Could not prepare the private submission.'); }
    finally { setSharding(false); }
  }

  return <main className="app-shell">
    <header className="site-header"><nav className="nav" aria-label="Main navigation"><a className="brand" href="#top" onClick={() => { setStep('home'); setAdminMode(false); }}><img className="brand-logo" src="/blindmark.svg" alt="" width="36" height="36" /><span>BlindMark</span></a><div className="nav-links"><a href="#top" onClick={() => { setStep('home'); setAdminMode(false); }}>Home</a><a href="#idea" onClick={() => { setStep('home'); setAdminMode(false); }}>The idea</a><a href="#how-it-works" onClick={() => { setStep('home'); setAdminMode(false); }}>How it works</a></div><button className="nav-switch" onClick={() => { setStep('home'); setAdminMode(!adminMode); }}>{adminMode ? 'Participant view' : 'Admin dashboard'} <span>↗</span></button></nav></header>
    <section className="content" id="top">
      {adminMode ? <AdminDashboard campaign={liveCampaign} status={status} result={result} onRefresh={refreshResults} refreshing={refreshing} error={apiError} /> : <>
      {step === 'home' && <><div className="landing-hero"><div className="hero-copy"><p className="eyebrow">PRIVATE COMMUNITY BENCHMARKS</p><h1>Share a number.<br /><em>Keep it yours.</em></h1><p className="lede">BlindMark helps groups learn what is fair without revealing anyone’s individual answer.</p><button className="primary hero-cta" disabled={campaignLoading || Boolean(apiError)} onClick={() => setStep('submit')}>{campaignLoading ? 'Loading…' : 'Open the dashboard'} <span>→</span></button></div><div className="hero-panel"><div className="panel-glow" /><p className="card-kicker">{apiConfig.enabled ? 'LIVE CAMPAIGN' : 'PREVIEW CAMPAIGN'}</p><span className="panel-status">● Private by design</span><h2>{active.title || active.name}</h2><p className="muted">{active.description || active.community} · {active.category || active.unit}</p><div className="panel-stat"><strong>100%</strong><span>individual answers stay hidden</span></div><button className="secondary full" disabled={campaignLoading || Boolean(apiError)} onClick={() => setStep('submit')}>{campaignLoading ? 'Loading…' : 'Join campaign'} <span>→</span></button></div></div>{campaignLoading && <div className="notice" aria-live="polite">Loading campaign details…</div>}{apiError && <div className="notice error" role="alert">Could not load the configured campaign: {apiError} Check the invitation link or try again later.</div>}<section className="idea-section" id="idea"><p className="eyebrow">THE IDEA</p><h2>Useful answers without<br /><em>personal data.</em></h2><p className="muted">BlindMark turns sensitive group questions into privacy-preserving benchmarks. People can contribute honestly, while the community sees only the aggregate signal.</p></section><section className="how-section" id="how-it-works"><p className="eyebrow">HOW IT WORKS</p><div className="three-up"><Info number="01" title="Your answer is split" text="Your browser creates two cryptographic pieces instead of sending your answer as-is." /><Info number="02" title="No single server knows" text="The pieces go to separate aggregators that cannot reconstruct your answer alone." /><Info number="03" title="Results need a crowd" text="A result appears only after this campaign reaches its minimum group size." /></div></section>{history.length > 0 && <div className="history-card"><div className="status-heading"><div><p className="card-kicker">YOUR DEVICE HISTORY</p><strong>{history.length} private {history.length === 1 ? 'submission' : 'submissions'}</strong></div><span className="history-note">Stored only in this browser</span></div>{history.slice(0, 3).map((entry) => <div className="history-row" key={entry.receipt}><span>{entry.range}</span><small>{new Date(entry.createdAt).toLocaleDateString()}</small><code>{entry.receipt.slice(0, 8)}…</code></div>)}</div>}{status && <div className="status-card"><div className="status-heading"><strong>{status.participant_count} of {status.minimum_participants}</strong><button className="refresh-button" onClick={refreshResults} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh status'}</button></div><span>{status.threshold_reached ? 'Minimum reached — results can be reviewed.' : 'participants needed before results can be released'}</span><div className="progress"><i style={{ width: `${Math.min(100, status.participant_count / status.minimum_participants * 100)}%` }} /></div></div>}{result?.release_status === 'withheld' && <div className="notice">Results are currently withheld until the campaign reaches its privacy threshold.</div>}<ReleasedResults result={result} buckets={buckets} /></>}
      {step === 'submit' && <div className="narrow-panel"><button className="back" onClick={() => setStep('home')}>← Back to campaign</button><p className="eyebrow">YOUR PRIVATE SUBMISSION</p><h1>Choose your<br /><em>answer range.</em></h1><p className="lede">BlindMark records a bucket, not your exact number. Your browser will create the private shares locally.</p><form onSubmit={submit} className="submission-form"><label htmlFor="bucket">Your range <span>({active.category || 'campaign bucket'})</span></label><select id="bucket" value={bucket} onChange={(event) => setBucket(event.target.value)}><option value="">Choose a range</option>{buckets.map((label, index) => <option value={index} key={label}>{label}</option>)}</select>{apiConfig.submissionEnabled && <><label htmlFor="token" className="token-label">Campaign token</label><input className="token-input" id="token" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste your one-time token" autoComplete="off" /></>}<p className="field-help">The exact range choice is converted into a one-hot cryptographic report before it leaves your browser.</p>{shardError && <div className="notice error">{shardError}</div>}<button className="primary full" type="submit" disabled={bucket === '' || sharding || (apiConfig.submissionEnabled && token.length < 16)}>{sharding ? 'Preparing private shares…' : <>Submit privately <span>→</span></>}</button></form></div>}
      {step === 'submitted' && <div className="narrow-panel confirmation"><div className="success-icon">✓</div><p className="eyebrow">{apiConfig.submissionEnabled ? 'SUBMISSION ACCEPTED' : 'PRIVATE SHARES CREATED'}</p><h1>Your answer is<br /><em>{apiConfig.submissionEnabled ? 'counted privately.' : 'ready to send.'}</em></h1><p className="lede">Two separate cryptographic shares were created in your browser. They do not reveal your selected range by themselves.</p><div className="notice">{sharesReady ? (apiConfig.submissionEnabled ? 'The Leader and Helper accepted the verified submission.' : 'The shares are ready. Enable the development submission flag to deliver them to the local aggregators.') : 'No shares were created.'}</div>{receipt && <div className="receipt-card"><span>Private receipt</span><code>{receipt}</code><small>This receipt is saved only on this device. It does not contain your answer.</small></div>}<button className="secondary full" onClick={() => setStep('home')}>Return to campaign</button></div>}
      </>}
    </section><SiteFooter onNavigate={() => { setStep('home'); setAdminMode(false); }} />
  </main>;
}
function SiteFooter({ onNavigate }) {
  const privacyDialog = useRef(null);
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand"><a className="brand" href="#top" onClick={onNavigate}><img src="/blindmark.svg" width="38" height="38" alt="" /><span>BlindMark<span className="brand-dot">.</span></span></a><p>Honest answers. Private by design.<br />Community benchmarks for everyone.</p></div>
      <div className="footer-explore"><h2>Explore</h2><a href="#idea" onClick={onNavigate}>About BlindMark</a><a href="#how-it-works" onClick={onNavigate}>How it works</a><button onClick={() => privacyDialog.current?.showModal()}>Privacy policy</button><a href="https://github.com/piyushaggarwal1322009-bit/Blindmark" target="_blank" rel="noreferrer">Project repository ↗</a></div>
      <div className="footer-note"><span aria-hidden="true">◇</span><p>Built around private answers,<br />useful insights and trust.</p></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} BLINDMARK</span><span>PRIVATE COMMUNITY BENCHMARKS</span><a href="#top" onClick={onNavigate}>BACK TO TOP ↑</a></div>
    <dialog className="privacy-dialog" ref={privacyDialog} onClick={(event) => { if (event.target === event.currentTarget) privacyDialog.current.close(); }}>
      <div><p className="eyebrow">BLINDMARK</p><h2>Privacy policy</h2><p>BlindMark is designed to collect private contributions and release group results only after the campaign’s minimum participation threshold is met.</p><p>Submission receipts and selected ranges may be stored in your browser’s local storage. You can remove them by clearing this site’s data in your browser settings.</p><p>Administrators manage campaigns and participant access. For questions about a campaign’s data handling or retention, contact its organizer.</p><button className="secondary" onClick={() => privacyDialog.current.close()}>Close</button></div>
    </dialog>
  </footer>;
}
function Info({ number, title, text }) { return <article className="info"><div className={`workflow-art art-${number}`} aria-hidden="true"><i /><i /><i /></div><span>STEP {number}</span><h3>{title}</h3><p>{text}</p></article>; }
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
