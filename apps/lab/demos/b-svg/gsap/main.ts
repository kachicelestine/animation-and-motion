import gsap from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { MotionPathHelper } from 'gsap/MotionPathHelper';
import { $, $$ } from '@lab/util';

gsap.registerPlugin(MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin, MotionPathHelper);

/* --- MorphSVG --- */
// <polygon> and <rect> aren't paths; MorphSVG can convert them (or morph straight to them).
MorphSVGPlugin.convertToPath('#shape-star, #shape-square');
const colors: Record<string, string> = { circle: '#8ab4ff', star: '#ffd166', heart: '#ff7ab6', blob: '#7dffb0', square: '#b48aff' };
const rotational = $<HTMLInputElement>('#rotational');

for (const btn of $$<HTMLButtonElement>('[data-shape]')) {
  btn.addEventListener('click', () => {
    const shape = btn.dataset.shape!;
    gsap.to('#morph', {
      morphSVG: { shape: `#shape-${shape}`, type: rotational.checked ? 'rotational' : 'linear' },
      fill: colors[shape],
      duration: 0.9,
      ease: 'elastic.out(1, 0.6)',
    });
  });
}

/* --- DrawSVG --- */
const start = $<HTMLInputElement>('#draw-start');
const end = $<HTMLInputElement>('#draw-end');
const setDraw = () => {
  const value = `${start.value}% ${end.value}%`;
  gsap.to('#draw-path', { drawSVG: value, duration: 0.3, overwrite: true });
  $('#draw-val').textContent = `drawSVG: "${value}"`;
};
start.addEventListener('input', setDraw);
end.addEventListener('input', setDraw);

$('#draw-in').addEventListener('click', () => {
  gsap.fromTo('#draw-path', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.6, ease: 'power2.inOut', overwrite: true });
});
$('#draw-snake').addEventListener('click', () => {
  // Animate a 20% segment from the start to the end of the path
  gsap.fromTo('#draw-path', { drawSVG: '0% 0%' }, {
    keyframes: [{ drawSVG: '0% 20%', duration: 0.4 }, { drawSVG: '80% 100%', duration: 1.4 }, { drawSVG: '100% 100%', duration: 0.4 }],
    ease: 'none', overwrite: true,
  });
});

/* --- MotionPath --- */
const tween = gsap.to('#rocket', {
  duration: 5,
  repeat: -1,
  ease: 'power1.inOut',
  yoyo: true,
  motionPath: { path: '#route', align: '#route', alignOrigin: [0.5, 0.5], autoRotate: true },
});

const playBtn = $('#mp-play');
playBtn.addEventListener('click', () => {
  tween.paused(!tween.paused());
  playBtn.textContent = tween.paused() ? 'Play' : 'Pause';
});

$<HTMLInputElement>('#mp-rotate').addEventListener('change', (e) => {
  const on = (e.target as HTMLInputElement).checked;
  const progress = tween.progress();
  (tween.vars.motionPath as { autoRotate: boolean }).autoRotate = on;
  tween.invalidate().progress(progress);
  if (!on) gsap.set('#rocket', { rotation: 0 });
});

let helper: MotionPathHelper | null = null;
const editBtn = $('#mp-edit');
editBtn.addEventListener('click', () => {
  if (helper) { helper.kill(); helper = null; editBtn.textContent = 'Edit path'; return; }
  // Passing the tween (documented, missing from the types) lets the helper edit its path live.
  helper = MotionPathHelper.create(tween as unknown as gsap.DOMTarget);
  editBtn.textContent = 'Close editor';
});
