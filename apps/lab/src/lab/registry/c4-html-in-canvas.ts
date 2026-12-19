import type { Branch } from './types';

export const c4: Branch = {
  key: 'c4',
  title: 'C4 · HTML-in-Canvas',
  blurb: 'An experimental WICG proposal (Chromium, behind a flag): a canvas lays out its child elements and draws them like images, in 2D, WebGL or WebGPU, while they stay real, accessible and interactive DOM. Both pages detect the API (two drafts so far) and fall back to plain DOM without it.',
  demos: [
    {
      id: 'C4.1', path: 'demos/c4-html-in-canvas/canvas-2d/', title: 'HTML-in-Canvas 2D: live DOM with canvas effects',
      covers: ['<canvas layoutsubtree> / content="drawable"', 'ctx.drawElementImage()', 'canvas paint event & requestPaint()', 'canvas transforms and clipping applied to HTML', 'hit testing where the element is drawn'],
      tags: ['chromium', 'experimental'],
      try: ['Read the support table: without the flag the form is shown as ordinary DOM.', 'With the flag on: type your name, drag the hue slider and click the button while the form wobbles.', 'Switch the effect to "glitch slices" and "reflection".'],
      notice: ['The form stays usable while the canvas draws it rotated or sliced: clicks land where it is drawn.', 'The canvas redraws on its paint event, which fires when the HTML changes (typing, the CSS spinner).'],
    },
    {
      id: 'C4.2', path: 'demos/c4-html-in-canvas/webgl-texture/', title: 'HTML-in-Canvas WebGL: HTML as a texture',
      covers: ['gl.texElementSubImage2D() / texElementImage2D()', 'GPUQueue.drawElementImageToTexture() (detected)', 'live CSS animation in a texture', 'fallback: redrawing the UI by hand with Canvas 2D'],
      tags: ['chromium', 'experimental', 'gpu'],
      try: ['Change the headline and the hue: the flag updates.', 'Without the flag, compare the flag (Canvas 2D fillText redraw) with the real HTML panel below it.'],
      notice: ['With the API, the texture is the real HTML: wrapping, fonts and the CSS animation come for free.', 'In 3D the browser cannot know where the element is drawn, so it is not clickable unless the page maps pointer events itself.'],
    },
  ],
};
