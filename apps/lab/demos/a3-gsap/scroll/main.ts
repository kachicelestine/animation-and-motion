import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { Observer } from 'gsap/Observer';
import { $, $$ } from '@lab/util';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, Observer);

/* toggleActions: onEnter onLeave onEnterBack onLeaveBack */
gsap.from('.toggles .box', {
  y: 80, rotation: 90, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'back.out(2)',
  scrollTrigger: { trigger: '#s-toggle', start: 'top 70%', end: 'bottom 30%', toggleActions: 'play reverse play reverse', markers: true, id: 'toggle' },
});

/* scrub: progress follows scroll, with 1 s of smoothing */
gsap.timeline({ scrollTrigger: { trigger: '#s-scrub', start: 'top 80%', end: 'bottom 20%', scrub: 1, markers: true, id: 'scrub' } })
  .to('.scrub-ball', { x: () => $('.scrub-track').clientWidth - 100, rotation: 720, ease: 'none' })
  .to('.scrub-ball', { backgroundColor: '#7dffb0', borderRadius: '20%' }, 0);

/* pin + snap */
gsap.timeline({
  scrollTrigger: { trigger: '#s-pin', start: 'top top', end: '+=1500', pin: true, scrub: 0.5, snap: { snapTo: 1 / 4, duration: 0.3 }, markers: true, id: 'pin' },
})
  .from('.pc', { y: 200, rotation: (i) => (i - 1.5) * 20, opacity: 0, stagger: 0.25, ease: 'power2.out' })
  .to('.pin-progress span', { scale: 1, ease: 'none' }, 0);

/* batch */
$('#batch').innerHTML = '<div></div>'.repeat(30);
ScrollTrigger.batch('#batch div', {
  start: 'top 85%',
  onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, scale: 1, stagger: 0.08, overwrite: true }),
  onLeaveBack: (els) => gsap.to(els, { opacity: 0, y: 60, scale: 0.8, stagger: 0.05, overwrite: true }),
});
gsap.set('#batch div', { y: 60, scale: 0.8 });

/* ScrollToPlugin nav */
$$<HTMLButtonElement>('[data-to]').forEach((b) =>
  b.addEventListener('click', () => gsap.to(window, { scrollTo: { y: b.dataset.to!, offsetY: 50 }, duration: 1.2, ease: 'power3.inOut' })),
);

/* Observer: one slide per gesture */
let index = 0;
let animating = false;
const slides = $('#slides');
const go = (dir: number) => {
  const next = gsap.utils.clamp(0, 3, index + dir);
  if (next === index || animating) return;
  animating = true;
  index = next;
  gsap.to(slides, { yPercent: -25 * index, duration: 0.7, ease: 'power3.inOut', onComplete: () => (animating = false) });
};
Observer.create({
  target: '#obs',
  type: 'wheel,touch,pointer',
  wheelSpeed: -1,
  tolerance: 10,
  preventDefault: true,
  onUp: () => go(1),
  onDown: () => go(-1),
});
