import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$ } from '@lab/util';

gsap.registerPlugin(ScrollTrigger);

const enabled = $<HTMLInputElement>('#enabled');
const lerpInput = $<HTMLInputElement>('#lerp');
const lerpOut = $<HTMLOutputElement>('#lerp-out');
const stats = $('#stats');

let lenis: Lenis | null = null;

// Drive Lenis from GSAP's ticker so both share one requestAnimationFrame.
const tick = (time: number) => lenis?.raf(time * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);

function create() {
  lenis?.destroy();
  lenis = new Lenis({
    lerp: Number(lerpInput.value),
    smoothWheel: true,
    autoRaf: false, // we call raf() from gsap.ticker above
    anchors: true, // smooth-scroll in-page #links too
  });
  lenis.on('scroll', (l: Lenis) => {
    ScrollTrigger.update();
    stats.textContent = `scroll ${l.scroll.toFixed(0)} · velocity ${l.velocity.toFixed(1)} · direction ${l.direction} · progress ${(l.progress * 100).toFixed(0)}%`;
  });
}

function destroy() {
  lenis?.destroy();
  lenis = null;
  stats.textContent = 'Lenis is off: native scrolling';
}

enabled.addEventListener('change', () => (enabled.checked ? create() : destroy()));
lerpInput.addEventListener('input', () => {
  lerpOut.textContent = Number(lerpInput.value).toFixed(2);
  if (enabled.checked) create();
});

for (const btn of $$<HTMLButtonElement>('[data-to]')) {
  btn.addEventListener('click', () => {
    const to = btn.dataset.to === 'top' ? 0 : btn.dataset.to!;
    if (lenis) lenis.scrollTo(to, { offset: -60, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else if (to === 0) scrollTo({ top: 0, behavior: 'smooth' });
    else document.querySelector(to)?.scrollIntoView({ behavior: 'smooth' });
  });
}

gsap.to('#scrub-box', {
  x: () => ($('.scrub-track').clientWidth - 90),
  rotate: 360,
  ease: 'none',
  scrollTrigger: { trigger: '#s-gsap', start: 'top 80%', end: 'bottom 20%', scrub: true, invalidateOnRefresh: true },
});

$('#nested-list').innerHTML = Array.from({ length: 40 }, (_, i) => `<li>Nested row ${i + 1}</li>`).join('');

create();
