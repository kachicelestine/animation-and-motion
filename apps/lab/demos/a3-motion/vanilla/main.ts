import { animate, animateLayout, hover, inView, press, scroll, stagger } from 'motion';
import { $, $$ } from '@lab/util';

/* Springs: `bounce` + `visualDuration` is Motion's designer-friendly spring config */
$$<HTMLButtonElement>('[data-spring]').forEach((b) =>
  b.addEventListener('click', () => {
    animate('#spring-box', { x: [-120, 120], rotate: [0, 90] }, { type: 'spring', bounce: +b.dataset.spring!, visualDuration: 0.6 });
  }),
);

/* Stagger */
$('#dots').innerHTML = '<i></i>'.repeat(10);
const runStagger = () => animate('#dots i', { y: [0, -40, 0], scale: [1, 1.4, 1] }, { duration: 0.6, delay: stagger(0.06, { from: 'center' }) });
$('#stagger').addEventListener('click', runStagger);
runStagger();

/* Gestures: return a function from the start callback to run on end */
$$('.gesture').forEach((el, i) => {
  if (i !== 1) hover(el, (target) => {
    animate(target, { scale: 1.08, backgroundColor: '#2b4a86' }, { type: 'spring', bounce: 0.4 });
    return () => animate(target, { scale: 1, backgroundColor: '#1a1e27' }, { type: 'spring', bounce: 0.4 });
  });
  if (i !== 0) press(el, (target) => {
    animate(target, { scale: 0.9 }, { type: 'spring', stiffness: 800, damping: 20 });
    return () => animate(target, { scale: 1 }, { type: 'spring', stiffness: 400, damping: 10 });
  });
});

/* animateLayout: elements with data-layout animate whatever changes inside the update */
const row = $('#layout-row');
$('#reorder').addEventListener('click', () =>
  animateLayout(row, () => {
    const chips = Array.from(row.children);
    chips.sort(() => Math.random() - 0.5).forEach((c) => row.append(c));
  }, { type: 'spring', bounce: 0.3, visualDuration: 0.5 }),
);
$('#justify').addEventListener('click', () => animateLayout(row, () => row.classList.toggle('end'), { type: 'spring', bounce: 0.25 }));

/* inView: returns a cleanup that runs when the element leaves */
inView('.rv', (el) => {
  animate(el, { opacity: [0, 1], y: [60, 0], rotate: [-4, 0] }, { type: 'spring', bounce: 0.3, visualDuration: 0.6 });
  return () => animate(el, { opacity: 0, y: 60 }, { duration: 0.2 });
}, { amount: 0.4 });

/* scroll(): page progress bar, and an animation linked to one element's progress */
scroll(animate('#scroll-bar', { scaleX: [0, 1] }, { ease: 'linear' }));
scroll(animate('.spinner-box', { rotate: [0, 360], borderRadius: ['24px', '50%', '24px'] }, { ease: 'linear' }), {
  target: $('#scroll-target'),
  offset: ['start end', 'end start'],
});
