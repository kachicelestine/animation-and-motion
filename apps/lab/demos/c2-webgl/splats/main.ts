import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh, dyno, type PackedSplats } from '@sparkjsdev/spark';
import { $, fail, visibleLoop } from '@lab/util';

const stage = $('#stage');
const countIn = $<HTMLInputElement>('#count');
const waveIn = $<HTMLInputElement>('#wave');
const spinIn = $<HTMLInputElement>('#spin');

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020306);
const camera = new THREE.PerspectiveCamera(55, 1, 0.01, 200);
camera.position.set(0, 2.2, 4.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// SparkRenderer collects every SplatMesh in the scene and draws them sorted back to front.
scene.add(new SparkRenderer({ renderer }));

new ResizeObserver(() => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
}).observe(stage);

/* ---------------- Procedural galaxy ---------------- */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGalaxy(splats: PackedSplats, count: number, seed: number) {
  const rand = mulberry32(seed);
  const center = new THREE.Vector3();
  const scales = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const color = new THREE.Color();
  const core = new THREE.Color(0xfff1d6);
  const arm = new THREE.Color().setHSL(rand(), 0.7, 0.6);
  const ARMS = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.pow(rand(), 1.6) * 2.4;
    const branch = ((i % ARMS) / ARMS) * Math.PI * 2;
    const twist = r * 2.2;
    const spread = 0.25 * (1 - Math.min(r / 2.4, 0.8));
    const a = branch + twist;
    center.set(
      Math.cos(a) * r + (rand() - 0.5) * spread * 2,
      (rand() - 0.5) * 0.18 * (1.2 - r / 2.4),
      Math.sin(a) * r + (rand() - 0.5) * spread * 2,
    );
    const s = 0.004 + rand() * 0.012;
    scales.set(s, s * 0.6, s);
    quat.setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, 0));
    color.copy(core).lerp(arm, Math.min(r / 1.6, 1)).offsetHSL((rand() - 0.5) * 0.08, 0, (rand() - 0.5) * 0.15);
    splats.pushSplat(center, scales, quat, 0.35 + rand() * 0.6, color);
  }
}

/* ---------------- GPU animation (a "dyno" modifier) ---------------- */
const time = dyno.dynoFloat(0);
const amp = dyno.dynoFloat(0.15);
const MODIFIER = [
  '${out} = ${in};',
  'float r = length(${in}.center.xz);',
  '// a ripple that travels outward from the core',
  '${out}.center.y += sin(r * 4.0 - ${t} * 2.0) * ${amp} * smoothstep(0.0, 0.6, r);',
];
$('#mod-src').textContent = MODIFIER.join('\n').replaceAll('${in}', 'gsplat').replaceAll('${out}', 'out').replaceAll('${t}', 't').replaceAll('${amp}', 'amp');

const waveModifier = dyno.dynoBlock({ gsplat: dyno.Gsplat }, { gsplat: dyno.Gsplat }, ({ gsplat }) => {
  const wave = new dyno.Dyno({
    inTypes: { gsplat: dyno.Gsplat, t: 'float', amp: 'float' },
    outTypes: { gsplat: dyno.Gsplat },
    statements: ({ inputs, outputs }) => dyno.unindentLines(MODIFIER.join('\n')
      .replaceAll('${in}', inputs.gsplat!)
      .replaceAll('${out}', outputs.gsplat!)
      .replaceAll('${t}', inputs.t!)
      .replaceAll('${amp}', inputs.amp!)),
  });
  return { gsplat: wave.apply({ gsplat, t: time, amp }).gsplat };
});

let galaxy: SplatMesh | null = null;
let seed = 1;
function rebuild() {
  if (galaxy) { scene.remove(galaxy); galaxy.dispose(); }
  const count = Number(countIn.value);
  galaxy = new SplatMesh({ constructSplats: (splats) => buildGalaxy(splats, count, seed) });
  galaxy.objectModifier = waveModifier;
  galaxy.updateGenerator();
  galaxy.rotation.x = 0.35;
  scene.add(galaxy);
  $('#stats').textContent = `${count.toLocaleString()} splats`;
}

try {
  rebuild();
} catch (err) {
  fail('.controls', err);
}
countIn.addEventListener('input', () => { $('#count-out').textContent = Number(countIn.value).toLocaleString(); });
countIn.addEventListener('change', rebuild);
$('#reseed').addEventListener('click', () => { seed++; rebuild(); });

let t = 0;
visibleLoop(stage, (dt) => {
  t += dt;
  time.value = t;
  amp.value = Number(waveIn.value);
  if (galaxy) {
    galaxy.rotation.y += dt * Number(spinIn.value);
    galaxy.updateVersion(); // uniforms changed: tell Spark to regenerate this frame
  }
  controls.update();
  renderer.render(scene, camera);
});
