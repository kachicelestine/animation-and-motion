import { $, $$, damp } from '@lab/util';

/* --- Ripple: animate feDisplacementMap's scale toward a target --- */
const target = $('#ripple-target');
const noise = $('#ripple-noise');
const map = $('#ripple-map');
const freq = $<HTMLInputElement>('#freq');
const maxScale = $<HTMLInputElement>('#scale');

let hovering = false;
let scale = 0;
let seedTime = 0;
target.addEventListener('pointerenter', () => (hovering = true));
target.addEventListener('pointerleave', () => (hovering = false));

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  scale = damp(scale, hovering ? Number(maxScale.value) : 0, 6, dt);
  if (scale > 0.05 || hovering) {
    // Drift the noise so the ripple flows instead of sitting still
    seedTime += dt;
    const f = Number(freq.value);
    noise.setAttribute('baseFrequency', `${f} ${(f * 2.5 + Math.sin(seedTime * 2) * f * 0.5).toFixed(4)}`);
    map.setAttribute('scale', scale.toFixed(2));
  } else if (map.getAttribute('scale') !== '0') {
    map.setAttribute('scale', '0');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* --- Gooey: a blob that follows the pointer --- */
const area = $('#goo-area');
const follower = $('#follower');
const pos = { x: 200, y: 130 };
const goal = { ...pos };
area.addEventListener('pointermove', (e) => {
  const r = area.getBoundingClientRect();
  goal.x = e.clientX - r.left;
  goal.y = e.clientY - r.top;
});
function follow() {
  pos.x += (goal.x - pos.x) * 0.12;
  pos.y += (goal.y - pos.y) * 0.12;
  follower.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  requestAnimationFrame(follow);
}
const r0 = area.getBoundingClientRect();
goal.x = pos.x = r0.width / 2;
goal.y = pos.y = r0.height / 2 + 60;
follow();
$<HTMLInputElement>('#goo-on').addEventListener('change', (e) => {
  $('.goo-layer').classList.toggle('off', !(e.target as HTMLInputElement).checked);
});

/* --- feMorphology --- */
const op = $('#morph-op');
const radius = $<HTMLInputElement>('#morph-r');
radius.addEventListener('input', () => op.setAttribute('radius', radius.value));
for (const r of $$<HTMLInputElement>('input[name=op]')) r.addEventListener('change', () => op.setAttribute('operator', r.value));
$('#morph-pulse').addEventListener('click', () => {
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / 1200);
    const v = Math.sin(t * Math.PI) * 4;
    op.setAttribute('radius', v.toFixed(2));
    radius.value = String(v);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});
