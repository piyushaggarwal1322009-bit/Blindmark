import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, CircleHelp, Info, Shield, Users, WalletCards } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  demoCommunities,
  demoContributionHistory,
  emptyContractRateContribution,
  emptySalaryContribution,
  type CompensationType,
  type ContractRateContributionFormState,
  type DemoCommunity,
  type SalaryContributionFormState,
} from '../demo/customer';

const insightNames = ['Average', 'Median', 'Distribution'] as const;
const periodNames: Record<string, string> = { annual: 'per year', monthly: 'per month', hourly: 'per hour', daily: 'per day', project: 'per project' };

function formatAmount(value: number, currency: string, period: string) {
  const amount = new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
  return `${amount} ${periodNames[period] ?? ''}`.trim();
}

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="customer-page-intro">
      <div><p className="customer-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="customer-lede">{description}</p></div>
      {action && <div className="customer-intro-action">{action}</div>}
    </div>
  );
}

function SampleNotice({ children = 'Sample data · illustrative only' }: { children?: ReactNode }) {
  return <div className="sample-notice"><span className="sample-notice-icon"><Info size={15} /></span><span>{children}</span><strong>DEMO</strong></div>;
}

function CommunityCard({ community, onJoin }: { community: DemoCommunity; onJoin?: (community: DemoCommunity) => void }) {
  return (
    <article className="community-card">
      <div className="community-card-top"><span className={`community-symbol symbol-${community.compensationType}`} aria-hidden="true">{community.compensationType === 'salary' ? 'S' : 'R'}</span><span className="sample-chip">Sample</span></div>
      <p className="community-category">{community.category} <span>·</span> {community.compensationType === 'salary' ? 'Salary' : 'Contract rate'}</p>
      <h2><Link to={`/customer/communities/${community.id}`}>{community.name}<ChevronRight size={17} /></Link></h2>
      <p className="community-description">{community.description}</p>
      <div className="community-card-meta"><span><Users size={14} /> {community.illustrativeMemberCount} illustrative members</span><span>{community.currency} · {periodNames[community.period]}</span></div>
      <div className="insight-tags">{insightNames.map((name) => <span key={name}>{name}</span>)}</div>
      <div className="community-card-actions"><Link className="text-action" to={`/customer/communities/${community.id}`}>View sample insights <ArrowRight size={15} /></Link>{onJoin && <button className="quiet-action" type="button" onClick={() => onJoin(community)}>Join preview</button>}</div>
    </article>
  );
}

function Distribution({ community }: { community: DemoCommunity }) {
  const maxCount = Math.max(...community.insights.distribution.map((bucket) => bucket.count));
  return (
    <section className="insight-panel distribution-panel" aria-labelledby="distribution-title">
      <div className="insight-panel-heading"><div><span className="insight-index">03</span><h2 id="distribution-title">Distribution</h2></div><span>Sample responses by range</span></div>
      <div className="distribution-list">
        {community.insights.distribution.map((bucket) => (
          <div className="distribution-row" key={bucket.label}>
            <span className="distribution-label">{bucket.label}</span>
            <div className="distribution-track" aria-hidden="true"><span style={{ width: `${(bucket.count / maxCount) * 100}%` }} /></div>
            <span className="distribution-value">{bucket.count} <small>({bucket.percentage}%)</small></span>
          </div>
        ))}
      </div>
      <p className="insight-footnote">Synthetic aggregate buckets. No individual contribution records are shown.</p>
    </section>
  );
}

function InsightPanels({ community }: { community: DemoCommunity }) {
  return (
    <div className="customer-insights">
      <section className="insight-panel summary-insight"><div className="insight-panel-heading"><div><span className="insight-index">01</span><h2>Average</h2></div><span>Sample aggregate</span></div><strong className="insight-number">{formatAmount(community.insights.average, community.currency, community.period)}</strong><p>Across {community.insights.sampleSize} synthetic sample records.</p></section>
      <section className="insight-panel summary-insight median-insight"><div className="insight-panel-heading"><div><span className="insight-index">02</span><h2>Median</h2></div><span>Sample aggregate</span></div><strong className="insight-number">{formatAmount(community.insights.median, community.currency, community.period)}</strong><p>The midpoint of this fictional sample.</p></section>
      <Distribution community={community} />
    </div>
  );
}

