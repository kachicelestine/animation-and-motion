/**
 * X.4 Matter.js vs Rapier 2D. Both worlds implement the same tiny interface, so the loop,
 * the fixed timestep, the renderer and the pointer drag are shared and the comparison is fair.
 * World units: pixels in a 600 × 360 world (Rapier works in metres: 1 m = 50 px).
 */
import Matter from 'matter-js';
import RAPIER from '@dimforge/rapier2d-compat';
import { $, fail, fitCanvas, visibleLoop } from '@lab/util';

const WORLD_W = 600;
const WORLD_H = 360;
const STEP = 1 / 60;
const PX = 50; // Rapier: pixels per metre

type Shape = { kind: 'box'; w: number; h: number } | { kind: 'ball'; r: number };
type Pose = { x: number; y: number; a: number };
interface Sim {
  add(x: number, y: number, shape: Shape): void;
  step(): void;
  poses(): Pose[];
  shapes(): Shape[];
  pick(x: number, y: number): number; // index or -1
  pull(i: number, x: number, y: number): void; // drag body i toward a point
  impulse(cx: number, cy: number, strength: number): void;
  count(): number;
  dispose(): void;
}

// ─── Matter.js ──────────────────────────────────────────────────────────────────────────────
function matterSim(): Sim {
  const engine = Matter.Engine.create();
  engine.gravity.y = 1;
  const wall = { isStatic: true };
  Matter.Composite.add(engine.world, [
    Matter.Bodies.rectangle(WORLD_W / 2, WORLD_H + 20, WORLD_W * 2, 40, wall),
    Matter.Bodies.rectangle(-20, WORLD_H / 2, 40, WORLD_H * 3, wall),
    Matter.Bodies.rectangle(WORLD_W + 20, WORLD_H / 2, 40, WORLD_H * 3, wall),
  ]);
  const bodies: Matter.Body[] = [];
  const shapes: Shape[] = [];
  return {
    add(x, y, s) {
      const opts = { friction: 0.4, restitution: 0.2 };
      const b = s.kind === 'box' ? Matter.Bodies.rectangle(x, y, s.w, s.h, opts) : Matter.Bodies.circle(x, y, s.r, opts);
      Matter.Composite.add(engine.world, b);
      bodies.push(b);
      shapes.push(s);
    },
    step: () => Matter.Engine.update(engine, STEP * 1000),
    poses: () => bodies.map((b) => ({ x: b.position.x, y: b.position.y, a: b.angle })),
    shapes: () => shapes,
    pick(x, y) {
      const hit = Matter.Query.point(bodies, { x, y })[0];
      return hit ? bodies.indexOf(hit) : -1;
    },
    pull(i, x, y) {
      const b = bodies[i];
      // Matter's velocity is in pixels per step.
      Matter.Body.setVelocity(b, { x: (x - b.position.x) * 0.25, y: (y - b.position.y) * 0.25 });
      Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.9);
    },
    impulse(cx, cy, k) {
      for (const b of bodies) {
        const dx = b.position.x - cx;
        const dy = b.position.y - cy;
        const d = Math.max(20, Math.hypot(dx, dy));
        Matter.Body.setVelocity(b, { x: b.velocity.x + (dx / d) * (k / d) * 0.4, y: b.velocity.y + (dy / d) * (k / d) * 0.4 });
      }
    },
    count: () => bodies.length,
    dispose: () => Matter.Engine.clear(engine),
  };
}

// ─── Rapier 2D ──────────────────────────────────────────────────────────────────────────────
function rapierSim(): Sim {
  const world = new RAPIER.World({ x: 0, y: 9.81 }); // y points down, like the canvas
  world.timestep = STEP;
  const fixed = (x: number, y: number, hw: number, hh: number) => {
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x / PX, y / PX));
    world.createCollider(RAPIER.ColliderDesc.cuboid(hw / PX, hh / PX), b);
  };
  fixed(WORLD_W / 2, WORLD_H + 20, WORLD_W, 20);
  fixed(-20, WORLD_H / 2, 20, WORLD_H * 1.5);
  fixed(WORLD_W + 20, WORLD_H / 2, 20, WORLD_H * 1.5);
  const bodies: RAPIER.RigidBody[] = [];
  const shapes: Shape[] = [];
  return {
    add(x, y, s) {
      const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x / PX, y / PX));
      const desc = s.kind === 'box' ? RAPIER.ColliderDesc.cuboid(s.w / 2 / PX, s.h / 2 / PX) : RAPIER.ColliderDesc.ball(s.r / PX);
      world.createCollider(desc.setFriction(0.4).setRestitution(0.2), b);
      bodies.push(b);
      shapes.push(s);
    },
    step: () => world.step(),
    poses: () => bodies.map((b) => { const t = b.translation(); return { x: t.x * PX, y: t.y * PX, a: b.rotation() }; }),
    shapes: () => shapes,
    pick(x, y) {
      let found = -1;
      world.intersectionsWithPoint({ x: x / PX, y: y / PX }, (c) => {
        const parent = c.parent();
        found = parent ? bodies.indexOf(parent) : -1;
        return found < 0; // keep searching past walls
      });
      return found;
    },
    pull(i, x, y) {
      const b = bodies[i];
      const t = b.translation();
      // Same feel as Matter's 0.25 px/step: 0.25 × 60 = 15 per second.
      b.setLinvel({ x: (x / PX - t.x) * 15, y: (y / PX - t.y) * 15 }, true);
      b.setAngvel(b.angvel() * 0.9, true);
    },
    impulse(cx, cy, k) {
      for (const b of bodies) {
        const t = b.translation();
        const dx = t.x * PX - cx;
        const dy = t.y * PX - cy;
        const d = Math.max(20, Math.hypot(dx, dy));
        const v = b.linvel();
        b.setLinvel({ x: v.x + ((dx / d) * (k / d) * 0.4 * 60) / PX, y: v.y + ((dy / d) * (k / d) * 0.4 * 60) / PX }, true);
      }
    },
    count: () => bodies.length,
    // Rapier's world lives in WebAssembly memory, which the garbage collector cannot see: free it.
    dispose: () => world.free(),
  };
}

