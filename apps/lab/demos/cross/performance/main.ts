/** X.8 Performance lab. Every number on this page comes from a browser API, not an estimate. */
import { $, blockMainThread, loop, visibleLoop } from '@lab/util';
import Stats from 'stats.js';

const supported = (type: string) => PerformanceObserver.supportedEntryTypes?.includes(type) ?? false;

// ─── 1 · Property cost ──────────────────────────────────────────────────────────────────────
const boxes = $('#boxes');
const prop = $<HTMLSelectElement>('#prop');
const count = $<HTMLInputElement>('#count');
const busy = $<HTMLInputElement>('#busy');

function buildBoxes() {
  $('#count-o').textContent = count.value;
  const n = Number(count.value);
  const w = boxes.clientWidth - 90;
  const h = boxes.clientHeight - 60;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i');
    b.style.setProperty('--x', `${Math.random() * w}px`);
    b.style.setProperty('--y', `${Math.random() * h}px`);
    b.style.animationDelay = `${-Math.random() * 1.6}s`; // desynchronise
    b.style.background = `hsl(${200 + Math.random() * 140} 85% 70%)`;
    frag.append(b);
  }
  boxes.replaceChildren(frag);
  boxes.className = `boxes ${prop.value}`;
}
prop.addEventListener('change', () => (boxes.className = `boxes ${prop.value}`));
count.addEventListener('change', buildBoxes);
count.addEventListener('input', () => ($('#count-o').textContent = count.value));
buildBoxes();
visibleLoop(boxes, () => { if (busy.checked) blockMainThread(8); });

$('#measure').addEventListener('click', async () => {
  const btn = $<HTMLButtonElement>('#measure');
  btn.disabled = true;
  $('#prop-out').textContent = 'measuring …';
  const deltas: number[] = [];
  let loafs = 0;
  let loafMs = 0;
  const po = supported('long-animation-frame')
    ? new PerformanceObserver((list) => { for (const e of list.getEntries()) { loafs++; loafMs += e.duration; } })
    : null;
  po?.observe({ type: 'long-animation-frame', buffered: false });
  let last = performance.now();
  const stop = loop(() => { const now = performance.now(); deltas.push(now - last); last = now; });
  await new Promise((r) => setTimeout(r, 3000));
  stop();
  po?.disconnect();
  deltas.shift();
  const sorted = [...deltas].sort((a, b) => a - b);
  const avg = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  $('#prop-out').textContent =
    `${prop.selectedOptions[0].text} × ${count.value}${busy.checked ? ' + 8 ms JS' : ''}\n` +
    `rAF rate ${(1000 / avg).toFixed(0)} fps · average frame ${avg.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms · ` +
    (po ? `long animation frames (>50 ms): ${loafs}, ${loafMs.toFixed(0)} ms in total` : 'long-animation-frame entries: not supported in this browser');
  btn.disabled = false;
});

// ─── 2 · CLS ────────────────────────────────────────────────────────────────────────────────
const clsBox = $('#cls-box');
const banner = $('#banner');
let cls = 0;
type ShiftEntry = PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node?: Node | null }[] };
if (supported('layout-shift')) {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries() as ShiftEntry[]) {
      if (e.hadRecentInput || !e.sources?.some((s) => s.node && clsBox.contains(s.node))) continue;
      cls += e.value;
      $('#cls-out').textContent = `layout shift in this box: ${cls.toFixed(4)} (a page CLS above 0.1 is “needs improvement”)`;
    }
  }).observe({ type: 'layout-shift', buffered: false });
} else $('#cls-out').textContent = 'The Layout Instability API (layout-shift) is not supported in this browser.';

function resetBanner() {
  banner.getAnimations().forEach((a) => a.cancel());
  banner.classList.remove('overlay');
  cls = 0;
  if (supported('layout-shift')) $('#cls-out').textContent = 'layout shift in this box: 0.0000';
}
$('#cls-reset').addEventListener('click', resetBanner);
$('#cls-height').addEventListener('click', () => {
  resetBanner();
  setTimeout(() => banner.animate([{ height: '0px' }, { height: '64px' }], { duration: 600, easing: 'ease-out', fill: 'forwards' }), 1000);
});
$('#cls-transform').addEventListener('click', () => {
  resetBanner();
  banner.classList.add('overlay'); // out of the flow (its height was 0, so nothing moves)
  setTimeout(() => banner.animate([{ transform: 'translateY(-120%)' }, { transform: 'translateY(0)' }], { duration: 600, easing: 'ease-out', fill: 'forwards' }), 1000);
});

