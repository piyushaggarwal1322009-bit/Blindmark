import { useEffect, useRef, useState } from 'react';
import ParticleScene from './ParticleScene';
import './landing.css';

const scenes = [
  ['Honest answers.', 'Shared insight.', 'Private community benchmarks for questions that matter.'],
  ['Private by design.', 'Useful together.', 'Individual contributions stay private while the group learns from aggregate results.'],
  ['From answers', 'to a signal.', 'Your browser prepares private shares. Separate processing helps protect each contribution.'],
  ['One community.', 'A clearer picture.', 'Results become available when the campaign reaches its participation threshold.'],
];
const steps = [
  ['01', 'Private contribution', 'Choose a range. Your browser prepares private shares locally.'],
  ['02', 'Separate processing', 'Shares are processed separately to protect individual responses.'],
  ['03', 'Group threshold', 'Results remain withheld until the campaign reaches its minimum participation.'],
];
const articles = [
  { title: 'Why private benchmarks matter', tag: 'Perspective', body: 'Sensitive questions can be difficult to answer openly. A private benchmark helps a group understand the overall distribution while keeping individual responses out of the shared view.' },
  { title: 'Understanding the participation threshold', tag: 'Guide', body: 'Each campaign sets a minimum number of participants. Until that threshold is reached, aggregate results remain withheld. This helps reduce the risk of drawing conclusions about a single person.' },
  { title: 'From ranges to useful insights', tag: 'Explainer', body: 'Campaigns use ranges to group contributions. The released distribution shows how responses are spread across those ranges, giving the community a clearer picture of the group.' },
  { title: 'Planning a community campaign', tag: 'Guide', body: 'An organizer defines the question, response ranges and minimum participation. Clear wording and well-chosen ranges make the eventual group results easier to interpret.' },
];

export default function Landing({ onJoin, onAdmin, loading, error, campaign }) {
  const story = useRef(null);
  const progress = useRef(0);
  const layers = useRef([]);
  const mark = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let frame = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      frame = 0;
      if (!story.current) return;
      const rect = story.current.getBoundingClientRect();
      progress.current = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      const value = progress.current * 3;
      const current = Math.min(3, Math.round(value));
      setActive(current);
      if (mark.current) mark.current.style.opacity = String(Math.max(0, 1 - value * 2));
      layers.current.forEach((layer, i) => {
        if (!layer) return;
        const distance = value - i;
        const opacity = Math.max(0, 1 - Math.abs(distance));
        layer.style.opacity = String(opacity);
        layer.style.transform = reduced.matches ? 'none' : 'translateY(' + (-distance * 22) + 'px)';
        layer.style.filter = reduced.matches ? 'none' : 'blur(' + (1 - opacity) * 7 + 'px)';
        layer.style.pointerEvents = i === current ? 'auto' : 'none';
      });
      window.dispatchEvent(new Event('scene-redraw'));
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
    };
  }, []);
  return <>
    <section className="story" ref={story} aria-label="Explore BlindMark">
      <div className="story-sticky">
        <div className="story-light" aria-hidden="true" />
        <ParticleScene progress={progress} />
        <div className="story-mark" ref={mark} aria-hidden="true"><img src="/blindmark.svg" alt="" /></div>
        <div className="story-headings">
          {scenes.map(([first, second], i) => <div key={first} ref={el => { layers.current[i] = el; }} className="story-heading" aria-hidden={active !== i}>
            <h1><span>{first}</span><span>{second}</span></h1>
          </div>)}
        </div>
        <div className="story-bottom" hidden={active === 1 || active === 2}>
          <p>{scenes[active][2]}</p>
          <div className="motion-buttons">
            <button className="primary" onClick={onJoin} disabled={loading || Boolean(error)}>{loading ? 'Loading…' : 'Join campaign'} <span>↗</span></button>
            <button className="motion-outline" onClick={onAdmin}>Admin dashboard <span>↗</span></button>
          </div>
          {campaign && <small>Campaign · {campaign.title || campaign.name}</small>}
        </div>
        <div className="signal-labels" hidden={active !== 1}>
          <div><span>Contribution</span><small>Private by design</small></div>
          <div><span>Results</span><small>Shared as a group</small></div>
        </div>
        <div className="story-method" hidden={active !== 2}>
          {[['01', 'Campaign', 'Define the question.'], ['02', 'Contribution', 'Choose a range.'], ['03', 'Processing', 'Prepare private shares.'], ['04', 'Release', 'Review group results.']].map(([n, title, copy]) =>
            <div key={n}><small>{n}</small><strong>{title}</strong><span>{copy}</span></div>)}
        </div>
        <div className="story-index" aria-hidden="true">{String(active + 1).padStart(2, '0')} / 04 <span>Scroll to explore ↓</span></div>
      </div>
    </section>
    <section className="signal-section" id="idea">
      <p className="motion-kicker">THE IDEA</p>
      <h2>Insight without exposure.</h2>
      <p className="signal-description">BlindMark helps communities explore sensitive questions through aggregate results, with participation thresholds that protect individual contributions.</p>
    </section>
    <section className="motion-workflow" id="how-it-works">
      <p className="motion-kicker">HOW IT WORKS</p><h2>Three steps to a benchmark.</h2>
      <div className="workflow-grid">{steps.map(([number, title, description]) => <article key={number}><span>{number} / 03</span><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <section className="insights-section" id="insights">
      <p className="motion-kicker">BLINDMARK JOURNAL</p>
      <h2>Ideas behind the benchmark.</h2>
      <div className="insight-list">
        {articles.map((article, index) => <details key={article.title}>
          <summary><span className="insight-number">0{index + 1}</span><span className="insight-title">{article.title}<small>{article.tag}</small></span><span className="insight-plus" aria-hidden="true">+</span></summary>
          <p>{article.body}</p>
        </details>)}
      </div>
    </section>
  </>;
}