export function CustomerDiscoverPage() {
  const [notice, setNotice] = useState('');
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Find your community" title="Know the numbers. Never expose the people." description="Explore fictional salary and independent-work rate examples. Every number here is synthetic, not a live community statistic." action={<Link className="customer-primary-button" to="/customer/create-community">Create a community <ArrowRight size={16} /></Link>} />
      <SampleNotice>All communities and figures below are synthetic. No live membership or contribution data is connected.</SampleNotice>
      {notice && <p className="inline-confirmation" role="status">{notice}</p>}
      <div className="community-grid">{demoCommunities.map((community) => <CommunityCard key={community.id} community={community} onJoin={(selected) => setNotice(`Demo preview — no membership was created or saved for ${selected.name}.`)} />)}</div>
      <section className="customer-bottom-callout"><div><span className="callout-mark"><Shield size={18} /></span><div><h2>Only group-level insights are intended here.</h2><p>The live product would require reviewed privacy and eligibility protections. This preview does not implement them.</p></div></div><Link to="/customer/privacy">Read the privacy approach <ArrowRight size={15} /></Link></section>
    </div>
  );
}

export function CustomerCommunityPage() {
  const { communityId } = useParams();
  const community = demoCommunities.find((item) => item.id === communityId);
  if (!community) return <div className="customer-page"><PageIntro eyebrow="Community" title="We couldn’t find that sample." description="Choose a community from the discover page." /><Link className="text-action" to="/customer/discover">Browse communities <ArrowRight size={15} /></Link></div>;
  return (
    <div className="customer-page">
      <div className="customer-back-link"><Link to="/customer/discover">← Discover</Link><span>/</span><span>{community.category}</span></div>
      <PageIntro eyebrow={`${community.category} · ${community.compensationType === 'salary' ? 'Salary' : 'Freelance / contract rate'}`} title={community.name} description={community.description} action={<Link className="customer-primary-button" to={`/customer/contribute?community=${community.id}`}>Contribute in demo <ArrowRight size={16} /></Link>} />
      <SampleNotice>Sample insights only. No individual contributions or member-level compensation are displayed.</SampleNotice>
      <section className="community-context-grid">
        <div className="context-block"><span>WHO IT’S FOR</span><p>{community.audience}</p></div>
        <div className="context-block"><span>ELIGIBILITY CONTEXT</span><p>{community.eligibility}</p></div>
        <div className="context-block"><span>COMPENSATION BASIS</span><p>{community.compensationType === 'salary' ? 'Salary' : 'Freelance / contract rate'} · {community.currency} · {periodNames[community.period]}</p></div>
        <div className="context-block"><span>ILLUSTRATIVE SAMPLE</span><p>{community.illustrativeMemberCount} fictional records</p></div>
      </section>
      <div className="insights-heading"><div><p className="customer-eyebrow">Group view</p><h2>Three sample insights</h2></div><span>Units: {community.currency} {periodNames[community.period]}</span></div>
      <InsightPanels community={community} />
      <p className="customer-caveat">In a future product, only eligible aggregate insights are intended to be visible to community members. That protection is not active in this demo, and these numbers are not real market data.</p>
    </div>
  );
}

