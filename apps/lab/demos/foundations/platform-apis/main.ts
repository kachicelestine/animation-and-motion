import { $ } from '@lab/util';

/* document.timeline + getAnimations() */
const box = $('#anim-box');
const t0 = () => {
  const anims = box.getAnimations().map((a) => {
    const name = (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? a.constructor.name;
    return `${a.constructor.name} "${name}" ${a.playState} t=${Math.round(Number(a.currentTime))}ms`;
  });
  $('#timeline').textContent =
    `document.timeline.currentTime = ${Math.round(Number(document.timeline.currentTime))} ms\n` +
    `document.getAnimations().length = ${document.getAnimations().length}\n` +
    `box.getAnimations():\n  ${anims.join('\n  ') || '(none)'}`;
  requestAnimationFrame(t0);
};
requestAnimationFrame(t0);

/* requestVideoFrameCallback */
const video = $<HTMLVideoElement>('#video');
if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
  const onFrame: VideoFrameRequestCallback = (_now, meta) => {
    $('#rvfc').textContent = `presentedFrames: ${meta.presentedFrames}\nmediaTime: ${meta.mediaTime.toFixed(3)} s\nsize: ${meta.width}×${meta.height}`;
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback(onFrame);
} else $('#rvfc').textContent = 'requestVideoFrameCallback is not supported in this browser.';
video.play().catch(() => {});

/* IntersectionObserver */
const list = $('#io-list');
list.innerHTML = Array.from({ length: 12 }, (_, i) => `<div data-i="${i + 1}">Item ${i + 1}</div>`).join('');
const log: string[] = [];
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      e.target.classList.toggle('in', e.isIntersecting);
      log.unshift(`${e.isIntersecting ? 'enter' : 'leave'} #${(e.target as HTMLElement).dataset.i} ratio=${e.intersectionRatio.toFixed(2)}`);
    }
    $('#io-log').textContent = log.slice(0, 4).join('\n');
  },
  { root: list, threshold: 0.5 },
);
list.querySelectorAll('div').forEach((el) => io.observe(el));

/* ResizeObserver */
const ro = new ResizeObserver(([entry]) => {
  const { inlineSize: w, blockSize: h } = entry.contentBoxSize[0];
  $('#ro-text').style.fontSize = `${Math.min(w / 6, h / 1.6)}px`;
  $('#ro').textContent = `content box: ${Math.round(w)} × ${Math.round(h)} px`;
});
ro.observe($('#resizable'));

/* Page Visibility: rAF stops in hidden tabs; timers keep running (throttled) */
let hiddenAt = 0, rafWhileHidden = 0, timerWhileHidden = 0;
const countRaf = () => { if (document.hidden) rafWhileHidden++; requestAnimationFrame(countRaf); };
requestAnimationFrame(countRaf);
setInterval(() => { if (document.hidden) timerWhileHidden++; }, 100);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = performance.now();
    rafWhileHidden = timerWhileHidden = 0;
  } else {
    const s = ((performance.now() - hiddenAt) / 1000).toFixed(1);
    $('#vis').textContent = `Hidden for ${s} s.\nrAF callbacks while hidden: ${rafWhileHidden}\nsetInterval(100ms) ticks while hidden: ${timerWhileHidden}`;
  }
});

/* scroll vs scrollend */
let s = 0, se = 0;
const scroller = $('#scroller');
const seOut = () => ($('#se').textContent = `scroll events: ${s} · scrollend events: ${se}${'onscrollend' in window ? '' : '\n(scrollend not supported here)'}`);
scroller.addEventListener('scroll', () => { s++; seOut(); });
scroller.addEventListener('scrollend', () => { se++; seOut(); });

/* prefers-reduced-motion */
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const rmOut = () => ($('#rm').textContent = `matchMedia('(prefers-reduced-motion: reduce)').matches = ${mq.matches}\n${mq.matches ? '→ use fades / shorter distances instead of big motion' : '→ full motion'}`);
mq.addEventListener('change', rmOut);
rmOut();
