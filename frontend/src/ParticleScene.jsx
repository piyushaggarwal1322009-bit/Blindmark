import { useEffect, useRef } from 'react';

const random = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const dust = Array.from({ length: 8500 }, (_, i) => ({
  a: random(i + 1) * Math.PI * 2,
  r: random(i + 10001),
  j: random(i + 20001) - .5,
  z: random(i + 30001),
}));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function position(p, phase, time, w, h) {
  const unit = Math.min(w, h);
  const a = p.a + time * (.12 + p.z * .08);
  if (phase === 0) {
    const r = unit * (.31 + p.j * .075);
    const x = Math.cos(a) * r * 1.65;
    const y = Math.sin(a) * r * .48;
    return [w * .5 + x + y * .3, h * .52 + y - x * .22];
  }
  if (phase === 1) {
    const r = Math.pow(p.r, 2.6) * unit * .34;
    return [w * .5 + Math.cos(a) * r + p.j * 12, h * .53 + Math.sin(a) * r * .77];
  }
  if (phase === 2) {
    const r = unit * (.12 + p.r * .31);
    const angle = a + p.r * 4;
    return [w * .64 + Math.cos(angle) * r * 1.15, h * .51 + Math.sin(angle) * r * .73];
  }
  // Two triangular ribbons converge into the BlindMark symbol.
  const loop = p.z > .5 ? 1 : -1;
  const r = unit * (.19 + p.j * .018);
  const along = ((a / (Math.PI * 2)) % 1) * 3;
  const side = Math.floor(along);
  const f = along - side;
  const angleAt = (n) => n * Math.PI * 2 / 3 - Math.PI / 2 + loop * .35;
  const x = mix(Math.cos(angleAt(side)), Math.cos(angleAt(side + 1)), f) * r;
  const y = mix(Math.sin(angleAt(side)), Math.sin(angleAt(side + 1)), f) * r;
  const angle = loop * .12;
  return [w * .5 + x * Math.cos(angle) - y * Math.sin(angle),
    h * .52 + x * Math.sin(angle) + y * Math.cos(angle)];
}

export default function ParticleScene({ progress }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let w = 0, h = 0, frame = 0, visible = true, start = 0;
    let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
    const move = (event) => {
      targetX = (event.clientX / window.innerWidth - .5) * 20;
      targetY = (event.clientY / window.innerHeight - .5) * 14;
    };
    const leave = () => { targetX = 0; targetY = 0; };
    function draw(now = 0) {
      frame = 0;
      if (!w || !h) return;
      if (!start) start = now;
      const time = reduced.matches ? 0 : (now - start) / 1000;
      const value = Math.max(0, Math.min(3, progress.current * 3));
      const phase = Math.min(2, Math.floor(value));
      const blend = smooth(value - phase);
      pointerX += (targetX - pointerX) * .045;
      pointerY += (targetY - pointerY) * .045;
      ctx.clearRect(0, 0, w, h);
      for (const p of dust) {
        const a = position(p, phase, time, w, h);
        const b = position(p, phase + 1, time, w, h);
        const x = mix(a[0], b[0], blend) + (reduced.matches ? 0 : pointerX * p.z);
        const y = mix(a[1], b[1], blend) + (reduced.matches ? 0 : pointerY * p.z);
        const shine = Math.pow(Math.max(0, Math.cos(p.a - .8)), 8);
        const alpha = .23 + p.z * .40 + shine * .35;
        ctx.fillStyle = shine > .48 || phase === 1
          ? 'rgba(205,220,255,' + alpha + ')'
          : 'rgba(102,123,255,' + alpha + ')';
        const size = .6 + p.z * 1.15 + shine * .45;
        ctx.fillRect(x, y, size, size);
      }
      if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const rect = el.getBoundingClientRect();
      w = rect.width; h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = w * dpr; el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      restart();
    }
    function restart() {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) restart(); else cancelAnimationFrame(frame);
    });
    const resizer = new ResizeObserver(resize);
    observer.observe(el); resizer.observe(el);
    reduced.addEventListener('change', restart);
    window.addEventListener('scene-redraw', restart);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    resize();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resizer.disconnect();
      reduced.removeEventListener('change', restart);
      window.removeEventListener('scene-redraw', restart);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, [progress]);
  return <canvas ref={canvas} className="particle-scene" aria-hidden="true" />;
}