export function CustomerCommunitiesPage() {
  const joined = demoCommunities.filter((community) => ['software-engineers', 'independent-freelancers'].includes(community.id));
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Your circles" title="My communities" description="A sample view of communities you might follow. Nothing here represents a real account or saved membership." action={<Link className="customer-secondary-button" to="/customer/discover">Discover more</Link>} />
      <SampleNotice>Fictional memberships for interface preview. Joining is not connected to a service.</SampleNotice>
      <div className="community-grid">{joined.map((community) => <CommunityCard key={community.id} community={community} />)}</div>
      <div className="customer-empty-link"><p>Looking for another professional group?</p><Link className="text-action" to="/customer/discover">Browse all sample communities <ArrowRight size={15} /></Link></div>
    </div>
  );
}

export function CustomerCreatePage() {
  const [confirmation, setConfirmation] = useState(false);
  const [communityName, setCommunityName] = useState('');
  const [description, setDescription] = useState('');
  const [eligibility, setEligibility] = useState('');
  const navigate = useNavigate();

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCommunityName('');
    setDescription('');
    setEligibility('');
    setConfirmation(true);
  }

  return (
    <div className="customer-page customer-form-page">
      <div className="customer-back-link"><Link to="/customer/discover">← Discover</Link></div>
      <PageIntro eyebrow="A local preview" title="Create a community" description="Set up a fictional community concept. This form does not create, publish, or save a community." />
      <SampleNotice>This is a demo interaction. No community details leave this page.</SampleNotice>
      {confirmation ? <div className="demo-confirmation" role="status"><span><Check size={18} /></span><div><h2>Demo preview — no community was created or saved.</h2><p>Your form has been cleared. Nothing was sent or stored.</p></div><button className="customer-secondary-button" type="button" onClick={() => { setConfirmation(false); navigate('/customer/discover'); }}>Back to discover</button></div> : (
        <form className="customer-form" onSubmit={submitDemo}>
          <label className="customer-field"><span>Community name</span><input value={communityName} onChange={(event) => setCommunityName(event.target.value)} maxLength={80} required autoComplete="off" /></label>
          <label className="customer-field"><span>Description</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} maxLength={260} required /></label>
          <div className="customer-form-grid">
            <label className="customer-field"><span>Professional category</span><select defaultValue="software"><option value="software">Software and technology</option><option value="product">Product and design</option><option value="freelance">Independent work</option><option value="student">Students and early career</option><option value="other">Other professional group</option></select></label>
            <label className="customer-field"><span>Compensation type</span><select defaultValue="salary"><option value="salary">Salary</option><option value="contract-rate">Freelance / contract rate</option></select></label>
          </div>
          <label className="customer-field"><span>General eligibility description</span><textarea value={eligibility} onChange={(event) => setEligibility(event.target.value)} rows={2} maxLength={220} required /></label>
          <div className="customer-form-actions"><button type="button" className="customer-secondary-button" onClick={() => navigate('/customer/discover')}>Cancel</button><button type="submit" className="customer-primary-button">Preview community <ArrowRight size={16} /></button></div>
        </form>
      )}
    </div>
  );
}

