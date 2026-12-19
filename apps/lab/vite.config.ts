import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tres from '@tresjs/core/template-compiler-options';
import typegpu from 'unplugin-typegpu/vite';
import { globSync, readFileSync, realpathSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

// Every HTML file is its own page (multi-page app). Each demo runs in its own document,
// so scroll hijackers, global CSS and WebGL contexts never leak between demos.
// Forward slashes: on Windows globSync returns backslashes, which glob patterns read as escapes.
const pages = ['index.html', ...globSync('demos/**/*.html', { cwd: root })].map((file) => file.replace(/\\/g, '/'));
const input = Object.fromEntries(pages.map((file) => [file.replace(/\.html$/, ''), resolve(root, file)]));

/**
 * Dev-only endpoint for the test runner: /__lab/ready answers once Vite has finished
 * pre-bundling dependencies. Tests that start while bundling runs are CPU-starved and time out.
 */
function readyEndpoint(): Plugin {
  return {
    name: 'lab:ready',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__lab/ready', async (_req, res) => {
        const optimizer = server.environments.client.depsOptimizer;
        // Bundling can discover more dependencies and run again, so wait until nothing is pending.
        for (let pending = 1; optimizer && pending > 0; ) {
          await optimizer.scanProcessing;
          const list = optimizer.metadata.depInfoList;
          await Promise.all(list.map((dep) => dep.processing));
          pending = optimizer.metadata.depInfoList.length - list.length;
        }
        res.end('ready');
      });
    },
    // `vite preview` serves the finished build: nothing to bundle, so the tests can run against it at once.
    configurePreviewServer(server) {
      server.middlewares.use('/__lab/ready', (_req, res) => res.end('ready'));
    },
  };
}

/**
 * Adds the lab icon to every page that doesn't declare one. Without it, browsers request
 * /favicon.ico on every page and log a 404 in the console.
 */
function favicon(): Plugin {
  return {
    name: 'lab:favicon',
    transformIndexHtml(html) {
      if (/<link[^>]+rel=["'](shortcut )?icon["']/i.test(html)) return html;
      return [{ tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }, injectTo: 'head' }];
    },
  };
}

/**
 * Import .glsl files as strings, with LYGIA-style `#include "../path.glsl"` lines inlined
 * (each file once). `import snoise from 'lygia/generative/snoise.glsl'` reads the GLSL source,
 * not the WESL bundles that LYGIA's package "exports" field points at.
 */
function glslIncludes(): Plugin {
  const lygia = resolve(root, 'node_modules/lygia');
  return {
    name: 'lab:glsl',
    enforce: 'pre',
    resolveId(id) {
      return id.startsWith('lygia/') && id.endsWith('.glsl') ? resolve(lygia, id.slice('lygia/'.length)) : null;
    },
    load(id) {
      if (!id.endsWith('.glsl')) return null;
      const seen = new Set<string>();
      const inline = (file: string): string => {
        if (seen.has(file)) return '';
        seen.add(file);
        this.addWatchFile(file);
        return readFileSync(file, 'utf8').replace(/^[ \t]*#include\s+"([^"]+)".*$/gm, (_, rel: string) => inline(resolve(dirname(file), rel)));
      };
      return `export default ${JSON.stringify(inline(id))};`;
    },
  };
}

/**
 * Needle Engine (C2.17) depends on its own Three.js fork, installed as `three` → `@needle-tools/three`.
 * Files inside the fork import the bare name `three`, which pnpm resolves to the lab's three 0.187.
 * Resolve those imports as if they came from Needle Engine, so they reach the fork. Every other page
 * keeps the normal `three`. Needed in dependency pre-bundling (dev) and in the production build, where it
 * must run before Vite's own resolver (`enforce: 'pre'` below), or `three` is already resolved to 0.187.
 */
function needleThree() {
  const engine = realpathSync(resolve(root, 'node_modules/@needle-tools/engine/package.json'));
  const insideFork = /[\\/]@needle-tools[\\/]three[\\/]/;
  return {
    name: 'lab:needle-three',
    resolveId(this: { resolve: (id: string, importer: string, opts: { skipSelf: boolean }) => unknown }, id: string, importer?: string) {
      if (!importer || !insideFork.test(importer) || !(id === 'three' || id.startsWith('three/'))) return null;
      return this.resolve(id, engine, { skipSelf: true });
    },
  };
}

/**
 * Needle Engine starts its mesh-BVH worker with `new URL('three-mesh-bvh/src/workers/…', import.meta.url)`.
 * A bare path inside `new URL` resolves against the calling file, so the browser requests a file that
 * doesn't exist and the worker fails ("[GenerateMeshBVHWorker] Could not load worker"). Needle's own
 * Vite plugin rewrites it to /node_modules/three-mesh-bvh/…, which exists only in a flat node_modules.
 * With pnpm, point it at the copy of three-mesh-bvh that Needle Engine depends on.
 */
function needleWorkers(): Plugin {
  const engine = dirname(realpathSync(resolve(root, 'node_modules/@needle-tools/engine/package.json')));
  const bvh = realpathSync(resolve(engine, '../../three-mesh-bvh')).replace(/\\/g, '/');
  const marker = '/three-mesh-bvh/src/workers/';
  return {
    name: 'lab:needle-workers',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const i = req.url?.indexOf(marker) ?? -1;
        if (req.url && i >= 0 && !req.url.includes('/.pnpm/three-mesh-bvh@')) {
          req.url = `/@fs/${bvh}/src/workers/${req.url.slice(i + marker.length)}`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [
    { ...needleThree(), enforce: 'pre' } as Plugin,
    needleWorkers(),
    react({ include: /\.(jsx|tsx)$/ }),
    // Custom elements Vue should leave alone: A-Frame tags, the lab bar, and TresJS's <Tres*> Three.js elements.
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('a-') || tag === 'lab-bar' || tres.template.compilerOptions.isCustomElement(tag) } } }),
    svelte(),
    // Compiles TypeGPU's `'use gpu'` TypeScript functions to WGSL (C3.3). Skips files that don't use TypeGPU.
    typegpu(),
    readyEndpoint(),
    glslIncludes(),
    favicon(),
  ],
  resolve: { alias: { '@lab': resolve(root, 'src/lab') } },
  // The test server sets LAB_VITE_CACHE (see playwright.config.ts) so it never shares a cache with `pnpm dev`.
  cacheDir: process.env.LAB_VITE_CACHE ?? 'node_modules/.vite',
  define: {
    __LAB_ROOT__: JSON.stringify(root.replace(/\\/g, '/')),
    // Used by the p5 demo to stop p5 fetching translations from a CDN (see demos/c1-canvas/p5/no-cdn.ts)
    __P5_VERSION__: JSON.stringify(JSON.parse(readFileSync(resolve(root, 'node_modules/p5/package.json'), 'utf8')).version),
  },
  server: { port: 5173, open: '/' },
  preview: { port: 4173 },
  // Scan every page for dependencies at startup, so Vite pre-bundles them all at once instead of
  // discovering them one page at a time (which reloads the page mid-test with "504 Outdated Optimize Dep").
  // lygia is GLSL source handled by glslIncludes(), not a JavaScript dependency.
  optimizeDeps: { entries: pages, exclude: ['lygia'], rolldownOptions: { plugins: [needleThree()] } },
  worker: { format: 'es' },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 8000,
    rollupOptions: { input },
  },
});
