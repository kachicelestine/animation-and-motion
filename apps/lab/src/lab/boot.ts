/**
 * Loaded by every demo page. Adds the lab bar: page id and title, a guide drawer
 * (what to try and what to notice), an FPS meter, test verdict buttons and prev/next.
 * The bar lives in a shadow root, so demo CSS can't break it and it can't break demos.
 */
import { allDemos, findDemo } from './registry';
import { loadResults, saveResult, type Verdict } from './results';
import type { Demo } from './registry/types';

const TAG_LABEL: Record<string, string> = {
  chromium: 'Chrome/Edge only',
  experimental: 'Experimental',
  legacy: 'Legacy',
  'at-risk': 'At risk',
  network: 'Needs internet',
  permission: 'Asks permission',
  gpu: 'GPU heavy',
  webgpu: 'WebGPU',
  xr: 'WebXR',
  external: 'External tool',
  'multi-page': 'Multi-page',
};

class LabBar extends HTMLElement {
  #demo: Demo | undefined;
  #fpsOn = false;
  #root = this.attachShadow({ mode: 'open' });

  connectedCallback() {
    this.#demo = findDemo(location.pathname);
    this.#render();
    window.addEventListener('lab:results', () => this.#renderVerdict());
    window.addEventListener('keydown', (e) => this.#onKey(e));
    if (sessionStorage.getItem('lab:guide') === 'open') this.#toggleGuide(true);
    if (sessionStorage.getItem('lab:fps') === 'on') this.#toggleFps(true);
  }

  #render() {
    const d = this.#demo;
    const list = allDemos();
    const i = d ? list.indexOf(d) : -1;
    const prev = i > 0 ? list[i - 1] : undefined;
    const next = i >= 0 && i < list.length - 1 ? list[i + 1] : undefined;
    const tags = (d?.tags ?? []).map((t) => `<span class="tag t-${t}">${TAG_LABEL[t] ?? t}</span>`).join('');
    const src = d ? `vscode://file/${__LAB_ROOT__}/${d.path}${d.src ?? 'main.ts'}` : '#';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.#root.innerHTML = `
      <style>${CSS}</style>
      <div class="bar" part="bar">
        <a class="home" href="/" title="Back to the atlas (A)">◆ Atlas</a>
        <span class="id">${d?.id ?? '?'}</span>
        <span class="title">${d?.title ?? document.title}</span>
        <span class="tags">${tags}</span>
        <span class="grow"></span>
        <span class="rm ${reduced ? 'on' : ''}" title="Your OS / DevTools prefers-reduced-motion setting. Emulate it in DevTools → Rendering.">reduced motion: ${reduced ? 'ON' : 'off'}</span>
        <button class="fps-btn" title="FPS meter (F)">FPS</button>
        <span class="fps" hidden></span>
        <button class="guide-btn" title="What to try (G)">Guide</button>
        <span class="verdict">
          <button data-v="pass" title="Works (1)">✓</button>
          <button data-v="fail" title="Broken (2)">✗</button>
          <button data-v="skip" title="Can't test here (3)">–</button>
        </span>
        <a class="src" href="${src}" title="Open source in VS Code">{ }</a>
        <a class="nav" href="${prev ? '/' + prev.path : '/'}" title="Previous demo (P)">‹</a>
        <a class="nav" href="${next ? '/' + next.path : '/'}" title="Next demo (N)">›</a>
      </div>
      <aside class="guide" hidden>
        ${
          d
            ? `<h3>Try this</h3><ol>${d.try.map((t) => `<li>${t}</li>`).join('')}</ol>
               <h3>What to notice</h3><ul>${d.notice.map((t) => `<li>${t}</li>`).join('')}</ul>
               <h3>Covers</h3><p class="covers">${d.covers.join(' · ')}</p>
               <label class="note">Note for your report<textarea rows="2" placeholder="Optional: what broke, browser quirks…"></textarea></label>`
            : '<p>This page is not in the registry.</p>'
        }
        <p class="keys">Keys: <b>G</b> guide · <b>F</b> FPS · <b>N</b>/<b>P</b> next/prev · <b>1</b> works · <b>2</b> broken · <b>3</b> skip · <b>A</b> atlas</p>
      </aside>`;

    const $ = <T extends Element>(s: string) => this.#root.querySelector(s) as T;
    $('.guide-btn').addEventListener('click', () => this.#toggleGuide());
    $('.fps-btn').addEventListener('click', () => this.#toggleFps());
    this.#root.querySelectorAll<HTMLButtonElement>('.verdict button').forEach((b) =>
      b.addEventListener('click', () => this.#setVerdict(b.dataset.v as Verdict)),
    );
    const note = this.#root.querySelector<HTMLTextAreaElement>('textarea');
    if (note && d) {
      note.value = loadResults()[d.id]?.note ?? '';
      note.addEventListener('change', () => {
        const r = loadResults()[d.id];
        saveResult(d.id, r?.verdict ?? 'skip', note.value);
      });
      note.addEventListener('keydown', (e) => e.stopPropagation());
    }
    this.#renderVerdict();
  }

  #renderVerdict() {
    if (!this.#demo) return;
    const r = loadResults()[this.#demo.id];
    this.#root.querySelectorAll<HTMLButtonElement>('.verdict button').forEach((b) => {
      b.classList.toggle('active', r?.verdict === b.dataset.v);
    });
  }

  #setVerdict(v: Verdict) {
    if (!this.#demo) return;
    const current = loadResults()[this.#demo.id];
    const note = this.#root.querySelector<HTMLTextAreaElement>('textarea')?.value;
    saveResult(this.#demo.id, current?.verdict === v ? null : v, note);
  }

  #toggleGuide(force?: boolean) {
    const g = this.#root.querySelector<HTMLElement>('.guide')!;
    g.hidden = force === undefined ? !g.hidden : !force;
    sessionStorage.setItem('lab:guide', g.hidden ? 'closed' : 'open');
  }

  #toggleFps(force?: boolean) {
    this.#fpsOn = force ?? !this.#fpsOn;
    sessionStorage.setItem('lab:fps', this.#fpsOn ? 'on' : 'off');
    const el = this.#root.querySelector<HTMLElement>('.fps')!;
    el.hidden = !this.#fpsOn;
    if (!this.#fpsOn) return;
    // Count frames per second and report the longest frame: long frames are what you feel as jank.
    let frames = 0;
    let worst = 0;
    let last = performance.now();
    let windowStart = last;
    const tick = (now: number) => {
      if (!this.#fpsOn) return;
      frames++;
      worst = Math.max(worst, now - last);
      last = now;
      if (now - windowStart >= 1000) {
        const fps = Math.round((frames * 1000) / (now - windowStart));
        el.textContent = `${fps} fps · worst ${worst.toFixed(0)}ms`;
        el.classList.toggle('bad', worst > 34);
        frames = 0;
        worst = 0;
        windowStart = now;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  #onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement | null;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const list = allDemos();
    const i = this.#demo ? list.indexOf(this.#demo) : -1;
    const go = (d?: Demo) => (location.href = d ? '/' + d.path : '/');
    switch (e.key.toLowerCase()) {
      case 'g': this.#toggleGuide(); break;
      case 'f': this.#toggleFps(); break;
      case 'n': go(list[i + 1]); break;
      case 'p': go(list[i - 1]); break;
      case 'a': go(); break;
      case '1': this.#setVerdict('pass'); break;
      case '2': this.#setVerdict('fail'); break;
      case '3': this.#setVerdict('skip'); break;
    }
  }
}

const CSS = /* css */ `
  :host { all: initial; }
  .bar {
    position: fixed; inset: 0 0 auto 0; z-index: 2147483000; height: 36px;
    display: flex; align-items: center; gap: 8px; padding: 0 10px;
    font: 500 12px/1 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    color: #e7e9ee; background: rgba(12, 14, 18, .88); backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(255,255,255,.08); box-sizing: border-box;
  }
  a, button { color: inherit; font: inherit; text-decoration: none; }
  button, .nav, .src, .home {
    background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1);
    border-radius: 6px; padding: 5px 8px; cursor: pointer; white-space: nowrap;
  }
  button:hover, .nav:hover, .src:hover, .home:hover { background: rgba(255,255,255,.14); }
  .id { font-weight: 700; color: #8ab4ff; font-variant-numeric: tabular-nums; }
  .title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 32vw; }
  .tags { display: flex; gap: 4px; overflow: hidden; }
  .tag { padding: 3px 6px; border-radius: 99px; background: #2a2f3a; color: #c9cfdb; font-size: 11px; white-space: nowrap; }
  .t-chromium, .t-experimental { background: #3b2f12; color: #ffd27a; }
  .t-legacy, .t-at-risk { background: #3a1f24; color: #ff9fae; }
  .t-network, .t-permission, .t-xr, .t-external { background: #13303a; color: #8fe3ff; }
  .t-gpu, .t-webgpu { background: #2a2140; color: #c5a8ff; }
  .grow { flex: 1; }
  .rm { opacity: .6; white-space: nowrap; }
  .rm.on { opacity: 1; color: #7dffb0; }
  .fps { font-variant-numeric: tabular-nums; color: #7dffb0; min-width: 120px; }
  .fps.bad { color: #ff8a8a; }
  .verdict { display: flex; gap: 2px; }
  .verdict button.active[data-v="pass"] { background: #1f6b3a; border-color: #2f9e57; }
  .verdict button.active[data-v="fail"] { background: #7a2430; border-color: #b8394a; }
  .verdict button.active[data-v="skip"] { background: #4a4f5c; }
  .guide {
    position: fixed; top: 44px; right: 10px; z-index: 2147483000; width: min(420px, calc(100vw - 20px));
    max-height: calc(100vh - 60px); overflow: auto; box-sizing: border-box;
    padding: 14px 16px; border-radius: 12px; background: rgba(16, 18, 24, .96);
    border: 1px solid rgba(255,255,255,.1); box-shadow: 0 20px 60px rgba(0,0,0,.5);
    font: 400 13px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: #dfe3ea;
  }
  .guide h3 { margin: 10px 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #8ab4ff; }
  .guide h3:first-child { margin-top: 0; }
  .guide ol, .guide ul { margin: 0; padding-left: 20px; }
  .guide li { margin: 3px 0; }
  .guide code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; background: #262b36; padding: 1px 4px; border-radius: 4px; }
  .covers { color: #aab2c0; margin: 0; }
  .note { display: block; margin-top: 10px; color: #aab2c0; }
  textarea { display: block; width: 100%; margin-top: 4px; box-sizing: border-box; background: #0c0e12; color: #e7e9ee; border: 1px solid #333a47; border-radius: 6px; font: inherit; padding: 6px; }
  .keys { color: #7f8899; font-size: 12px; margin: 10px 0 0; }
  @media (max-width: 760px) { .tags, .rm, .title { display: none; } }
`;

customElements.define('lab-bar', LabBar);
const mount = () => document.body.append(document.createElement('lab-bar'));
if (document.body) mount();
else document.addEventListener('DOMContentLoaded', mount, { once: true });