export function CustomerContributePage() {
  const [searchParams] = useSearchParams();
  const requestedCommunity = demoCommunities.find((community) => community.id === searchParams.get('community'));
  const [compensationType, setCompensationType] = useState<CompensationType>(requestedCommunity?.compensationType ?? 'salary');
  const [salary, setSalary] = useState<SalaryContributionFormState>({ ...emptySalaryContribution });
  const [contractRate, setContractRate] = useState<ContractRateContributionFormState>({ ...emptyContractRateContribution });
  const [communityId, setCommunityId] = useState(requestedCommunity?.id ?? demoCommunities[0].id);
  const [confirmation, setConfirmation] = useState(false);

  const matchingCommunities = demoCommunities.filter((community) => community.compensationType === compensationType);
  const selectedCommunity = matchingCommunities.find((community) => community.id === communityId) ?? matchingCommunities[0];

  function changeType(nextType: CompensationType) {
    setCompensationType(nextType);
    const firstCommunity = demoCommunities.find((community) => community.compensationType === nextType);
    if (firstCommunity) setCommunityId(firstCommunity.id);
    setConfirmation(false);
    setSalary({ ...emptySalaryContribution });
    setContractRate({ ...emptyContractRateContribution });
  }

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalary({ ...emptySalaryContribution });
    setContractRate({ ...emptyContractRateContribution });
    setConfirmation(true);
  }

  return (
    <div className="customer-page customer-form-page">
      <PageIntro eyebrow="A private-by-design goal, not active here" title="Contribute a range" description="Help shape a future community benchmark. This preview does not send or securely aggregate your entry." />
      <div className="contribution-warning"><Shield size={18} /><p><strong>Demo only. Your entry will not be submitted or securely aggregated.</strong><span>Use fictional values only. Do not enter real compensation information.</span></p></div>
      <div className="contribution-switch" role="group" aria-label="Choose compensation type">
        <button type="button" aria-pressed={compensationType === 'salary'} className={compensationType === 'salary' ? 'selected' : ''} onClick={() => changeType('salary')}>Salary</button>
        <button type="button" aria-pressed={compensationType === 'contract-rate'} className={compensationType === 'contract-rate' ? 'selected' : ''} onClick={() => changeType('contract-rate')}>Freelance / contract rate</button>
      </div>
      {confirmation ? <div className="demo-confirmation" role="status"><span><Check size={18} /></span><div><h2>No contribution was transmitted, saved, or included in any real statistic.</h2><p>The in-page fields have been cleared. This demo has no contribution service.</p></div><button className="customer-secondary-button" type="button" onClick={() => setConfirmation(false)}>Start over</button></div> : (
        <form className="customer-form" onSubmit={submitDemo}>
          <label className="customer-field"><span>Sample community</span><select value={selectedCommunity.id} onChange={(event) => setCommunityId(event.target.value)}>{matchingCommunities.map((community) => <option value={community.id} key={community.id}>{community.name} · sample data</option>)}</select></label>
          <div className="customer-form-grid">
            <label className="customer-field"><span>{compensationType === 'salary' ? 'Amount' : 'Rate amount'}</span><input type="number" min="0" step="any" required inputMode="decimal" value={compensationType === 'salary' ? salary.amount : contractRate.amount} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, amount: event.target.value })) : setContractRate((current) => ({ ...current, amount: event.target.value }))} /></label>
            <label className="customer-field"><span>Currency</span><select value={compensationType === 'salary' ? salary.currency : contractRate.currency} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, currency: event.target.value })) : setContractRate((current) => ({ ...current, currency: event.target.value }))}><option>USD</option><option>CAD</option><option>GBP</option><option>EUR</option><option>AUD</option></select></label>
            <label className="customer-field"><span>{compensationType === 'salary' ? 'Compensation period' : 'Rate period'}</span><select value={compensationType === 'salary' ? salary.period : contractRate.period} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, period: event.target.value as SalaryContributionFormState['period'] })) : setContractRate((current) => ({ ...current, period: event.target.value as ContractRateContributionFormState['period'] }))}>{compensationType === 'salary' ? <><option value="annual">Annual</option><option value="monthly">Monthly</option><option value="hourly">Hourly</option></> : <><option value="hourly">Hourly</option><option value="daily">Daily</option><option value="project">Project-based</option></>}</select></label>
            <label className="customer-field"><span>{compensationType === 'salary' ? 'Role or job family' : 'Service or role category'}</span><input value={compensationType === 'salary' ? salary.role : contractRate.service} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, role: event.target.value })) : setContractRate((current) => ({ ...current, service: event.target.value }))} autoComplete="off" /></label>
            <label className="customer-field"><span>Experience range</span><select value={compensationType === 'salary' ? salary.experience : contractRate.experience} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, experience: event.target.value })) : setContractRate((current) => ({ ...current, experience: event.target.value }))}><option value="">Select a range</option><option>0–2 years</option><option>3–5 years</option><option>6–10 years</option><option>11+ years</option></select></label>
            {compensationType === 'salary' && <label className="customer-field"><span>Work arrangement</span><select value={salary.arrangement} onChange={(event) => setSalary((current) => ({ ...current, arrangement: event.target.value }))}><option value="">Select an arrangement</option><option>On-site</option><option>Hybrid</option><option>Remote</option></select></label>}
            <label className="customer-field"><span>Broad location</span><select value={compensationType === 'salary' ? salary.location : contractRate.location} onChange={(event) => compensationType === 'salary' ? setSalary((current) => ({ ...current, location: event.target.value })) : setContractRate((current) => ({ ...current, location: event.target.value }))}><option value="">Select a broad region</option><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Europe</option><option>Australia / New Zealand</option><option>Other region</option></select></label>
          </div>
          <p className="data-minimization-note"><CircleHelp size={15} /> No employer, client, exact address, or contact details are requested.</p>
          <div className="customer-form-actions"><button type="button" className="customer-secondary-button" onClick={() => { setSalary({ ...emptySalaryContribution }); setContractRate({ ...emptyContractRateContribution }); }}>Clear form</button><button type="submit" className="customer-primary-button">Preview contribution <ArrowRight size={16} /></button></div>
        </form>
      )}
    </div>
  );
}

