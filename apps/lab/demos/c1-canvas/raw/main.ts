import { $, fitCanvas, visibleLoop, reducedMotion } from '@lab/util';

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number; size: number };

const canvas = $<HTMLCanvasElement>('#c');
const ctx = canvas.getContext('2d')!;
const rate = $<HTMLInputElement>('#rate');
const gravity = $<HTMLInputElement>('#gravity');
const trails = $<HTMLInputElement>('#trails');
const additive = $<HTMLInputElement>('#additive');
const dprBox = $<HTMLInputElement>('#dpr');
const stats = $('#stats');

let dpr = 1;
let w = 0, h = 0; // CSS pixels
const resize = fitCanvas(canvas, 2, (pw, ph, d) => {
  dpr = dprBox.checked ? d : 1;
  if (!dprBox.checked) { canvas.width = Math.round(pw / d); canvas.height = Math.round(ph / d); }
  w = canvas.width / dpr; h = canvas.height / dpr;
  // Draw in CSS pixels; the transform maps them to device pixels.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
});
dprBox.addEventListener('change', resize);
rate.addEventListener('input', () => { $('#rate-out').textContent = rate.value; });

let particles: Particle[] = [];
const emitter = { x: 0, y: 0, active: false };

canvas.addEventListener('pointerdown', (e) => { emitter.active = true; moveEmitter(e); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', moveEmitter);
canvas.addEventListener('pointerup', () => (emitter.active = false));
function moveEmitter(e: PointerEvent) {
  const r = canvas.getBoundingClientRect();
  emitter.x = e.clientX - r.left;
  emitter.y = e.clientY - r.top;
}

let spawnCarry = 0;
function spawn(dt: number, t: number) {
  // Spawn per second, not per frame, so 60 Hz and 144 Hz screens look the same.
  spawnCarry += Number(rate.value) * 60 * dt;
  const n = Math.floor(spawnCarry);
  spawnCarry -= n;
  // When nobody is dragging, an automatic fountain wanders along the bottom.
  const x = emitter.active ? emitter.x : w / 2 + Math.sin(t * 0.7) * w * 0.3;
  const y = emitter.active ? emitter.y : h - 20;
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    const speed = 250 + Math.random() * 350;
    const life = 1.5 + Math.random() * 1.5;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, max: life, hue: (t * 40 + Math.random() * 60) % 360, size: 1.5 + Math.random() * 3 });
  }
}

let frames = 0, fpsTime = 0, fps = 0;
visibleLoop(canvas, (dt, t) => {
  if (reducedMotion()) dt *= 0.25; // slow motion instead of no motion
  spawn(dt, t);
  const g = Number(gravity.value);
  for (const p of particles) {
    p.vy += g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.y > h - 4 && p.vy > 0) { p.y = h - 4; p.vy *= -0.45; p.vx *= 0.8; } // bounce on the floor
  }
  particles = particles.filter((p) => p.life > 0 && p.x > -50 && p.x < w + 50);

  // Clear, or fade the previous frame for trails
  ctx.globalCompositeOperation = 'source-over';
  if (trails.checked) { ctx.fillStyle = 'rgba(7, 8, 12, 0.18)'; ctx.fillRect(0, 0, w, h); }
  else ctx.clearRect(0, 0, w, h);

  ctx.globalCompositeOperation = additive.checked ? 'lighter' : 'source-over';
  for (const p of particles) {
    const a = p.life / p.max;
    ctx.fillStyle = `hsl(${p.hue} 90% 60% / ${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a), 0, Math.PI * 2);
    ctx.fill();
  }

  frames++; fpsTime += dt;
  if (fpsTime > 0.5) { fps = frames / fpsTime; frames = 0; fpsTime = 0; }
  stats.textContent = `${particles.length} particles · ${fps.toFixed(0)} fps · canvas ${canvas.width}×${canvas.height} px (dpr ${dpr.toFixed(2)})`;
});
