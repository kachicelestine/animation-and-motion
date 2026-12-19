import { $, clamp, visibleLoop } from '@lab/util';

/* ---------------- Sprite sheet ---------------- */
const COLS = 8, ROWS = 4, TILE = 128, FRAMES = COLS * ROWS;
const sprite = $<HTMLCanvasElement>('#sprite');
const sctx = sprite.getContext('2d')!;
const sheet = new Image();
sheet.src = '/media/sprite.png';
const fpsIn = $<HTMLInputElement>('#fps');
const marker = $('#marker');
fpsIn.addEventListener('input', () => { $('#fps-out').textContent = fpsIn.value; });

let frame = 0;
let acc = 0;
sheet.decode().then(() => {
  visibleLoop(sprite, (dt) => {
    // Advance on the sprite's own clock: accumulate time, step one tile per 1/fps seconds.
    acc += dt;
    const step = 1 / Number(fpsIn.value);
    if (acc < step) return;
    frame = (frame + Math.floor(acc / step)) % FRAMES;
    acc %= step;
    const sx = (frame % COLS) * TILE, sy = Math.floor(frame / COLS) * TILE;
    sctx.clearRect(0, 0, sprite.width, sprite.height);
    sctx.drawImage(sheet, sx, sy, TILE, TILE, 0, 0, sprite.width, sprite.height);
    marker.style.left = `${(sx / (COLS * TILE)) * 100}%`;
    marker.style.top = `${(sy / (ROWS * TILE)) * 100}%`;
  });
}).catch(() => { $('#load-info').textContent = 'sprite.png is missing. Run `pnpm media` first.'; });

/* ---------------- Scroll-scrubbed image sequence ---------------- */
const COUNT = 120;
const seq = $<HTMLCanvasElement>('#seq');
const ctx = seq.getContext('2d')!;
seq.width = 960; seq.height = 540;
const images: (HTMLImageElement | null)[] = new Array(COUNT).fill(null);
let loaded = 0;

// Load in parallel, but decode() each so drawing it later never blocks the main thread.
for (let i = 0; i < COUNT; i++) {
  const img = new Image();
  img.src = `/media/frames/f_${String(i).padStart(3, '0')}.webp`;
  img.decode().then(() => {
    images[i] = img;
    loaded++;
    $('#load-bar').style.width = `${(loaded / COUNT) * 100}%`;
    $('#load-info').textContent = loaded === COUNT ? 'All 120 frames decoded. Scroll down.' : `Loading ${loaded}/${COUNT} frames…`;
    if (i === 0) draw(0);
  }).catch(() => { $('#load-info').textContent = 'Frames are missing. Run `pnpm media` first.'; });
}

const section = $('#scrub');
let shown = -1;
function draw(index: number) {
  // If the exact frame isn't loaded yet, show the nearest one that is.
  for (let d = 0; d < COUNT; d++) {
    const img = images[index - d] ?? images[index + d];
    if (img) { ctx.drawImage(img, 0, 0, seq.width, seq.height); break; }
  }
  shown = index;
}

let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  // Draw at most once per frame, however many scroll events arrive.
  requestAnimationFrame(() => {
    ticking = false;
    const r = section.getBoundingClientRect();
    const progress = clamp(-r.top / (r.height - innerHeight));
    const index = Math.min(COUNT - 1, Math.floor(progress * COUNT));
    if (index !== shown) draw(index);
    $('#seq-info').textContent = `frame ${index + 1} / ${COUNT} · scroll progress ${(progress * 100).toFixed(0)}%`;
  });
}, { passive: true });
