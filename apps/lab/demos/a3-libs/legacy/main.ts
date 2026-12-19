import Velocity from 'velocity-animate';
import { animate as popAnimate } from 'popmotion';
import mojs from '@mojs/core';
import ScrollMagic from 'scrollmagic';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { $ } from '@lab/util';

/* Velocity.js */
$('#run-velocity').addEventListener('click', () => {
  const el = $('#velocity');
  Velocity(el, { translateX: 120, rotateZ: 180 }, { duration: 600, easing: 'easeOutBack' });
  Velocity(el, { translateX: 0, rotateZ: 0 }, { duration: 600, easing: 'easeInOutQuad' });
});

/* Popmotion: animate() is a value generator; you apply the output yourself */
$('#run-popmotion').addEventListener('click', () => {
  const el = $('#popmotion');
  popAnimate({
    from: -120, to: 120, type: 'spring', stiffness: 200, damping: 8,
    onUpdate: (v: number) => (el.style.transform = `translateX(${v}px) rotate(${v}deg)`),
  });
});

/* Mo.js burst on click */
const stage = $('#mojs-stage');
const burst = new mojs.Burst({
  parent: stage, left: 0, top: 0, radius: { 0: 90 }, count: 10, isShowStart: false,
  children: { shape: ['circle', 'polygon'], fill: ['#8ab4ff', '#ff7ab6', '#7dffb0'], radius: { 12: 0 }, duration: 900, easing: 'quad.out' },
});
stage.addEventListener('click', (e) => {
  const r = stage.getBoundingClientRect();
  burst.tune({ x: e.clientX - r.left, y: e.clientY - r.top }).replay();
});

/* ScrollMagic: a scene toggles a class between two scroll offsets */
const controller = new ScrollMagic.Controller();
new ScrollMagic.Scene({ triggerElement: '#sm-trigger', duration: 300, triggerHook: 0.6 })
  .setClassToggle('#sm-box', 'active')
  .addTo(controller);

/* AOS: data attributes + one init call */
AOS.init({ duration: 700, once: false, offset: 80 });
