/**
 * Smoke test: opens every demo in the registry, scrolls through it, and fails on
 * uncaught errors, console errors or broken local requests. Saves a screenshot per demo
 * to test-results/screens/<browser>/<id>.png so you can eyeball the whole lab at once.
 *
 *   pnpm test                      # Chromium (GPU demos, tagged @gpu, run one at a time)
 *   pnpm test -- -g "A1\."         # only branch A1
 *   pnpm test:all-browsers         # Chromium + Firefox + WebKit
 */
import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { allDemos } from '../src/lab/registry';

const GLOBAL_ALLOW = [
  /favicon\.ico/,
  // No WebGPU adapter or device (common in headless and CI browsers): the demos show a notice instead.
  // Match these phrases only: a bare /WebGPU/ would also match "c3-webgpu" in any error's stack trace.
  /No WebGPU adapter|WebGPU device unavailable|Error: WebGPU:|WebGPU (is )?not (supported|available)/i,
  /GPU stall due to ReadPixels/i,
  /GL_CLOSE_PATH_NV|GroupMarkerNotSet|Automatic fallback to software WebGL/i,
  /The AudioContext was not allowed to start/i,
  /AudioContext.*user gesture/i,
  /Failed to load resource.*(cdn\.rive\.app|prod\.spline\.design|storage\.googleapis\.com)/i,
];

// Demos tagged 'network' load from other hosts. Offline (or when a CDN is down) those requests
// fail; that is expected and must not fail the test.
const NETWORK_ALLOW = [
  /Failed to load resource: net::ERR_\w+ https?:\/\/(?!localhost|127\.0\.0\.1)/,
  /^pageerror: (Failed to fetch|NetworkError when attempting to fetch resource|Load failed)/,
];

const root = join(import.meta.dirname, '..');

test('every registry entry has a page, and every page is in the registry', () => {
  const demos = allDemos();
  const missing = demos.filter((d) => !existsSync(join(root, d.path, 'index.html'))).map((d) => `${d.id} → ${d.path}`);
  expect(missing, `Registry entries without index.html:\n${missing.join('\n')}`).toEqual([]);

  const ids = demos.map((d) => d.id);
  expect(new Set(ids).size, 'Duplicate demo ids').toBe(ids.length);

  const folders: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(join(root, dir))) {
      const p = `${dir}/${f}`;
      if (statSync(join(root, p)).isDirectory()) walk(p);
      else if (f === 'index.html') folders.push(`${dir}/`);
    }
  };
  walk('demos');
  const known = new Set(demos.map((d) => d.path));
  const orphans = folders.filter((f) => !known.has(f));
  expect(orphans, `Demo folders missing from the registry:\n${orphans.join('\n')}`).toEqual([]);
});

for (const demo of allDemos()) {
  // @gpu: playwright.config.ts runs these in the chromium-gpu project, one at a time.
  test(`${demo.id} ${demo.title}`, { tag: demo.tags?.includes('gpu') ? '@gpu' : [] }, async ({ page, browserName, baseURL }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      // Chrome's "Failed to load resource" text has no URL; it is in the message's location.
      // (Only there: other errors' locations are script URLs, which allow patterns shouldn't match.)
      const url = /^Failed to load resource/.test(m.text()) ? ` ${m.location().url}` : '';
      errors.push(`console: ${m.text()}${url}`);
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(baseURL!)) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
    // The lab works offline. Only demos tagged 'network' may talk to other hosts.
    const external: string[] = [];
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(r.url())) external.push(r.url());
    });

    await page.goto('/' + demo.path, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // When Vite discovers a new dependency it re-bundles and answers stale requests with
    // 504 "Outdated Optimize Dep". In the browser that just triggers a reload; do the same.
    if (errors.some((e) => /Outdated Optimize Dep|HTTP 504/.test(e))) {
      errors.length = 0;
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(1200);
    }
    await expect(page.locator('lab-bar')).toHaveCount(1);

    await page.screenshot({ path: `test-results/screens/${browserName}/${demo.id}.png` });

    if (demo.smoke !== 'load-only') {
      // Exercise scroll-driven and scroll-triggered code paths.
      await page.mouse.move(640, 420);
      for (let i = 0; i < 8; i++) {
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(120);
      }
      await page.mouse.move(400, 300, { steps: 5 });
      await page.waitForTimeout(400);
    }

    const allow = [...GLOBAL_ALLOW, ...(demo.tags?.includes('network') ? NETWORK_ALLOW : []), ...(demo.allowErrors ?? []).map((s) => new RegExp(s, 'i'))];
    const real = errors.filter((e) => !allow.some((re) => re.test(e)));
    expect(real, real.join('\n')).toEqual([]);
    if (!demo.tags?.includes('network')) {
      expect(external, `Unexpected requests to other hosts (tag the demo 'network' if they are intended):\n${external.join('\n')}`).toEqual([]);
    }
  });
}
