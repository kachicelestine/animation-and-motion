import type { Branch } from './types';

export const b: Branch = {
  key: 'b',
  title: 'B · SVG',
  blurb: 'Vector shapes that live in the DOM: you can style them with CSS, script them, and inspect them in DevTools. Covers SMIL, CSS/WAAPI on SVG, path morphing, line drawing, motion paths, D3 data transitions, filter effects and Lottie.',
  demos: [
    {
      id: 'B.1', path: 'demos/b-svg/native/', title: 'Native SVG animation: SMIL, CSS, WAAPI, d: path()',
      covers: ['SMIL <animate>, <animateTransform>, <animateMotion>', 'CSS transforms on SVG (transform-box)', 'stroke-dasharray line drawing', 'pathLength="1"', 'CSS d: path() morphing', 'WAAPI on SVG'],
      try: [
        'Watch the SMIL row: those animations are declared in the SVG markup itself.',
        'Press Draw to replay the line drawing, and Morph to switch shapes with CSS <code>d: path()</code>.',
        'Hover the icons in the last card.',
      ],
      notice: [
        'SMIL still works everywhere and needs no CSS or JS, but it can’t be controlled well from outside.',
        '<code>pathLength="1"</code> lets you write <code>stroke-dasharray: 1</code> no matter how long the path really is.',
        'CSS <code>d: path()</code> morphing needs both paths to have the same commands. Safari doesn’t support it.',
      ],
    },
    {
      id: 'B.2', path: 'demos/b-svg/gsap/', title: 'GSAP MorphSVG, DrawSVG, MotionPath',
      covers: ['MorphSVGPlugin', 'DrawSVGPlugin', 'MotionPathPlugin (autoRotate, alignOrigin)', 'MotionPathHelper'],
      try: [
        'Morph between shapes that have different numbers of points.',
        'Drag the draw range sliders.',
        'Press Edit path, then drag the path’s points: the rocket follows the new path.',
      ],
      notice: [
        'MorphSVG adds points so any two shapes can morph. CSS <code>d: path()</code> can’t do that.',
        'DrawSVG animates a <em>segment</em> (start and end), not just a length.',
      ],
    },
    {
      id: 'B.3', path: 'demos/b-svg/libraries/', title: 'SVG.js, Flubber, KUTE.js, Vivus, Snap.svg',
      covers: ['SVG.js (@svgdotjs/svg.js)', 'Flubber shape interpolation', 'KUTE.js', 'Vivus line drawing', 'Snap.svg'],
      try: ['Run each card. Compare how each library describes the same kind of animation.'],
      notice: [
        'SVG.js is the actively maintained one. KUTE.js, Vivus and Snap.svg are shown for completeness.',
        'Flubber only computes in-between shapes; you choose the animation loop.',
      ],
    },
    {
      id: 'B.4', path: 'demos/b-svg/d3/', title: 'D3 transitions',
      covers: ['selection.join (enter / update / exit)', 'transition().duration().ease()', 'attrTween / custom interpolators', 'chained transitions', 'd3.interpolatePath-style arc tween'],
      try: ['Press Shuffle data and Add/Remove a bar. Toggle the sort.', 'Change the donut data.'],
      notice: [
        'D3 transitions start from whatever the DOM shows now, so you can interrupt them at any time without a jump.',
        'Donut arcs need a custom tween: interpolating the angles, not the path strings.',
      ],
    },
    {
      id: 'B.5', path: 'demos/b-svg/filters/', title: 'SVG filters: turbulence, displacement, gooey',
      covers: ['feTurbulence + feDisplacementMap', 'gooey (feGaussianBlur + feColorMatrix)', 'feMorphology', 'animating filter attributes', 'CSS filter: url(#id) on HTML'],
      tags: ['gpu'],
      try: ['Hover the image card to ripple it. Move the gooey blobs. Drag the sliders.'],
      notice: [
        'SVG filters work on HTML elements too, through CSS <code>filter: url(#id)</code>.',
        'Filters re-render every frame they change and can be expensive. Watch the FPS meter on a large element.',
      ],
    },
    {
      id: 'B.6', path: 'demos/b-svg/lottie/', title: 'Lottie: lottie-web & dotLottie',
      covers: ['lottie-web (svg / canvas / html renderers)', 'dotLottie (ThorVG in WebAssembly)', 'dotLottie WebGL and WebGPU renderers', 'segments, speed, direction, frame scrubbing'],
      tags: ['webgpu'],
      try: ['Switch renderers. Scrub the frame slider. Change speed and direction.'],
      notice: [
        'Same JSON file, different renderers: lottie-web builds DOM/SVG nodes; dotLottie rasterizes in WASM and draws to a canvas.',
        'The animation is hand-written JSON in this folder, so the demo works offline.',
      ],
    },
  ],
};
