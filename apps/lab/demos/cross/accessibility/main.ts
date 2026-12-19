/** X.9 Accessibility lab. */
import { $, $$ } from '@lab/util';

// ─── Site motion setting ────────────────────────────────────────────────────────────────────
type Motion = 'system' | 'reduce' | 'full';
const KEY = 'lab:motion';
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const setting = (): Motion => (localStorage.getItem(KEY) as Motion | null) ?? 'system';

/** The one question every animation on the page asks. */
function reduceMotion() {
  const s = setting();
  return s === 'reduce' || (s === 'system' && mq.matches);
}
function applySetting() {
  const s = setting();
  root.classList.toggle('reduce-motion', s === 'reduce');
  root.classList.toggle('full-motion', s === 'full');
  $<HTMLInputElement>(`input[name="motion"][value="${s}"]`).checked = true;
  $('#mq-out').textContent = `system: ${mq.matches ? 'reduce' : 'no preference'} · in effect: ${reduceMotion() ? 'reduced' : 'full'} motion`;
  updateCarousel();
  updateParallax();
}
$$<HTMLInputElement>('input[name="motion"]').forEach((r) =>
  r.addEventListener('change', () => { localStorage.setItem(KEY, r.value); applySetting(); }),
);
mq.addEventListener('change', applySetting);

// ─── 1 · Reduce, don't remove ───────────────────────────────────────────────────────────────
const views = $$('.view', $('#views'));
let viewIndex = 0;
$('#views-next').addEventListener('click', () => {
  const from = views[viewIndex];
  viewIndex = (viewIndex + 1) % views.length;
  const to = views[viewIndex];
  views.forEach((v) => v.getAnimations().forEach((a) => a.cancel()));
  from.style.visibility = 'visible';
  to.classList.add('active');
  from.classList.remove('active');
  const done = () => (from.style.visibility = '');
  if (reduceMotion()) {
    // Crossfade: the change is still shown, but nothing travels across the screen.
    to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).finished.then(done, done);
  } else {
    const opts = { duration: 450, easing: 'cubic-bezier(.65, 0, .35, 1)' };
    to.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], opts);
    from.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], opts).finished.then(done, done);
  }
});

const parallax = $('#parallax');
const layers = $$('.layer', parallax);
function updateParallax() {
  const r = parallax.getBoundingClientRect();
  const p = (r.top + r.height / 2) / innerHeight - 0.5; // −0.5 … 0.5 while on screen
  layers.forEach((l, i) => (l.style.transform = reduceMotion() ? 'none' : `translateY(${p * (i + 1) * 70}px)`));
}
let parallaxQueued = false;
addEventListener('scroll', () => {
  if (parallaxQueued) return;
  parallaxQueued = true;
  requestAnimationFrame(() => { parallaxQueued = false; updateParallax(); });
}, { passive: true });

$('#save').addEventListener('click', () => {
  const check = $('#check');
  const status = $('#save-status');
  status.textContent = '';
  requestAnimationFrame(() => (status.textContent = 'Saved')); // re-set so it is announced again
  check.getAnimations().forEach((a) => a.cancel());
  const enter = reduceMotion()
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [{ opacity: 0, transform: 'scale(.3) rotate(-30deg)' }, { opacity: 1, transform: 'scale(1.35) rotate(0)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }];
  check.animate(enter, { duration: reduceMotion() ? 200 : 500, easing: 'ease-out', fill: 'forwards' });
  check.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1800, fill: 'forwards', composite: 'replace' });
});

