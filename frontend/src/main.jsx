import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { apiConfig, getCampaign, getResults, getStatus, submitCampaignReport } from './api';
import { createPrivateShares } from './wasmClient';

const previewCampaign = { name: 'Software internship compensation', community: 'BlindMark community', participants: 37, minimum: 50, unit: 'USD per month' };
const previewBuckets = ['Below $1,000', '$1,000–$1,499', '$1,500–$1,999', '$2,000–$2,499', '$2,500–$2,999', '$3,000–$3,499', '$3,500–$3,999', '$4,000–$4,499', '$4,500–$4,999', '$5,000–$5,999', '$6,000–$7,499', '$7,500+'];

function App() {
  const [step, setStep] = useState('home');
  const [bucket, setBucket] = useState('');
  const [token, setToken] = useState('');
  const [liveCampaign, setLiveCampaign] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState(null);
  const [apiError, setApiError] = useState('');
  const [sharding, setSharding] = useState(false);
  const [shardError, setShardError] = useState('');
  const [sharesReady, setSharesReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const active = liveCampaign || previewCampaign;
  const buckets = liveCampaign?.bucket_configuration || previewBuckets;

  useEffect(() => { if (!apiConfig.enabled) return; Promise.all([getCampaign(), getResults(), getStatus()]).then(([c, r, s]) => { setLiveCampaign(c); setResult(r); setStatus(s); }).catch((error) => setApiError(error.message)); }, []);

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
    try { const shares = await createPrivateShares(Number(bucket)); if (apiConfig.submissionEnabled) await submitCampaignReport(token, shares); setSharesReady(true); setStep('submitted'); }
    catch (error) { setShardError(error instanceof Error ? error.message : 'Could not prepare the private submission.'); }
    finally { setSharding(false); }
  }

  return <main className="app-shell">
    <nav className="nav"><a className="brand" href="#top" onClick={() => setStep('home')}><span className="brand-mark">B</span><span>BlindMark</span></a><span className="prototype-label">Participant preview</span></nav>
    <section className="content" id="top">
      {step === 'home' && <><p className="eyebrow">PRIVATE COMMUNITY BENCHMARKS</p><h1>Share a number.<br /><em>Keep it yours.</em></h1><p className="lede">BlindMark helps groups learn what is fair without revealing anyone’s individual answer.</p>{apiError && <div className="notice error">Could not load the configured campaign: {apiError}</div>}<div className="campaign-card"><div><p className="card-kicker">{apiConfig.enabled ? 'LIVE CAMPAIGN' : 'PREVIEW CAMPAIGN'}</p><h2>{active.title || active.name}</h2><p className="muted">{active.description || active.community} · {active.category || active.unit}</p></div><button className="primary" onClick={() => setStep('submit')}>Join campaign <span>→</span></button></div><div className="three-up"><Info number="01" title="Your answer is split" text="Your browser creates two cryptographic pieces instead of sending your answer as-is." /><Info number="02" title="No single server knows" text="The pieces go to separate aggregators that cannot reconstruct your answer alone." /><Info number="03" title="Results need a crowd" text="A result appears only after this campaign reaches its minimum group size." /></div>{status && <div className="status-card"><div className="status-heading"><strong>{status.participant_count} of {status.minimum_participants}</strong><button className="refresh-button" onClick={refreshResults} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh status'}</button></div><span>{status.threshold_reached ? 'Minimum reached — results can be reviewed.' : 'participants needed before results can be released'}</span><div className="progress"><i style={{ width: `${Math.min(100, status.participant_count / status.minimum_participants * 100)}%` }} /></div></div>}{result?.release_status === 'withheld' && <div className="notice">Results are currently withheld until the campaign reaches its privacy threshold.</div>}{result?.release_status === 'released' && <div className="released-result"><p className="card-kicker">RELEASED RESULT</p><strong>{result.participant_count} participants contributed</strong><p>{result.message}</p></div>}</>}
      {step === 'submit' && <div className="narrow-panel"><button className="back" onClick={() => setStep('home')}>← Back to campaign</button><p className="eyebrow">YOUR PRIVATE SUBMISSION</p><h1>Choose your<br /><em>answer range.</em></h1><p className="lede">BlindMark records a bucket, not your exact number. Your browser will create the private shares locally.</p><form onSubmit={submit} className="submission-form"><label htmlFor="bucket">Your range <span>({active.category || 'campaign bucket'})</span></label><select id="bucket" value={bucket} onChange={(event) => setBucket(event.target.value)}><option value="">Choose a range</option>{buckets.map((label, index) => <option value={index} key={label}>{label}</option>)}</select>{apiConfig.submissionEnabled && <><label htmlFor="token" className="token-label">Campaign token</label><input className="token-input" id="token" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste your one-time token" autoComplete="off" /></>}<p className="field-help">The exact range choice is converted into a one-hot cryptographic report before it leaves your browser.</p>{shardError && <div className="notice error">{shardError}</div>}<button className="primary full" type="submit" disabled={bucket === '' || sharding || (apiConfig.submissionEnabled && token.length < 16)}>{sharding ? 'Preparing private shares…' : <>Submit privately <span>→</span></>}</button></form></div>}
      {step === 'submitted' && <div className="narrow-panel confirmation"><div className="success-icon">✓</div><p className="eyebrow">{apiConfig.submissionEnabled ? 'SUBMISSION ACCEPTED' : 'PRIVATE SHARES CREATED'}</p><h1>Your answer is<br /><em>{apiConfig.submissionEnabled ? 'counted privately.' : 'ready to send.'}</em></h1><p className="lede">Two separate cryptographic shares were created in your browser. They do not reveal your selected range by themselves.</p><div className="notice">{sharesReady ? (apiConfig.submissionEnabled ? 'The Leader and Helper accepted the verified submission.' : 'The shares are ready. Enable the development submission flag to deliver them to the local aggregators.') : 'No shares were created.'}</div><button className="secondary full" onClick={() => setStep('home')}>Return to campaign</button></div>}
    </section><footer><span>BlindMark</span><span>Built for useful answers, not personal data.</span></footer>
  </main>;
}
function Info({ number, title, text }) { return <article className="info"><span>{number}</span><h3>{title}</h3><p>{text}</p></article>; }
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
