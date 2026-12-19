import { $, $$, support } from '@lab/util';

const ok = support('#support', 'ScrollTimeline' in window, 'ScrollTimeline / ViewTimeline', 'The animations run on time instead.');

// Page progress bar on a ScrollTimeline of the document scroller.
const scrollTL: AnimationTimeline = ok ? new ScrollTimeline({ source: document.documentElement, axis: 'block' }) : document.timeline;
$('#bar').animate({ scale: ['0 1', '1 1'] }, { fill: 'both', timeline: scrollTL, ...(ok ? {} : { duration: 2000 }) });

// Each card gets a ViewTimeline, with the range limited to its entry phase.
if (ok) {
  for (const el of $$('.vt-item')) {
    const timeline = new ViewTimeline({ subject: el, axis: 'block' });
    el.animate(
      { opacity: [0, 1], translate: ['0 100px', '0 0'], rotate: ['-6deg', '0deg'] },
      // via unknown: Needle Engine's typings (C2.17) declare their own global ViewTimeline shape
      { fill: 'both', timeline, rangeStart: 'entry 0%', rangeEnd: 'entry 100%' } as unknown as KeyframeAnimationOptions,
    );
  }
}

// One animation, moved between the document timeline and the scroll timeline at runtime.
const anim = $('#swapper').animate({ rotate: ['0deg', '360deg'], borderRadius: ['14px', '50%', '14px'] }, { duration: 3000, iterations: Infinity });
let onScroll = false;
$('#swap').addEventListener('click', () => {
  if (!ok) return;
  onScroll = !onScroll;
  anim.timeline = onScroll ? scrollTL : document.timeline;
  if (!onScroll) anim.play();
  $('#which').textContent = onScroll ? 'the page ScrollTimeline: scroll to rotate it' : 'the document timeline';
});
