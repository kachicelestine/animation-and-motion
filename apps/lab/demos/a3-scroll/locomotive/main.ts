import LocomotiveScroll from 'locomotive-scroll';
import 'locomotive-scroll/locomotive-scroll.css';
import { $ } from '@lab/util';

const hud = $('#hud');
const calls = $('#calls');

new LocomotiveScroll({
  lenisOptions: { lerp: 0.1, smoothWheel: true },
  // Called on every smoothed scroll frame
  scrollCallback: ({ scroll, velocity, progress }) => {
    hud.textContent = `scroll ${scroll.toFixed(0)} · velocity ${velocity.toFixed(1)} · progress ${(progress * 100).toFixed(0)}%`;
  },
});

// data-scroll-call="zoneEvent" fires this on window with { target, way, from }
window.addEventListener('zoneEvent', (e) => {
  const { way, from } = (e as CustomEvent<{ way: string; from: string }>).detail;
  const li = document.createElement('li');
  li.textContent = `${new Date().toLocaleTimeString()} · way: ${way} · from: ${from}`;
  calls.prepend(li);
  while (calls.children.length > 4) calls.lastElementChild?.remove();
});
