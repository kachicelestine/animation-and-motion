import { $ } from '@lab/util';

const EASINGS: [string, string][] = [
  ['linear', 'linear'],
  ['ease', 'ease'],
  ['ease-in', 'ease-in'],
  ['ease-out', 'ease-out'],
  ['ease-in-out', 'ease-in-out'],
  ['back (overshoot)', 'cubic-bezier(.68,-0.6,.32,1.6)'],
  ['steps(6)', 'steps(6, end)'],
  ['bounce (linear())', 'linear(0, 0.063, 0.25 18.2%, 1 36.4%, 0.813, 0.75, 0.813, 1 72.7%, 0.953, 0.938, 0.953, 1)'],
  ['spring (linear())', ''], // filled from the spring generator
];

/**
 * Sample any CSS easing by asking the browser: run a WAAPI animation with that easing,
 * pause it, seek to each point and read the computed value back.
 */
function sampleEasing(easing: string, n = 60): number[] {
  const probe = document.createElement('div');
  probe.style.position = 'absolute';
  document.body.append(probe);
  const anim = probe.animate([{ translate: '0px' }, { translate: '1000px' }], { duration: 1000, easing, fill: 'both' });
  anim.pause();
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    anim.currentTime = (i / n) * 1000;
    out.push(parseFloat(getComputedStyle(probe).translate) / 1000 || 0);
  }
  anim.cancel();
  probe.remove();
  return out;
}

function drawCurve(canvas: HTMLCanvasElement, ys: number[], color = '#8ab4ff') {
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  const pad = h * 0.22;
  const y = (v: number) => h - pad - v * (h - pad * 2);
  ctx.strokeStyle = '#2a303c';
  ctx.beginPath(); ctx.moveTo(0, y(0)); ctx.lineTo(w, y(0)); ctx.moveTo(0, y(1)); ctx.lineTo(w, y(1)); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ys.forEach((v, i) => (i ? ctx.lineTo((i / (ys.length - 1)) * w, y(v)) : ctx.moveTo(0, y(v))));
  ctx.stroke();
}

/* Spring simulation → linear() */
function springToLinear(k: number, c: number, m: number) {
  const pts: number[] = [];
  let x = 0, v = 0;
  const dt = 1 / 120;
  let t = 0, settled = 0;
  while (t < 4) {
    const a = (-k * (x - 1) - c * v) / m; // Hooke's law + damping
    v += a * dt;
    x += v * dt;
    t += dt;
    pts.push(x);
    settled = Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.001 ? settled + 1 : 0;
    if (settled > 30) break;
  }
  const duration = Math.round(t * 1000);
  const step = Math.max(1, Math.floor(pts.length / 60)); // ~60 points is plenty
  const sampled = pts.filter((_, i) => i % step === 0).map((p) => +p.toFixed(3));
  while (sampled.length > 2 && sampled[sampled.length - 1] === 1 && sampled[sampled.length - 2] === 1) sampled.pop(); // drop the settled tail
  sampled.push(1);
  return { duration, easing: `linear(${sampled.join(', ')})` };
}

const race = $('#race');
let spring = springToLinear(170, 12, 1);

function buildRace() {
  race.innerHTML = '';
  for (const [label, easing] of EASINGS) {
    const e = easing || spring.easing;
    const lane = document.createElement('div');
    lane.className = 'lane';
    lane.title = e;
    lane.innerHTML = `<b>${label}</b><canvas width="240" height="88"></canvas><div class="track"><div class="box"></div></div>`;
    race.append(lane);
    drawCurve(lane.querySelector('canvas')!, sampleEasing(e));
  }
}

function run() {
  race.querySelectorAll<HTMLElement>('.track').forEach((track, i) => {
    const easing = EASINGS[i][1] || spring.easing;
    const box = track.querySelector<HTMLElement>('.box')!;
    const dist = track.clientWidth - 28;
    box.animate([{ translate: '0px' }, { translate: `${dist}px` }], { duration: 1400, easing, fill: 'forwards' });
  });
}
$('#run').addEventListener('click', run);

function updateSpring() {
  const k = +$<HTMLInputElement>('#k').value, c = +$<HTMLInputElement>('#c').value, m = +$<HTMLInputElement>('#m').value;
  spring = springToLinear(k, c, m);
  drawCurve($<HTMLCanvasElement>('#spring-curve'), sampleEasing(spring.easing, 120), '#7dffb0');
  $('#spring-css').textContent = `transition: translate ${spring.duration}ms\n  ${spring.easing};`;
  $('#spring-box').animate([{ translate: '-120px' }, { translate: '120px' }], { duration: spring.duration, easing: spring.easing, fill: 'both' });
}
['#k', '#c', '#m'].forEach((s) => $(s).addEventListener('input', updateSpring));
$('#k').addEventListener('change', buildRace);

updateSpring();
buildRace();
setTimeout(run, 400);
