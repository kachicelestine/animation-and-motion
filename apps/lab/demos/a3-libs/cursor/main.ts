import MouseFollower from 'mouse-follower';
import 'mouse-follower/dist/mouse-follower.min.css';
import gsap from 'gsap';
import { $, $$, reducedMotion } from '@lab/util';

MouseFollower.registerGSAP(gsap);

type Mode = 'cuberto' | 'custom' | 'none';
let follower: MouseFollower | null = null;
let mode: Mode = 'cuberto';

$('#coarse').hidden = !matchMedia('(pointer: coarse)').matches;
for (const a of $$<HTMLAnchorElement>('.target')) a.addEventListener('click', (e) => e.preventDefault());

/* --- Custom lerp cursor --- */
const custom = $('.custom-cursor');
const dot = $('.custom-cursor .dot');
const ring = $('.custom-cursor .ring');
const lerpInput = $<HTMLInputElement>('#lerp');
const pointer = { x: innerWidth / 2, y: innerHeight / 2 };
const ringPos = { ...pointer };
let lastT = performance.now();

addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; });
lerpInput.addEventListener('input', () => { $('#lerp-out').textContent = Number(lerpInput.value).toFixed(2); });

function frame(t: number) {
  // Frame-rate independent lerp: the slider value is "fraction per 60 Hz frame".
  const dt = Math.min(0.1, (t - lastT) / 1000);
  lastT = t;
  const k = reducedMotion() ? 1 : 1 - Math.pow(1 - Number(lerpInput.value), dt * 60);
  ringPos.x += (pointer.x - ringPos.x) * k;
  ringPos.y += (pointer.y - ringPos.y) * k;
  dot.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
  ring.style.transform = `translate(${ringPos.x}px, ${ringPos.y}px)`;
  if (mode === 'custom') requestAnimationFrame(frame);
}
document.addEventListener('pointerover', (e) => {
  custom.classList.toggle('hovering', !!(e.target as Element).closest('a, button'));
});

/* --- Mode switch --- */
function setMode(next: Mode) {
  mode = next;
  follower?.destroy();
  follower = null;
  document.body.classList.toggle('mode-custom', next === 'custom');
  if (next === 'cuberto') follower = new MouseFollower({ speed: 0.55, skewing: 2, stateDetection: { '-pointer': 'a, button' } });
  if (next === 'custom') { lastT = performance.now(); requestAnimationFrame(frame); }
  for (const b of $$<HTMLButtonElement>('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === next));
}
for (const b of $$<HTMLButtonElement>('[data-mode]')) b.addEventListener('click', () => setMode(b.dataset.mode as Mode));

/* --- Magnetic buttons --- */
for (const btn of $$<HTMLButtonElement>('.magnet')) {
  const label = btn.querySelector('span')!;
  const strength = Number(btn.dataset.strength);
  // quickTo reuses one tween per property: cheap to call on every pointermove
  const bx = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3.out' });
  const by = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3.out' });
  const lx = gsap.quickTo(label, 'x', { duration: 0.4, ease: 'power3.out' });
  const ly = gsap.quickTo(label, 'y', { duration: 0.4, ease: 'power3.out' });
  btn.addEventListener('pointermove', (e) => {
    const r = btn.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    bx(dx * strength); by(dy * strength);
    lx(dx * strength * 0.5); ly(dy * strength * 0.5);
  });
  btn.addEventListener('pointerleave', () => {
    gsap.to([btn, label], { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
  });
}

setMode('cuberto');
