/**
 * X.1 Input drivers. Pattern used on every card: event handlers only record input;
 * one requestAnimationFrame loop turns the latest input into motion.
 */
import { $, clamp, damp, fitCanvas, lerp, loop, reducedMotion } from '@lab/util';

type Vec = { x: number; y: number };
const local = (el: Element, e: { clientX: number; clientY: number }): Vec => {
  const r = el.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

// ─── 1 · Pointer follow ─────────────────────────────────────────────────────────────────────
const follow = $('#follow');
const fRaw = $('#f-raw');
const fLerp = $('#f-lerp');
const fDamp = $('#f-damp');
const hzSelect = $<HTMLSelectElement>('#hz');
const velCanvas = $<HTMLCanvasElement>('#vel');
const vctx = velCanvas.getContext('2d')!;
let vdpr = 1;
fitCanvas(velCanvas, 2, (_w, _h, dpr) => (vdpr = dpr));

const target: Vec = { x: 150, y: 150 };
const pLerp: Vec = { ...target };
const pDamp: Vec = { ...target };
const vel: Vec = { x: 0, y: 0 };
let lastMove = { x: 0, y: 0, t: 0 };
let events = 0;
let coalesced = 0;
let predicted = 0;
let stepAcc = 0;

follow.addEventListener('pointermove', (e) => {
  // One pointermove per frame can stand for several hardware samples: getCoalescedEvents()
  // returns all of them (useful for drawing and for an accurate velocity).
  const samples = e.getCoalescedEvents?.() ?? [];
  const list = samples.length ? samples : [e];
  events++;
  coalesced += list.length;
  predicted += e.getPredictedEvents?.().length ?? 0;
  for (const s of list) {
    const p = local(follow, s);
    const dt = (s.timeStamp - lastMove.t) / 1000;
    if (lastMove.t && dt > 0 && dt < 0.1) {
      vel.x = lerp(vel.x, (p.x - lastMove.x) / dt, 0.4);
      vel.y = lerp(vel.y, (p.y - lastMove.y) / dt, 0.4);
    }
    lastMove = { x: p.x, y: p.y, t: s.timeStamp };
    target.x = p.x;
    target.y = p.y;
  }
});

function stepFollow(dt: number) {
  // Per-frame lerp: the amount per second depends on how many frames there are.
  pLerp.x = lerp(pLerp.x, target.x, 0.1);
  pLerp.y = lerp(pLerp.y, target.y, 0.1);
  // damp: the amount per second is fixed; dt makes it frame-rate independent.
  pDamp.x = damp(pDamp.x, target.x, 8, dt);
  pDamp.y = damp(pDamp.y, target.y, 8, dt);
}

let rateT = 0;
function updateFollow(dt: number) {
  const hz = Number(hzSelect.value);
  if (!hz) stepFollow(dt);
  else {
    // Simulate another refresh rate: run the same step at 1/hz intervals.
    stepAcc += dt;
    const step = 1 / hz;
    while (stepAcc >= step) { stepFollow(step); stepAcc -= step; }
  }
  fRaw.style.transform = `translate(${target.x}px, ${target.y}px)`;
  fLerp.style.transform = `translate(${pLerp.x}px, ${pLerp.y}px)`;
  fDamp.style.transform = `translate(${pDamp.x}px, ${pDamp.y}px)`;

  vel.x *= Math.exp(-6 * dt); // let the velocity fade when the pointer stops
  vel.y *= Math.exp(-6 * dt);
  vctx.setTransform(vdpr, 0, 0, vdpr, 0, 0);
  vctx.clearRect(0, 0, velCanvas.width, velCanvas.height);
  vctx.strokeStyle = '#7dffb0';
  vctx.lineWidth = 2;
  vctx.beginPath();
  vctx.moveTo(target.x, target.y);
  vctx.lineTo(target.x + vel.x * 0.08, target.y + vel.y * 0.08);
  vctx.stroke();

  rateT += dt;
  if (rateT >= 1) {
    $('#follow-out').textContent =
      `pointermove ${events}/s · samples ${coalesced}/s (${events ? (coalesced / events).toFixed(1) : '0'} per event) · predicted ${predicted}/s · speed ${Math.hypot(vel.x, vel.y).toFixed(0)} px/s`;
    events = coalesced = predicted = 0;
    rateT = 0;
  }
}

// ─── 2 · Drag with inertia ──────────────────────────────────────────────────────────────────
const dragPad = $('#drag');
const dragee = $('#dragee');
const friction = $<HTMLInputElement>('#friction');
const snap = $<HTMLInputElement>('#snap');
const D = { x: 30, y: 30, vx: 0, vy: 0, dragging: false, ox: 0, oy: 0, mode: 'rest' as 'rest' | 'drag' | 'coast' | 'spring', sx: 0, sy: 0 };
const samples: { t: number; x: number; y: number }[] = [];

const bounds = () => ({ w: dragPad.clientWidth - dragee.offsetWidth, h: dragPad.clientHeight - dragee.offsetHeight });
// iOS-style rubber band: the further past the edge, the less the content follows.
const rubber = (over: number, dim: number) => (1 - 1 / ((Math.abs(over) * 0.55) / dim + 1)) * dim * Math.sign(over);
const rubberClamp = (v: number, max: number, dim: number) => (v < 0 ? rubber(v, dim) : v > max ? max + rubber(v - max, dim) : v);

dragee.addEventListener('pointerdown', (e) => {
  dragee.setPointerCapture(e.pointerId);
  const p = local(dragPad, e);
  D.mode = 'drag';
  D.ox = p.x - D.x;
  D.oy = p.y - D.y;
  samples.length = 0;
  dragee.classList.add('dragging');
});
dragee.addEventListener('pointermove', (e) => {
  if (D.mode !== 'drag') return;
  const p = local(dragPad, e);
  const { w, h } = bounds();
  D.x = rubberClamp(p.x - D.ox, w, dragPad.clientWidth);
  D.y = rubberClamp(p.y - D.oy, h, dragPad.clientHeight);
  samples.push({ t: e.timeStamp, x: D.x, y: D.y });
  while (samples.length > 2 && e.timeStamp - samples[0].t > 80) samples.shift();
});
const release = () => {
  if (D.mode !== 'drag') return;
  dragee.classList.remove('dragging');
  const a = samples[0];
  const b = samples[samples.length - 1];
  const dt = a && b ? (b.t - a.t) / 1000 : 0;
  D.vx = dt > 0 ? (b.x - a.x) / dt : 0;
  D.vy = dt > 0 ? (b.y - a.y) / dt : 0;
  if (snap.checked) {
    // Where would friction stop it? v·e^(−kt) travels v/k in total. Snap to the nearest cell there.
    const k = Number(friction.value);
    const { w, h } = bounds();
    const cell = (v: number, max: number, n: number) => (Math.round(clamp(v / max, 0, 1) * (n - 1)) / (n - 1)) * max;
    D.sx = cell(D.x + D.vx / k, w, 3);
    D.sy = cell(D.y + D.vy / k, h, 2);
    D.mode = 'spring';
  } else D.mode = 'coast';
};
dragee.addEventListener('pointerup', release);
dragee.addEventListener('pointercancel', release);

function springAxis(x: number, v: number, to: number, dt: number, k = 170, c = 26) {
  const a = -k * (x - to) - c * v;
  v += a * dt;
  return { x: x + v * dt, v };
}

function updateDrag(dt: number) {
  const { w, h } = bounds();
  if (D.mode === 'coast') {
    const k = Number(friction.value);
    for (const [p, v, max] of [['x', 'vx', w], ['y', 'vy', h]] as const) {
      if (D[p] < 0 || D[p] > max) {
        // Past an edge: a spring pulls it back to the edge.
        const r = springAxis(D[p], D[v], clamp(D[p], 0, max), dt, 260, 32);
        D[p] = r.x;
        D[v] = r.v;
      } else {
        D[v] *= Math.exp(-k * dt);
        D[p] += D[v] * dt;
      }
    }
    if (Math.hypot(D.vx, D.vy) < 2 && D.x >= -0.5 && D.x <= w + 0.5 && D.y >= -0.5 && D.y <= h + 0.5) D.mode = 'rest';
  } else if (D.mode === 'spring') {
    const rx = springAxis(D.x, D.vx, D.sx, dt);
    const ry = springAxis(D.y, D.vy, D.sy, dt);
    Object.assign(D, { x: rx.x, vx: rx.v, y: ry.x, vy: ry.v });
    if (Math.hypot(D.vx, D.vy) < 1 && Math.hypot(D.x - D.sx, D.y - D.sy) < 0.5) D.mode = 'rest';
  }
  dragee.style.transform = `translate(${D.x}px, ${D.y}px)`;
  $('#drag-out').textContent = `${D.mode.padEnd(6)} x ${D.x.toFixed(0).padStart(4)}  y ${D.y.toFixed(0).padStart(4)}  v ${Math.hypot(D.vx, D.vy).toFixed(0).padStart(5)} px/s`;
}

// ─── 3 · Pinch / rotate / pan ───────────────────────────────────────────────────────────────
const gesture = $('#gesture');
const tile = $('#tile');
const G = { x: 0, y: 0, s: 1, r: 0 }; // tile centre offset (px), scale, rotation (rad)
const pointers = new Map<number, Vec>();

/** Move/scale/rotate so the point under `from` ends up under `to` (pinch around the fingers). */
function applyAround(from: Vec, to: Vec, k: number, dr: number) {
  const cx = gesture.clientWidth / 2 + G.x;
  const cy = gesture.clientHeight / 2 + G.y;
  const dx = (cx - from.x) * k;
  const dy = (cy - from.y) * k;
  const cos = Math.cos(dr);
  const sin = Math.sin(dr);
  G.x = to.x + dx * cos - dy * sin - gesture.clientWidth / 2;
  G.y = to.y + dx * sin + dy * cos - gesture.clientHeight / 2;
  G.s = clamp(G.s * k, 0.3, 4);
  G.r += dr;
}

gesture.addEventListener('pointerdown', (e) => {
  gesture.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, local(gesture, e));
});
gesture.addEventListener('pointermove', (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const next = local(gesture, e);
  const ids = [...pointers.keys()];
  if (ids.length === 1) {
    G.x += next.x - prev.x;
    G.y += next.y - prev.y;
  } else {
    // Two pointers: compare the pair before and after this pointer moved.
    const other = pointers.get(ids.find((id) => id !== e.pointerId)!)!;
    const before = { mid: { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 }, d: Math.hypot(prev.x - other.x, prev.y - other.y), a: Math.atan2(prev.y - other.y, prev.x - other.x) };
    const after = { mid: { x: (next.x + other.x) / 2, y: (next.y + other.y) / 2 }, d: Math.hypot(next.x - other.x, next.y - other.y), a: Math.atan2(next.y - other.y, next.x - other.x) };
    if (before.d > 4) applyAround(before.mid, after.mid, after.d / before.d, after.a - before.a);
  }
  pointers.set(e.pointerId, next);
});
const lift = (e: PointerEvent) => pointers.delete(e.pointerId);
gesture.addEventListener('pointerup', lift);
gesture.addEventListener('pointercancel', lift);
gesture.addEventListener(
  'wheel',
  (e) => {
    // Plain wheel scrolls the page as usual; only modified wheels act on the tile.
    if (!e.ctrlKey && !e.shiftKey) return;
    e.preventDefault();
    const p = local(gesture, e);
    const delta = e.deltaY || e.deltaX; // Shift turns vertical wheel into deltaX on some systems
    if (e.ctrlKey) applyAround(p, p, Math.exp(-delta * 0.01), 0);
    else applyAround(p, p, 1, delta * 0.002);
  },
  { passive: false },
);
$('#g-reset').addEventListener('click', () => Object.assign(G, { x: 0, y: 0, s: 1, r: 0 }));

