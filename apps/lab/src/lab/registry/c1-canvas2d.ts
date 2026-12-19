import type { Branch } from './types';

export const c1: Branch = {
  key: 'c1',
  title: 'C1 · Canvas 2D',
  blurb: 'An immediate-mode drawing API: you clear and repaint every frame, and the browser keeps no scene of your shapes. Browsers usually GPU-accelerate it, but you get no shaders. Libraries add a scene graph, hit testing and tweening on top.',
  demos: [
    {
      id: 'C1.1', path: 'demos/c1-canvas/raw/', title: 'Raw Canvas 2D: loop, DPR, particles',
      covers: ['requestAnimationFrame loop with delta time', 'devicePixelRatio sizing', 'clear vs. motion trails', 'particle system', "globalCompositeOperation 'lighter'"],
      try: [
        'Click and drag on the canvas to emit particles.',
        'Toggle trails and additive blending. Raise the particle count and watch the FPS meter.',
        'Toggle “Match devicePixelRatio” off on a high-DPI screen: the canvas gets blurry.',
      ],
      notice: [
        'The canvas keeps no shapes: every frame is cleared and fully redrawn from your own data.',
        'Trails are a cheap trick: instead of clearing, paint a translucent rectangle over the last frame.',
      ],
    },
    {
      id: 'C1.2', path: 'demos/c1-canvas/generative/', title: 'Generative: simplex noise flow field',
      covers: ['simplex-noise', 'flow fields', 'thousands of particles', 'seeded randomness'],
      tags: ['gpu'],
      try: ['Change the noise scale, speed and particle count. Press New seed.', 'Toggle “Show field” to see the vectors.'],
      notice: ['Noise gives smooth randomness: nearby points get similar values, so particles flow instead of jitter.'],
    },
    {
      id: 'C1.3', path: 'demos/c1-canvas/p5/', title: 'p5.js',
      covers: ['p5.js 2 instance mode', 'setup / draw', 'noise()', 'mouse input', 'WEBGL mode'],
      try: ['Move the mouse over the sketch. Switch between 2D and WEBGL mode.'],
      notice: ['p5 is built for creative coding and teaching: a global-feeling API (<code>circle()</code>, <code>fill()</code>) with a draw loop.'],
    },
    {
      id: 'C1.4', path: 'demos/c1-canvas/paper/', title: 'Paper.js',
      covers: ['vector scene graph on canvas', 'onFrame', 'path segments & smoothing', 'hit testing & dragging'],
      try: ['Watch the wave. Drag the points of the blob. Click empty space to add a point.'],
      notice: ['Paper.js keeps real vector objects (paths with segments and handles) and redraws them for you.'],
    },
    {
      id: 'C1.5', path: 'demos/c1-canvas/konva/', title: 'Konva',
      covers: ['Stage / Layer / Shape', 'Konva.Tween', 'Konva.Animation', 'drag & drop', 'shape caching & filters'],
      try: ['Drag shapes around. Click a shape to tween it. Toggle the blur filter.'],
      notice: ['Konva redraws only the layer that changed. Interactive parts and static parts can live on different layers (different canvases).'],
    },
    {
      id: 'C1.6', path: 'demos/c1-canvas/fabric/', title: 'Fabric.js',
      covers: ['interactive objects (select, scale, rotate)', 'object.animate()', 'util.animate', 'easing'],
      try: ['Select, move, scale and rotate objects. Press the animate buttons.'],
      notice: ['Fabric is an editor toolkit: selection handles and object serialization come built in.'],
    },
    {
      id: 'C1.7', path: 'demos/c1-canvas/two-zdog/', title: 'Two.js & Zdog',
      covers: ['Two.js renderer switch (SVG / Canvas / WebGL)', 'Zdog pseudo-3D', 'drag to rotate'],
      try: ['Switch the Two.js renderer and inspect the element in DevTools. Drag the Zdog model.'],
      notice: ['Two.js draws the same scene to three backends. Zdog fakes 3D with flat shapes sorted by depth.'],
    },
    {
      id: 'C1.8', path: 'demos/c1-canvas/createjs/', title: 'CreateJS (EaselJS + TweenJS)', tags: ['legacy'],
      covers: ['EaselJS display list', 'CreateJS TweenJS', 'Ticker'],
      try: ['Click the shapes.'],
      notice: ['CreateJS was the Flash-to-HTML5 bridge (Adobe Animate still exports it). It is no longer actively developed.'],
    },
    {
      id: 'C1.9', path: 'demos/c1-canvas/sprites/', title: 'Sprite sheets & scroll-scrubbed image sequences',
      covers: ['sprite sheet with drawImage', 'frame rate vs. display rate', 'image sequence preloading', 'scroll-scrubbed frames (Apple-style)'],
      try: ['Change the sprite FPS.', 'Scroll the tall section: the canvas plays an image sequence as you scroll.'],
      notice: [
        'Sprite frames advance on their own clock, independent of the display refresh rate.',
        'Image sequences decode faster than seeking a video; Apple product pages use this technique.',
      ],
    },
  ],
};
