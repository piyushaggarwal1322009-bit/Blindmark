import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

function random(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export default function ParticleScene({ scene, timeline }) {
  const host = useRef(null);
  const inputs = useRef({ scene, timeline });
  inputs.current = { scene, timeline };
  useEffect(() => {
    const element = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: false, antialias: false, powerPreference: 'high-performance' });
    } catch {
      element.classList.add('particle-fallback');
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touch = window.matchMedia('(pointer: coarse)');
    const count = window.innerWidth < 768 ? 35000 : 120000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000);
    element.appendChild(renderer.domElement);
    const world = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
    camera.position.z = 2;
    const geometry = new THREE.BufferGeometry();
    const shapes = Array.from({ length: 4 }, () => new Float32Array(count * 3));
    const seeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const a = random(i + 1) * Math.PI * 2;
      const r = random(i + 170001);
      const j = random(i + 340001) - .5;
      const arm = i % 2;
      const theta = a;
      const radius = i % 9 === 0 ? r * 1.55 : 1.20 + arm * .12 - Math.pow(r, 2.6) * .27 + j * .035;
      const gx = Math.cos(theta) * radius;
      const gy = Math.sin(theta) * radius * .46;
      shapes[0].set([gx * .966 - gy * .259, gx * .259 + gy * .966, 0], i * 3);
      const starR = Math.pow(r, 2.7) * .76;
      const filament = Math.floor(a * 95) / 95 + j * .009 + Math.sin(r * 13 + a * 9) * .035;
      shapes[1].set([Math.cos(filament) * starR, Math.sin(filament) * starR, 0], i * 3);
      const vr = .32 + Math.pow(r, .8) * 1.05;
      const va = a + r * 5.8;
      shapes[2].set([Math.cos(va) * vr, Math.sin(va) * vr * .72, 0], i * 3);
      const turn = i % 2 ? .35 : -.35;
      const edge = a / (Math.PI * 2) * 3;
      const side = Math.floor(edge), f = edge - side;
      const t0 = side * Math.PI * 2 / 3 - Math.PI / 2 + turn;
      const t1 = (side + 1) * Math.PI * 2 / 3 - Math.PI / 2 + turn;
      const size = .43 + j * .025;
      shapes[3].set([(Math.cos(t0) * (1 - f) + Math.cos(t1) * f) * size,
        (Math.sin(t0) * (1 - f) + Math.sin(t1) * f) * size, j * .08], i * 3);
      seeds[i * 2] = random(i + 510001);
      seeds[i * 2 + 1] = r;
    }
    shapes.forEach((shape, i) => geometry.setAttribute('shape' + i, new THREE.BufferAttribute(shape, 3)));
    // Three.js uses position to determine the draw count for point geometry.
    geometry.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
    const source = new Float32Array(shapes[0]);
    const sourceAttribute = new THREE.BufferAttribute(source, 3);
    geometry.setAttribute('sourcePosition', sourceAttribute);
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 2));
    const uniforms = {
      fromShape: { value: 0 }, toShape: { value: 0 }, blend: { value: 1 },
      aspect: { value: 1 }, time: { value: 0 }, sceneTime: { value: 0 },
      pointer: { value: new THREE.Vector2(10, 10) }, pointerRadius: { value: .12 },
      pixelRatio: { value: renderer.getPixelRatio() },
    };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 shape0; attribute vec3 shape1; attribute vec3 shape2; attribute vec3 shape3;
        attribute vec3 sourcePosition;
        attribute vec2 seed;
        uniform float fromShape, toShape, blend, aspect, time, sceneTime, pointerRadius, pixelRatio;
        uniform vec2 pointer;
        varying vec3 tint; varying float opacity;
        vec3 shape(float n) {
          if (n < .5) return shape0;
          if (n < 1.5) return shape1;
          if (n < 2.5) return shape2;
          return shape3;
        }
        void main() {
          vec3 destination = shape(toShape);
          if (toShape > 1.5 && toShape < 2.5)
            destination.xy += mix(vec2(.36, .54), vec2(0., -.04), sceneTime);
          vec3 p = mix(sourcePosition, destination, blend);
          float scatter = sin(blend * 3.14159265);
          p.xy += vec2(cos(seed.x * 62.8), sin(seed.x * 91.7)) * scatter * .24;
          float angle = sin(time * .16) * .025;
          if (toShape > 2.5 && blend > .99) angle = sin(time * .22) * .16;
          p.xy = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p.xy;
          vec2 screen = vec2(p.x / aspect, p.y);
          vec2 delta = screen - pointer;
          float d = length(delta * vec2(aspect, 1.));
          if (d < pointerRadius && d > .0001)
            screen += normalize(delta) * pow(1. - d / pointerRadius, 2.) * .055;
          gl_Position = vec4(screen, 0., 1.);
          float light = pow(max(0., cos(seed.y * 11. + seed.x * 4. - time * .4)), 8.);
          if (toShape < .5) {
            float orbitAngle = atan(shape0.y * 2.1, shape0.x);
            light = pow(max(0., cos(orbitAngle - .65 - sin(time * .12) * .2)), 6.) * .72;
          }
          if (toShape > 1.5 && toShape < 2.5) {
            float edge = atan(shape2.y, shape2.x);
            light = pow(max(0., cos(edge + .65)), 5.) * (1. - smoothstep(.35, .9, length(shape2.xy)));
          }
          tint = mix(vec3(.20,.24,.52), vec3(.78,.83,1.), light);
          if (toShape > 2.5) tint = mix(vec3(.18,.48,.95), vec3(.85,.75,1.), smoothstep(-.4,.4,p.y));
          opacity = .25 + seed.x * .42 + light * .40;
          if (toShape > .5 && toShape < 1.5)
            opacity *= 1. - smoothstep(.55, 1., seed.y);
          if (toShape > 1.5 && toShape < 2.5) opacity *= 1. - smoothstep(.65, 1., seed.y);
          gl_PointSize = ( .65 + seed.x * 1.15 + light * .75 ) * pixelRatio;
        }`,
      fragmentShader: `
        varying vec3 tint; varying float opacity;
        void main() {
          float d = length(gl_PointCoord - vec2(.5));
          if (d > .5) discard;
          gl_FragColor = vec4(tint, opacity * (1. - smoothstep(.12, .5, d)));
        }`,
    });
    world.add(new THREE.Points(geometry, material));
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(world, camera);
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .45, .35, .85);
    composer.addPass(renderPass); composer.addPass(bloom);
    let frame = 0, visible = true, current = 0, target = 0, started = 0, last = 0;
    const pointer = new THREE.Vector2(10, 10);
    const desired = new THREE.Vector2(10, 10);
    function move(event) {
      if (touch.matches || reduced.matches) return;
      const rect = element.getBoundingClientRect();
      desired.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    }
    function leave() { desired.set(10, 10); }
    function resize() {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      uniforms.aspect.value = width / height;
      renderer.setSize(width, height); composer.setSize(width, height);
    }
    function animate(now) {
      frame = 0;
      const next = inputs.current.scene;
      if (next !== target) {
        const previous = shapes[target];
        const amount = uniforms.blend.value;
        for (let i = 0; i < source.length; i++) {
          source[i] += (previous[i] - source[i]) * amount;
        }
        sourceAttribute.needsUpdate = true;
        current = target;
        target = next;
        started = now;
        uniforms.fromShape.value = current;
        uniforms.toShape.value = target;
      }
      const t = reduced.matches || !started ? 1 : Math.min(1, (now - started) / 800);
      uniforms.blend.value = t * t * (3 - 2 * t);
      uniforms.time.value = reduced.matches ? 0 : now / 1000;
      uniforms.sceneTime.value = inputs.current.timeline.current;
      uniforms.pointerRadius.value = target === 1 ? .14 : target === 2 ? .05 : .08;
      pointer.lerp(desired, .12);
      uniforms.pointer.value.copy(pointer);
      composer.render();
      last = now;
      if (visible && !document.hidden) frame = requestAnimationFrame(animate);
    }
    function resume() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(animate);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
    const resizer = new ResizeObserver(resize);
    observer.observe(element); resizer.observe(element);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', resume);
    resize(); resume();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resizer.disconnect();
      window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', resume);
      geometry.dispose(); material.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return <div className="particle-scene" ref={host} aria-hidden="true" />;
}