function updateGesture() {
  // Direct manipulation: no smoothing. The tile must stay exactly under the fingers.
  tile.style.transform = `translate(${G.x}px, ${G.y}px) rotate(${G.r}rad) scale(${G.s})`;
  $('#g-out').textContent = `pointers ${pointers.size} · scale ${G.s.toFixed(2)} · rotate ${((G.r * 180) / Math.PI).toFixed(0)}°`;
}

// ─── 4 · Device tilt ────────────────────────────────────────────────────────────────────────
const tiltWrap = $('#tilt-wrap');
const tiltEl = $('#tilt');
const T = { rx: 0, ry: 0, tx: 0, ty: 0, sensor: false, base: null as null | number };
const amp = reducedMotion() ? 0.4 : 1;

addEventListener('deviceorientation', (e) => {
  if (e.beta == null || e.gamma == null) return; // desktop browsers may fire once with nulls
  T.base ??= e.beta; // treat the first reading as "level", however the phone is held
  T.sensor = true;
  T.tx = clamp(-(e.beta - T.base), -20, 20) * amp;
  T.ty = clamp(e.gamma, -20, 20) * amp;
  $('#tilt-out').textContent = `beta ${e.beta.toFixed(1)}° · gamma ${e.gamma.toFixed(1)}°`;
});
tiltWrap.addEventListener('pointermove', (e) => {
  if (T.sensor) return;
  const r = tiltWrap.getBoundingClientRect();
  T.tx = -((e.clientY - r.top) / r.height - 0.5) * 30 * amp;
  T.ty = ((e.clientX - r.left) / r.width - 0.5) * 30 * amp;
});
tiltWrap.addEventListener('pointerleave', () => { if (!T.sensor) T.tx = T.ty = 0; });
$('#tilt-perm').addEventListener('click', async () => {
  const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> };
  if (typeof DOE.requestPermission === 'function') {
    const res = await DOE.requestPermission().catch(() => 'denied');
    $('#tilt-out').textContent = res === 'granted' ? 'permission granted: tilt the device' : 'permission denied';
  } else {
    $('#tilt-out').textContent = 'no permission needed in this browser; waiting for sensor data (desktop computers have none)';
  }
});

