import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import RAPIER from '@dimforge/rapier3d-compat';
import { $, fail, visibleLoop } from '@lab/util';

const MAX = 800;
const STEP = 1 / 60;
const HALF = 0.18; // half size of a box (radius of a sphere)
const spheresIn = $<HTMLInputElement>('#spheres');

/** What each engine adapter provides. The rendering side is shared. */
interface Engine {
  add(p: THREE.Vector3, q: THREE.Quaternion, sphere: boolean): void;
  step(): void;
  read(i: number, p: THREE.Vector3, q: THREE.Quaternion): void;
  count(): number;
  reset(): void;
}

/* ---------------- Shared Three.js view ---------------- */
function makeView(host: HTMLElement, hud: HTMLElement, engine: Engine) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d14);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
  camera.position.set(0, 4.5, 6.5);
  camera.lookAt(0, 0.6, 0);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x202030, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(3, 8, 4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 5), new THREE.MeshStandardMaterial({ color: 0x1e2433 }));
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8ab4ff, transparent: true, opacity: 0.08 });
  for (const [x, z, w, d] of [[0, -2.5, 5, 0.1], [0, 2.5, 5, 0.1], [-2.5, 0, 0.1, 5], [2.5, 0, 0.1, 5]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), wallMat);
    wall.position.set(x, 0.5, z);
    scene.add(wall);
  }

  // One InstancedMesh per shape = one draw call for all bodies of that shape.
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(HALF * 2, HALF * 2, HALF * 2), mat, MAX);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(HALF, 20, 14), mat, MAX);
  for (const m of [boxes, balls]) { m.castShadow = true; m.count = 0; scene.add(m); }
  const isSphere: boolean[] = [];
  const color = new THREE.Color();

  new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
  }).observe(host);

  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
  let acc = 0, stepMs = 0, steps = 0, t0 = performance.now();

  return {
    add(sphere: boolean) {
      const i = engine.count();
      if (i >= MAX) return;
      p.set((Math.random() - 0.5) * 3, 3 + Math.random() * 3, (Math.random() - 0.5) * 3);
      q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
      engine.add(p, q, sphere);
      isSphere[i] = sphere;
      const mesh = sphere ? balls : boxes;
      mesh.setColorAt(mesh.count, color.setHSL((i * 0.618) % 1, 0.65, 0.6));
      mesh.count++;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    reset() {
      engine.reset();
      isSphere.length = 0;
      boxes.count = 0;
      balls.count = 0;
    },
    frame(dt: number) {
      acc += dt;
      while (acc >= STEP) {
        const s0 = performance.now();
        engine.step();
        stepMs += performance.now() - s0;
        steps++;
        acc -= STEP;
      }
      let bi = 0, si = 0;
      for (let i = 0; i < engine.count(); i++) {
        engine.read(i, p, q);
        m.compose(p, q, s);
        if (isSphere[i]) balls.setMatrixAt(si++, m);
        else boxes.setMatrixAt(bi++, m);
      }
      boxes.instanceMatrix.needsUpdate = true;
      balls.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      if (performance.now() - t0 > 500) {
        hud.textContent = `${engine.count()} bodies\nstep ${(stepMs / Math.max(steps, 1)).toFixed(2)} ms`;
        stepMs = 0; steps = 0; t0 = performance.now();
      }
    },
  };
}

/* ---------------- cannon-es ---------------- */
function cannonEngine(): Engine {
  let world: CANNON.World;
  let bodies: CANNON.Body[] = [];
  const build = () => {
    world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0), allowSleep: true });
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.defaultContactMaterial.restitution = 0.2;
    world.defaultContactMaterial.friction = 0.4;
    const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(ground);
    // Four walls: planes facing inward.
    for (const [x, z, rotY] of [[0, -2.5, 0], [0, 2.5, Math.PI], [-2.5, 0, Math.PI / 2], [2.5, 0, -Math.PI / 2]]) {
      const wall = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), position: new CANNON.Vec3(x, 0, z) });
      wall.quaternion.setFromEuler(0, rotY, 0);
      world.addBody(wall);
    }
    bodies = [];
  };
  build();
  return {
    add(p, q, sphere) {
      const body = new CANNON.Body({
        mass: 1,
        shape: sphere ? new CANNON.Sphere(HALF) : new CANNON.Box(new CANNON.Vec3(HALF, HALF, HALF)),
        position: new CANNON.Vec3(p.x, p.y, p.z),
        quaternion: new CANNON.Quaternion(q.x, q.y, q.z, q.w),
      });
      world.addBody(body);
      bodies.push(body);
    },
    step: () => world.step(STEP),
    read(i, p, q) {
      const b = bodies[i];
      p.set(b.position.x, b.position.y, b.position.z);
      q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    },
    count: () => bodies.length,
    reset: build,
  };
}

/* ---------------- Rapier ---------------- */
function rapierEngine(): Engine {
  let world: RAPIER.World;
  let bodies: RAPIER.RigidBody[] = [];
  const build = () => {
    world?.free();
    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = STEP;
    world.createCollider(RAPIER.ColliderDesc.cuboid(2.5, 0.1, 2.5).setTranslation(0, -0.1, 0));
    for (const [x, z, hx, hz] of [[0, -2.55, 2.5, 0.05], [0, 2.55, 2.5, 0.05], [-2.55, 0, 0.05, 2.5], [2.55, 0, 0.05, 2.5]]) {
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 2, hz).setTranslation(x, 2, z));
    }
    bodies = [];
  };
  build();
  return {
    add(p, q, sphere) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
      const shape = sphere ? RAPIER.ColliderDesc.ball(HALF) : RAPIER.ColliderDesc.cuboid(HALF, HALF, HALF);
      world.createCollider(shape.setRestitution(0.2).setFriction(0.4), body);
      bodies.push(body);
    },
    step: () => world.step(),
    read(i, p, q) {
      const t = bodies[i].translation(), r = bodies[i].rotation();
      p.set(t.x, t.y, t.z);
      q.set(r.x, r.y, r.z, r.w);
    },
    count: () => bodies.length,
    reset: build,
  };
}

/* ---------------- Wire up ---------------- */
async function start() {
  const cannonView = makeView($('#cannon'), $('#cannon-hud'), cannonEngine());
  // The -compat build embeds the WASM as base64, so there's no separate file to serve.
  await RAPIER.init();
  const rapierView = makeView($('#rapier'), $('#rapier-hud'), rapierEngine());
  const views = [cannonView, rapierView];

  const drop = (n: number) => {
    for (let i = 0; i < n; i++) {
      const sphere = spheresIn.checked;
      for (const v of views) v.add(sphere);
    }
  };
  $('#drop').addEventListener('click', () => drop(50));
  $('#reset').addEventListener('click', () => { for (const v of views) v.reset(); drop(40); });
  drop(40);

  visibleLoop($('#cannon'), (dt) => cannonView.frame(dt));
  visibleLoop($('#rapier'), (dt) => rapierView.frame(dt));
}

start().catch((err) => fail('.controls', err));
