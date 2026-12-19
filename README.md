# Motion Lab: web animation & motion, every branch

A hands-on lab for the whole web animation stack. [TREE.md](TREE.md) maps the family tree: the frame
pipeline, CSS, WAAPI, JS libraries, SVG, Canvas 2D, WebGL, WebGPU, HTML-in-Canvas, video, WebXR,
the side families (authoring tools, web-to-video) and the cross-cutting topics (drivers, fundamentals,
performance, accessibility, tooling). Each leaf of that tree is a small, focused page you can run, poke at and
compare: **112 demos** in all.

An **atlas** lists them all and records what you tested and what you found. To start testing, read
[TESTING.md](TESTING.md).

## Quick start

Needs Node 24+ and pnpm 12 (`corepack enable` gives you the pinned version).

```sh
pnpm setup        # install, generate the media, download Playwright's Chromium (first run takes a few minutes)
pnpm dev          # http://localhost:5173 opens the atlas
```

Use desktop Chrome or Edge for the first pass, because they support every demo. Firefox and Safari make a
good second pass to compare engines.

## What's here

| Path | What it is | Port |
|---|---|---|
| `apps/lab` | The lab: a multi-page Vite app with the atlas and all 112 demo pages | 5173 |
| `apps/astro-transitions` | A3.20: Astro `<ClientRouter />` page transitions. Astro needs its own dev server | 4321 |
| `apps/motion-canvas` | S.3: the Motion Canvas editor with two scenes. Motion Canvas 3.17 needs Vite 5, so it is a separate app | 9000 |
| `TREE.md` | The revised family tree this lab is built from | |
| `TESTING.md` | How to test and experience everything: the guided run, DevTools, automated tests | |

## Commands (run from the repo root)

| Command | What it does |
|---|---|
| `pnpm setup` | `pnpm install` + `pnpm media` + Playwright Chromium |
| `pnpm dev` | The lab at http://localhost:5173 |
| `pnpm dev:astro` | Astro app for A3.20 at http://localhost:4321 |
| `pnpm dev:motion-canvas` | Motion Canvas editor for S.3 at http://localhost:9000 |
| `pnpm media` | Generates the videos, image sequences and animated images with ffmpeg (from `ffmpeg-static`), and downloads the glTF fox and the MediaPipe hand model. Skips files that exist; add `--force` to regenerate |
| `pnpm test` | Automated tests in Chromium: every demo loads, runs and scrolls without errors, plus interaction tests. See [TESTING.md](TESTING.md#7-automated-tests) |
| `pnpm test:all-browsers` | The same tests in Chromium, Firefox and WebKit |
| `pnpm typecheck` | TypeScript over the whole lab |
| `pnpm build` / `pnpm preview` | Production build of the lab, and a server for it |

## How the lab is organised

```
apps/lab/
  index.html, src/atlas/       the atlas: progress per branch, filters, guided-test start, report export
  src/lab/registry/<branch>.ts the single source of truth: one entry per demo (id, path, title, what it
                               covers, what to try, what to notice, tags). The atlas, the lab bar, the guide
                               drawer and the tests all read it
  src/lab/boot.ts              the lab bar on every page: guide (G), FPS meter (F), verdicts (1/2/3), prev/next
  src/lab/util.ts              small shared helpers: fitCanvas, loop, visibleLoop, damp, reducedMotion…
  src/lab/demo.css             shared page styles
  demos/<branch>/<demo>/       one self-contained page per demo; it imports only what it demonstrates
  public/media, public/models  generated or downloaded by `pnpm media`
  tests/                       Playwright: smoke.spec.ts (every demo) and interactions.spec.ts
```

The pages are deliberately independent. A page that shows GSAP loads only GSAP, and a Three.js page
loads only Three.js. Bundle size, start-up cost and frame rate then belong to the technique under test,
not to the lab around it.

### Adding a demo

1. Create `apps/lab/demos/<branch>/<name>/index.html`. Link `/src/lab/demo.css`, load
   `<script type="module" src="/src/lab/boot.ts"></script>` and your own `main.ts`.
2. Add an entry to `apps/lab/src/lab/registry/<branch>.ts` with `id`, `path`, `title`, `covers`, `try`,
   `notice` and any `tags`.
3. Run `pnpm typecheck` and the tests for that demo (see TESTING.md). A test fails if a page has no
   registry entry or an entry has no page.

## Notes

- Dependency versions are current as of December 2026. Notable ones: Vite 8, TypeScript 7, React 19.3,
  Three.js 0.187, GSAP 3 (all plugins are free now), Motion, Anime.js v5, PixiJS v8, Babylon.js 9 and Astro 7.
- **Motion Canvas** 3.17.2 has had no release since February 2025. Revideo is its maintained fork. S.3
  compares the two with Remotion.
- **Remotion** logs a license notice in the console: individuals and small companies use it for free, and
  larger companies need a license. It is a warning, not an error.
- **pnpm install scripts** are blocked by default. `pnpm-workspace.yaml` allows only `ffmpeg-static`, which
  the media script needs, and says why each of the others is off. pnpm may also list packages that
  ship agent "skills" as awaiting approval. The lab does not need them, so approving them is up to you.
- **Windows App Control** (Smart App Control) can block unsigned native `.node` binaries such as
  Astro's compiler. The workspace also installs WebAssembly builds, and Astro falls back to them
  automatically.
- Nothing in the lab contacts other hosts, with three exceptions that need the internet: C2.17 Needle,
  C2.23 Rive and C2.24 Spline load their runtimes or scenes from CDNs. X.3 also loads its hand model
  from Google's storage if `pnpm media` has not downloaded it yet. The smoke test checks this rule.