// ─── 2 · Carousel and ticker ────────────────────────────────────────────────────────────────
const carousel = $('#carousel');
const slides = $('#slides');
const slideEls = $$('.slide', slides);
const carToggle = $('#car-toggle');
let slide = 0;
let paused = false;
let hovered = false;
let focused = false;
function show(i: number) {
  slide = (i + slideEls.length) % slideEls.length;
  slides.style.transform = `translateX(${-slide * 100}%)`;
  slideEls.forEach((s, j) => s.setAttribute('aria-hidden', String(j !== slide)));
}
function rotating() {
  return !paused && !hovered && !focused && !reduceMotion();
}
function updateCarousel() {
  const why = paused ? 'paused (button)' : reduceMotion() ? 'not rotating (reduced motion)' : hovered ? 'paused (pointer inside)' : focused ? 'paused (focus inside)' : 'auto-advancing every 5 s';
  $('#car-out').textContent = why;
  // While it rotates by itself, don't announce every change; when the user drives it, do.
  slides.setAttribute('aria-live', rotating() ? 'off' : 'polite');
}
setInterval(() => { if (rotating()) show(slide + 1); }, 5000);
carToggle.addEventListener('click', () => {
  paused = !paused;
  carToggle.textContent = paused ? 'Play' : 'Pause';
  carToggle.setAttribute('aria-pressed', String(paused));
  updateCarousel();
});
$('#car-prev').addEventListener('click', () => show(slide - 1));
$('#car-next').addEventListener('click', () => show(slide + 1));
for (const el of [carousel, carToggle.parentElement!]) {
  el.addEventListener('pointerenter', () => { hovered = true; updateCarousel(); });
  el.addEventListener('pointerleave', () => { hovered = false; updateCarousel(); });
  el.addEventListener('focusin', () => { focused = true; updateCarousel(); });
  el.addEventListener('focusout', () => { focused = false; updateCarousel(); });
}
show(0);

const ticker = $('#ticker');
const tickToggle = $('#tick-toggle');
tickToggle.addEventListener('click', () => {
  const p = ticker.classList.toggle('paused');
  tickToggle.textContent = p ? 'Play ticker' : 'Pause ticker';
  tickToggle.setAttribute('aria-pressed', String(p));
});

// ─── 3 · Flash checker ──────────────────────────────────────────────────────────────────────
const AREA_LIMIT = 21824; // CSS px²: 25% of a 341 × 256 px rectangle (WCAG's 10° field approximation)
const ids = ['f-rate', 'f-w', 'f-h', 'f-dark', 'f-light'];
const val = (id: string) => Number($<HTMLInputElement>(`#${id}`).value);
const red = $<HTMLInputElement>('#f-red');
/** Relative luminance of an sRGB grey (or of pure red at that brightness). */
function luminance(lightnessPct: number, isRed: boolean) {
  const c = lightnessPct / 100;
  const lin = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return isRed ? 0.2126 * lin : lin;
}
const colour = (l: number, isRed: boolean) => (isRed ? `rgb(${Math.round(l * 2.55)} 0 0)` : `hsl(0 0% ${l}%)`);

function checkFlash() {
  for (const id of ids) $(`#${id}-o`).textContent = String(val(id));
  const rate = val('f-rate');
  const area = val('f-w') * val('f-h');
  const y1 = luminance(val('f-dark'), false);
  const y2 = luminance(val('f-light'), red.checked);
  const darker = Math.min(y1, y2);
  const general = Math.abs(y1 - y2) >= 0.1 && darker < 0.8;
  const redFlash = red.checked; // any opposing transition involving saturated red
  const isFlash = general || redFlash;
  const fail = isFlash && rate > 3 && area > AREA_LIMIT;
  const v = $('#verdict');
  v.className = `verdict ${fail ? 'fail' : 'pass'}`;
  v.textContent = fail ? 'Fails 2.3.1' : 'Passes 2.3.1';
  const reasons = [
    `luminance ${y1.toFixed(3)} ↔ ${y2.toFixed(3)}: ${general ? 'a general flash (change ≥ 0.10, darker < 0.80)' : 'not a general flash'}`,
    redFlash ? 'saturated red: counts as a red flash' : 'no saturated red',
    `${rate} flashes per second: ${rate > 3 ? 'more than 3' : '3 or fewer'}`,
    `area ${area.toLocaleString()} px² vs threshold ${AREA_LIMIT.toLocaleString()} px²: ${area > AREA_LIMIT ? 'above' : 'below'}`,
  ];
  $('#flash-out').textContent = reasons.join('\n') + (fail ? '\nFix: slow it to 3 Hz or less, make it smaller, or lower the contrast.' : '');
}
[...ids.map((id) => $(`#${id}`)), red].forEach((el) => el.addEventListener('input', checkFlash));
checkFlash();

