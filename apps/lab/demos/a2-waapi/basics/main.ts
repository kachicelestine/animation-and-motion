import { $, $$ } from '@lab/util';

/* Transport */
const player = $('#player');
const DURATION = 2000;
const anim = player.animate(
  [
    { translate: '-160px 0', rotate: '0deg', borderRadius: '14px' },
    { translate: '0 -40px', rotate: '180deg', borderRadius: '50%', offset: 0.5 },
    { translate: '160px 0', rotate: '360deg', borderRadius: '14px' },
  ],
  { duration: DURATION, easing: 'ease-in-out', iterations: Infinity, direction: 'alternate' },
);

const scrub = $<HTMLInputElement>('#scrub');
let scrubbing = false;
scrub.addEventListener('input', () => {
  scrubbing = true;
  anim.pause();
  anim.currentTime = (+scrub.value / 1000) * DURATION;
});
scrub.addEventListener('change', () => (scrubbing = false));

$$<HTMLButtonElement>('[data-a]').forEach((b) =>
  b.addEventListener('click', () => {
    const dir = Math.sign(anim.playbackRate) || 1;
    switch (b.dataset.a) {
      case 'play': anim.play(); break;
      case 'pause': anim.pause(); break;
      case 'reverse': anim.reverse(); break;
      case 'slow': anim.updatePlaybackRate(0.25 * dir); break;
      case 'fast': anim.updatePlaybackRate(2 * dir); break;
      case 'finish': anim.pause(); anim.currentTime = DURATION; break; // finish() throws on infinite animations
    }
  }),
);

const report = () => {
  const t = Number(anim.currentTime ?? 0);
  if (!scrubbing) scrub.value = String(((t % DURATION) / DURATION) * 1000);
  $('#state').textContent = `playState: ${anim.playState}   playbackRate: ${anim.playbackRate}   currentTime: ${Math.round(t)} ms`;
  requestAnimationFrame(report);
};
report();

/* Sequence: each animation waits for the previous one */
$('#seq').addEventListener('click', async () => {
  for (const el of $$('.s')) {
    await el.animate(
      [{ translate: '0 0' }, { translate: '0 -50px', scale: '1.2' }, { translate: '0 0' }],
      { duration: 400, easing: 'ease-in-out' },
    ).finished;
  }
});

/* Composite modes */
const comps = $$('.c');
comps.forEach((el) =>
  el.animate([{ transform: 'rotate(20deg)' }, { transform: 'rotate(-20deg)' }], {
    duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out',
  }),
);
$('#comp').addEventListener('click', () => {
  comps.forEach((el) =>
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(80px)' }], {
      duration: 1200, direction: 'alternate', iterations: 2, easing: 'ease-in-out',
      composite: el.dataset.c as CompositeOperation,
    }),
  );
});

/* commitStyles + KeyframeEffect */
const frames: Keyframe[] = [{ translate: '0 0', background: '#8ab4ff' }, { translate: '0 -60px', background: '#7dffb0' }];
$('#do-commit').addEventListener('click', async () => {
  $('#nocommit').animate(frames, { duration: 600, fill: 'forwards', easing: 'ease-out' });
  const effect = new KeyframeEffect($('#commit'), frames, { duration: 600, fill: 'forwards', easing: 'ease-out' });
  const a = new Animation(effect, document.timeline);
  a.play();
  await a.finished;
  a.commitStyles(); // writes the final values into the element's style attribute
  a.cancel();
});
$('#cancel').addEventListener('click', () => {
  for (const s of ['#nocommit', '#commit']) $(s).getAnimations().forEach((a) => a.cancel());
});
