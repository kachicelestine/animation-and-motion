import * as THREE from 'three/webgpu';
import { Fn, color, float, hash, instanceIndex, instancedArray, mix, mx_noise_vec3, smoothstep, time, uniform, uv, vec3 } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, fail, fitCanvas, info, visibleLoop } from '@lab/util';
import { blob, makeBlobMaterial } from './blob-material';
// The exact source of blob-material.ts, shown on the page.
import blobSource from './blob-material.ts?raw';

$('#tsl-src').textContent = blobSource.trim();

const canvas = $<HTMLCanvasElement>('#c');
const stats = $('#stats');
const backendSel = $<HTMLSelectElement>('#backend');
const countSel = $<HTMLSelectElement>('#count');
const swirlIn = $<HTMLInputElement>('#swirl');
const turbIn = $<HTMLInputElement>('#turb');
const ampIn = $<HTMLInputElement>('#amp');

// The backend is chosen when the renderer is created, so switching reloads the page.
const params = new URLSearchParams(location.search);
const forceWebGL = params.get('backend') === 'webgl';
backendSel.value = forceWebGL ? 'webgl' : 'auto';
backendSel.addEventListener('change', () => {
  const url = new URL(location.href);
  if (backendSel.value === 'webgl') url.searchParams.set('backend', 'webgl');
  else url.searchParams.delete('backend');
  location.href = url.href;
});

// Particle uniforms. dt comes from the page loop (clamped), not TSL's deltaTime, so particles
// don't jump after the canvas has been scrolled out of view and paused.
const uDt = uniform(0);
const uSwirl = uniform(Number(swirlIn.value));
const uTurb = uniform(Number(turbIn.value));
const uPulse = uniform(0);

/** Particle positions and velocities live in GPU storage buffers; TSL compute shaders move them. */
function makeParticles(count: number) {
  const positions = instancedArray(count, 'vec3');
  const velocities = instancedArray(count, 'vec3');

  // Runs once: scatter particles in a thick ring around the blob.
  const init = Fn(() => {
    const theta = hash(instanceIndex).mul(Math.PI * 2);
    const radius = hash(instanceIndex.add(count)).mul(1.4).add(2);
    const height = hash(instanceIndex.add(count * 2)).sub(0.5).mul(0.8);
    positions.element(instanceIndex).assign(vec3(theta.cos().mul(radius), height, theta.sin().mul(radius)));
    velocities.element(instanceIndex).assign(vec3(0));
  })().compute(count);

  // Runs every frame: forces → velocity → position, for every particle in parallel.
  const update = Fn(() => {
    const p = positions.element(instanceIndex);
    const v = velocities.element(instanceIndex);
    const r = p.length().max(0.001);
    const swirl = vec3(p.z.negate(), 0, p.x).mul(uSwirl.mul(0.4)); // orbit around the y axis
    const spring = p.div(r).mul(float(2.6).sub(r).mul(1.5)); // back toward radius 2.6
    const flatten = vec3(0, p.y.mul(-0.8), 0); // toward a disc
    const turbulence = mx_noise_vec3(p.mul(0.8).add(time.mul(0.15))).mul(uTurb);
    const pulse = p.div(r).mul(uPulse.mul(14)); // click: push outward
    const force = swirl.add(spring).add(flatten).add(turbulence).add(pulse);
    v.assign(v.add(force.mul(uDt)).mul(float(1).sub(uDt.mul(1.5)))); // integrate, with drag
    p.addAssign(v.mul(uDt));
  })().compute(count);

  // One sprite drawn `count` times; each instance reads its position from the storage buffer.
  const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  material.positionNode = positions.toAttribute();
  const speed = velocities.toAttribute().length();
  material.colorNode = mix(color('#5b8cff'), color('#ff7ab6'), smoothstep(0.3, 2.5, speed));
  material.opacityNode = smoothstep(0.5, 0, uv().sub(0.5).length()).mul(0.65);
  material.scaleNode = float(0.035);
  const sprite = new THREE.Sprite(material);
  sprite.count = count;
  sprite.frustumCulled = false;

  return { sprite, init, update, count, dispose: () => material.dispose() };
}

async function start() {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL });
  await renderer.init();
  const isWebGPU = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const backendName = isWebGPU ? 'WebGPU' : 'WebGL 2';
  if (!isWebGPU) {
    info('.demo-header', forceWebGL
      ? 'Running on the WebGL 2 backend (forced). The same TSL material and compute shader were compiled to GLSL.'
      : 'This browser has no WebGPU, so Three.js fell back to WebGL 2. The same TSL code was compiled to GLSL instead of WGSL.');
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05060a');
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 2.4, 7.5);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 14;

  scene.add(new THREE.HemisphereLight('#8ab4ff', '#120a18', 1.2));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const blobMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 64), makeBlobMaterial());
  scene.add(blobMesh);

  let particles = makeParticles(Number(countSel.value));
  scene.add(particles.sprite);
  renderer.compute(particles.init);
  countSel.addEventListener('change', () => {
    scene.remove(particles.sprite);
    particles.dispose();
    particles = makeParticles(Number(countSel.value));
    scene.add(particles.sprite);
    renderer.compute(particles.init);
  });

  swirlIn.addEventListener('input', () => { uSwirl.value = Number(swirlIn.value); });
  turbIn.addEventListener('input', () => { uTurb.value = Number(turbIn.value); });
  ampIn.addEventListener('input', () => { blob.amplitude.value = Number(ampIn.value); });
  blob.amplitude.value = Number(ampIn.value);
  canvas.addEventListener('click', () => { uPulse.value = 1; });

  renderer.setPixelRatio(1); // fitCanvas already sizes the canvas in device pixels
  fitCanvas(canvas, 2, (w, h) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });

  // Ask Three.js for the shader it generated for the blob on this backend.
  const showShader = async (stage: 'vertexShader' | 'fragmentShader') => {
    const code = (await renderer.debug.getShaderAsync(scene, camera, blobMesh))[stage] ?? '';
    $('#gen-src').textContent = code;
    $('#lang').textContent = `${stage === 'vertexShader' ? 'Vertex' : 'Fragment'} shader in ${isWebGPU ? 'WGSL (WebGPU backend)' : 'GLSL ES 3.0 (WebGL 2 backend)'}, ${code.split('\n').length} lines`;
  };
  $('#show-vs').addEventListener('click', () => showShader('vertexShader').catch((e) => fail('#lang', e)));
  $('#show-fs').addEventListener('click', () => showShader('fragmentShader').catch((e) => fail('#lang', e)));

  let frames = 0, acc = 0;
  visibleLoop(canvas, (dt) => {
    uDt.value = Math.min(dt, 1 / 30);
    uPulse.value *= Math.exp(-dt * 5);
    controls.update(dt);
    renderer.compute(particles.update);
    renderer.render(scene, camera);
    frames++; acc += dt;
    if (acc > 0.5) {
      stats.textContent = `${backendName} · ${Math.round(frames / acc)} fps · ${particles.count.toLocaleString()} particles`;
      frames = 0; acc = 0;
    }
  });
}

start().catch((err) => fail('.controls', err));