$('#f-preview').addEventListener('click', () => {
  const box = $('#flash-preview');
  box.getAnimations().forEach((a) => a.cancel());
  const a = colour(val('f-dark'), false);
  const b = colour(val('f-light'), red.checked);
  if (reduceMotion()) {
    box.style.background = `linear-gradient(90deg, ${a} 50%, ${b} 50%)`; // show both states, still
    return;
  }
  box.style.background = '';
  const hz = Math.min(2, val('f-rate')); // never faster than 2 Hz, whatever the slider says
  box.animate(
    [{ background: a, offset: 0 }, { background: a, offset: 0.5 }, { background: b, offset: 0.5 }, { background: b, offset: 1 }],
    { duration: 1000 / hz, iterations: Math.ceil(hz * 4) },
  );
});

// ─── 4 · Split text and canvas ──────────────────────────────────────────────────────────────
const TEXT = 'Motion with meaning';
const letters = (t: string) => [...t].map((c) => `<span class="ch">${c}</span>`).join('');
$('#split-bad').innerHTML = letters(TEXT);
$('#split-good').innerHTML = `<span class="sr-only">${TEXT}</span><span aria-hidden="true">${letters(TEXT)}</span>`;
$('#split-out').textContent =
  `heading 1: ${$$('.ch', $('#split-bad')).length} separate letter elements, nothing else\n` +
  `heading 2: one hidden text "${TEXT}" for assistive tech + ${$$('.ch', $('#split-good')).length} aria-hidden letters for the eye`;
$('#split-play').addEventListener('click', () => {
  for (const h of [$('#split-bad'), $('#split-good')]) {
    $$('.ch', h).forEach((c, i) =>
      c.animate([{ opacity: 0, transform: reduceMotion() ? 'none' : 'translateY(.6em) rotate(8deg)' }, { opacity: 1, transform: 'none' }], {
        duration: reduceMotion() ? 200 : 500, delay: reduceMotion() ? 0 : i * 28, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards',
      }),
    );
  }
});

const chart = $<HTMLCanvasElement>('#chart');
const cctx = chart.getContext('2d')!;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
let data = [240, 380, 520, 610, 812, 450, 300];
let shown = data.map(() => 0);
function drawChart() {
  const W = chart.width, H = chart.height, bw = W / data.length;
  cctx.clearRect(0, 0, W, H);
  shown.forEach((v, i) => {
    const h = (v / 1000) * (H - 30);
    cctx.fillStyle = v === Math.max(...shown) ? '#ff7ab6' : '#8ab4ff';
    cctx.fillRect(i * bw + 8, H - 20 - h, bw - 16, h);
    cctx.fillStyle = '#9aa3b2';
    cctx.font = '12px system-ui';
    cctx.textAlign = 'center';
    cctx.fillText(DAYS[i].slice(0, 3), i * bw + bw / 2, H - 5);
  });
}
function describe() {
  const hi = data.indexOf(Math.max(...data));
  const lo = data.indexOf(Math.min(...data));
  $('#chart-desc').textContent = `Bar chart of weekly active users, Monday to Sunday: ${data.map((v, i) => `${DAYS[i]} ${v}`).join(', ')}. Highest: ${DAYS[hi]}, ${data[hi]}. Lowest: ${DAYS[lo]}, ${data[lo]}.`;
  return `Highest: ${DAYS[hi]}, ${data[hi]}.`;
}
function animateChart() {
  const from = shown.slice();
  const start = performance.now();
  const dur = reduceMotion() ? 0 : 600;
  const step = (now: number) => {
    const t = dur ? Math.min(1, (now - start) / dur) : 1;
    const e = 1 - (1 - t) ** 3;
    shown = from.map((f, i) => f + (data[i] - f) * e);
    drawChart();
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$('#chart-update').addEventListener('click', () => {
  data = data.map(() => Math.round(150 + Math.random() * 800));
  $('#chart-status').textContent = `Chart updated. ${describe()}`;
  animateChart();
});
describe();
animateChart();

applySetting();