export function CustomerComparePage() {
  const [compensationType, setCompensationType] = useState<CompensationType>('salary');
  const matching = demoCommunities.filter((community) => community.compensationType === compensationType);
  const unitGroups = Array.from(new Map(matching.map((community) => [`${community.currency}-${community.period}`, { currency: community.currency, period: community.period }])).values());
  const [unitKey, setUnitKey] = useState('USD-annual');
  const compatible = matching.filter((community) => `${community.currency}-${community.period}` === unitKey);
  const activeCommunity = compatible[0];
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Compare group views" title="Similar units. Separate communities." description="Compare fictional aggregate examples only. Values are never combined across compensation types, currencies, or periods." />
      <SampleNotice>Every comparison below is synthetic. No personal compensation is collected or compared.</SampleNotice>
      <div className="compare-controls">
        <div className="contribution-switch" role="group" aria-label="Choose comparison type"><button type="button" className={compensationType === 'salary' ? 'selected' : ''} aria-pressed={compensationType === 'salary'} onClick={() => { setCompensationType('salary'); setUnitKey('USD-annual'); }}>Salary</button><button type="button" className={compensationType === 'contract-rate' ? 'selected' : ''} aria-pressed={compensationType === 'contract-rate'} onClick={() => { setCompensationType('contract-rate'); setUnitKey('USD-hourly'); }}>Freelance / contract rate</button></div>
        <label className="customer-field compare-unit"><span>Match currency and period</span><select value={unitGroups.some((group) => `${group.currency}-${group.period}` === unitKey) ? unitKey : `${unitGroups[0]?.currency}-${unitGroups[0]?.period}`} onChange={(event) => setUnitKey(event.target.value)}>{unitGroups.map((group) => <option key={`${group.currency}-${group.period}`} value={`${group.currency}-${group.period}`}>{group.currency} · {periodNames[group.period]}</option>)}</select></label>
      </div>
      {activeCommunity ? <>
        <section className="compare-table" aria-label="Synthetic aggregate community comparison">
          <div className="compare-table-heading"><span>Community</span><span>Average</span><span>Median</span><span>Sample</span></div>
          {compatible.map((community) => <div className="compare-table-row" key={community.id}><Link to={`/customer/communities/${community.id}`}>{community.name}<ChevronRight size={14} /></Link><strong>{formatAmount(community.insights.average, community.currency, community.period)}</strong><strong>{formatAmount(community.insights.median, community.currency, community.period)}</strong><span>{community.insights.sampleSize} fictional records</span></div>)}
        </section>
        <div className="compare-distributions"><div className="insights-heading"><div><p className="customer-eyebrow">Distribution</p><h2>Sample ranges</h2></div><span>Counts, with units held constant</span></div>{compatible.map((community) => <section className="compare-distribution" key={community.id}><h3><Link to={`/customer/communities/${community.id}`}>{community.name} <ArrowRight size={14} /></Link></h3><div className="mini-distribution">{community.insights.distribution.map((bucket) => <div key={bucket.label}><span>{bucket.label}</span><i><b style={{ width: `${bucket.percentage}%` }} /></i><strong>{bucket.count}</strong></div>)}</div></section>)}</div>
      </> : <div className="customer-empty"><p>No sample communities share these units yet.</p></div>}
      <p className="customer-caveat">These are illustrative group summaries. They are not sourced from people, live submissions, or current market data.</p>
    </div>
  );
}

