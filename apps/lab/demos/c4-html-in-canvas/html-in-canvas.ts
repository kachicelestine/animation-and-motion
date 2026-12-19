/**
 * Feature detection and small wrappers for HTML-in-Canvas (WICG proposal, experimental in Chromium).
 * The API changed between drafts, so this supports both:
 *
 *   first Chromium draft                        current explainer (github.com/WICG/html-in-canvas)
 *   <canvas layoutsubtree>                      <canvas content="drawable"> + `drawable` on children
 *   ctx.drawElementImage() returns a DOMMatrix  ctx.drawElementImage() returns nothing and updates
 *     for element.style.transform (hit testing)   the element's hit-test geometry itself
 *   gl.texElementImage2D(...)                   gl.texElementSubImage2D(...)
 *   queue.copyElementImageToTexture(...)        queue.drawElementImageToTexture(...)
 *   canvas.onpaint / canvas.requestPaint()      (same)
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- the API is not in TypeScript's DOM types yet */
const proto2d = (globalThis.CanvasRenderingContext2D?.prototype ?? {}) as any;
const protoGL = (globalThis.WebGL2RenderingContext?.prototype ?? {}) as any;
const protoQueue = ((globalThis as any).GPUQueue?.prototype ?? {}) as any;
const protoCanvas = (globalThis.HTMLCanvasElement?.prototype ?? {}) as any;

export const features = {
  drawElementImage: typeof proto2d.drawElementImage === 'function' || typeof proto2d.drawElement === 'function',
  updateElementGeometry: typeof proto2d.updateElementGeometry === 'function',
  requestPaint: typeof protoCanvas.requestPaint === 'function',
  webgl: typeof protoGL.texElementSubImage2D === 'function' || typeof protoGL.texElementImage2D === 'function',
  webgpu: typeof protoQueue.drawElementImageToTexture === 'function' || typeof protoQueue.copyElementImageToTexture === 'function',
};

export const draft = features.updateElementGeometry || typeof protoGL.texElementSubImage2D === 'function' ? 'current explainer' : features.drawElementImage ? 'first Chromium draft' : 'none';

/** One line per API piece, for the support table on the page. */
export function supportRows(): [string, boolean][] {
  return [
    ['2D: ctx.drawElementImage()', features.drawElementImage],
    ['canvas.requestPaint() / onpaint', features.requestPaint],
    ['2D: ctx.updateElementGeometry() (hit testing, current draft)', features.updateElementGeometry],
    ['WebGL: texElementSubImage2D / texElementImage2D', features.webgl],
    ['WebGPU: drawElementImageToTexture / copyElementImageToTexture', features.webgpu],
  ];
}

export function renderSupportTable(host: HTMLElement) {
  host.innerHTML = '';
  for (const [name, ok] of supportRows()) {
    const row = document.createElement('div');
    row.className = `support ${ok ? 'ok' : 'no'}`;
    row.textContent = `${ok ? '✓' : '✗'} ${name}`;
    host.append(row);
  }
  const which = document.createElement('div');
  which.className = 'support info';
  which.textContent = `API version detected: ${draft}.`;
  host.append(which);
}

/**
 * Lets the canvas lay out its children (without painting them) so they can be drawn into it.
 * Sets the attributes of both drafts; browsers ignore the ones they don't know.
 */
export function enableLayout(canvas: HTMLCanvasElement) {
  canvas.setAttribute('layoutsubtree', '');
  canvas.setAttribute('content', 'drawable');
  for (const child of Array.from(canvas.children)) child.setAttribute('drawable', '');
}

/**
 * Draws a child element of the canvas. In the first draft the returned matrix must be applied to the
 * element's CSS transform so clicks land where it was drawn; the current draft does that itself.
 */
export function drawElement(ctx: CanvasRenderingContext2D, el: Element, x: number, y: number, w?: number, h?: number) {
  const c = ctx as any;
  const fn = (c.drawElementImage ?? c.drawElement) as (...args: unknown[]) => unknown;
  const result = w !== undefined && h !== undefined ? fn.call(ctx, el, x, y, w, h) : fn.call(ctx, el, x, y);
  if (result instanceof DOMMatrix && el instanceof HTMLElement) el.style.transform = result.toString();
}

/** Uploads a child element of the canvas into the currently bound TEXTURE_2D, allocating it at w×h. */
export function texElement(gl: WebGL2RenderingContext, el: Element, w: number, h: number, allocated: { w: number; h: number }) {
  const g = gl as any;
  if (typeof g.texElementSubImage2D === 'function') {
    if (allocated.w !== w || allocated.h !== h) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      allocated.w = w;
      allocated.h = h;
    }
    g.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el, { width: w, height: h });
  } else {
    g.texElementImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  }
}

/**
 * Calls `draw` whenever the canvas children change (the paint event), and every frame while
 * `animate()` returns true. Falls back to requestAnimationFrame where requestPaint is missing.
 */
export function onPaint(canvas: HTMLCanvasElement, draw: () => void, animate: () => boolean) {
  const c = canvas as any;
  if (features.requestPaint) {
    c.onpaint = () => {
      draw();
      if (animate()) c.requestPaint();
    };
    c.requestPaint();
    return { kick: () => c.requestPaint() };
  }
  let id = 0;
  const frame = () => {
    draw();
    id = animate() ? requestAnimationFrame(frame) : 0;
  };
  id = requestAnimationFrame(frame);
  return { kick: () => { if (!id) id = requestAnimationFrame(frame); } };
}

export const HOW_TO_ENABLE = 'HTML-in-Canvas is not enabled in this browser. It is an experimental proposal (a Chromium origin trial). To try it locally in Chrome or Edge, open chrome://flags, enable "Experimental Web Platform features" (or a "canvas draw element" flag if your build lists one), and restart. Until then this page shows the same HTML as ordinary DOM.';
