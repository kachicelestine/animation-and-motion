/**
 * Interaction tests: click through the demos whose behavior a page load can't prove
 * (page-transition routers, framework enter/exit animations, smooth scroll).
 *
 *   pnpm test -- interactions
 */
import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    // A missing favicon shows up as "Failed to load resource" with the URL only in the location.
    if (m.type() === 'error' && !/Outdated Optimize Dep/.test(m.text()) && !/favicon/.test(m.location().url)) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** A soft navigation keeps the same JS realm, so a marker on window survives it. */
async function expectSoftNavigation(page: Page, link: string, url: RegExp, heading: string) {
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 42));
  await page.locator(link).first().click();
  await expect(page).toHaveURL(url);
  await expect(page.locator('h1').first()).toHaveText(heading);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(42);
}

for (const router of ['barba', 'swup', 'taxi'] as const) {
  test(`${router}: navigates between real pages without a full reload`, async ({ page }) => {
    const errors = collectErrors(page);
    // Each demo logs "transition #N finished". Wait for it before the next step: a click
    // during a running transition is ignored or queued, by design.
    const finished = (n: number) => expect(page.locator('#log')).toContainText(`transition #${n} finished`, { timeout: 8000 });

    await page.goto(`/demos/a3-pages/${router}/`);
    await expectSoftNavigation(page, 'nav a[href="./about.html"]', /about\.html$/, 'About this page');
    await finished(1);
    await expect(page.locator('h1')).toHaveCount(1); // the old container is gone
    await expectSoftNavigation(page, 'nav a[href="./index.html"]', /index\.html$/, router === 'swup' ? 'Swup' : router === 'taxi' ? 'Taxi.js' : 'Barba.js');
    await finished(2);
    await page.goBack();
    await expect(page).toHaveURL(/about\.html$/);
    await expect(page.locator('h1').first()).toHaveText('About this page');
    await finished(3);
    expect(errors).toEqual([]);
  });
}

test('React <ViewTransition>: list, tabs, shared element', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/demos/a3-frameworks/react-view-transition/');
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(page.locator('.list .item')).toHaveCount(4);
  await page.getByRole('button', { name: 'Remove item 1' }).click();
  await expect(page.locator('.list .item')).toHaveCount(3);
  await page.getByRole('tab', { name: 'Ship' }).click();
  await expect(page.locator('.panel h3')).toHaveText('4. Ship');
  await page.getByRole('button', { name: 'Open Lagoon' }).click();
  await expect(page.locator('.detail h3')).toHaveText('Lagoon');
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(page.locator('.gallery .thumb')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('Vue <TransitionGroup>: add and remove', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/demos/a3-frameworks/vue-transition/');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.locator('.list .chip')).toHaveCount(7);
  await page.locator('.list .chip').first().click();
  await expect(page.locator('.list .chip')).toHaveCount(6); // after the leave transition
  await page.fill('.search', 'sp');
  await expect(page.locator('.words li')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Svelte: transitions and crossfade', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/demos/a3-frameworks/svelte/');
  await page.getByRole('button', { name: 'Toggle' }).click();
  await expect(page.locator('.slot .panel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Toggle' }).click();
  await expect(page.locator('.slot .panel')).toHaveCount(2);
  await page.getByLabel('Sketch the motion').check();
  await expect(page.locator('.todo').nth(1).locator('li')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('Angular: animate.enter / animate.leave', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/demos/a3-frameworks/angular/');
  await expect(page.getByRole('button', { name: 'Add toast' })).toBeVisible();
  // Angular's enter/leave classes only exist while their animation runs (a few hundred ms),
  // so record every class that ever appears instead of polling for it.
  await page.evaluate(() => {
    const seen = new Set<string>();
    (window as unknown as { __seen: Set<string> }).__seen = seen;
    const note = (el: Element) => el.classList.forEach((c) => seen.add(c));
    new MutationObserver((records) => {
      for (const r of records) {
        if (r.target instanceof Element) note(r.target);
        r.addedNodes.forEach((n) => n instanceof Element && note(n));
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  const seen = () => page.evaluate(() => [...(window as unknown as { __seen: Set<string> }).__seen]);

  await page.getByRole('button', { name: 'Add toast' }).click();
  await expect(page.locator('.toast')).toHaveCount(2);
  await expect.poll(seen).toContain('toast-enter');
  await page.getByRole('button', { name: 'Dismiss' }).first().click();
  await expect(page.locator('.toast')).toHaveCount(1);
  await expect.poll(seen).toContain('toast-leave'); // it stayed in the DOM while animating out
  await page.locator('.chip').first().click();
  await expect(page.locator('.chip')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('Lenis: scrollTo moves the real scroll position', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/demos/a3-scroll/lenis/');
  await page.getByRole('button', { name: 'GSAP' }).click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 4000 }).toBeGreaterThan(500);
  expect(errors).toEqual([]);
});