// ─── Shared scene, loop, renderer and drag ──────────────────────────────────────────────────
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // same sequence for both worlds

function populate(sims: Sim[], n: number, pyramid: boolean) {
  const items: [number, number, Shape][] = [];
  if (pyramid) {
    for (let row = 0; row < 8; row++) {
      for (let i = 0; i < 8 - row; i++) items.push([WORLD_W / 2 - (8 - row) * 13 + i * 26 + 13, WORLD_H - 13 - row * 26, { kind: 'box', w: 24, h: 24 }]);
    }
  }
  for (let i = 0; i < n; i++) {
    const s: Shape = rand() < 0.5 ? { kind: 'ball', r: 8 + rand() * 8 } : { kind: 'box', w: 14 + rand() * 20, h: 14 + rand() * 20 };
    items.push([40 + rand() * (WORLD_W - 80), -40 - rand() * 300, s]);
  }
  for (const sim of sims) for (const [x, y, s] of items) sim.add(x, y, s);
}

type View = { sim: Sim; canvas: HTMLCanvasElement; out: HTMLElement; prev: Pose[]; curr: Pose[]; stepMs: number; drag: number; target: { x: number; y: number } };
const interp = $<HTMLInputElement>('#interp');
const speed = $<HTMLSelectElement>('#speed');

function attach(sim: Sim, canvas: HTMLCanvasElement, out: HTMLElement): View {
  const v: View = { sim, canvas, out, prev: sim.poses(), curr: sim.poses(), stepMs: 0, drag: -1, target: { x: 0, y: 0 } };
  const ctx = canvas.getContext('2d')!;
  let scale = 1;
  let dpr = 1;
  fitCanvas(canvas, 2, (w, _h, d) => { dpr = d; scale = w / d / WORLD_W; });
  const toWorld = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e);
    v.drag = v.sim.pick(p.x, p.y);
    v.target = p;
    if (v.drag >= 0) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => { if (v.drag >= 0) v.target = toWorld(e); });
  const up = () => (v.drag = -1);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  let acc = 0;
  let msAvg = 0;
  visibleLoop(canvas, (dt) => {
    acc += dt * Number(speed.value);
    let steps = 0;
    const t0 = performance.now();
    while (acc >= STEP && steps < 4) {
      if (v.drag >= 0) v.sim.pull(v.drag, v.target.x, v.target.y);
      v.prev = v.curr;
      v.sim.step();
      v.curr = v.sim.poses();
      acc -= STEP;
      steps++;
    }
    if (steps) msAvg = msAvg * 0.9 + ((performance.now() - t0) / steps) * 0.1;
    if (steps === 4) acc = 0; // too slow to catch up: drop time rather than spiral

    // Draw at alpha between the last two steps.
    const alpha = interp.checked ? acc / STEP : 1;
    const shapes = v.sim.shapes();
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    for (let i = 0; i < v.curr.length; i++) {
      const a = v.prev[i] ?? v.curr[i];
      const b = v.curr[i];
      const x = a.x + (b.x - a.x) * alpha;
      const y = a.y + (b.y - a.y) * alpha;
      // Shortest way round: Rapier wraps angles to (−π, π], Matter does not.
      const da = ((((b.a - a.a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      const ang = a.a + da * alpha;
      const s = shapes[i];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = i === v.drag ? '#7dffb0' : s.kind === 'box' ? '#8ab4ff' : '#ff7ab6';
      if (s.kind === 'box') ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0e1116';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s.r, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    v.out.textContent = `${v.sim.count()} bodies · step ${msAvg.toFixed(2)} ms (budget at 60 Hz: 16.7 ms for everything)`;
  });
  return v;
}

const views: View[] = [];
function build() {
  seed = 1;
  const sims = [matterSim(), rapierSim()];
  populate(sims, 30, true);
  return sims;
}

try {
  await RAPIER.init();
  const [m, r] = build();
  views.push(attach(m, $<HTMLCanvasElement>('#matter'), $('#matter-out')));
  views.push(attach(r, $<HTMLCanvasElement>('#rapier'), $('#rapier-out')));
} catch (err) {
  fail('#rapier-out', err);
}

$('#add').addEventListener('click', () => populate(views.map((v) => v.sim), 40, false));
$('#boom').addEventListener('click', () => views.forEach((v) => v.sim.impulse(WORLD_W / 2, WORLD_H, 9000)));
$('#reset').addEventListener('click', () => {
  // New worlds; the canvases keep their listeners and loops, so swap the sims in place.
  const sims = build();
  views.forEach((v, i) => { v.sim.dispose(); v.sim = sims[i]; v.prev = v.curr = sims[i].poses(); v.drag = -1; });
});
