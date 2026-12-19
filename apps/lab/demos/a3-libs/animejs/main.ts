import { animate, createDraggable, createLayout, createTimeline, onScroll, scrambleText, splitText, stagger, svg, waapi } from 'animejs';
import { $ } from '@lab/util';

/* animate + stagger (grid-aware, from the center) */
$('#squares').innerHTML = '<i></i>'.repeat(32);
animate('#squares i', {
  scale: [{ to: 0.3 }, { to: 1 }],
  rotate: { to: 90 },
  delay: stagger(60, { grid: [8, 4], from: 'center' }),
  ease: 'inOutQuad',
  loop: true,
  alternate: true,
});

/* Timeline with positions */
const tl = createTimeline({ defaults: { duration: 600, ease: 'outBack' } })
  .add('.t1', { y: [-60, 0], opacity: [0, 1] })
  .add('.t2', { y: [-60, 0], opacity: [0, 1] }, '-=400')
  .add('.t3', { y: [-60, 0], opacity: [0, 1], rotate: 180 }, '<<+=100')
  .add(['.t1', '.t2', '.t3'], { scale: [1, 1.3, 1], delay: stagger(80) });
$('#tl-replay').addEventListener('click', () => tl.restart());

/* Draggable with a spring release */
createDraggable('#draggable', { container: '#drag-zone', releaseStiffness: 120 });

/* splitText + scrambleText */
const split = splitText('#split', { chars: true });
const runText = () => {
  animate(split.chars, { y: [{ from: 40, to: 0 }], opacity: [0, 1], rotate: { from: -30, to: 0 }, delay: stagger(30), ease: 'outElastic(1, .6)' });
  // scrambleText() returns a function-based tween value: it animates the element's text.
  animate('#scramble', { innerHTML: scrambleText({ text: 'scrambled ✓', revealDelay: 300 }), duration: 1400 });
};
$('#text-replay').addEventListener('click', runText);
runText();

/* SVG line drawing */
const drawable = svg.createDrawable('#draw-path');
const runDraw = () => animate(drawable, { draw: ['0 0', '0 1'], duration: 1600, ease: 'inOutQuad' });
$('#draw-replay').addEventListener('click', runDraw);
runDraw();

/* Layout: record, change the DOM, animate the difference */
const layoutRoot = $('#anime-layout');
const layout = createLayout(layoutRoot);
$('#layout-shuffle').addEventListener('click', () =>
  layout.update(() => {
    [...layoutRoot.children].sort(() => Math.random() - 0.5).forEach((c) => layoutRoot.append(c));
  }, { duration: 600, ease: 'outExpo' }),
);

/* WAAPI-backed animation */
waapi.animate('#waapi-box', { translate: ['-100px', '100px'], rotate: ['0deg', '180deg'], duration: 1200, loop: true, alternate: true, ease: 'inOut(3)' });

/* onScroll: sync the animation progress with scroll */
animate('#scroll-box', {
  x: [0, 400],
  rotate: 360,
  borderRadius: ['14px', '50%'],
  ease: 'linear',
  autoplay: onScroll({ target: '#scroll-zone', enter: 'bottom top', leave: 'top bottom', sync: true }),
});
