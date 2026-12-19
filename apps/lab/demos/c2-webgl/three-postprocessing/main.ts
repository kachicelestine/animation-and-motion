import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  BlendFunction, BloomEffect, ChromaticAberrationEffect, DepthOfFieldEffect, EffectComposer, EffectPass,
  NoiseEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing';
import { $, $$, damp, visibleLoop } from '@lab/util';

const stage = $('#stage');
const num = (id: string) => Number($<HTMLInputElement>(id).value);

// postprocessing renders its own depth buffer and antialiasing, so the canvas doesn't need them.
const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance', antialias: false, stencil: false, depth: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050608);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
camera.position.set(0, 1.2, 7);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.15));
const key = new THREE.PointLight(0xffffff, 40, 20);
key.position.set(3, 4, 3);
scene.add(key);

// A metal knot in the middle, glowing orbs around it at different depths (so DOF has something to blur).
const knot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(0.9, 0.28, 220, 32),
  new THREE.MeshStandardMaterial({ color: 0x9fb6ff, metalness: 0.9, roughness: 0.25 }),
);
scene.add(knot);
const orbs: { mesh: THREE.Mesh; r: number; speed: number; phase: number; y: number }[] = [];
const palette = [0xff4fa0, 0x4fd2ff, 0xffc14f, 0x7dff9a, 0xb07bff];
for (let i = 0; i < 26; i++) {
  const color = palette[i % palette.length];
  // Emissive intensity > 1 pushes these above the bloom threshold.
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.08 + Math.random() * 0.14, 24, 16),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 + Math.random() * 3 }),
  );
  scene.add(mesh);
  orbs.push({ mesh, r: 1.8 + Math.random() * 3.5, speed: (0.2 + Math.random() * 0.5) * (i % 2 ? 1 : -1), phase: Math.random() * 6.28, y: (Math.random() - 0.5) * 2.5 });
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.4, metalness: 0.6 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.8;
scene.add(floor);

/* ---------------- Effects ---------------- */
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, camera));

const bloom = new BloomEffect({ mipmapBlur: true, intensity: 1.6, luminanceThreshold: 0.6, radius: 0.8 });
const dof = new DepthOfFieldEffect(camera, { focusDistance: 7, focusRange: 1.5, bokehScale: 3 });
const ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.003, 0.003), radialModulation: true, modulationOffset: 0.2 });
const vignette = new VignetteEffect({ darkness: 0.6, offset: 0.3 });
const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false });
noise.blendMode.opacity.value = 0.12;
const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });

/**
 * Effects that sample neighboring pixels (depth of field, chromatic aberration) can't share a pass
 * with each other, so each goes in its own EffectPass. Everything else merges into one.
 * Toggling an effect rebuilds the passes; the effects themselves are reused.
 */
let passes: EffectPass[] = [];
function rebuild() {
  for (const p of passes) { composer.removePass(p); p.dispose(); }
  const on = (name: string) => $<HTMLInputElement>(`[data-fx="${name}"]`).checked;
  passes = [];
  if (on('dof')) passes.push(new EffectPass(camera, dof));
  passes.push(new EffectPass(camera, ...[on('bloom') && bloom, on('vignette') && vignette, on('noise') && noise, tone].filter((e) => !!e)));
  if (on('ca')) passes.push(new EffectPass(camera, ca));
  for (const p of passes) composer.addPass(p);
  $('#hud').textContent = `${passes.length + 1} passes: render → ${passes.map((p) => p.name === 'EffectPass' ? (p as unknown as { effects: { name: string }[] }).effects.map((e) => e.name.replace('Effect', '')).join('+') : p.name).join(' → ')}`;
}
for (const box of $$<HTMLInputElement>('[data-fx]')) box.addEventListener('change', rebuild);
rebuild();

$<HTMLSelectElement>('#tone').addEventListener('change', (e) => {
  tone.mode = ToneMappingMode[(e.target as HTMLSelectElement).value as keyof typeof ToneMappingMode];
});

new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(stage);

/* ---------------- Click to focus ---------------- */
const raycaster = new THREE.Raycaster();
let focusTarget: THREE.Object3D = knot;
renderer.domElement.addEventListener('click', (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = raycaster.intersectObjects([knot, ...orbs.map((o) => o.mesh)])[0];
  if (hit) focusTarget = hit.object;
});

let time = 0;
visibleLoop(stage, (dt) => {
  time += dt;
  knot.rotation.x += dt * 0.2;
  knot.rotation.y += dt * 0.3;
  for (const o of orbs) {
    const a = o.phase + time * o.speed;
    o.mesh.position.set(Math.cos(a) * o.r, o.y + Math.sin(time + o.phase) * 0.3, Math.sin(a) * o.r);
  }
  bloom.intensity = num('#bloom-intensity');
  bloom.luminanceMaterial.threshold = num('#bloom-threshold');
  dof.bokehScale = num('#dof-bokeh');
  dof.cocMaterial.focusRange = num('#dof-range');
  // Ease the focus distance toward the clicked object, like a focus puller.
  const target = camera.position.distanceTo(focusTarget.getWorldPosition(new THREE.Vector3()));
  dof.cocMaterial.focusDistance = damp(dof.cocMaterial.focusDistance, target, 5, dt);
  ca.offset.setScalar(num('#ca-offset'));
  vignette.darkness = num('#vig-dark');
  noise.blendMode.opacity.value = num('#noise-opacity');
  controls.update();
  composer.render(dt);
});
