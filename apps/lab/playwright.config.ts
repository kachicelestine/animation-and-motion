import { defineConfig, devices } from '@playwright/test';

const PORT = 5199;

const chromium = {
  ...devices['Desktop Chrome'],
  // The full Chromium in new headless mode renders WebGL on the real GPU. The default
  // headless shell uses SwiftShader (CPU), where 3D demos take minutes per test.
  channel: 'chromium',
  launchOptions: {
    args: [
      '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
      // Playwright's Chromium on Windows can fail to load dxcompiler.dll ("requestDevice … Windows
      // Error: 87"). Compile WebGPU shaders with FXC, which ships with Windows, instead of DXC.
      '--disable-dawn-features=use_dxc',
    ],
  },
};

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results/artifacts',
  globalSetup: './tests/global-setup.ts', // waits for Vite's dependency pre-bundling
  timeout: 90_000, // heavy canvas/WebGL demos on a busy machine (Firefox/WebKit headless still render on the CPU)
  fullyParallel: true,
  retries: 1, // absorbs one-off hiccups (e.g. software-GPU stalls); a real bug fails twice
  workers: '50%', // half the CPU cores: heavy demos in parallel starve each other (and your other apps)
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: {
    // --force: re-scan every page and pre-bundle all dependencies at startup. Without it,
    // Vite reuses its cached bundle and discovers new imports mid-run, answering in-flight
    // requests with 504 "Outdated Optimize Dep".
    command: `pnpm exec vite --port ${PORT} --strictPort --force`,
    // Own dependency cache: tests can run while `pnpm dev` is open, without re-bundling under it.
    env: { LAB_VITE_CACHE: 'node_modules/.vite-test' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', grepInvert: /@gpu/, use: chromium },
    // Demos tagged 'gpu' (tests tagged @gpu). Two WebGL/WebGPU pages at once share one GPU
    // (often an integrated one) and starve each other into timeouts, so run them one at a time.
    // They still run alongside the light demos in the 'chromium' project.
    { name: 'chromium-gpu', grep: /@gpu/, workers: 1, use: chromium },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
