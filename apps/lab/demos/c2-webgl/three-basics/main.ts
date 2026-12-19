import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, $$, fail, visibleLoop } from '@lab/util';

const stage = $('#stage');
const hud = $('#hud');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed in r187
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d14);
scene.fog = new THREE.Fog(0x0b0d14, 8, 22);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(4, 2.4, 5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.8, 0);
controls.enableDamping = true; // smooths orbiting; needs controls.update() every frame
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;

scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302018, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(4, 8, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
scene.add(sun);

const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: 0x1c2230, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(24, 48, 0x2c3446, 0x202634);
grid.position.y = 0.001;
scene.add(grid);

new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(stage);

const fadeIn = $<HTMLInputElement>('#fade');
const speedIn = $<HTMLInputElement>('#speed');
fadeIn.addEventListener('input', () => { $('#fade-out').textContent = `${fadeIn.value} s`; });
$<HTMLInputElement>('#spin').addEventListener('change', (e) => { controls.autoRotate = (e.target as HTMLInputElement).checked; });

let mixer: THREE.AnimationMixer | null = null;
let actions: Record<string, THREE.AnimationAction> = {};
let current: THREE.AnimationAction | null = null;
let skeleton: THREE.SkeletonHelper | null = null;
let fox: THREE.Object3D | null = null;

new GLTFLoader().loadAsync('/models/Fox.glb').then((gltf) => {
  fox = gltf.scene;
  fox.scale.setScalar(0.02); // the sample model is ~80 units tall
  fox.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  scene.add(fox);

  mixer = new THREE.AnimationMixer(fox);
  actions = Object.fromEntries(gltf.animations.map((clip) => [clip.name, mixer!.clipAction(clip)]));
  current = actions.Survey ?? Object.values(actions)[0];
  current.play();

  skeleton = new THREE.SkeletonHelper(fox);
  skeleton.visible = false;
  scene.add(skeleton);
}).catch((err) => fail('.controls', new Error(`Fox.glb did not load (${err.message ?? err}). Run \`pnpm media\` first.`)));

$<HTMLInputElement>('#skeleton').addEventListener('change', (e) => { if (skeleton) skeleton.visible = (e.target as HTMLInputElement).checked; });

for (const btn of $$<HTMLButtonElement>('[data-clip]')) {
  btn.addEventListener('click', () => {
    const next = actions[btn.dataset.clip!];
    if (!next || next === current) return;
    // Start the next clip from the beginning at full weight, then cross-fade weights over `fade` seconds.
    next.reset().setEffectiveWeight(1).play();
    current!.crossFadeTo(next, Number(fadeIn.value), true);
    current = next;
    for (const b of $$('[data-clip]')) b.setAttribute('aria-pressed', String(b === btn));
  });
}

// visibleLoop passes delta seconds, which is all AnimationMixer.update needs (THREE.Clock is deprecated since r183).
visibleLoop(stage, (dt) => {
  if (mixer) {
    mixer.timeScale = Number(speedIn.value);
    mixer.update(dt);
    hud.textContent = Object.entries(actions)
      .map(([name, a]) => `${name.padEnd(7)} weight ${a.getEffectiveWeight().toFixed(2)}  time ${a.time.toFixed(2)}s`)
      .join('\n');
  }
  controls.update();
  renderer.render(scene, camera);
});