export function CustomerHistoryPage() {
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Your history" title="My contributions" description="A sample history layout with fictional entries. Values typed into the demo form are never saved here." />
      <SampleNotice>Every row is fictional sample data, not your activity.</SampleNotice>
      <div className="history-list">{demoContributionHistory.map((item) => <article className="history-row" key={item.id}><span className="history-icon"><WalletCards size={17} /></span><div><h2>{item.label}</h2><p>{item.communityName} · {item.compensationType === 'salary' ? 'Salary' : 'Contract rate'} · {periodNames[item.period]}</p></div><time>{item.dateLabel}</time><span className="sample-chip">Sample</span></article>)}</div>
      <div className="history-footnote"><Info size={15} /><p>In this demo, contribution entries are fixtures. The form does not add items to this list or to any storage.</p></div>
    </div>
  );
}

export function CustomerPrivacyPage() {
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Privacy Center" title="Know the goal. Know the current limits." description="BlindMark is being designed to make community-level compensation insights possible without exposing individual contributions." />
      <SampleNotice>This UI is a demonstration. It is not evidence that privacy controls are active.</SampleNotice>
      <section className="privacy-principle"><span className="privacy-principle-icon"><Shield size={22} /></span><div><p className="customer-eyebrow">Product principle</p><h2>Know the numbers. Never expose the people.</h2><p>Our zero-visibility goal is that individual contributions are not visible to other community members, BlindMark operators, or administrators under an eventual reviewed cryptographic architecture. That guarantee is not provided by this prototype.</p></div></section>
      <div className="privacy-explain-grid">
        <article><span>01</span><h2>Secure aggregation is intended</h2><p>Multi-party computation (MPC) can split contributions so separate aggregation parties process shares and only a permitted group result is reconstructed. BlindMark’s prototypes do not yet establish this end-to-end for this customer experience.</p></article>
        <article><span>02</span><h2>Trust domains matter</h2><p>If one operator or administrator controls every aggregation party, they may be able to cross the intended separation. Independent administrative control and its limits must be designed, deployed, and reviewed.</p></article>
        <article><span>03</span><h2>Group safeguards are planned</h2><p>Minimum group sizes and query protections are proposed safeguards. They are not implemented guarantees in this demo, and no live thresholds or privacy budget are represented here.</p></article>
        <article><span>04</span><h2>This experience is synthetic</h2><p>Community counts, contribution history, averages, medians, and distributions are generated fixtures. No real contributions are transmitted, stored, or included in statistics.</p></article>
      </div>
      <div className="privacy-limit-note"><Info size={17} /><p><strong>Current prototype limitation</strong><br />The current system does not yet provide a verified production zero-visibility guarantee. Do not enter real salary or rate information in this demonstration.</p></div>
      <Link className="text-action" to="/customer/discover">Return to sample communities <ArrowRight size={15} /></Link>
    </div>
  );
}

export function CustomerNotFoundPage() {
  return (
    <div className="customer-page">
      <PageIntro eyebrow="Page not found" title="That page isn’t in this demo." description="Choose a sample community or return to the customer workspace." />
      <Link className="text-action" to="/customer/discover">Browse sample communities <ArrowRight size={15} /></Link>
    </div>
  );
}