// ─── 3 · INP ────────────────────────────────────────────────────────────────────────────────
const worst: Record<string, number> = {};
type EventEntry = PerformanceEntry & { interactionId?: number; target?: Node | null; processingStart: number; processingEnd: number };
if (supported('event')) {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries() as EventEntry[]) {
      const id = (e.target as HTMLElement | null)?.id;
      if (!e.interactionId || !id?.startsWith('inp-')) continue;
      worst[id] = Math.max(worst[id] ?? 0, e.duration);
    }
    $('#inp-out').textContent = ['inp-block', 'inp-yield']
      .map((id) => `${$(`#${id}`).textContent}: ${worst[id] ? `${worst[id].toFixed(0)} ms` : '–'}`)
      .join('\n') + '\n(good INP: under 200 ms; the API rounds durations to 8 ms)';
  }).observe({ type: 'event', durationThreshold: 16, buffered: false } as PerformanceObserverInit);
} else $('#inp-out').textContent = 'The Event Timing API is not supported in this browser.';

const nextFrame = () =>
  'scheduler' in globalThis && typeof (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler?.yield === 'function'
    ? new Promise<void>((r) => requestAnimationFrame(() => (globalThis as unknown as { scheduler: { yield: () => Promise<void> } }).scheduler.yield().then(r)))
    : new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const release = (b: HTMLElement) => setTimeout(() => b.classList.remove('pressed'), 250);

$('#inp-block').addEventListener('click', (e) => {
  const b = e.currentTarget as HTMLElement;
  b.classList.add('pressed');
  blockMainThread(200); // the pressed state cannot paint until this returns
  release(b);
});
$('#inp-yield').addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLElement;
  b.classList.add('pressed');
  await nextFrame(); // let the browser paint the feedback first
  blockMainThread(200);
  release(b);
});

// ─── 4 · WebGL fill rate, stats.js, Spector.js ──────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#gl');
const gl = canvas.getContext('webgl2');
const dprSel = $<HTMLSelectElement>('#dpr');
const oct = $<HTMLInputElement>('#oct');

if (!gl) $('#gl-out').textContent = 'WebGL 2 is not available in this browser.';
else {
  const vs = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  const fs = `#version 300 es
precision highp float;
uniform vec2 res; uniform float t; uniform int octaves; out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 10; i++) { if (i >= octaves) break; v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = gl_FragCoord.xy / res.y;
  float n = fbm(uv * 3.0 + vec2(t * 0.15, 0.0) + fbm(uv * 2.0 - t * 0.1));
  o = vec4(0.5 + 0.5 * cos(6.2831 * (n + vec3(0.0, 0.25, 0.55)) + t * 0.2), 1.0);
}`;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader error');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one big triangle
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'res');
  const uT = gl.getUniformLocation(prog, 't');
  const uOct = gl.getUniformLocation(prog, 'octaves');

  const stats = new Stats();
  stats.showPanel(0);
  $('#stats-host').append(stats.dom);

  let frames = 0;
  let acc = 0;
  visibleLoop(canvas, (dt, t) => {
    stats.begin();
    const ratio = dprSel.value === 'native' ? devicePixelRatio : Number(dprSel.value);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uT, t);
    gl.uniform1i(uOct, Number(oct.value));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    stats.end();
    frames++;
    acc += dt;
    if (acc >= 0.5) {
      $('#gl-out').textContent = `${w} × ${h} = ${((w * h) / 1e6).toFixed(2)} M pixels per frame · ${(frames / acc).toFixed(0)} fps · ${oct.value} octaves · devicePixelRatio here: ${devicePixelRatio}`;
      frames = 0;
      acc = 0;
    }
  });

  $('#spector').addEventListener('click', async () => {
    // Loaded on demand: Spector is a large debugging bundle.
    const mod = await import('spectorjs');
    const SpectorClass = mod.Spector ?? mod.default?.Spector;
    const spector = new SpectorClass();
    spector.displayUI();
    spector.captureCanvas(canvas);
  });
}

// ─── 5 · content-visibility ─────────────────────────────────────────────────────────────────
const list = $('#cv-list');
const frag = document.createDocumentFragment();
for (let i = 0; i < 3000; i++) {
  const item = document.createElement('div');
  item.className = 'item';
  item.innerHTML = `<div class="av" style="background: linear-gradient(135deg, hsl(${(i * 37) % 360} 80% 65%), hsl(${(i * 37 + 90) % 360} 80% 55%))"></div><div class="tx"><b>Item ${i + 1}</b> · ${'animated feed entry with some text that wraps '.repeat(1 + (i % 3))}</div><div class="pulse"></div>`;
  frag.append(item);
}
list.append(frag);
$<HTMLInputElement>('#cv').addEventListener('change', (e) => list.classList.toggle('cv', (e.target as HTMLInputElement).checked));
$('#cv-run').addEventListener('click', () => {
  const t0 = performance.now();
  list.classList.toggle('alt'); // changes font size: every item needs style and layout again
  void list.offsetHeight; // force style + layout now so we can time it
  const ms = performance.now() - t0;
  $('#cv-out').textContent = `style + layout: ${ms.toFixed(1)} ms with content-visibility ${list.classList.contains('cv') ? 'on' : 'off'}`;
});
