/** X.6 Easing curves, springs, interruption and colour interpolation. */
import { $, fitCanvas, reducedMotion, visibleLoop } from '@lab/util';

const RM = reducedMotion();
const laneDistance = (runner: HTMLElement) => runner.parentElement!.clientWidth - 36;

// ─── 1 · Cubic Bézier editor ────────────────────────────────────────────────────────────────
const svg = $<SVGSVGElement>('#bez');
const bez = [0.25, 0.1, 0.25, 1];
const PRESETS: [string, number[]][] = [
  ['ease', [0.25, 0.1, 0.25, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
  ['out-cubic', [0.33, 1, 0.68, 1]],
  ['in-out-expo', [0.87, 0, 0.13, 1]],
  ['out-back', [0.34, 1.56, 0.64, 1]],
  ['in-out-back', [0.68, -0.6, 0.32, 1.6]],
  ['Material standard', [0.2, 0, 0, 1]],
];
const cssBez = () => `cubic-bezier(${bez.map((v) => +v.toFixed(2)).join(', ')})`;
let bezAnims: Animation[] = [];

function drawBez() {
  const [x1, y1, x2, y2] = bez;
  // SVG y grows downwards; progress grows upwards, so plot y as −progress.
  svg.innerHTML = `
    <rect x="0" y="-1" width="1" height="1" fill="none" class="grid" />
    <line x1="0" y1="-0.5" x2="1" y2="-0.5" class="grid" /><line x1="0.5" y1="-1" x2="0.5" y2="0" class="grid" />
    <line x1="0" y1="0" x2="${x1}" y2="${-y1}" class="handle-line" /><line x1="1" y1="-1" x2="${x2}" y2="${-y2}" class="handle-line" />
    <path class="curve-path" d="M0 0 C ${x1} ${-y1} ${x2} ${-y2} 1 -1" />
    <circle class="h" data-i="0" cx="${x1}" cy="${-y1}" r="0.035" />
    <circle class="h" data-i="1" cx="${x2}" cy="${-y2}" r="0.035" />`;
  $('#bez-out').textContent = `transition-timing-function: ${cssBez()};`;
}
function runBez() {
  bezAnims.forEach((a) => a.cancel());
  const opts = { duration: 1200, iterations: RM ? 2 : Infinity, direction: 'alternate' as const };
  bezAnims = [
    $('#run-bez').animate([{ transform: 'translateX(0)' }, { transform: `translateX(${laneDistance($('#run-bez'))}px)` }], { ...opts, easing: cssBez() }),
    $('#run-lin').animate([{ transform: 'translateX(0)' }, { transform: `translateX(${laneDistance($('#run-lin'))}px)` }], { ...opts, easing: 'linear' }),
  ];
}
let dragging = -1;
svg.addEventListener('pointerdown', (e) => {
  const t = e.target as SVGElement;
  if (!t.classList.contains('h')) return;
  dragging = Number(t.dataset.i);
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', (e) => {
  if (dragging < 0) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  bez[dragging * 2] = Math.min(1, Math.max(0, p.x)); // x must stay in [0, 1] for a valid easing
  bez[dragging * 2 + 1] = Math.min(1.5, Math.max(-0.5, -p.y));
  drawBez();
});
svg.addEventListener('pointerup', () => { if (dragging >= 0) { dragging = -1; runBez(); } });
for (const [name, v] of PRESETS) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = name;
  b.addEventListener('click', () => { bez.splice(0, 4, ...v); drawBez(); runBez(); });
  $('#presets').append(b);
}
drawBez();
runBez();

// ─── 2 · Spring ─────────────────────────────────────────────────────────────────────────────
const sl = (id: string) => $<HTMLInputElement>(`#${id}`);
const plot = $<HTMLCanvasElement>('#plot');
const pctx = plot.getContext('2d')!;
let pdpr = 1;
let springRun = 0; // bumped on every redraw so an older preview loop stops
fitCanvas(plot, 2, (_w, _h, d) => { pdpr = d; drawSpring(); });

/** Integrate a spring from progress 0 to 1. Returns progress sampled at 120 Hz and the settle time. */
function simulate(k: number, c: number, m: number, v0: number) {
  const h = 1 / 1000;
  let d = -1; // displacement from the target
  let v = v0;
  const samples: number[] = [0];
  let t = 0;
  while (t < 6) {
    for (let i = 0; i < 1000 / 120; i++) {
      const a = (-k * d - c * v) / m;
      v += a * h; // semi-implicit Euler: update velocity first, then position (stable for springs)
      d += v * h;
    }
    t += 1 / 120;
    samples.push(d + 1);
    if (t > 0.05 && Math.abs(d) < 0.0005 && Math.abs(v) < 0.005) break;
  }
  return { samples, settle: t };
}

function drawSpring() {
  const k = +sl('k').value, c = +sl('c').value, m = +sl('m').value, v0 = +sl('v0').value;
  sl('k').nextElementSibling!.textContent = String(k);
  sl('c').nextElementSibling!.textContent = String(c);
  sl('m').nextElementSibling!.textContent = m.toFixed(1);
  sl('v0').nextElementSibling!.textContent = String(v0);
  const { samples, settle } = simulate(k, c, m, v0);
  const zeta = c / (2 * Math.sqrt(k * m));
  const over = Math.max(0, Math.max(...samples) - 1);
  $('#spring-out').textContent = `ζ = ${zeta.toFixed(2)} (${zeta < 0.999 ? 'under-damped: bounces' : zeta <= 1.001 ? 'critically damped' : 'over-damped'}) · overshoot ${(over * 100).toFixed(0)}% · settles in ${(settle * 1000).toFixed(0)} ms`;

  const W = plot.width / pdpr, H = plot.height / pdpr;
  const lo = Math.min(0, ...samples), hi = Math.max(1, ...samples);
  const y = (p: number) => H - 16 - ((p - lo) / (hi - lo)) * (H - 32);
  pctx.setTransform(pdpr, 0, 0, pdpr, 0, 0);
  pctx.clearRect(0, 0, W, H);
  pctx.strokeStyle = '#262b36';
  pctx.setLineDash([4, 4]);
  for (const p of [0, 1]) { pctx.beginPath(); pctx.moveTo(0, y(p)); pctx.lineTo(W, y(p)); pctx.stroke(); }
  pctx.setLineDash([]);
  pctx.strokeStyle = '#8ab4ff';
  pctx.lineWidth = 2;
  pctx.beginPath();
  samples.forEach((p, i) => { const x = (i / (samples.length - 1)) * W; if (i) pctx.lineTo(x, y(p)); else pctx.moveTo(x, y(p)); });
  pctx.stroke();

  // Sample into CSS linear(): at most ~50 points is plenty for a smooth curve.
  const n = Math.min(50, samples.length - 1);
  const pts = Array.from({ length: n + 1 }, (_, i) => +samples[Math.round((i / n) * (samples.length - 1))].toFixed(3));
  pts[n] = 1;
  const easing = `linear(${pts.join(', ')})`;
  const ms = Math.round(settle * 1000);
  $<HTMLTextAreaElement>('#css-out').value = `transition: transform ${ms}ms ${easing};`;

  // Preview with the generated easing, forwards then back, so the spring is never played in reverse.
  const runner = $('#run-spring');
  const run = ++springRun;
  const supportsLinear = CSS.supports('transition-timing-function', 'linear(0, 1)');
  const go = async (from: number, to: number) => {
    const dist = laneDistance(runner);
    const kf = supportsLinear
      ? [{ transform: `translateX(${from * dist}px)` }, { transform: `translateX(${to * dist}px)` }]
      : pts.map((p) => ({ transform: `translateX(${(from + (to - from) * p) * dist}px)` }));
    await runner.animate(kf, { duration: ms, easing: supportsLinear ? easing : 'linear', fill: 'forwards' }).finished;
  };
  (async () => {
    for (let i = 0; run === springRun && i < (RM ? 1 : Infinity); i++) {
      await go(0, 1);
      await new Promise((r) => setTimeout(r, 500));
      if (run !== springRun) return;
      await go(1, 0);
      await new Promise((r) => setTimeout(r, 500));
    }
  })().catch(() => {}); // a newer run cancelled this one
}
['k', 'c', 'm', 'v0'].forEach((id) => sl(id).addEventListener('input', () => { $('#run-spring').getAnimations().forEach((a) => a.cancel()); drawSpring(); }));

// ─── 3 · Interruption ───────────────────────────────────────────────────────────────────────
const runCss = $('#run-css');
const runJs = $('#run-js');
runCss.style.transition = 'transform 600ms cubic-bezier(.65, 0, .35, 1)';
let side = 0;
const spring = { x: 0, v: 0 };
$('#toggle').addEventListener('click', () => {
  side = 1 - side;
  runCss.style.transform = `translateX(${side * laneDistance(runCss)}px)`;
});
visibleLoop(runJs, (dt) => {
  const target = side * laneDistance(runJs);
  // Sub-step for stability on slow frames; the velocity carries over when the target changes.
  const n = Math.ceil(dt / (1 / 240));
  for (let i = 0; i < n; i++) {
    const a = -120 * (spring.x - target) - 20 * spring.v;
    spring.v += a * (dt / n);
    spring.x += spring.v * (dt / n);
  }
  runJs.style.transform = `translateX(${spring.x}px)`;
});

// ─── 4 · Colour interpolation ───────────────────────────────────────────────────────────────
const A = '#2b6bff';
const B = '#ffd000';

/** sRGB hex → oklch() string (Björn Ottosson's Oklab). */
function hexToOklch(hex: string) {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  const h = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${h.toFixed(2)})`;
}

const spaces = ['srgb', 'srgb-linear', 'oklab', 'oklch', 'oklch longer hue'];
for (const space of spaces) {
  const bg = `linear-gradient(to right in ${space}, ${A}, ${B})`;
  const row = document.createElement('div');
  row.className = 'grad-row';
  const ok = CSS.supports('background-image', bg);
  row.innerHTML = `<code>in ${space}</code><div class="grad" style="background-image: ${ok ? bg : `linear-gradient(to right, ${A}, ${B})`}"></div>`;
  if (!ok) row.querySelector('code')!.textContent += ' (not supported here)';
  $('#grads').append(row);
}
const swOpts = { duration: 2400, iterations: RM ? 1 : Infinity, direction: 'alternate' as const, easing: 'ease-in-out' };
const swatches = [
  $('#sw-hex').animate([{ backgroundColor: A }, { backgroundColor: B }], swOpts),
  $('#sw-oklch').animate([{ backgroundColor: hexToOklch(A) }, { backgroundColor: hexToOklch(B) }], swOpts),
];
const freeze = document.createElement('label');
freeze.className = 'inline';
freeze.innerHTML = '<input type="checkbox" /> freeze both at the halfway point';
$('#sw-oklch').parentElement!.after(freeze);
freeze.querySelector('input')!.addEventListener('change', (e) => {
  const on = (e.target as HTMLInputElement).checked;
  for (const a of swatches) {
    if (on) { a.pause(); a.currentTime = 1200; } else a.play();
  }
});
