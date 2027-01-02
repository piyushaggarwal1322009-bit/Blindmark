import { useEffect, useRef, useState } from 'react';
import ParticleScene from './ParticleScene';
import './landing.css';

const scenes = [
  ['Honest answers.', 'Shared insight.', 'Private community benchmarks for questions that matter.'],
  ['Private by design.', 'Useful together.', 'Individual contributions stay private while the group learns from aggregate results.'],
  ['From answers', 'to a signal.', ''],
  ['One community.', 'A clearer picture.', 'Results become available when the campaign reaches its participation threshold.'],
];
const steps = [
  ['01', 'Campaign', 'Define the question.'],
  ['02', 'Contribution', 'Choose a range.'],
  ['03', 'Processing', 'Prepare private shares.'],
  ['04', 'Release', 'Review group results.'],
];
const articles = [
  ['Why private benchmarks matter', 'Perspective', 'Sensitive questions can be difficult to answer openly. A private benchmark helps a group understand the overall distribution while keeping individual responses out of the shared view.'],
  ['Understanding the participation threshold', 'Guide', 'Each campaign sets a minimum number of participants. Until that threshold is reached, aggregate results remain withheld.'],
  ['From ranges to useful insights', 'Explainer', 'Campaigns use ranges to group contributions. The released distribution shows how responses are spread across those ranges.'],
  ['Planning a community campaign', 'Guide', 'An organizer defines the question, response ranges and minimum participation. Clear wording makes the group results easier to interpret.'],
];

function RevealLine({ text, second }) {
  const chars = [...text];
  return <span className="reveal-line" aria-hidden="true">{text.split(' ').map((word, wordIndex, words) =>
    <span className="reveal-word" key={'word-' + wordIndex}>{[...word].map((char, index) => {
      const offset = words.slice(0, wordIndex).reduce((n, w) => n + w.length + 1, 0) + index;
      const ratio = offset / Math.max(1, chars.length - 1);
      const opacity = second ? Math.min(1, .2 + ratio / .65 * .8) : 1 - Math.max(0, (ratio - .35) / .65) * .78;
      const delay = (second ? 1 - ratio : ratio) * 250;
      return <span className="reveal-char" key={'char-' + index} style={{ '--ink': opacity, '--delay': delay + 'ms' }}>{char}</span>;
    })}{wordIndex < words.length - 1 && '\u00a0'}</span>)}</span>;
}

export default function Landing({ onJoin, onAdmin, loading, error, campaign }) {
  const story = useRef(null);
  const timeline = useRef(0);
  const track = useRef(null);
  const [scene, setScene] = useState(0);
  const current = useRef(0);
  useEffect(() => {
    let frame = 0, smoothTrack = 0, desiredTrack = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      frame = 0;
      if (!story.current) return;
      const u = Math.max(0, -story.current.getBoundingClientRect().top / window.innerHeight);
      const bounds = [.5, 1.5, 3.7];
      let next = current.current;
      while (next < 3 && u > bounds[next] + .08) next++;
      while (next > 0 && u < bounds[next - 1] - .08) next--;
      if (next !== current.current) { current.current = next; setScene(next); }
      desiredTrack = Math.max(0, Math.min(1, (u - 1.7) / 1.8));
      if (!frame) frame = requestAnimationFrame(animateTrack);
    }
    function animateTrack() {
      frame = 0;
      smoothTrack += (desiredTrack - smoothTrack) * (reduced.matches ? 1 : .1);
      timeline.current = smoothTrack;
      if (track.current) track.current.style.transform = 'translateX(' + (-smoothTrack * 118) + 'vw)';
      if (Math.abs(desiredTrack - smoothTrack) > .001) frame = requestAnimationFrame(animateTrack);
    }
    let scrollFrame = 0;
    const schedule = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; update(); }); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame); cancelAnimationFrame(scrollFrame);
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule);
    };
  }, []);
  useEffect(() => {
    if (window.location.hash) {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (target) requestAnimationFrame(() => target.scrollIntoView());
    }
  }, []);
  return <>
    <section className="story" ref={story} aria-label="Explore BlindMark">
      <div className="story-sticky">
        <div className="story-light" aria-hidden="true" />
        <ParticleScene scene={scene} timeline={timeline} />
        {scene === 0 && <div className="story-mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">
          <path className="ribbon-one" d="M12 7.5 37 17a3 3 0 0 1 .8 5.1L15 40.3a3 3 0 0 1-4.8-2.3L9 10.7a3 3 0 0 1 3-3.2Z" />
          <path className="ribbon-two" d="m35 8-21 14.5a3 3 0 0 0 .2 5.1L35 40a3 3 0 0 0 4.5-2.8L39 10.5a3 3 0 0 0-4-2.5Z" />
        </svg></div>}
        <div className="story-headings" key={'heading-' + scene}>
          <h1 aria-label={scenes[scene][0] + ' ' + scenes[scene][1]}><RevealLine text={scenes[scene][0]} /><RevealLine text={scenes[scene][1]} second /></h1>
        </div>
        {scene === 1 && <div className="signal-labels">
          <div><span>Contribution</span><small>Private by design</small><span>Processing</span><small>Kept separate</small></div>
          <div><span>Threshold</span><small>Set per campaign</small><span>Results</span><small>Shared as a group</small></div>
        </div>}
        {scene === 2 && <div className="story-method"><div className="method-track" ref={track}>
          {steps.map(([n, title, copy]) => <div key={n}><small>{n}</small><strong>{title}</strong><span>{copy}</span></div>)}
        </div></div>}
        {scene !== 2 && <div className={'story-bottom ' + (scene === 1 ? 'story-caption' : '')} key={'caption-' + scene}>
          <p>{scenes[scene][2]}</p>
          {scene !== 1 && <><div className="motion-buttons">
            <button className="action-admin" onClick={onAdmin}>Admin dashboard</button>
            <button className="action-join" onClick={onJoin} disabled={loading || Boolean(error)}><span aria-hidden="true">›</span>{loading ? 'Loading…' : 'Join campaign'}</button>
          </div>{campaign && <small>Campaign · {campaign.title || campaign.name}</small>}</>}
        </div>}
      </div>
    </section>
    <section className="signal-section" id="idea"><p className="motion-kicker">THE IDEA</p><h2>Insight without exposure.</h2><p className="signal-description">BlindMark helps communities explore sensitive questions through aggregate results, with participation thresholds that protect individual contributions.</p></section>
    <section className="motion-workflow" id="how-it-works"><p className="motion-kicker">HOW IT WORKS</p><h2>From question to results.</h2><div className="workflow-grid">{steps.map(([n, title, copy]) => <article key={n}><span>{n}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="insights-section" id="insights"><p className="motion-kicker">BLINDMARK JOURNAL</p><h2>Ideas behind the benchmark.</h2><div className="insight-list">{articles.map(([title, tag, body], i) => <details key={title}><summary><span className="insight-number">0{i + 1}</span><span className="insight-title">{title}<small>{tag}</small></span><span className="insight-plus" aria-hidden="true">+</span></summary><p>{body}</p></details>)}</div></section>
  </>;
}
