import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$ } from '@lab/util';

gsap.registerPlugin(ScrollTrigger);

const backdrop = $('#backdrop');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
backdrop.append(renderer.domElement);

const scene = new THREE.Scene();
const bg = new THREE.Color(0x070a12);
scene.background = bg;
scene.fog = new THREE.FogExp2(bg.getHex(), 0.06);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
const lookAt = new THREE.Vector3(0, 0, 0);
camera.position.set(0, 0.3, 3.2);

scene.add(new THREE.HemisphereLight(0x9ab8ff, 0x101018, 1.1));
const dir = new THREE.DirectionalLight(0xffffff, 2);
dir.position.set(3, 5, 4);
scene.add(dir);

const crystalMat = new THREE.MeshStandardMaterial({ color: 0x7aa8ff, metalness: 0.3, roughness: 0.2, flatShading: true });
const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), crystalMat);
scene.add(crystal);

const ringMat = new THREE.MeshStandardMaterial({ color: 0xcfd8ff, metalness: 0.8, roughness: 0.3 });
const rings = [1.4, 1.9, 2.5, 3.2].map((r) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 12, 160), ringMat);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  return ring;
});

// Particles: positions are fixed; the vertex shader moves them with a "swirl" uniform that GSAP tweens.
const COUNT = 4000;
const pos = new Float32Array(COUNT * 3);
for (let i = 0; i < COUNT; i++) {
  const r = 2 + Math.random() * 9, a = Math.random() * Math.PI * 2;
  pos.set([Math.cos(a) * r, (Math.random() - 0.5) * 6, Math.sin(a) * r], i * 3);
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const pUniforms = { uSwirl: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(0x8ab4ff) } };
const particles = new THREE.Points(pGeo, new THREE.ShaderMaterial({
  uniforms: pUniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    uniform float uSwirl; uniform float uTime;
    void main() {
      vec3 p = position;
      float r = length(p.xz);
      float a = atan(p.z, p.x) + uSwirl * (3.0 / r) + uTime * 0.02;
      p.xz = vec2(cos(a), sin(a)) * r;
      p.y *= 1.0 - uSwirl * 0.8;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = 3.0 * (6.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * 0.8);
    }`,
}));
scene.add(particles);

new ResizeObserver(() => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}).observe(backdrop);

/* ---------------- The story timeline ---------------- */
// Each chapter is one unit of timeline time; the timeline spans the whole page scroll.
const warm = new THREE.Color(0xff9a5c);
const tl = gsap.timeline({
  defaults: { ease: 'power2.inOut', duration: 1 },
  scrollTrigger: {
    trigger: '.story',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 1,
    onUpdate: (self) => { $('#bar').style.transform = `scaleX(${self.progress})`; },
  },
});
tl.addLabel('closeup')
  .to(crystal.rotation, { y: Math.PI * 0.75, x: 0.4 }, 'closeup')
  .to(camera.position, { x: 0.6, y: 0.4, z: 2.6 }, 'closeup')
  .addLabel('pullback')
  .to(camera.position, { x: 3.5, y: 2.5, z: 7 }, 'pullback')
  .to(crystal.rotation, { y: Math.PI * 1.5 }, 'pullback')
  .addLabel('burst')
  .to(rings.map((r) => r.scale), { x: 1.6, y: 1.6, z: 1.6, stagger: 0.15 }, 'burst')
  .to(rings.map((r) => r.rotation), { x: (i: number) => Math.PI / 2 + (i % 2 ? 0.6 : -0.6), y: (i: number) => i * 0.4, stagger: 0.15 }, 'burst')
  .to(crystal.scale, { x: 1.3, y: 1.3, z: 1.3 }, 'burst')
  .addLabel('color')
  .to(crystalMat.color, { r: warm.r, g: warm.g, b: warm.b }, 'color')
  .to(pUniforms.uColor.value, { r: 1, g: 0.6, b: 0.35 }, 'color')
  .to(bg, { r: 0.09, g: 0.04, b: 0.03, onUpdate: () => (scene.fog as THREE.FogExp2).color.copy(bg) }, 'color')
  .to(pUniforms.uSwirl, { value: 1 }, 'color')
  .addLabel('overhead')
  .to(camera.position, { x: 0, y: 13, z: 0.01 }, 'overhead')
  .to(rings.map((r) => r.rotation), { x: Math.PI / 2, y: 0 }, 'overhead')
  .to(lookAt, { y: -1 }, 'overhead');

// Reveal chapter text and name the current chapter.
for (const chapter of $$('.chapter[data-label]')) {
  ScrollTrigger.create({
    trigger: chapter,
    start: 'top 65%',
    end: 'bottom 35%',
    toggleClass: 'is-active',
    onToggle: (self) => { if (self.isActive) $('#chapter-label').textContent = chapter.dataset.label!; },
  });
}

// GSAP's ticker is a requestAnimationFrame loop; render on it so the scene and tweens update together.
gsap.ticker.add((time) => {
  pUniforms.uTime.value = time;
  crystal.rotation.z = Math.sin(time * 0.5) * 0.1;
  camera.lookAt(lookAt);
  renderer.render(scene, camera);
});
