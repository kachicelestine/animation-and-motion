import { allDemos, branches } from '../lab/registry';
import type { Tag } from '../lab/registry/types';
import { browserName, clearResults, loadResults } from '../lab/results';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;

/* ---------- Capability check: tells the tester up front which demos will show fallbacks ---------- */
async function capabilities() {
  const c = document.createElement('canvas');
  const hasWebGPU = 'gpu' in navigator && !!(await (navigator as Navigator).gpu?.requestAdapter().catch(() => null));
  const xr = 'xr' in navigator
    ? await (navigator as any).xr.isSessionSupported('immersive-vr').catch(() => false)
    : false;
  const caps: [string, boolean, string][] = [
    ['WebGL 2', !!c.getContext('webgl2'), 'C2 demos'],
    ['WebGPU', hasWebGPU, 'C3 demos, engine toggles'],
    ['View Transitions (same-doc)', 'startViewTransition' in document, 'A1.9, A3.16'],
    ['View Transitions (cross-doc)', CSS.supports('selector(::view-transition)') && 'onpagereveal' in window, 'A1.10'],
    ['Element-scoped VT', 'startViewTransition' in HTMLElement.prototype, 'A1.11'],
    ['Scroll-driven animations', CSS.supports('animation-timeline: scroll()'), 'A1.6, A2.2'],
    ['Scroll-triggered animations', CSS.supports('timeline-trigger-name: --t') || CSS.supports('animation-trigger: --t play-forwards'), 'A1.7'],
    ['@starting-style', 'CSSStartingStyleRule' in window, 'A1.1, A1.12'],
    ['interpolate-size', CSS.supports('interpolate-size: allow-keywords'), 'A1.3, A1.12'],
    ['sibling-index()', CSS.supports('order: sibling-index()'), 'A1.5'],
    ['Houdini Paint API', 'paintWorklet' in CSS, 'A1.13'],
    ['HTML-in-Canvas', 'drawElementImage' in (CanvasRenderingContext2D.prototype as object), 'C4.1'],
    ['WebCodecs', 'VideoEncoder' in window, 'D.4'],
    ['WebXR immersive-vr', !!xr, 'E.1 (or use the emulator)'],
    ['OffscreenCanvas', 'OffscreenCanvas' in window, 'L.4'],
  ];
  $('#caps').innerHTML = caps
    .map(([name, ok, used]) => `<div class="cap ${ok ? 'ok' : 'no'}"><b>${ok ? '✓' : '✗'} ${name}</b><span>${used}</span></div>`)
    .join('') + `<div class="cap info"><b>${browserName()}</b><span>${navigator.platform || ''}</span></div>`;
}

/* ---------- Tree ---------- */
const TAGS: Tag[] = ['chromium', 'experimental', 'webgpu', 'gpu', 'network', 'permission', 'xr', 'external', 'legacy', 'at-risk', 'multi-page'];
const activeTags = new Set<Tag>();

function renderTree() {
  const q = $<HTMLInputElement>('#q').value.trim().toLowerCase();
  const results = loadResults();
  const html = branches
    .map((b) => {
      const demos = b.demos.filter((d) => {
        const hay = `${d.id} ${d.title} ${d.covers.join(' ')} ${(d.tags ?? []).join(' ')}`.toLowerCase();
        const tagOk = [...activeTags].every((t) => d.tags?.includes(t));
        return tagOk && (!q || hay.includes(q));
      });
      if (!demos.length) return '';
      const done = demos.filter((d) => results[d.id]).length;
      return `<section class="branch">
        <header><h2>${b.title}</h2><span class="muted">${done}/${demos.length} tested</span></header>
        <p class="muted blurb">${b.blurb}</p>
        <ol class="demo-list">${demos
          .map((d) => {
            const r = results[d.id];
            const tags = (d.tags ?? []).map((t) => `<span class="tag t-${t}">${t}</span>`).join('');
            return `<li class="demo ${r ? 'v-' + r.verdict : ''}">
              <a href="/${d.path}">
                <span class="did">${d.id}</span>
                <span class="dtitle">${d.title}</span>
                <span class="dtags">${tags}</span>
                <span class="dverdict">${r ? { pass: '✓', fail: '✗', skip: '–' }[r.verdict] : ''}</span>
              </a>
              <div class="covers">${d.covers.join(' · ')}</div>
              ${r?.note ? `<div class="note">“${r.note}”</div>` : ''}
            </li>`;
          })
          .join('')}</ol>
      </section>`;
    })
    .join('');
  $('#tree').innerHTML = html || '<p class="muted">No demos match.</p>';
}

function renderProgress() {
  const list = allDemos();
  const r = loadResults();
  const count = (v: string) => list.filter((d) => r[d.id]?.verdict === v).length;
  const pass = count('pass'), fail = count('fail'), skip = count('skip');
  const done = pass + fail + skip;
  $('#progress-text').textContent =
    `${done} of ${list.length} demos tested · ${pass} work · ${fail} broken · ${skip} skipped`;
  const pct = (n: number) => `${(n / list.length) * 100}%`;
  $('.bar-track .pass').style.width = pct(pass);
  $('.bar-track .fail').style.width = pct(fail);
  $('.bar-track .skip').style.width = pct(skip);
  const next = list.find((d) => !r[d.id]) ?? list[0];
  $<HTMLAnchorElement>('#start').href = '/' + next.path;
  $('#start').textContent = done === 0 ? `Start guided test → ${next.id}` : done < list.length ? `Continue → ${next.id} ${next.title}` : 'All tested ✓ (restart)';
}

function exportReport() {
  const r = loadResults();
  const lines = [`# Motion Lab test report`, ``, `Browser: ${browserName()} · ${new Date().toLocaleString()}`, ``];
  for (const b of branches) {
    lines.push(`## ${b.title}`, ``, `| ID | Demo | Result | Note |`, `|---|---|---|---|`);
    for (const d of b.demos) {
      const x = r[d.id];
      const v = x ? { pass: '✓ works', fail: '✗ broken', skip: '– skipped' }[x.verdict] : 'not tested';
      lines.push(`| ${d.id} | ${d.title} | ${v} | ${(x?.note ?? '').replace(/\|/g, '/')} |`);
    }
    lines.push('');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'motion-lab-report.md' });
  a.click();
  URL.revokeObjectURL(a.href);
}

$('#tag-filters').innerHTML = TAGS.map((t) => `<button class="btn tag-btn" data-tag="${t}" aria-pressed="false">${t}</button>`).join('');
$('#tag-filters').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tag]');
  if (!btn) return;
  const t = btn.dataset.tag as Tag;
  activeTags.has(t) ? activeTags.delete(t) : activeTags.add(t);
  btn.setAttribute('aria-pressed', String(activeTags.has(t)));
  renderTree();
});
$('#q').addEventListener('input', renderTree);
$('#export').addEventListener('click', exportReport);
$('#reset').addEventListener('click', () => {
  if (confirm('Clear all test results stored in this browser?')) clearResults();
});
window.addEventListener('lab:results', () => { renderTree(); renderProgress(); });
window.addEventListener('pageshow', () => { renderTree(); renderProgress(); });

capabilities();
renderTree();
renderProgress();
