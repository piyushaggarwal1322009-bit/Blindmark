import ParticleScene from './ParticleScene';
import './landing.css';

const steps = [
  ['01', 'Private contribution', 'Choose a range. Your browser prepares private shares locally.'],
  ['02', 'Separate processing', 'The shares are processed separately to protect individual responses.'],
  ['03', 'Group threshold', 'Results remain withheld until the campaign reaches its minimum participation.'],
];

export default function Landing({ onJoin, onAdmin, loading, error, campaign }) {
  return <>
    <section className="motion-hero" aria-labelledby="landing-title">
      <div className="motion-bloom" aria-hidden="true" />
      <div className="motion-heading">
        <p className="motion-kicker">BLINDMARK / PRIVATE BENCHMARKS</p>
        <h1 id="landing-title"><span>Honest answers.</span><span>Shared insight.</span></h1>
      </div>
      <div className="orbit-stage"><ParticleScene /><div className="orbit-mark"><img src="/blindmark.svg" alt="" /></div></div>
      <div className="motion-actions">
        <p>Community benchmarks built around private contributions.</p>
        <div className="motion-buttons">
          <button className="primary" onClick={onJoin} disabled={loading || Boolean(error)}>{loading ? 'Loading…' : 'Join campaign'} <span>↗</span></button>
          <button className="motion-outline" onClick={onAdmin}>Admin dashboard <span>↗</span></button>
        </div>
        {campaign && <small>Campaign · {campaign.title || campaign.name}</small>}
      </div>
    </section>
    <section className="signal-section" id="idea">
      <div className="signal-title"><p className="motion-kicker">THE IDEA</p><h2>From private answers<br />to a shared signal.</h2></div>
      <div className="signal-stage"><ParticleScene compact /></div>
      <p className="signal-description">BlindMark helps communities explore sensitive questions through aggregate results, with participation thresholds that protect individual contributions.</p>
    </section>
    <section className="motion-workflow" id="how-it-works">
      <p className="motion-kicker">HOW IT WORKS</p><h2>Three steps to a benchmark.</h2>
      <div className="workflow-grid">{steps.map(([number, title, description]) => <article key={number}><span>{number} / 03</span><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
  </>;
}
