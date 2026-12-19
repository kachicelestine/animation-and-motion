import Splitting from 'splitting';
import 'splitting/dist/splitting.css';
import SplitType from 'split-type';
import Typed from 'typed.js';
import { $ } from '@lab/util';

/* Splitting.js: split every [data-splitting] into chars */
Splitting();

$('#replay-splitting').addEventListener('click', () => {
  const el = $('.splitting-demo');
  // Restart CSS animations by removing and re-adding them
  for (const c of el.querySelectorAll<HTMLElement>('.char')) {
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
  }
});

/* SplitType: lines/words/chars, animated with WAAPI */
const target = $('#split-type');
let split = new SplitType(target, { types: 'lines,words,chars' });

$('#play-lines').addEventListener('click', () => {
  (split.lines ?? []).forEach((line, i) => {
    for (const word of line.querySelectorAll('.word')) {
      word.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], {
        duration: 700, delay: i * 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards',
      });
    }
  });
});

$('#play-chars').addEventListener('click', () => {
  (split.chars ?? []).forEach((ch, i) => {
    ch.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'none' }], {
      duration: 400, delay: i * 6, fill: 'backwards',
    });
  });
});

// Lines depend on the width. Re-split after a resize (SplitType doesn't do this itself).
$('#resplit').addEventListener('click', () => {
  split.revert();
  split = new SplitType(target, { types: 'lines,words,chars' });
});

/* Typed.js */
const typed = new Typed('#typed', {
  strings: ['CSS transitions.', 'CSS keyframes.', 'the Web Animations API.', 'GSAP.', 'Motion.', 'WebGL shaders.'],
  typeSpeed: 45,
  backSpeed: 25,
  backDelay: 1200,
  smartBackspace: true, // only delete the part that differs from the next string
  loop: true,
});

let paused = false;
$('#typed-toggle').addEventListener('click', (e) => {
  paused = !paused;
  if (paused) typed.stop(); else typed.start();
  (e.currentTarget as HTMLButtonElement).textContent = paused ? 'Resume' : 'Pause';
});
$('#typed-reset').addEventListener('click', () => typed.reset());