function updateTilt(dt: number) {
  T.rx = damp(T.rx, T.tx, 10, dt);
  T.ry = damp(T.ry, T.ty, 10, dt);
  tiltEl.style.transform = `rotateX(${T.rx}deg) rotateY(${T.ry}deg)`;
  tiltEl.style.setProperty('--sx', `${50 + T.ry * 2}%`);
  tiltEl.style.setProperty('--sy', `${50 - T.rx * 2}%`);
}

// ─── 5 · Gamepad ────────────────────────────────────────────────────────────────────────────
const gpPad = $('#gp-pad');
const ship = $('#ship');
const S = { x: 0, y: 0, vx: 0, vy: 0, a: 0, wasA: false };
addEventListener('gamepadconnected', (e) => ($('#gp-out').textContent = `connected: ${(e as GamepadEvent).gamepad.id}`));
addEventListener('gamepaddisconnected', () => ($('#gp-out').textContent = 'controller disconnected'));

/** Radial dead zone: ignore small stick drift, then rescale so the edge is still 1. */
function deadzone(x: number, y: number, dz = 0.15) {
  const m = Math.hypot(x, y);
  if (m < dz) return { x: 0, y: 0 };
  const k = (Math.min(m, 1) - dz) / (1 - dz) / m;
  return { x: x * k, y: y * k };
}

