import { SVG } from '@svgdotjs/svg.js';
import { interpolate, separate } from 'flubber';
// KUTE's ESM build imports helpers that newer svg-path-commander versions removed.
// The UMD build bundles its own copy, so it still works.
import KUTE from 'kute.js/dist/kute.min.js';
import Vivus from 'vivus';
import Snap from 'snapsvg-cjs';
import { $, $$ } from '@lab/util';

/* ---------- SVG.js ---------- */
const draw = SVG().addTo('#svgjs').size('100%', '100%').viewbox(0, 0, 300, 200);
const box = draw.rect(50, 50).radius(10).fill('#8ab4ff').move(30, 75);
const ball = draw.circle(40).fill('#ff7ab6').move(230, 80);

function runSvgJs() {
  box.timeline().stop();
  box.move(30, 75).rotate(0).fill('#8ab4ff');
  ball.move(230, 80).fill('#ff7ab6');
  // Each .animate() call queues a runner on the element's timeline
  box.animate(700, 0, 'now').ease('<>').move(220, 30).rotate(180)
    .animate(500).ease('>').fill('#7dffb0').move(220, 120)
    .animate(700).ease('<>').move(30, 75).rotate(360).fill('#8ab4ff');
  ball.animate(600, 300, 'now').ease('<>').move(30, 20).fill('#ffd166')
    .animate(600).ease('<>').move(230, 80).fill('#ff7ab6');
}
$('#svgjs-run').addEventListener('click', runSvgJs);
runSvgJs();

/* ---------- Flubber ---------- */
const shapes = [
  'M150 30 A70 70 0 1 1 149.9 30 Z', // circle
  'M150 20 L172 80 L235 80 L185 118 L205 180 L150 142 L95 180 L115 118 L65 80 L128 80 Z', // star
  'M80 40 L220 40 L220 170 L80 170 Z', // square
  'M150 170 C 70 120, 60 80, 85 55 C 110 30, 140 45, 150 75 C 160 45, 190 30, 215 55 C 240 80, 230 120, 150 170 Z', // heart
];
const flGroup = $('#flubber-g');
let current = 0;
let paths: SVGPathElement[] = [];

function setPaths(ds: string[]) {
  flGroup.replaceChildren(...ds.map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    return p;
  }));
  paths = [...flGroup.querySelectorAll('path')];
}
setPaths([shapes[0]]);

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let tweenId = 0;
function tweenPaths(fns: ((t: number) => string)[], duration = 900) {
  if (paths.length !== fns.length) setPaths(fns.map((f) => f(0)));
  const t0 = performance.now();
  const id = ++tweenId; // a newer tween cancels this one
  const step = (now: number) => {
    if (id !== tweenId) return;
    const t = Math.min(1, (now - t0) / duration);
    fns.forEach((f, i) => paths[i].setAttribute('d', f(easeInOut(t))));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const circles = [70, 150, 230].map((x) => `M${x} 100 A28 28 0 1 1 ${x - 0.1} 100 Z`);
let isSplit = false;
const splitBtn = $('#fl-split');

function toggleSplit() {
  // separate(): one shape → many. Played backwards, it merges them again.
  const fns: ((t: number) => string)[] = separate(shapes[current], circles, { maxSegmentLength: 4 });
  isSplit = !isSplit;
  splitBtn.textContent = isSplit ? 'Merge back' : 'Split into 3';
  if (isSplit) tweenPaths(fns);
  else {
    tweenPaths(fns.map((f) => (t: number) => f(1 - t)));
    setTimeout(() => setPaths([shapes[current]]), 950);
  }
}

$('#fl-next').addEventListener('click', () => {
  if (isSplit) return toggleSplit();
  const from = shapes[current];
  current = (current + 1) % shapes.length;
  // maxSegmentLength: smaller = smoother morph, more points
  tweenPaths([interpolate(from, shapes[current], { maxSegmentLength: 4 })]);
});
splitBtn.addEventListener('click', toggleSplit);

/* ---------- KUTE.js ---------- */
const kuteA = $('#kute-a');
const originalA = kuteA.getAttribute('d')!;
$('#kute-run').addEventListener('click', () => {
  kuteA.setAttribute('d', originalA);
  // KUTE's svgMorph matches point counts itself; morphPrecision trades quality for speed
  KUTE.fromTo('#kute-a', { path: originalA }, { path: '#kute-b' }, { duration: 1200, easing: 'easingCubicInOut', morphPrecision: 6, yoyo: true, repeat: 1 }).start();
  KUTE.fromTo('#kute-line', { draw: '0% 0%' }, { draw: '0% 100%' }, { duration: 1200, easing: 'easingCubicOut' }).start();
});

/* ---------- Vivus ---------- */
let vivus = new Vivus('vivus-svg', { type: 'delayed', duration: 120, animTimingFunction: Vivus.EASE });
for (const btn of $$<HTMLButtonElement>('[data-vivus]')) {
  btn.addEventListener('click', () => {
    vivus.destroy();
    vivus = new Vivus('vivus-svg', { type: btn.dataset.vivus, duration: 120, start: 'autostart', animTimingFunction: Vivus.EASE });
  });
}

/* ---------- Snap.svg ---------- */
const s = Snap('#snap');
const circle = s.circle(70, 100, 25).attr({ fill: '#8ab4ff' });
const shape = s.path('M180 60 L260 60 L260 140 L180 140 Z').attr({ fill: '#ff7ab6' });
const mina = (window as unknown as { mina: Record<string, unknown> }).mina;
let toggled = false;
$('#snap-run').addEventListener('click', () => {
  toggled = !toggled;
  circle.animate({ r: toggled ? 45 : 25, fill: toggled ? '#7dffb0' : '#8ab4ff' }, 900, mina.elastic);
  shape.animate({ d: toggled ? 'M220 50 L270 150 L170 150 L220 50 Z' : 'M180 60 L260 60 L260 140 L180 140 Z' }, 700, mina.easeinout);
});
