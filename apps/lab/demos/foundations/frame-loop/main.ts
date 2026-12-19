import { $, blockMainThread } from '@lab/util';

/* 1. Measure refresh rate: median delta of 120 rAF callbacks. */
const deltas: number[] = [];
let prev = 0;
function measure(t: number) {
  if (prev) deltas.push(t - prev);
  prev = t;
  if (deltas.length < 120) return requestAnimationFrame(measure);
  const sorted = [...deltas].sort((a, b) => a - b);
  const median = sorted[sorted.length >> 1];
  const hz = Math.round(1000 / median);
  budget = 1000 / hz;
  $('#hz').textContent = `Refresh rate ≈ ${hz} Hz\nFrame budget ≈ ${budget.toFixed(1)} ms per frame`;
}
let budget = 16.7;
requestAnimationFrame(measure);

/* GPU name: WebGL exposes it (sometimes masked); WebGPU exposes adapter info. */
(async () => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  const glName = gl ? (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : 'no WebGL2';
  let gpu = 'WebGPU: not available';
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  if (adapter) gpu = `WebGPU: ${adapter.info.vendor || '?'} ${adapter.info.architecture || ''}`.trim();
  $('#gpu').textContent = `WebGL renderer: ${glName}\n${gpu}`;
})();

/* 2. Frame-time graph */
const canvas = $<HTMLCanvasElement>('#graph');
const ctx = canvas.getContext('2d')!;
const history: number[] = [];
let extraWork = false;
$('#block').addEventListener('click', () => blockMainThread(120));
$('#work').addEventListener('click', (e) => {
  extraWork = !extraWork;
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(extraWork));
});

function drawGraph() {
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  const scale = h / 80; // 80 ms fits the canvas
  const barW = w / 120;
  history.forEach((dt, i) => {
    ctx.fillStyle = dt > budget * 1.5 ? '#ff6b81' : dt > budget * 1.1 ? '#ffd27a' : '#7dffb0';
    ctx.fillRect(i * barW, h - dt * scale, barW - 1, dt * scale);
  });
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#8ab4ff';
  ctx.beginPath();
  ctx.moveTo(0, h - budget * scale);
  ctx.lineTo(w, h - budget * scale);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8ab4ff';
  ctx.fillText(`${budget.toFixed(1)} ms budget`, 6, h - budget * scale - 6);
}

/* 3 + 4. Balls */
const W = () => $('.track').clientWidth - 26;
let xInterval = 0;
setInterval(() => {
  xInterval = (xInterval + 240 * 0.016) % W();
  $('#interval').style.transform = `translateX(${xInterval}px)`;
}, 16);

let xRaf = 0, xFrame = 0, xTime = 0, last = performance.now();
function frame(now: number) {
  const dt = now - last;
  last = now;
  if (extraWork) blockMainThread(20);
  history.push(dt);
  if (history.length > 120) history.shift();
  drawGraph();

  const s = Math.min(dt, 100) / 1000;
  xRaf = (xRaf + 240 * s) % W();
  xFrame = (xFrame + 4) % W();
  xTime = (xTime + 240 * s) % W();
  $('#raf').style.transform = `translateX(${xRaf}px)`;
  $('#frame').style.transform = `translateX(${xFrame}px)`;
  $('#time').style.transform = `translateX(${xTime}px)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
