import type { Branch } from './types';

export const foundations: Branch = {
  key: 'foundations',
  title: 'L · Foundations (Level 0 / Level 1)',
  blurb: 'How the browser produces a frame: refresh rate and frame budget, the main thread vs the compositor, the timing and observer APIs every animation relies on, and rendering off the main thread.',
  demos: [
    {
      id: 'L.1',
      path: 'demos/foundations/frame-loop/',
      title: 'Frame loop, refresh rate & jank',
      covers: ['GPU / display refresh', 'frame budget', 'requestAnimationFrame()', 'time-based vs frame-based motion'],
      try: [
        'Read your measured refresh rate and frame budget in the first card.',
        'Click <b>Block 120 ms once</b> and watch the spike in the frame-time graph and the hitch in the ball.',
        'Toggle <b>Add 20 ms work per frame</b>: every frame blows the budget.',
        'Compare the <code>setInterval</code> ball with the <code>requestAnimationFrame</code> ball, and the frame-based ball with the time-based one.',
      ],
      notice: [
        'At 60 Hz you have 16.7 ms per frame; at 120 Hz only 8.3 ms. Anything over the line is a dropped frame.',
        'rAF fires once per display refresh; setInterval is not synced to the display, so it stutters.',
        'Frame-based motion runs faster on a 120 Hz screen; time-based motion (px × dt) looks the same everywhere.',
      ],
    },
    {
      id: 'L.2',
      path: 'demos/foundations/compositor/',
      title: 'Main thread vs compositor thread',
      covers: ['compositor thread', 'transform / opacity', 'will-change & layers', 'layout thrashing'],
      try: [
        'Click <b>Block main thread 2 s</b> while the three boxes move.',
        'Open DevTools → More tools → Rendering → tick <b>Paint flashing</b> and <b>Layer borders</b>, then watch each box.',
        'In the thrashing card, run <b>Interleaved</b> then <b>Batched</b> and compare the timings.',
      ],
      notice: [
        'The CSS <code>transform</code> box keeps moving during the block: it runs on the compositor thread.',
        'The <code>left</code> box and the JS-driven box freeze: they need the main thread every frame.',
        'Interleaving reads (offsetWidth) and writes (style) forces a layout per element; batching does one.',
      ],
    },
    {
      id: 'L.3',
      path: 'demos/foundations/platform-apis/',
      title: 'Timing & observer APIs',
      covers: ['document.timeline', 'element.getAnimations()', 'requestVideoFrameCallback()', 'IntersectionObserver', 'ResizeObserver', 'Page Visibility', 'scrollend', 'prefers-reduced-motion'],
      try: [
        'Watch <code>getAnimations()</code> list the CSS animation and transition running on the box (hover it).',
        'Scroll the observer list and watch entries log in and out.',
        'Drag the corner of the resizable box.',
        'Switch to another tab for a few seconds, then come back and read the Page Visibility card.',
        'Scroll the small scroller and stop: <code>scrollend</code> fires once.',
        'Toggle reduced motion in DevTools → Rendering → “Emulate CSS prefers-reduced-motion”.',
      ],
      notice: [
        'rAF stops in hidden tabs (0 ticks) while setInterval keeps running (throttled).',
        'requestVideoFrameCallback gives the exact media time of each presented video frame.',
        'The reduced-motion readout updates live, without a reload.',
      ],
    },
    {
      id: 'L.4',
      path: 'demos/foundations/offscreen-canvas/',
      title: 'OffscreenCanvas in a Web Worker',
      covers: ['OffscreenCanvas', 'Web Workers', 'transferControlToOffscreen()'],
      try: ['Both canvases animate the same particles. Click <b>Block main thread 2 s</b>.'],
      notice: ['The worker canvas keeps animating; the main-thread canvas freezes until the block ends.'],
    },
  ],
};
