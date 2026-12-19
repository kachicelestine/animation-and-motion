import barba from '@barba/core';
import gsap from 'gsap';
import { $ } from '@lab/util';

const log = (msg: string) => { $('#log').textContent = msg; };
const wipe = $('.wipe');

barba.init({
  // If the next page takes longer than this to fetch, Barba gives up and does a normal
  // (full) page load. The 2 s default is tight for a dev server that transforms HTML on request.
  timeout: 10_000,
  // Barba picks the first transition whose rules match. Custom rules first, default last.
  transitions: [
    {
      name: 'wipe',
      custom: ({ trigger }) => trigger instanceof HTMLElement && trigger.dataset.transition === 'wipe',
      async leave() {
        log('wipe: leave (cover)');
        await gsap.fromTo(wipe, { scaleY: 0, transformOrigin: 'bottom' }, { scaleY: 1, duration: 0.45, ease: 'power3.in' });
      },
      async enter({ current }) {
        current.container.remove();
        scrollTo(0, 0);
        log('wipe: enter (uncover)');
        await gsap.fromTo(wipe, { scaleY: 1, transformOrigin: 'top' }, { scaleY: 0, duration: 0.55, ease: 'power3.out' });
      },
    },
    {
      name: 'slide',
      async leave({ current }) {
        log('slide: leave');
        await gsap.to(current.container, { opacity: 0, x: -80, duration: 0.35, ease: 'power2.in' });
      },
      async enter({ current, next }) {
        // Both containers are in the DOM now; remove the old one so the new one takes its place.
        current.container.remove();
        scrollTo(0, 0);
        log('slide: enter');
        await gsap.from(next.container, { opacity: 0, x: 80, duration: 0.5, ease: 'power3.out' });
      },
    },
  ],
  views: [
    { namespace: 'home', afterEnter: () => gsap.from('.hero.home', { scale: 0.9, duration: 0.6, ease: 'back.out(2)' }) },
    { namespace: 'about', afterEnter: () => gsap.from('.cards .card', { y: 30, opacity: 0, stagger: 0.08, duration: 0.5 }) },
  ],
});

// Barba updates document.title from the fetched page itself.
let finished = 0;
barba.hooks.after(() => log(`after · transition #${++finished} finished`));
