import { useState } from 'react';
import { ArrowRight, Check, ChevronRight, LockKeyhole, Network, ShieldCheck, Split, UsersRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const audiences = [
  ['Communities', 'Run a focused compensation or stipend benchmark for a defined cohort.'],
  ['Research pilots', 'Explore privacy-preserving collection patterns without presenting a production guarantee.'],
  ['Operators', 'Understand the separated roles behind a threshold-gated aggregate.'],
];

export default function Landing() {
  const navigate = useNavigate();
  const [bucket, setBucket] = useState<'Lower range' | 'Middle range' | 'Upper range'>('Middle range');
  const [step, setStep] = useState(0);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [interest, setInterest] = useState('Compensation');
  const labels = ['Choose a range', 'Split into reports', 'Release the group view'];
  const beginWorkspace = () => {
    window.localStorage.setItem('blindmark-local-interest', interest);
    navigate('/customer/discover');
  };

  return (
    <main className="landing-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <nav className="landing-nav" aria-label="Main navigation">
        <Link to="/" className="landing-brand" aria-label="BlindMark home"><span className="landing-mark" aria-hidden="true" /><span>BlindMark</span></Link>
        <div className="landing-nav-links"><a href="#how-it-works">How it works</a><a href="#for-whom">Who it is for</a><Link to="/workspace" className="landing-operator-link">Operator console</Link><button type="button" className="landing-nav-cta" onClick={() => setOnboardingOpen(true)}>Explore demo <ArrowRight size={15} /></button></div>
      </nav>

      <section className="landing-hero" id="main">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-device" aria-hidden="true"><div className="device-screen"><div className="device-topline"><span>BLINDMARK / PRIVATE BENCHMARKING</span><i /><i /><i /></div><div className="device-particles" /><div className="device-copy">WHERE A<br /><b>GROUP VIEW</b><br />DOESN'T REQUIRE<br />A CENTRAL RECORD.</div><div className="device-panel"><small>GROUP POLICY</small><strong>Threshold gate</strong><span>Demo architecture</span><em /></div></div><div className="device-base" /></div>
        <p className="landing-eyebrow">EXPERIMENTAL PRIVACY-PRESERVING BENCHMARKING</p>
        <h1>SEE THE RANGE.<br /><em>KEEP THE NUMBER YOURS.</em></h1>
        <p className="hero-copy">BlindMark is an early prototype for comparing compensation and stipends across a group, without putting an individual raw number in one central place.</p>
        <div className="hero-actions"><button type="button" className="landing-button landing-button-primary" onClick={() => setOnboardingOpen(true)}>Explore community demo <ArrowRight size={18} /></button><a className="landing-button landing-button-quiet" href="#how-it-works">See how it works <ChevronRight size={18} /></a></div>
        <p className="hero-note"><LockKeyhole size={14} /> Prototype status: do not submit real sensitive data.</p>
        <div className="hero-orbit" aria-hidden="true"><span /><span /><span /></div>
      </section>

      <section className="landing-intro landing-section" aria-labelledby="intro-title">
        <p className="landing-kicker">A clearer way to compare</p>
        <h2 id="intro-title">A group picture without a central ledger of individual values.</h2>
        <p>BlindMark’s documented architecture maps a value to a defined bucket, produces separate reports for independent aggregators, and only makes a group result available after a threshold is met. It is a design under active development, not a certified privacy system.</p>
      </section>

      <section className="landing-section privacy-demo" id="how-it-works" aria-labelledby="privacy-title">
        <div className="section-heading"><div><p className="landing-kicker">Interactive explainer</p><h2 id="privacy-title">Follow a value without revealing it.</h2></div><p>Illustrative only — this visual does not create or transmit a report.</p></div>
        <div className="demo-controls" role="group" aria-label="Choose an illustrative compensation range">
          {(['Lower range', 'Middle range', 'Upper range'] as const).map((item) => <button type="button" className={bucket === item ? 'selected' : ''} onClick={() => { setBucket(item); setStep(0); }} key={item}>{bucket === item && <Check size={14} />}{item}</button>)}
        </div>
        <div className="privacy-steps">
          {labels.map((label, index) => <button type="button" onClick={() => setStep(index)} className={step === index ? 'active' : ''} key={label}><span>0{index + 1}</span>{label}</button>)}
        </div>
        <div className="privacy-stage" aria-live="polite">
          {step === 0 && <><div className="privacy-value"><small>YOUR SELECTED RANGE</small><strong>{bucket}</strong><span>Only a category is illustrated here.</span></div><ArrowRight className="privacy-arrow" /><div className="privacy-value privacy-muted"><small>NOT SENT</small><strong>Raw value</strong><span>Not part of this demo.</span></div></>}
          {step === 1 && <><div className="report-card"><Split size={22} /><strong>Report A</strong><span>Unreadable share</span></div><div className="report-card"><Split size={22} /><strong>Report B</strong><span>Unreadable share</span></div><p className="stage-caption">The documented model sends distinct shares to separate aggregators.</p></>}
          {step === 2 && <><div className="threshold-ring"><UsersRound size={26} /><span>GROUP<br />THRESHOLD</span></div><div className="aggregate-card"><ShieldCheck size={22} /><strong>Aggregate view</strong><span>Released only after policy checks.</span></div><p className="stage-caption">Thresholds and noise are planned safeguards; exact behavior depends on the deployed system.</p></>}
        </div>
      </section>

      <section className="landing-section process-section" aria-label="How BlindMark works">
        <div className="process-copy"><p className="landing-kicker">The intended flow</p><h2>Built around separation, not slogans.</h2><p>Each role has a narrow job: validate a bounded input, process separate shares, and publish a group-level result under a policy gate.</p></div>
        <ol className="process-list"><li><span>01</span><div><strong>Choose a benchmark</strong><p>A community defines a bounded campaign and its group threshold.</p></div></li><li><span>02</span><div><strong>Create separate reports</strong><p>The architecture describes independent report shares for two aggregators.</p></div></li><li><span>03</span><div><strong>Review the group picture</strong><p>A collector combines eligible aggregate shares after policy checks.</p></div></li></ol>
      </section>

      <section className="landing-section audience-section" id="for-whom" aria-labelledby="audience-title"><p className="landing-kicker">Designed for careful pilots</p><h2 id="audience-title">For groups asking better questions.</h2><div className="audience-grid">{audiences.map(([title, copy]) => <article key={title}><Network size={20} /><h3>{title}</h3><p>{copy}</p><span>Prototype use <ArrowRight size={14} /></span></article>)}</div></section>

      <section className="landing-cta"><p className="landing-kicker">Explore the customer demonstration</p><h2>Start with the group view.</h2><p>The community experience uses synthetic examples only. It is not connected to membership, contribution, or aggregation services.</p><button type="button" className="landing-button landing-button-primary" onClick={() => setOnboardingOpen(true)}>Explore communities <ArrowRight size={18} /></button></section>
      <footer className="landing-footer"><span>BlindMark · experimental prototype</span><span>No trackers. No third-party scripts.</span></footer>
      {onboardingOpen && <div className="onboarding-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOnboardingOpen(false); }}><section className="onboarding-card" role="dialog" aria-modal="true" aria-labelledby="onboarding-title"><button type="button" className="onboarding-close" onClick={() => setOnboardingOpen(false)} aria-label="Close onboarding">×</button><p className="landing-kicker">LOCAL-ONLY PERSONALIZATION</p><h2 id="onboarding-title">What would you like to benchmark?</h2><p>Choose one to tailor the demo workspace. This choice is stored only in this browser, is never sent to BlindMark, and can be cleared in workspace settings.</p><div className="onboarding-options" role="group" aria-label="Benchmark interest">{['Compensation', 'Stipends', 'Research metrics'].map((item) => <button type="button" className={interest === item ? 'selected' : ''} onClick={() => setInterest(item)} key={item}>{interest === item && <Check size={15} />}{item}</button>)}</div><button type="button" className="landing-button landing-button-primary" onClick={beginWorkspace}>Continue to workspace <ArrowRight size={18} /></button></section></div>}
    </main>
  );
}
