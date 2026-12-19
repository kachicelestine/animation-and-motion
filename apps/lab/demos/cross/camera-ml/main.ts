/**
 * X.3 Hand tracking with MediaPipe Tasks Vision. The WASM runtime is served from node_modules
 * (via ?url) and the model from public/models (downloaded by `pnpm media`), so nothing is
 * fetched from the internet unless the model file is missing.
 */
import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import { $, clamp, damp, fitCanvas, loop, reducedMotion } from '@lab/util';

const LOCAL_MODEL = '/models/hand_landmarker.task';
const REMOTE_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

/** One Euro filter: an adaptive low-pass filter for noisy, real-time input. */
class OneEuro {
  private x: number | null = null;
  private dx = 0;
  constructor(private minCutoff = 1.2, private beta = 0.02, private dCutoff = 1) {}
  private static alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }
  filter(value: number, dt: number) {
    if (this.x === null || dt <= 0) return (this.x = value);
    const rawDx = (value - this.x) / dt;
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx); // faster → higher cutoff → less lag
    this.x += OneEuro.alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
  reset() { this.x = null; this.dx = 0; }
}

const video = $<HTMLVideoElement>('#v');
const canvas = $<HTMLCanvasElement>('#c');
const ctx = canvas.getContext('2d')!;
const out = $('#out');
const hint = $('#hint');
const startBtn = $<HTMLButtonElement>('#start');
const stopBtn = $<HTMLButtonElement>('#stop');
const useFilter = $<HTMLInputElement>('#filter');
$<HTMLInputElement>('#video').addEventListener('change', (e) => (video.style.visibility = (e.target as HTMLInputElement).checked ? 'visible' : 'hidden'));

let W = 0;
let H = 0;
let dpr = 1;
fitCanvas(canvas, 2, (w, h, d) => { W = w / d; H = h / d; dpr = d; });

let landmarker: HandLandmarker | null = null;
let stream: MediaStream | null = null;
let hands: NormalizedLandmark[][] = [];
let inferMs = 0;
let detections = 0;
let lastVideoTime = -1;

// Hand state in canvas pixels (mirrored to match the mirrored video).
const fx = new OneEuro();
const fy = new OneEuro();
const tip = { rawX: 0, rawY: 0, x: 0, y: 0, seen: false, pinch: false, lastT: 0 };
const ball = { x: 200, y: 150, vx: 0, vy: 0, held: false, r: 26 };
const particles = Array.from({ length: 160 }, () => ({ x: Math.random() * (W || 600), y: Math.random() * (H || 400), vx: 0, vy: 0 }));
const calm = reducedMotion() ? 0.5 : 1;
const delegateSel = $<HTMLSelectElement>('#delegate');
const nextPaint = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

async function createLandmarker() {
  const model = (await fetch(LOCAL_MODEL, { method: 'HEAD' }).then((r) => r.ok && r.headers.get('content-type') !== 'text/html').catch(() => false))
    ? LOCAL_MODEL
    : REMOTE_MODEL;
  // FilesetResolver.forVisionTasks(base) would build these two URLs from a folder; we already have them.
  const fileset = { wasmLoaderPath, wasmBinaryPath } satisfies Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;
  const make = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: model, delegate }, runningMode: 'VIDEO', numHands: 2 });
  // The page's select (or ?delegate=CPU|GPU) forces one; 'auto' tries the GPU first.
  const forced = (new URLSearchParams(location.search).get('delegate') ?? delegateSel.value).toUpperCase();
  if (forced === 'CPU' || forced === 'GPU') return { lm: await make(forced), delegate: forced, model };
  try {
    return { lm: await make('GPU'), delegate: 'GPU', model };
  } catch {
    return { lm: await make('CPU'), delegate: 'CPU', model };
  }
}

startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  try {
    hint.textContent = 'Asking for the camera …';
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    video.srcObject = stream;
    await video.play();
    hint.textContent = 'Loading the hand model …';
    const { lm, delegate, model } = landmarker ? { lm: landmarker, delegate: '', model: '' } : await createLandmarker();
    if (!landmarker) {
      // The first inference prepares the model (on the GPU it compiles shaders) and blocks the main
      // thread, for several seconds on slow integrated GPUs. Say so, let it paint, then warm up.
      hint.textContent = `Warming up the model on the ${delegate} (the first run can freeze the page for a few seconds) …`;
      await nextPaint();
      const t0 = performance.now();
      lm.detectForVideo(video, performance.now());
      out.textContent = `warm-up ${((performance.now() - t0) / 1000).toFixed(1)} s · `;
    }
    landmarker = lm;
    delegateSel.disabled = true; // the delegate is fixed once the model exists; reload to change it
    hint.hidden = true;
    stopBtn.disabled = false;
    if (delegate) out.textContent += `model ${model === LOCAL_MODEL ? 'local' : 'remote'} · delegate ${delegate}`;
    video.requestVideoFrameCallback(onVideoFrame);
  } catch (err) {
    hint.hidden = false;
    hint.textContent = `Could not start: ${err instanceof Error ? err.message : String(err)}`;
    startBtn.disabled = false;
  }
});
stopBtn.addEventListener('click', () => {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  hands = [];
  tip.seen = false;
  stopBtn.disabled = true;
  startBtn.disabled = false;
  hint.hidden = false;
  hint.textContent = 'Camera stopped.';
});

