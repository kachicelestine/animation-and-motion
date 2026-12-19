import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { $, fail, fitCanvas, support } from '@lab/util';

const emulate = new URLSearchParams(location.search).has('emulate');
const emulateBtn = $<HTMLButtonElement>('#emulate');
emulateBtn.textContent = emulate ? 'Turn the emulator off' : 'Use the built-in headset emulator';
emulateBtn.addEventListener('click', () => {
  const url = new URL(location.href);
  if (emulate) url.searchParams.delete('emulate'); else url.searchParams.set('emulate', '1');
  location.href = url.href;
});

/** A shape that pops with a spring when selected. */
interface Shape { mesh: THREE.Mesh; base: THREE.Color; scale: number; vel: number; spin: number; bob: number }

async function start() {
  if (emulate) {
    // IWER replaces navigator.xr with an emulated Quest 3 plus a control panel. It must be installed
    // before the VR/AR buttons ask which session types are supported.
    const [{ XRDevice, metaQuest3 }, { DevUI }] = await Promise.all([import('iwer'), import('@iwer/devui')]);
    const device = new XRDevice(metaQuest3);
    // Desktop Chrome always has navigator.xr (even with no headset), so IWER would skip installing
    // without forceInstall. The user asked for the emulator, so replace it.
    device.installRuntime({ forceInstall: true });
    device.installDevUI(DevUI);
  }

  const status = $('#xr-status');
  support(status, 'xr' in navigator, 'WebXR', 'Use the built-in emulator above, the Immersive Web Emulator extension, or a headset browser.');
  const vrOK = (await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)) ?? false;
  const arOK = (await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false)) ?? false;
  $('#stats').textContent = `immersive-vr: ${vrOK ? 'yes' : 'no'} · immersive-ar: ${arOK ? 'yes' : 'no'}${emulate ? ' (emulated)' : ''}`;

  const canvas = $<HTMLCanvasElement>('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.xr.enabled = true;

  const scene = new THREE.Scene();
  const background = new THREE.Color('#0a0c12');
  scene.background = background;
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 50);
  camera.position.set(0, 1.6, 2.6);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.3, -0.6);
  controls.enableDamping = true;
  controls.update();
  fitCanvas(canvas, 2, (w, h) => { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });

  scene.add(new THREE.HemisphereLight('#c9d6ff', '#1a1020', 1.6));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(2, 4, 1);
  scene.add(sun);
  const floor = new THREE.GridHelper(10, 20, '#3a4566', '#1c2233');
  scene.add(floor);

  // A ring of shapes at standing eye level, 1.2 m in front of the user.
  const shapes: Shape[] = [];
  const geos = [new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.IcosahedronGeometry(0.14, 0), new THREE.TorusKnotGeometry(0.09, 0.035, 96, 12), new THREE.OctahedronGeometry(0.15)];
  const group = new THREE.Group();
  scene.add(group);
  const addShape = (geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, position: THREE.Vector3, startScale = 1) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 }));
    mesh.position.copy(position);
    mesh.scale.setScalar(startScale);
    group.add(mesh);
    const shape: Shape = { mesh, base: new THREE.Color(color), scale: startScale, vel: 0, spin: 0, bob: Math.random() * Math.PI * 2 };
    mesh.userData.shape = shape;
    shapes.push(shape);
    return shape;
  };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI - Math.PI; // a half circle in front
    addShape(geos[i % geos.length], new THREE.Color().setHSL(i / 8, 0.7, 0.6), new THREE.Vector3(Math.cos(a) * 1.2, 1.3 + (i % 2) * 0.25, Math.sin(a) * 1.2 - 0.2));
  }
  const pop = (shape: Shape) => { shape.vel += 9; shape.spin += 6; };

  // Desktop: click to pop.
  const raycaster = new THREE.Raycaster();
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.intersectObjects(group.children)[0];
    if (hit) pop(hit.object.userData.shape as Shape);
  });

  // ---------- XR input: controllers (rays) and hands (simple spheres, no downloads) ----------
  const handFactory = new XRHandModelFactory();
  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const tmp = new THREE.Matrix4();
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);
    const ray = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: '#8ab4ff' }));
    ray.scale.z = 4;
    controller.add(ray);
    scene.add(controller);
    const hand = renderer.xr.getHand(i);
    hand.add(handFactory.createHandModel(hand, 'spheres'));
    scene.add(hand);

    const pick = () => {
      tmp.identity().extractRotation(controller.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmp);
      return raycaster.intersectObjects(group.children)[0];
    };
    controller.addEventListener('select', () => {
      if (reticle.visible) { placeShape(); return; }
      const hit = pick();
      if (hit) pop(hit.object.userData.shape as Shape);
    });
    // Grip: grab the shape under the ray and carry it; release where you let go.
    controller.addEventListener('squeezestart', () => {
      const hit = pick();
      if (hit) { controller.attach(hit.object); controller.userData.held = hit.object; }
    });
    controller.addEventListener('squeezeend', () => {
      const held = controller.userData.held as THREE.Object3D | undefined;
      if (held) { group.attach(held); controller.userData.held = undefined; }
    });
  }

  // ---------- AR: hit-test reticle, tap to place ----------
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7dffb0' }));
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);
  let placed = 0;
  const placeShape = () => {
    const pos = new THREE.Vector3().setFromMatrixPosition(reticle.matrix).add(new THREE.Vector3(0, 0.12, 0));
    pop(addShape(geos[placed % geos.length], new THREE.Color().setHSL(Math.random(), 0.75, 0.6), pos, 0.01));
    placed++;
  };

  let hitTestSource: XRHitTestSource | null = null;
  let isAR = false;
  renderer.xr.addEventListener('sessionstart', async () => {
    const session = renderer.xr.getSession()!;
    isAR = session.environmentBlendMode !== 'opaque';
    // In AR the camera image is the background: hide the virtual floor and backdrop.
    scene.background = isAR ? null : background;
    floor.visible = !isAR;
    if (isAR && session.requestHitTestSource) {
      const viewer = await session.requestReferenceSpace('viewer');
      hitTestSource = (await session.requestHitTestSource({ space: viewer })) ?? null;
    }
  });
  renderer.xr.addEventListener('sessionend', () => {
    hitTestSource = null;
    isAR = false;
    reticle.visible = false;
    scene.background = background;
    floor.visible = true;
  });

  const stage = $('#stage');
  stage.append(VRButton.createButton(renderer, { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] }));
  const arButton = ARButton.createButton(renderer, { requiredFeatures: ['hit-test'] });
  arButton.style.left = 'calc(50% + 80px)';
  stage.append(arButton);

  // setAnimationLoop (not requestAnimationFrame): in XR the headset sets the frame rate.
  let last = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop((time, frame) => {
    const dt = Math.min((time - last) / 1000, 1 / 20);
    last = time;
    for (const s of shapes) {
      // Spring toward scale 1 (stiffness 180, damping 12): overshoots a little, then settles.
      s.vel += ((1 - s.scale) * 180 - s.vel * 12) * dt;
      s.scale += s.vel * dt;
      s.mesh.scale.setScalar(Math.max(0.01, s.scale));
      s.spin *= Math.exp(-dt * 2);
      s.mesh.rotation.y += (0.3 + s.spin) * dt;
      if (!reduce && s.mesh.parent === group) s.mesh.position.y += Math.sin(time / 900 + s.bob) * 0.0006;
      (s.mesh.material as THREE.MeshStandardMaterial).emissive.copy(s.base).multiplyScalar(Math.min(1, Math.abs(s.vel) / 12));
    }
    if (frame && hitTestSource) {
      const hit = frame.getHitTestResults(hitTestSource)[0];
      const pose = hit?.getPose(renderer.xr.getReferenceSpace()!);
      reticle.visible = !!pose;
      if (pose) reticle.matrix.fromArray(pose.transform.matrix);
    }
    if (!renderer.xr.isPresenting) controls.update();
    renderer.render(scene, camera);
  });
}

start().catch((err) => fail('.controls', err));
