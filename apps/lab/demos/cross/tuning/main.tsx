/**
 * X.10 Three tuning panels bound to one object. A tiny change bus keeps them in sync:
 * whichever panel changes a value notifies the others, which re-read the object.
 */
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Pane } from 'tweakpane';
import GUI from 'lil-gui';
import { Leva, useControls } from 'leva';
import { $, fitCanvas, visibleLoop } from '@lab/util';

const MODES = ['flower', 'spiral', 'rings'] as const;
type Params = {
  count: number; radius: number; speed: number; petals: number; wobble: number;
  size: number; color: string; trail: boolean; mode: (typeof MODES)[number];
};
const DEFAULTS: Params = { count: 180, radius: 0.36, speed: 0.6, petals: 5, wobble: 0.25, size: 3, color: '#8ab4ff', trail: true, mode: 'flower' };
const params: Params = { ...DEFAULTS };

// ─── Change bus ─────────────────────────────────────────────────────────────────────────────
type Source = 'tweakpane' | 'lil-gui' | 'leva' | 'code';
const listeners = new Set<(from: Source) => void>();
let syncing = false;
/** A panel changed `params`: tell the others. The guard stops panels echoing updates back. */
function changed(from: Source) {
  if (syncing) return;
  syncing = true;
  try { listeners.forEach((l) => l(from)); } finally { syncing = false; }
}
listeners.add(() => ($('#json').textContent = JSON.stringify(params, null, 2)));

// ─── Tweakpane ──────────────────────────────────────────────────────────────────────────────
const monitor = { fps: 0 };
const pane = new Pane({ container: $('#tp-host'), title: 'Pattern' });
const shape = pane.addFolder({ title: 'Shape' });
shape.addBinding(params, 'mode', { options: Object.fromEntries(MODES.map((m) => [m, m])) });
shape.addBinding(params, 'count', { min: 10, max: 600, step: 1 });
shape.addBinding(params, 'petals', { min: 1, max: 12, step: 1 });
shape.addBinding(params, 'radius', { min: 0.05, max: 0.5 });
shape.addBinding(params, 'wobble', { min: 0, max: 1 });
const look = pane.addFolder({ title: 'Look & motion' });
look.addBinding(params, 'speed', { min: -3, max: 3 });
look.addBinding(params, 'size', { min: 1, max: 10 });
look.addBinding(params, 'color');
look.addBinding(params, 'trail');
pane.addBinding(monitor, 'fps', { readonly: true, view: 'graph', min: 0, max: 150 });
pane.addButton({ title: 'Randomise' }).on('click', () => {
  Object.assign(params, {
    count: Math.round(40 + Math.random() * 400), petals: 1 + Math.floor(Math.random() * 11), radius: 0.15 + Math.random() * 0.3,
    wobble: Math.random(), speed: (Math.random() - 0.5) * 4, color: `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`,
    mode: MODES[Math.floor(Math.random() * MODES.length)],
  });
  pane.refresh();
  changed('code');
});
pane.on('change', () => changed('tweakpane'));
listeners.add((from) => { if (from !== 'tweakpane') pane.refresh(); });

// ─── lil-gui ────────────────────────────────────────────────────────────────────────────────
const gui = new GUI({ container: $('#lil-host'), title: 'Pattern', width: 280 });
gui.add(params, 'mode', [...MODES]);
gui.add(params, 'count', 10, 600, 1);
gui.add(params, 'petals', 1, 12, 1);
gui.add(params, 'radius', 0.05, 0.5);
gui.add(params, 'wobble', 0, 1);
gui.add(params, 'speed', -3, 3);
gui.add(params, 'size', 1, 10);
gui.addColor(params, 'color');
gui.add(params, 'trail');
gui.add({ reset: () => { Object.assign(params, DEFAULTS); pane.refresh(); changed('code'); } }, 'reset').name('reset to defaults');
gui.onChange(() => changed('lil-gui'));
listeners.add((from) => { if (from !== 'lil-gui') gui.controllersRecursive().forEach((c) => c.updateDisplay()); });

// ─── Leva ───────────────────────────────────────────────────────────────────────────────────
function LevaControls() {
  const [values, set] = useControls(() => ({
    mode: { value: params.mode, options: [...MODES] },
    count: { value: params.count, min: 10, max: 600, step: 1 },
    petals: { value: params.petals, min: 1, max: 12, step: 1 },
    radius: { value: params.radius, min: 0.05, max: 0.5 },
    wobble: { value: params.wobble, min: 0, max: 1 },
    speed: { value: params.speed, min: -3, max: 3 },
    size: { value: params.size, min: 1, max: 10 },
    color: params.color,
    trail: params.trail,
  }));
  // Leva → params (skip when nothing differs, e.g. right after another panel pushed its values here).
  useEffect(() => {
    const keys = Object.keys(values) as (keyof Params)[];
    if (keys.every((k) => values[k] === params[k])) return;
    Object.assign(params, values);
    changed('leva');
  }, [values]);
  // params → Leva
  useEffect(() => {
    const l = (from: Source) => { if (from !== 'leva') set({ ...params }); };
    listeners.add(l);
    return () => void listeners.delete(l);
  }, [set]);
  return null;
}
createRoot($('#leva-host')).render(
  <>
    {/* fill: render inside this card instead of floating over the page */}
    <Leva fill flat titleBar={{ title: 'Pattern', filter: false }} />
    <LevaControls />
  </>,
);

// ─── The scene ──────────────────────────────────────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#scene');
const ctx = canvas.getContext('2d')!;
let W = 0, H = 0, dpr = 1;
fitCanvas(canvas, 2, (w, h, d) => { W = w / d; H = h / d; dpr = d; });
let frames = 0, acc = 0;

visibleLoop(canvas, (dt, t) => {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = params.trail ? 'rgba(11, 13, 17, .18)' : '#0b0d11';
  ctx.fillRect(0, 0, W, H);
  const n = params.count;
  const R = Math.min(W, H) * params.radius;
  ctx.fillStyle = params.color;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const a = u * Math.PI * 2;
    let r = R * (1 + params.wobble * Math.sin(params.petals * a + t * params.speed * 2));
    if (params.mode === 'spiral') r *= 0.15 + u;
    if (params.mode === 'rings') r *= 0.4 + 0.3 * (i % 3);
    const spin = t * params.speed * (params.mode === 'rings' ? 1 + (i % 3) * 0.5 : 1);
    ctx.beginPath();
    ctx.arc(W / 2 + Math.cos(a + spin) * r * 1.4, H / 2 + Math.sin(a + spin) * r, params.size, 0, Math.PI * 2);
    ctx.fill();
  }
  frames++;
  acc += dt;
  if (acc >= 0.25) { monitor.fps = frames / acc; frames = 0; acc = 0; }
});

$('#copy').addEventListener('click', async () => {
  await navigator.clipboard?.writeText(JSON.stringify(params, null, 2)).catch(() => {});
  $('#copy').textContent = 'Copied';
  setTimeout(() => ($('#copy').textContent = 'Copy JSON'), 1200);
});
changed('code');
