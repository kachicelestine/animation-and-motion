import { defineConfig } from 'astro/config';

export default defineConfig({
  server: { port: 4321 },
  // Prefetch on hover so navigations start instantly
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
