/** Small helpers shared by demos. Nothing here is animation-library specific. */

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
};
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Show a support banner inside `el` and return whether the feature is available.
 * Demos call this instead of throwing, so unsupported browsers get an explanation, not an error.
 */
export function support(el: Element | string, ok: boolean, name: string, hint = ''): boolean {
  const host = typeof el === 'string' ? $(el) : el;
  const div = document.createElement('div');
  div.className = `support ${ok ? 'ok' : 'no'}`;
  div.textContent = ok ? `✓ ${name} is supported in this browser.` : `✗ ${name} is not supported here. ${hint}`;
  host.prepend(div);
  return ok;
}

export function info(el: Element | string, text: string) {
  const host = typeof el === 'string' ? $(el) : el;
  const div = document.createElement('div');
  div.className = 'support info';
  div.textContent = text;
  host.prepend(div);
}

export const cssSupports = (decl: string) => CSS.supports(decl);

/**
 * Size a canvas to its CSS box × devicePixelRatio (capped). Returns a function that re-measures.
 * Capping DPR is one of the cheapest performance wins for full-screen canvas work.
 */
export function fitCanvas(canvas: HTMLCanvasElement, maxDpr = 2, onResize?: (w: number, h: number, dpr: number) => void) {
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const { width, height } = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    onResize?.(w, h, dpr);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  return resize;
}

/**
 * requestAnimationFrame loop with delta time in seconds (clamped so a background tab
 * doesn't produce one giant step). Returns a stop function.
 */
export function loop(fn: (dt: number, t: number) => void) {
  let id = 0;
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 15);
    last = now;
    fn(dt, now / 1000);
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}

/**
 * Like loop(), but only runs while `el` is on screen. An off-screen canvas shouldn't keep
 * burning CPU/GPU every frame. Returns a stop function.
 */
export function visibleLoop(el: Element, fn: (dt: number, t: number) => void) {
  let stop: (() => void) | null = null;
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !stop) stop = loop(fn);
    else if (!entry.isIntersecting && stop) { stop(); stop = null; }
  });
  io.observe(el);
  return () => { io.disconnect(); stop?.(); stop = null; };
}

/** Run `init` the first time `el` scrolls into view (lazy-init heavy demos). */
export function whenVisible(el: Element, init: () => void, rootMargin = '200px') {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      init();
    }
  }, { rootMargin });
  io.observe(el);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent smoothing: same feel at 60 Hz and 144 Hz. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** Block the main thread on purpose (used to show which animations survive jank). */
export function blockMainThread(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end) { /* busy wait */ }
}

/** Report a failure visibly on the page and in the console (so smoke tests see it). */
export function fail(el: Element | string, err: unknown) {
  const host = typeof el === 'string' ? $(el) : el;
  const div = document.createElement('div');
  div.className = 'support no';
  div.textContent = `Could not start: ${err instanceof Error ? err.message : String(err)}`;
  host.prepend(div);
  console.error(err);
}
