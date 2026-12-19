import type { Branch } from './types';

export const a2: Branch = {
  key: 'a2',
  title: 'A2 · Web Animations API',
  blurb: 'The same engine as CSS animations, driven from JavaScript: create, scrub, reverse, chain and commit animations, and attach them to scroll timelines.',
  demos: [
    {
      id: 'A2.1', path: 'demos/a2-waapi/basics/', title: 'element.animate() & the Animation object',
      covers: ['element.animate()', 'play / pause / reverse', 'playbackRate', 'currentTime scrubbing', 'finished promise', 'KeyframeEffect', 'commitStyles()', 'composite: add / accumulate'],
      try: [
        'Use the transport buttons: play, pause, reverse, speed. Drag the scrubber.',
        'Press <b>Run sequence</b>: three animations chained with <code>await animation.finished</code>.',
        'In the composite card, compare <code>replace</code>, <code>add</code> and <code>accumulate</code>.',
        'Press <b>Animate &amp; commit</b>, then <b>Cancel all</b>: the committed box keeps its final position.',
      ],
      notice: [
        'WAAPI animations show up in DevTools → Animations panel just like CSS ones.',
        '<code>composite: add</code> stacks on top of the existing transform instead of replacing it.',
        'Without <code>commitStyles()</code>, cancelling an animation snaps the element back.',
      ],
    },
    {
      id: 'A2.2', path: 'demos/a2-waapi/scroll-timelines/', title: 'ScrollTimeline & ViewTimeline from JS',
      covers: ['new ScrollTimeline()', 'new ViewTimeline()', 'rangeStart / rangeEnd', 'timeline swap at runtime'],
      try: ['Scroll the page.', 'Use <b>Switch timeline</b> to move the same animation between the document timeline (time) and a scroll timeline.'],
      notice: ['The same Animation object can run on time or on scroll; only its <code>timeline</code> changes.'],
    },
  ],
};
