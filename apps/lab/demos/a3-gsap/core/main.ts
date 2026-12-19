import { gsap } from 'gsap';
import { $, $$ } from '@lab/util';

/* 1. Timeline with labels and the position parameter */
const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, yoyo: true, defaults: { ease: 'power3.out', duration: 0.7 } });
tl.addLabel('intro')
  .from('.tl-box', { y: -120, opacity: 0, stagger: 0.12 })
  .from('.tl-title', { y: 40, opacity: 0 }, '-=0.4') // start 0.4 s before the previous tween ends
  .addLabel('spin')
  .to('.tl-box', { rotation: 360, borderRadius: '50%', ease: 'back.inOut(2)', duration: 1, stagger: 0.08 })
  .to('.tl-box.b', { scale: 1.6, ease: 'elastic.out(1, 0.4)', duration: 1.2 }, '<') // '<' = same start as previous
  .to('.tl-title', { letterSpacing: '0.2em', color: '#ff7ab6' }, 'spin+=0.3');

const progress = $<HTMLInputElement>('#progress');
tl.eventCallback('onUpdate', () => (progress.value = String(tl.progress())));
progress.addEventListener('input', () => tl.pause().progress(+progress.value));
$$<HTMLButtonElement>('[data-tl]').forEach((b) =>
  b.addEventListener('click', () => {
    const a = b.dataset.tl!;
    if (a === 'play') tl.play();
    else if (a === 'pause') tl.pause();
    else if (a === 'reverse') tl.reverse();
    else if (a === 'slow') tl.timeScale(0.3);
    else if (a === 'normal') tl.timeScale(1);
    else tl.seek(a).pause();
  }),
);

/* 2. Stagger grid */
const grid = $('#stagger');
grid.innerHTML = '<i></i>'.repeat(60);
const runStagger = (from: string) =>
  gsap.fromTo('#stagger i', { scale: 0.2, opacity: 0.2, rotation: -45 }, {
    scale: 1, opacity: 1, rotation: 0, ease: 'power2.out', duration: 0.5,
    stagger: { each: 0.025, grid: [6, 10], from: from as gsap.StaggerVars['from'] },
  });
$$<HTMLButtonElement>('[data-from]').forEach((b) => b.addEventListener('click', () => runStagger(b.dataset.from!)));
runStagger('center');

/* 3. quickTo follower */
const area = $('#quick-area');
const xTo = gsap.quickTo('#follower', 'x', { duration: 0.5, ease: 'power3' });
const yTo = gsap.quickTo('#follower', 'y', { duration: 0.5, ease: 'power3' });
area.addEventListener('pointermove', (e) => {
  const r = area.getBoundingClientRect();
  xTo(e.clientX - r.left);
  yTo(e.clientY - r.top);
});
gsap.set('#follower', { x: 100, y: 100 });

/* 4. Tween a plain object + matchMedia for reduced motion */
const counter = { value: 0 };
$('#count').addEventListener('click', () => {
  gsap.fromTo(counter, { value: 0 }, {
    value: 1_000_000, duration: 2, ease: 'power2.inOut',
    onUpdate: () => ($('#num').textContent = Math.round(counter.value).toLocaleString()),
  });
});

const mm = gsap.matchMedia();
mm.add(
  { reduce: '(prefers-reduced-motion: reduce)', full: '(prefers-reduced-motion: no-preference)' },
  (ctx) => {
    const { reduce } = ctx.conditions as { reduce: boolean };
    $('#mm').textContent = reduce ? 'matchMedia: reduce → cards fade in' : 'matchMedia: no-preference → cards fly in';
    gsap.from('.card', reduce ? { opacity: 0, duration: 0.6, stagger: 0.1 } : { y: 80, rotation: -3, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(1.6)' });
    // Everything created here is reverted automatically when the media query stops matching.
  },
);