function updateGamepad(dt: number) {
  const gp = navigator.getGamepads?.().find((g) => g) ?? null;
  if (!gp) return;
  const stick = deadzone(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
  S.vx = damp(S.vx, stick.x * 320, 6, dt);
  S.vy = damp(S.vy, stick.y * 320, 6, dt);
  const hw = gpPad.clientWidth / 2;
  const hh = gpPad.clientHeight / 2;
  S.x = ((S.x + S.vx * dt + hw * 3) % (hw * 2)) - hw; // wrap around the edges
  S.y = ((S.y + S.vy * dt + hh * 3) % (hh * 2)) - hh;
  if (Math.hypot(S.vx, S.vy) > 20) S.a = Math.atan2(S.vy, S.vx) + Math.PI / 2;
  ship.style.transform = `translate(${S.x}px, ${S.y}px) rotate(${S.a}rad)`;

  const a = gp.buttons[0]?.pressed ?? false;
  if (a && !S.wasA) {
    ship.classList.add('pulse');
    setTimeout(() => ship.classList.remove('pulse'), 200);
    gp.vibrationActuator?.playEffect('dual-rumble', { duration: 120, strongMagnitude: 0.6, weakMagnitude: 0.3 }).catch(() => {});
  }
  S.wasA = a;
  const pressed = gp.buttons.map((b, i) => (b.pressed ? i : -1)).filter((i) => i >= 0);
  $('#gp-out').textContent = `${gp.id.slice(0, 40)}\naxes ${gp.axes.slice(0, 4).map((v) => v.toFixed(2)).join(' ')} · buttons [${pressed.join(', ')}]`;
}

loop((dt) => {
  updateFollow(dt);
  updateDrag(dt);
  updateGesture();
  updateTilt(dt);
  updateGamepad(dt);
});
