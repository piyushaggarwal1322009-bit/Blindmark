import { useEffect, useRef } from 'react';

// A deterministic field keeps the composition stable across renders.
const particles = Array.from({ length: 4200 }, (_, i) => {
  const random = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  return { angle: random(i + 1) * Math.PI * 2, spread: random(i + 8001) - .5,
    depth: random(i + 16001), size: random(i + 24001), phase: random(i + 32001) * Math.PI * 2 };
});

export default function ParticleScene({ compact = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, frame = 0, visible = true, tick = 0;
    const resize = () => {
      const rect = el.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = width * dpr; el.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const scale = Math.min(width / 760, height / 390);
      const cx = width / 2, cy = height * .52;
      const t = reduced.matches ? 0 : tick * .00035;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = p.angle + t * (.55 + p.depth * .3);
        let x, y;
        if (compact) {
          const radius = (32 + p.depth * 62 + p.spread * 30) * scale;
          x = cx + Math.cos(a * 2 + p.phase * .06) * radius;
          y = cy + Math.sin(a * 3) * radius * .85;
        } else {
          const radius = (238 + p.spread * 58 + Math.sin(a * 3 + p.phase) * 9) * scale;
          const ox = Math.cos(a) * radius * 1.32;
          const oy = Math.sin(a) * radius * .43;
          x = cx + ox * .96 + oy * .28;
          y = cy - ox * .22 + oy * .96 + p.spread * 18 * scale;
        }
        const bright = Math.pow(Math.max(0, Math.cos(a - .8)), 12);
        const alpha = .13 + p.depth * .34 + bright * .43;
        ctx.fillStyle = bright > .55 ? 'rgba(198,216,255,' + alpha + ')' : 'rgba(102,123,255,' + alpha + ')';
        const size = (.55 + p.size * 1.05 + bright * .45) * Math.max(.65, scale);
        ctx.fillRect(x, y, size, size);
      }
    }
    function animate() {
      frame = 0;
      if (!visible || reduced.matches) return;
      tick += 16; draw(); frame = requestAnimationFrame(animate);
    }
    function start() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0; draw();
      if (visible && !reduced.matches) frame = requestAnimationFrame(animate);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); });
    const resizer = new ResizeObserver(resize);
    observer.observe(el); resizer.observe(el); reduced.addEventListener('change', start);
    resize(); start();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resizer.disconnect(); reduced.removeEventListener('change', start); };
  }, [compact]);
  return <canvas ref={canvas} className="particle-scene" aria-hidden="true" />;
}