function onVideoFrame(now: number, meta: VideoFrameCallbackMetadata) {
  if (!stream || !landmarker) return;
  if (meta.mediaTime !== lastVideoTime) {
    lastVideoTime = meta.mediaTime;
    const t0 = performance.now();
    const res = landmarker.detectForVideo(video, now);
    inferMs = performance.now() - t0;
    detections++;
    hands = res.landmarks;
    updateHand(now);
  }
  video.requestVideoFrameCallback(onVideoFrame);
}

const dist = (a: NormalizedLandmark, b: NormalizedLandmark) => Math.hypot(a.x - b.x, a.y - b.y);

function updateHand(now: number) {
  const h = hands[0];
  if (!h) {
    tip.seen = false;
    tip.pinch = false;
    fx.reset();
    fy.reset();
    return;
  }
  const dt = tip.lastT ? (now - tip.lastT) / 1000 : 1 / 30;
  tip.lastT = now;
  // Mirror x so the canvas matches the mirrored video.
  tip.rawX = (1 - h[8].x) * W;
  tip.rawY = h[8].y * H;
  tip.x = useFilter.checked ? fx.filter(tip.rawX, dt) : (fx.reset(), tip.rawX);
  tip.y = useFilter.checked ? fy.filter(tip.rawY, dt) : (fy.reset(), tip.rawY);
  tip.seen = true;
  // Pinch: thumb tip (4) to index tip (8), relative to the palm size (wrist 0 → middle knuckle 9),
  // so it works at any distance from the camera. Hysteresis stops it flickering at the threshold.
  const ratio = dist(h[4], h[8]) / dist(h[0], h[9]);
  tip.pinch = tip.pinch ? ratio < 0.45 : ratio < 0.3;
}

let rate = 0;
let rateT = 0;
loop((dt) => {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // Skeleton of every hand.
  for (const h of hands) {
    ctx.strokeStyle = 'rgba(138, 180, 255, .55)';
    ctx.lineWidth = 2;
    for (const { start, end } of HandLandmarker.HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo((1 - h[start].x) * W, h[start].y * H);
      ctx.lineTo((1 - h[end].x) * W, h[end].y * H);
      ctx.stroke();
    }
    ctx.fillStyle = '#e7e9ee';
    for (const p of h) {
      ctx.beginPath();
      ctx.arc((1 - p.x) * W, p.y * H, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Particles: attracted to the fingertip, otherwise drifting.
  ctx.fillStyle = 'rgba(255, 122, 182, .8)';
  for (const p of particles) {
    if (tip.seen) {
      const dx = tip.x - p.x;
      const dy = tip.y - p.y;
      const d = Math.hypot(dx, dy) + 30;
      p.vx += (dx / d) * 900 * dt * calm;
      p.vy += (dy / d) * 900 * dt * calm;
    }
    p.vx *= Math.exp(-2.5 * dt);
    p.vy *= Math.exp(-2.5 * dt);
    p.x = (p.x + p.vx * dt + W) % W;
    p.y = (p.y + p.vy * dt + H) % H;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }

  // Ball: pinch near it to grab; release to throw.
  if (tip.seen && tip.pinch && (ball.held || Math.hypot(tip.x - ball.x, tip.y - ball.y) < ball.r * 2.2)) {
    const nx = damp(ball.x, tip.x, 25, dt);
    const ny = damp(ball.y, tip.y, 25, dt);
    ball.vx = (nx - ball.x) / dt;
    ball.vy = (ny - ball.y) / dt;
    ball.x = nx;
    ball.y = ny;
    ball.held = true;
  } else {
    ball.held = false;
    ball.vy += 900 * dt; // gravity
    ball.vx *= Math.exp(-0.6 * dt);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy *= -0.6; ball.vx *= 0.9; }
    if (ball.x < ball.r || ball.x > W - ball.r) { ball.x = clamp(ball.x, ball.r, W - ball.r); ball.vx *= -0.7; }
  }
  ctx.fillStyle = ball.held ? '#7dffb0' : '#ffd27a';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  // Fingertip: raw (grey) and filtered (blue).
  if (tip.seen) {
    ctx.fillStyle = '#9aa3b2';
    ctx.beginPath();
    ctx.arc(tip.rawX, tip.rawY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8ab4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, tip.pinch ? 10 : 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  rateT += dt;
  if (rateT >= 1) {
    rate = detections;
    detections = 0;
    rateT = 0;
  }
  if (stream) {
    out.textContent = `${out.textContent?.split('\n')[0] ?? ''}\nhands ${hands.length} · detections ${rate}/s · inference ${inferMs.toFixed(1)} ms · pinch ${tip.pinch ? 'yes' : 'no'}`;
  }
});
