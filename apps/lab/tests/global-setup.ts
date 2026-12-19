/**
 * Waits until Vite has pre-bundled every dependency before any test runs.
 *
 * The test server starts with --force, so it re-bundles all dependencies (Three.js, Babylon,
 * Angular…) at startup. Browsers that start during that work are CPU-starved and time out.
 * /__lab/ready (a dev-only endpoint in vite.config.ts) answers when bundling is done.
 */
import type { FullConfig } from '@playwright/test';

export default async function globalSetup(config: FullConfig) {
  const base = config.projects[0].use.baseURL ?? 'http://localhost:5199';
  const started = Date.now();
  const res = await fetch(`${base}/__lab/ready`, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`global-setup: /__lab/ready answered HTTP ${res.status}`);
  console.log(`Vite dependencies pre-bundled in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}
