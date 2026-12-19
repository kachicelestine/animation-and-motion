import { createNoise3D } from 'simplex-noise';
import { $, fitCanvas, visibleLoop } from '@lab/util';

/** Small seeded PRNG: the same seed always produces the same artwork. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = $<HTMLCanvasElement>('#c');
const ctx = canvas.getContext('2d')!;
const countIn = $<HTMLInputElement>('#count');
const scaleIn = $<HTMLInputElement>('#scale');
const speedIn = $<HTMLInputElement>('#speed');
const evolveIn = $<HTMLInputElement>('#evolve');
const fieldBox = $<HTMLInputElement>('#field');

let w = 0, h = 0;
fitCanvas(canvas, 1.5, (pw, ph, dpr) => {
  w = pw / dpr; h = ph / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, w, h);
});

let seed = 1;
let random = mulberry32(seed);
let noise3D = createNoise3D(random);
// Typed arrays: thousands of particles without thousands of objects (less GC).
let xs = new Float32Array(0), ys = new Float32Array(0), px = new Float32Array(0), py = new Float32Array(0), age = new Float32Array(0);

function reset() {
  const n = Number(countIn.value);
  xs = new Float32Array(n); ys = new Float32Array(n); px = new Float32Array(n); py = new Float32Array(n); age = new Float32Array(n);
  for (let i = 0; i < n; i++) respawn(i);
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, w, h);
  $('#seed-out').textContent = `seed ${seed}`;
}
function respawn(i: number) {
  xs[i] = px[i] = random() * w;
  ys[i] = py[i] = random() * h;
  age[i] = random() * 4;
}

countIn.addEventListener('input', () => { $('#count-out').textContent = countIn.value; reset(); });
$('#seed').addEventListener('click', () => {
  seed = Math.floor(Math.random() * 1e6);
  random = mulberry32(seed);
  noise3D = createNoise3D(random);
  reset();
});
reset();

let z = 0;
visibleLoop(canvas, (dt) => {
  const scale = Number(scaleIn.value);
  const speed = Number(speedIn.value);
  z += dt * Number(evolveIn.value);

  // Fade the previous frame a little: this is what leaves the trails
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(7, 8, 12, 0.06)';
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(138, 180, 255, 0.35)';
  ctx.beginPath(); // one path for all particles: far fewer draw calls than one per particle
  for (let i = 0; i < xs.length; i++) {
    const angle = noise3D(xs[i] * scale, ys[i] * scale, z) * Math.PI * 2;
    px[i] = xs[i]; py[i] = ys[i];
    xs[i] += Math.cos(angle) * speed * dt;
    ys[i] += Math.sin(angle) * speed * dt;
    age[i] -= dt;
    if (age[i] < 0 || xs[i] < 0 || xs[i] > w || ys[i] < 0 || ys[i] > h) { respawn(i); continue; }
    ctx.moveTo(px[i], py[i]);
    ctx.lineTo(xs[i], ys[i]);
  }
  ctx.stroke();

  if (fieldBox.checked) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255, 122, 182, 0.6)';
    ctx.beginPath();
    for (let y = 20; y < h; y += 30) {
      for (let x = 20; x < w; x += 30) {
        const a = noise3D(x * scale, y * scale, z) * Math.PI * 2;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      }
    }
    ctx.stroke();
  }
});
