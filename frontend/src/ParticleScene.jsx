import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const random = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function sampleLogo() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  const paths = [
    'M12 7.5 37 17a3 3 0 0 1 .8 5.1L15 40.3a3 3 0 0 1-4.8-2.3L9 10.7a3 3 0 0 1 3-3.2Z',
    'm35 8-21 14.5a3 3 0 0 0 .2 5.1L35 40a3 3 0 0 0 4.5-2.8L39 10.5a3 3 0 0 0-4-2.5Z',
  ].map(d => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return path;
  });
  document.body.appendChild(svg);
  try {
    const lengths = paths.map(path => path.getTotalLength());
    const samples = paths.map((path, index) => {
      const n = 4096, length = lengths[index];
      const points = Array.from({ length: n }, (_, i) => path.getPointAtLength(length * i / n));
      return points.map((point, i) => {
        const before = points[(i + n - 1) % n], after = points[(i + 1) % n];
        const dx = after.x - before.x, dy = after.y - before.y;
        const magnitude = Math.hypot(dx, dy) || 1;
        return [point.x, point.y, -dy / magnitude, dx / magnitude];
      });
    });
    return { samples, firstShare: lengths[0] / (lengths[0] + lengths[1]) };
  } finally { svg.remove(); }
}

export default function ParticleScene({ scene, timeline, track }) {
  const host = useRef(null);
  const inputs = useRef(null);
  inputs.current = { scene, timeline, track };
  useEffect(() => {
    const element = host.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer, composer, bloom, geometry, material, observer, resizer;
    let frame = 0, last = 0, time = 0, visible = true, slow = 0, quality = 0, average = 16;
    const weights = [1, 0, 0, 0], velocity = [0, 0, 0, 0];
    const pointer = new THREE.Vector2(10, 10), desired = new THREE.Vector2(10, 10);
    function fallback() {
      element.classList.add('particle-fallback');
      const t = inputs.current.timeline.current;
      if (inputs.current.track.current) inputs.current.track.current.style.transform = 'translateX(' + (-t.target * t.travel) + 'px)';
    }
    try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); }
    catch { fallback(); return; }
    const count = innerWidth < 768 ? 28000 : 70000;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000);
    element.appendChild(renderer.domElement);
    geometry = new THREE.BufferGeometry();
    const seeds = new Float32Array(count * 4);
    const logo = sampleLogo();
    const logoPoints = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = random(i + 1);
      seeds[i * 4 + 1] = random(i + 170001);
      seeds[i * 4 + 2] = random(i + 340001);
      seeds[i * 4 + 3] = random(i + 510001);
      const pathIndex = seeds[i * 4 + 2] < logo.firstShare ? 0 : 1;
      const points = logo.samples[pathIndex];
      const point = points[Math.floor(seeds[i * 4 + 1] * points.length) % points.length];
      const grain = seeds[i * 4 + 3] * 2 - 1;
      const offset = Math.sign(grain) * Math.pow(Math.abs(grain), 1.7) * (pathIndex === 0 ? 1.2 : .9);
      logoPoints[i * 2] = point[0] + point[2] * offset;
      logoPoints[i * 2 + 1] = point[1] + point[3] * offset;
    }
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
    geometry.setAttribute('logoPoint', new THREE.BufferAttribute(logoPoints, 2));
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const uniforms = {
      weights: { value: new THREE.Vector4(1, 0, 0, 0) }, time: { value: 0 },
      aspect: { value: 1 }, ratio: { value: renderer.getPixelRatio() },
      timeline: { value: 0 }, pointer: { value: pointer }, radius: { value: .08 },
    };
    material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec4 seed;
        attribute vec2 logoPoint;
        uniform vec4 weights;
        uniform float time, aspect, ratio, timeline, radius;
        uniform vec2 pointer;
        varying vec3 tint; varying float alpha;
        const float PI = 3.14159265;
        vec3 galaxy(float t) {
          float arm = floor(seed.z * 2.);
          float s = fract(seed.y + t * .012);
          float jitter = seed.x < .55 ? (seed.w-.5)*.024 :
            seed.x < .90 ? -seed.w*.14 : (seed.w-.5)*.5;
          float theta = arm*PI + s*4.4 + t*.2244;
          float breathe = 1. + .085*sin(t*.8976 + arm*1.1) + .025*sin(t*1.4612+s*6.);
          float r = (.62 + .66*pow(s,.9) + jitter)*breathe;
          vec2 p = vec2(cos(theta),sin(theta))*r;
          p.y *= .46;
          p = mat2(.971, .238, -.238, .971)*p;
          p *= max(aspect,.9)/1.6*1.5;
          return vec3(p,0.);
        }
        vec3 starburst(float t) {
          float r = fract(seed.y + t*.025);
          float a = floor(seed.x*450.)/450.*2.*PI + (seed.w-.5)*.018;
          a += t*2.*PI/90.;
          float d = pow(r,2.4)*.76*(1.+.07*sin(t*1.57)+.07*sin(a*9.+t));
          return vec3(vec2(cos(a),sin(a))*d + vec2(0.,.02),0.);
        }
        vec3 blackHole(float t) {
          float r = .26 + fract(seed.y-t*.012)*1.02;
          float a = seed.x*2.*PI + seed.y*5.8 + t*.22/(.4+r);
          float pulse = 1.+.04*sin(t*1.0472);
          vec2 p = vec2(cos(a),sin(a))*r*pulse;
          return vec3(p + mix(vec2(.36,.54),vec2(0.,-.04),timeline),0.);
        }
        vec3 mark(float t) {
          float scale = min(.76 / 32.8, 1.5 * aspect / 30.8);
          vec2 p = vec2(logoPoint.x - 24.4, 23.9 - logoPoint.y) * scale;
          float sway = sin(t * 2. * PI / 9.) * (8. * PI / 180.);
          p *= 1. + .02 * sin(t * 2. * PI / 6.);
          return vec3(p.x * cos(sway), p.y - .06, -p.x * sin(sway));
        }
        void main() {
          vec4 k = max(weights,0.);
          k /= max(dot(k,vec4(1.)),.0001);
          vec3 p = galaxy(time)*k.x + starburst(time)*k.y + blackHole(time)*k.z + mark(time)*k.w;
          float burst = clamp(1.-dot(k,k),0.,.75);
          p.xy += vec2(cos(seed.x*62.8318),sin(seed.x*62.8318))*burst*(.18+.42*seed.y);
          vec2 screen = vec2(p.x/aspect,p.y);
          vec2 delta = screen-pointer;
          float d = length(delta*vec2(aspect,1.));
          if (d < radius && d > .0001) screen += normalize(delta)*pow(1.-d/radius,2.)*.055;
          gl_Position = vec4(screen,0.,1.);
          float light = pow(max(0.,cos(seed.x*11.-time*.4)),8.);
          float holeAngle = seed.x*2.*PI + seed.y*5.8 + time*.22/(.66+seed.y);
          float crescent = pow(max(0.,cos(holeAngle+.65)),5.) * (1.-smoothstep(.05,.5,seed.y));
          light = mix(light,crescent,k.z);
          tint = mix(vec3(.20,.24,.52),vec3(.78,.83,1.),light);
          float gradient = clamp(dot(logoPoint - vec2(7.,4.),vec2(35.,40.)) / 2825.,0.,1.);
          vec3 logoTint = gradient < .48
            ? mix(vec3(.8941,.9137,1.),vec3(.6549,.698,1.),gradient/.48)
            : mix(vec3(.6549,.698,1.),vec3(.4431,.3922,.9216),(gradient-.48)/.52);
          tint = mix(tint,logoTint,k.w);
          alpha = (.25+seed.w*.42+light*.4)*(1.+.12*sin(time*(1.25+seed.z*1.8)+seed.x*30.));
          alpha = mix(alpha, (.25+seed.w*.30)*(1.+.12*sin(time*1.8+seed.x*30.)), k.w);
          alpha *= mix(1.,smoothstep(0.,.08,fract(seed.y+time*.012))*(1.-smoothstep(.85,1.,fract(seed.y+time*.012))),k.x);
          gl_PointSize = (.65+seed.w*1.15+light*.75)*ratio;
          gl_PointSize = mix(gl_PointSize,(.55+seed.w*.65)*ratio,k.w);
        }`,
      fragmentShader: `
        varying vec3 tint; varying float alpha;
        void main() {
          float d=length(gl_PointCoord-vec2(.5));
          if(d>.5) discard;
          gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.12,.5,d)));
        }`,
    });
    const world = new THREE.Scene();
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    world.add(points);
    const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,10);
    camera.position.z = 2;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(world,camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(1,1),.45,.35,.85);
    composer.addPass(bloom);
    function resize() {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      uniforms.aspect.value = width/height;
      renderer.setSize(width,height);
      composer.setSize(width,height);
      bloom.setSize(width * renderer.getPixelRatio() / 2,height * renderer.getPixelRatio() / 2);
    }
    function move(e) {
      if (reduced.matches || matchMedia('(pointer: coarse)').matches) return;
      const rect = element.getBoundingClientRect();
      desired.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    }
    function leave() { desired.set(10,10); }
    function animate(now) {
      frame = 0;
      const dt = last ? Math.min((now-last)/1000,.05) : 0;
      last = now;
      const state = inputs.current;
      if (!reduced.matches) time += dt;
      const e = Math.exp(-6*dt);
      for (let k=0;k<4;k++) {
        const goal = k === state.scene ? 1 : 0;
        if (reduced.matches) { weights[k]=goal; velocity[k]=0; continue; }
        const x=weights[k]-goal, temp=(velocity[k]+6*x)*dt;
        velocity[k]=(velocity[k]-6*temp)*e;
        weights[k]=goal+(x+temp)*e;
      }
      uniforms.weights.value.fromArray(weights);
      uniforms.time.value=time;
      const t=state.timeline.current;
      t.value += (t.target-t.value)*(reduced.matches ? 1 : 1-Math.exp(-9*dt));
      uniforms.timeline.value=t.value;
      if (state.track.current) state.track.current.style.transform='translateX('+(-t.value*t.travel)+'px)';
      pointer.lerp(desired,reduced.matches ? 1 : 1-Math.exp(-8*dt));
      uniforms.radius.value=state.scene===1 ? .14 : state.scene===2 ? .05 : .08;
      composer.render();
      if (dt && quality<3) {
        average += (dt*1000-average)*.025;
        slow = average>20 ? slow+dt : 0;
        if (slow>2) {
          quality++; slow=0; average=16;
          if (quality<3) {
            renderer.setPixelRatio(quality===1 ? Math.min(devicePixelRatio||1,1.25) : 1);
            uniforms.ratio.value=renderer.getPixelRatio(); composer.setPixelRatio(renderer.getPixelRatio()); resize();
          } else geometry.setDrawRange(0,Math.floor(count*.6));
        }
      }
      if (visible && !document.hidden) frame=requestAnimationFrame(animate);
    }
    function resume() {
      cancelAnimationFrame(frame); last=0;
      if (visible && !document.hidden) frame=requestAnimationFrame(animate);
    }
    function lost(e) { e.preventDefault(); visible=false; cancelAnimationFrame(frame); element.classList.add('particle-fallback'); }
    function restored() { element.classList.remove('particle-fallback'); visible=true; resize(); resume(); }
    observer=new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; resume(); });
    resizer=new ResizeObserver(resize);
    observer.observe(element); resizer.observe(element);
    renderer.domElement.addEventListener('webglcontextlost',lost);
    renderer.domElement.addEventListener('webglcontextrestored',restored);
    window.addEventListener('pointermove',move,{passive:true});
    document.addEventListener('pointerleave',leave);
    document.addEventListener('visibilitychange',resume);
    resize(); resume();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resizer.disconnect();
      window.removeEventListener('pointermove',move); document.removeEventListener('pointerleave',leave);
      document.removeEventListener('visibilitychange',resume);
      renderer.domElement.removeEventListener('webglcontextlost',lost);
      renderer.domElement.removeEventListener('webglcontextrestored',restored);
      geometry.dispose(); material.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return <div className="particle-scene" ref={host} aria-hidden="true" />;
}
