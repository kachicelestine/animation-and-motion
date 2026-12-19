# Testing guide: how to test and experience every demo

You can test the lab in two ways:

1. **By hand.** Open each demo, try what the guide suggests and notice what it points out, then record
   whether the demo works. Most of the lab's value comes from this, and the lab is built to make it fast.
2. **Automatically.** `pnpm test` opens every demo in Chromium. It scrolls each page, moves the mouse
   and fails on any error. This shows that nothing is broken. It can't tell you whether a demo
   teaches anything, so it doesn't replace the manual run.

## 1. Before you start

```sh
pnpm setup     # once: install, generate the media, download Playwright's Chromium
pnpm dev       # then open http://localhost:5173
```

Two demos need a second dev server. Start them in other terminals when you get there:

```sh
pnpm dev:astro            # A3.20 Astro page transitions → http://localhost:4321
pnpm dev:motion-canvas    # S.3 Motion Canvas editor   → http://localhost:9000
```

- **Browser:** do the first pass in desktop **Chrome or Edge**, because they support every demo. Then do
  a second pass in Firefox and Safari (see [section 6](#6-a-second-pass-in-firefox-and-safari)).
- **Hardware:** use a laptop on mains power, because battery saver caps the GPU and refresh rate. A
  mouse with a wheel helps, as do a touchscreen or phone for gestures, a webcam for X.3, speakers for
  X.2 and, optionally, a gamepad and a VR headset.
- **Time:** at 2–4 minutes a demo the full run takes 5–7 hours. Work through one branch per sitting.
  Progress is saved, so you can stop at any point.

## 2. The guided run

The atlas (http://localhost:5173) lists every demo by branch and shows your progress.

1. Click **Start guided test**. It opens the first demo you haven't tested. After that, the button
   reads **Continue → (next untested demo)**.
2. On each demo page, press **G** to open the **guide** drawer. It shows what the demo covers, what
   to **try** and what to **notice**. It stays open as you move between pages.
3. Do the "try" steps and check each "notice" point. Many pages compare things side by side (lerp vs
   spring, transform vs left/top, all-intra vs GOP video). Watching that difference is the point of the page.
4. Record a verdict. The keys also work as buttons in the guide.

| Key | Action |
|---|---|
| **G** | Open or close the guide (covers / try / notice, verdict buttons, a note box) |
| **F** | FPS meter: frames per second and the longest frame each second. It turns red above 34 ms, which is two missed frames at 60 Hz |
| **1** | Works |
| **2** | Broken. Type what broke in the guide's note box first |
| **3** | Skip (for example, no webcam or no headset) |
| **N / P** | Next / previous demo, in atlas order |
| **A** | Back to the atlas |

Pressing the same verdict key again clears it. Keys are ignored while you type in an input box.

The bar at the top of every page has buttons for the same actions (✓ ✗ – for the verdicts, ‹ › for
previous and next), shows whether reduced motion is on, and has **{ }**, which opens the demo's
source file in VS Code. Read the code next to the running page: most demos are one short `main.ts`.

**In the atlas:**

- The **search** box matches IDs, titles, the topics each demo covers, and tags. For example, try `spring`,
  `scroll`, `three` or `C2.`.
- The **tag buttons** show only demos that have *all* the tags you selected. For example, `gpu` gives
  every heavy 3D page for one sitting.
- **Export report** downloads `motion-lab-report.md`: every verdict and note in a table, per branch,
  with your browser's name. Keep one per browser.
- **Reset** clears all results.

Results live in the browser's localStorage. Each browser keeps its own results, and so does each origin, so
keep using `localhost:5173`. If Vite picks another port because 5173 is busy, results recorded there
are separate.

### What "works" means

Mark a demo **works** when all of these hold:

- it does what the guide's "try" section says;
- motion is smooth, with no jank you can see at idle (press F if you are unsure);
- nothing on the page is blank, overflowing or unreadable;
- in a browser that lacks the feature, the page says so clearly and shows a fallback. A clear fallback
  counts as working, because that is how these pages are meant to behave.

## 3. What the tags mean for you

| Tag (atlas button) | Label on the page | What to do |
|---|---|---|
| `chromium` | Chrome/Edge only | Other browsers show a notice and a fallback. Check that the fallback makes sense |
| `experimental` | Experimental | C4.x HTML-in-Canvas: may need a flag, see [section 4](#4-demos-that-need-something-extra) |
| `legacy` | Legacy | Shown for comparison and history. Don't use these for new work |
| `at-risk` | At risk | C2.7 Theatre.js: works, but its future maintenance is uncertain |
| `network` | Needs internet | C2.17 Needle, C2.23 Rive, C2.24 Spline load from CDNs |
| `permission` | Asks permission | X.1 (tilt on iOS), X.2 (microphone, optional), X.3 (camera) |
| `gpu` | GPU heavy | Close other GPU-heavy apps. Use F to watch frame rate |
| `webgpu` | WebGPU | Needs WebGPU: Chrome/Edge, Safari 26+, Firefox on Windows (141+). Otherwise the page shows a notice or a WebGL fallback |
| `xr` | WebXR | A headset, or the emulator, see [section 4](#4-demos-that-need-something-extra) |
| `external` | External tool | Needs another dev server (A3.20, S.3) or is an information page (C2.25) |
| `multi-page` | Multi-page | Real navigation between HTML pages: watch the URL change while the transition plays |

## 4. Demos that need something extra

| Demo | What to do |
|---|---|
| **A3.20** Astro | Run `pnpm dev:astro`, then use the links on the lab page (port 4321) |
| **S.3** Motion Canvas | Run `pnpm dev:motion-canvas`, then click **Check again** on the lab page. Open the editor, or embed it in the page. In the editor, play the timeline and drag the `grow` and `swap` time events to retime the scene without touching code. To export, choose **Video (FFmpeg)** in the render settings |
| **C4.1, C4.2** HTML-in-Canvas | If the page says the API is not enabled: open `chrome://flags`, enable **Experimental Web Platform features** (some builds list a dedicated canvas "draw element" flag) and relaunch. The page lists which parts of the API your browser exposes. Without the API it shows the same HTML as ordinary DOM |
| **C3.x** WebGPU | If you see "no adapter", check `chrome://gpu` (WebGPU status) and update the GPU driver |
| **E.1** WebXR | No headset: click **Use the built-in headset emulator** (it adds `?emulate=1`). On a Meta Quest: connect USB, run `adb reverse tcp:5173 tcp:5173`, then open `http://localhost:5173/demos/e-webxr/three-xr/` in the Quest Browser |
| **C2.11** R3F XR | The emulator is built in and turns on automatically |
| **C2.14** A-Frame | **Enter VR** needs a headset, or the Immersive Web Emulator browser extension |
| **X.1** Input | Tilt needs a phone (iOS asks via a button). On desktop, move the pointer instead, or emulate orientation in DevTools → *Sensors*. For the gamepad, connect any controller and press a button so the browser exposes it |
| **X.2** Audio | Click **Start**: browsers block sound until you interact with the page. The microphone is optional and only feeds the visualiser |
| **X.3** Camera & ML | Allow the camera. With the GPU delegate, the first run can freeze the page for 5–10 s while shaders compile, and the page warns you before it happens. If your GPU is slow, pick **CPU** in the delegate menu (or open the page with `?delegate=cpu`). The model comes from `public/models` (`pnpm media`) and otherwise loads from Google's storage |
| **X.8** Performance | Each section explains its own measurement. For the WebGL card, **Spector.js** captures one frame and lists every GL call |
| **X.9** Accessibility | Toggle your operating system's reduce-motion setting, or use DevTools → *Rendering* → *Emulate prefers-reduced-motion*. The page also has a site-level override (system / reduce / full), the way a real site might |

### Testing on a phone

Touch, tilt and 120 Hz screens are worth trying on a real device. To serve the lab on your network, run:

```sh
pnpm --filter lab exec vite --host     # then open http://<your-computer's-IP>:5173 on the phone
```

Phones treat a plain `http://` LAN address as insecure, so the camera, motion sensors and WebXR are
blocked there. On Android, connect USB and run `adb reverse tcp:5173 tcp:5173`, then open
`http://localhost:5173` on the phone, which counts as secure. Safari on iOS needs HTTPS, which the lab does
not set up.

## 5. DevTools: see what the browser is doing

Most demos make more sense with these open. In **Chrome / Edge DevTools**:

- **Rendering** (Ctrl+Shift+P → "Show Rendering"):
  - *Paint flashing*: green means repainted. `transform` and `opacity` animations should stay dark,
    while `left`, `top`, `width`, `height` and `box-shadow` flash every frame (L.2, X.8).
  - *Layer borders*: shows composited layers (`will-change`, 3D, video, canvas).
  - *Frame Rendering Stats*: frame rate and GPU memory as an overlay.
  - *Layout Shift Regions*: X.8's layout-shift (CLS) section.
  - *Emulate prefers-reduced-motion*: every demo respects it, so check a few with it on.
- **Animations** (More tools → Animations): records CSS and WAAPI animations. You can slow them to 10%
  and scrub them, which is ideal for A1, A2, A3.8 and X.5–X.7.
- **Performance**: record 3–5 seconds of interaction. Look for long tasks and Layout/Paint inside frames.
  Set *CPU throttling* to 4× or 6× to see how a mid-range phone would cope.
- **Layers** (More tools → Layers): a 3D view of composited layers.
- **Sensors** (More tools → Sensors): fake device orientation for X.1.

In **Firefox**, use the built-in Profiler (DevTools → Performance). In **Safari**, use Web Inspector → Timelines.

## 6. A second pass in Firefox and Safari

Repeat the guided run in Firefox and in Safari (macOS or iOS). Each browser keeps its own results, so
export a report from each and compare them. What to expect:

- `chromium`-tagged demos show their notice and a fallback. Check that the fallback is sensible.
- `webgpu` demos depend on the browser version and platform.
- Spring and scroll feel differs between engines, and so do video codec support (D.1, D.3) and
  view transitions. Comparing these is one reason for the second pass.

## 7. Automated tests

```sh
pnpm typecheck          # TypeScript, the whole lab
pnpm test               # Chromium: every demo, plus interaction tests
```

`pnpm test` runs Playwright with its own Vite server on port **5199** and its own dependency cache, so
it can run while `pnpm dev` is open. It runs the following checks:

- **Registry check:** every demo folder has a registry entry and every entry has a page.
- **Smoke test, one per demo:**
  - Loads the page, waits for it to settle, moves the mouse and scrolls down about 4,000 px, so lazy and scroll-driven parts run too.
  - Fails on:
    - uncaught exceptions;
    - console errors;
    - failed local requests;
    - requests to other hosts, except for demos tagged `network`.
  - A few known, harmless messages are allowed, and the test lists them.
- **Screenshots:** saved to `apps/lab/test-results/screens/chromium/<id>.png`. Browse the folder to spot a
  blank canvas or a broken layout across all demos in a minute.
- **Interaction tests:**
  - swup, Barba and Taxi navigate between real pages without a full reload;
  - React `<ViewTransition>`, Vue `<TransitionGroup>`, Svelte transitions and crossfade, and Angular
    `animate.enter` / `animate.leave` all run;
  - Lenis `scrollTo` really scrolls.
- **GPU demos** (tagged `gpu`) run one at a time in their own project (`chromium-gpu`), because two
  WebGL pages at once on an integrated GPU starve each other. Everything else runs in parallel on half
  your CPU cores.
- **Retries:** each test retries once, so a one-off hiccup doesn't fail the run. A real bug fails twice.

To view the HTML report (with a trace for any failure), run:

```sh
pnpm --filter lab exec playwright show-report
```

To run a subset, filter by test title. The title starts with the demo ID:

```sh
cd apps/lab
pnpm exec playwright test --project=chromium --project=chromium-gpu -g "C2\."      # branch C2
pnpm exec playwright test --project=chromium --project=chromium-gpu -g "X\.3 "     # one demo
```

**The production build.** Bundling and minification can break things that work in dev, so test the
build itself before you deploy the lab. Serve `dist` on the test port, and Playwright reuses that server
instead of starting Vite:

```sh
pnpm build
cd apps/lab
pnpm exec vite preview --port 5199 --strictPort                       # terminal 1
pnpm exec playwright test --project=chromium --project=chromium-gpu   # terminal 2
```

Stop the preview server afterwards. Otherwise the next `pnpm test` reuses it and tests the old build.

**Other browsers.** Install them once with `pnpm --filter lab exec playwright install firefox webkit`,
then run `pnpm test:all-browsers`. Headless Firefox and WebKit draw WebGL on the CPU, so expect
`gpu`-tagged demos to be slow and some to time out. Demos tagged `chromium` show their fallback
there by design.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| A page is blank right after install, or the console shows `504 (Outdated Optimize Dep)` | Vite is re-bundling dependencies. Reload. If it persists, stop and restart `pnpm dev` |
| A WebGPU demo says there is no adapter | Check `chrome://gpu` and update the GPU driver. Playwright's Chromium on Windows needs the FXC flag, which the test config already sets |
| An MP4 doesn't play in Playwright's Chromium | Playwright's Chromium has no H.264 decoder, so the WebM sources play instead. Chrome, Edge and Safari play both |
| Astro fails to start on Windows | App Control can block its native compiler. The WebAssembly fallback installs with the workspace, so run `pnpm install` again if it is missing |
| The console shows a Remotion license warning | Expected on S.2. It is a notice, not an error |
| The console shows "Created TensorFlow Lite XNNPACK delegate" on X.3 | MediaPipe logs this information message through `console.error`. It is harmless |
| Motion Canvas prints "The CJS build of Vite's Node API is deprecated" | Harmless. It comes from Motion Canvas's Vite 5 plugins |
| A media file is missing (404 on `/media/...`) | Run `pnpm media`. Add `--force` to regenerate everything |
| Results are missing in the atlas | Results are stored per browser and per origin: check that the port is 5173 |

## 9. Demo catalogue

Every demo, generated from the registry. Links work while `pnpm dev` is running. The "try" and
"notice" steps for each demo are in its guide drawer (press **G**).

### L · Foundations (Level 0 / Level 1) (4)

| ID | Demo | Tags |
|---|---|---|
| L.1 | [Frame loop, refresh rate & jank](http://localhost:5173/demos/foundations/frame-loop/) |  |
| L.2 | [Main thread vs compositor thread](http://localhost:5173/demos/foundations/compositor/) |  |
| L.3 | [Timing & observer APIs](http://localhost:5173/demos/foundations/platform-apis/) |  |
| L.4 | [OffscreenCanvas in a Web Worker](http://localhost:5173/demos/foundations/offscreen-canvas/) |  |

### A1 · Native CSS (13)

| ID | Demo | Tags |
|---|---|---|
| A1.1 | [Transitions & @starting-style](http://localhost:5173/demos/a1-css/transitions/) |  |
| A1.2 | [@keyframes animations](http://localhost:5173/demos/a1-css/keyframes/) |  |
| A1.3 | [Animatable primitives](http://localhost:5173/demos/a1-css/primitives/) |  |
| A1.4 | [Easing: cubic-bezier, steps(), linear() springs](http://localhost:5173/demos/a1-css/easing/) |  |
| A1.5 | [Stagger with sibling-index()](http://localhost:5173/demos/a1-css/stagger/) | Chrome/Edge only |
| A1.6 | [Scroll-driven animations](http://localhost:5173/demos/a1-css/scroll-driven/) |  |
| A1.7 | [Scroll-triggered animations](http://localhost:5173/demos/a1-css/scroll-triggered/) | Chrome/Edge only |
| A1.8 | [Scroll-state queries & scroll snap](http://localhost:5173/demos/a1-css/scroll-state/) | Chrome/Edge only |
| A1.9 | [View transitions (same-document)](http://localhost:5173/demos/a1-css/view-transitions-spa/) |  |
| A1.10 | [View transitions (cross-document)](http://localhost:5173/demos/a1-css/view-transitions-mpa/) | Multi-page |
| A1.11 | [Element-scoped view transitions](http://localhost:5173/demos/a1-css/view-transitions-scoped/) | Chrome/Edge only |
| A1.12 | [Popover, dialog & details](http://localhost:5173/demos/a1-css/native-ui/) |  |
| A1.13 | [Houdini Paint API](http://localhost:5173/demos/a1-css/houdini/) | Chrome/Edge only |

### A2 · Web Animations API (2)

| ID | Demo | Tags |
|---|---|---|
| A2.1 | [element.animate() & the Animation object](http://localhost:5173/demos/a2-waapi/basics/) |  |
| A2.2 | [ScrollTimeline & ViewTimeline from JS](http://localhost:5173/demos/a2-waapi/scroll-timelines/) |  |

### A3 · JavaScript libraries (28)

| ID | Demo | Tags |
|---|---|---|
| A3.1 | [GSAP core: tweens, timelines, stagger](http://localhost:5173/demos/a3-gsap/core/) |  |
| A3.2 | [GSAP ScrollTrigger, ScrollTo, Observer](http://localhost:5173/demos/a3-gsap/scroll/) |  |
| A3.3 | [GSAP ScrollSmoother](http://localhost:5173/demos/a3-gsap/scroll-smoother/) |  |
| A3.4 | [GSAP SplitText, ScrambleText, TextPlugin](http://localhost:5173/demos/a3-gsap/text/) |  |
| A3.5 | [GSAP Flip](http://localhost:5173/demos/a3-gsap/flip/) |  |
| A3.6 | [GSAP Draggable & Inertia](http://localhost:5173/demos/a3-gsap/interaction/) |  |
| A3.7 | [GSAP physics, custom eases & GSDevTools](http://localhost:5173/demos/a3-gsap/physics-ease-tools/) |  |
| A3.8 | [Motion (vanilla JS)](http://localhost:5173/demos/a3-motion/vanilla/) |  |
| A3.9 | [Motion for React](http://localhost:5173/demos/a3-motion/react/) |  |
| A3.10 | [Motion for Vue](http://localhost:5173/demos/a3-motion/vue/) |  |
| A3.11 | [Anime.js v5](http://localhost:5173/demos/a3-libs/animejs/) |  |
| A3.12 | [React Spring](http://localhost:5173/demos/a3-libs/react-spring/) |  |
| A3.13 | [AutoAnimate](http://localhost:5173/demos/a3-libs/auto-animate/) |  |
| A3.14 | [Tween.js](http://localhost:5173/demos/a3-libs/tweenjs/) |  |
| A3.15 | [Legacy libraries](http://localhost:5173/demos/a3-libs/legacy/) | Legacy |
| A3.16 | [React &lt;ViewTransition&gt;](http://localhost:5173/demos/a3-frameworks/react-view-transition/) |  |
| A3.17 | [Vue &lt;Transition&gt; & &lt;TransitionGroup&gt;](http://localhost:5173/demos/a3-frameworks/vue-transition/) |  |
| A3.18 | [Svelte transitions & motion](http://localhost:5173/demos/a3-frameworks/svelte/) |  |
| A3.19 | [Angular animate.enter / animate.leave](http://localhost:5173/demos/a3-frameworks/angular/) |  |
| A3.20 | [Astro &lt;ClientRouter /&gt;](http://localhost:5173/demos/a3-frameworks/astro/) | External tool, Multi-page |
| A3.21 | [Lenis smooth scroll](http://localhost:5173/demos/a3-scroll/lenis/) |  |
| A3.22 | [Locomotive Scroll v5](http://localhost:5173/demos/a3-scroll/locomotive/) |  |
| A3.23 | [Barba.js page transitions](http://localhost:5173/demos/a3-pages/barba/) | Multi-page |
| A3.24 | [Swup page transitions](http://localhost:5173/demos/a3-pages/swup/) | Multi-page |
| A3.25 | [Taxi.js page transitions](http://localhost:5173/demos/a3-pages/taxi/) | Multi-page |
| A3.26 | [Splitting.js, SplitType, Typed.js](http://localhost:5173/demos/a3-libs/text/) |  |
| A3.27 | [NumberFlow & CountUp.js](http://localhost:5173/demos/a3-libs/numbers/) |  |
| A3.28 | [Cursor followers & magnetic buttons](http://localhost:5173/demos/a3-libs/cursor/) |  |

### B · SVG (6)

| ID | Demo | Tags |
|---|---|---|
| B.1 | [Native SVG animation: SMIL, CSS, WAAPI, d: path()](http://localhost:5173/demos/b-svg/native/) |  |
| B.2 | [GSAP MorphSVG, DrawSVG, MotionPath](http://localhost:5173/demos/b-svg/gsap/) |  |
| B.3 | [SVG.js, Flubber, KUTE.js, Vivus, Snap.svg](http://localhost:5173/demos/b-svg/libraries/) |  |
| B.4 | [D3 transitions](http://localhost:5173/demos/b-svg/d3/) |  |
| B.5 | [SVG filters: turbulence, displacement, gooey](http://localhost:5173/demos/b-svg/filters/) | GPU heavy |
| B.6 | [Lottie: lottie-web & dotLottie](http://localhost:5173/demos/b-svg/lottie/) | WebGPU |

### C1 · Canvas 2D (9)

| ID | Demo | Tags |
|---|---|---|
| C1.1 | [Raw Canvas 2D: loop, DPR, particles](http://localhost:5173/demos/c1-canvas/raw/) |  |
| C1.2 | [Generative: simplex noise flow field](http://localhost:5173/demos/c1-canvas/generative/) | GPU heavy |
| C1.3 | [p5.js](http://localhost:5173/demos/c1-canvas/p5/) |  |
| C1.4 | [Paper.js](http://localhost:5173/demos/c1-canvas/paper/) |  |
| C1.5 | [Konva](http://localhost:5173/demos/c1-canvas/konva/) |  |
| C1.6 | [Fabric.js](http://localhost:5173/demos/c1-canvas/fabric/) |  |
| C1.7 | [Two.js & Zdog](http://localhost:5173/demos/c1-canvas/two-zdog/) |  |
| C1.8 | [CreateJS (EaselJS + TweenJS)](http://localhost:5173/demos/c1-canvas/createjs/) | Legacy |
| C1.9 | [Sprite sheets & scroll-scrubbed image sequences](http://localhost:5173/demos/c1-canvas/sprites/) |  |

### C2 · WebGL (25)

| ID | Demo | Tags |
|---|---|---|
| C2.1 | [Raw WebGL2: shaders, buffers, instancing](http://localhost:5173/demos/c2-webgl/raw/) | GPU heavy |
| C2.2 | [Thin wrappers: OGL, regl, twgl.js, luma.gl](http://localhost:5173/demos/c2-webgl/wrappers/) | GPU heavy |
| C2.3 | [Three.js: scene, glTF, AnimationMixer](http://localhost:5173/demos/c2-webgl/three-basics/) | GPU heavy |
| C2.4 | [Three.js shaders + LYGIA](http://localhost:5173/demos/c2-webgl/three-shaders/) | GPU heavy |
| C2.5 | [Post-processing (pmndrs/postprocessing)](http://localhost:5173/demos/c2-webgl/three-postprocessing/) | GPU heavy |
| C2.6 | [Scroll story: GSAP ScrollTrigger drives Three.js](http://localhost:5173/demos/c2-webgl/three-scroll/) | GPU heavy |
| C2.7 | [Theatre.js](http://localhost:5173/demos/c2-webgl/theatre/) | GPU heavy, At risk |
| C2.8 | [Gaussian splats (Spark)](http://localhost:5173/demos/c2-webgl/splats/) | GPU heavy |
| C2.9 | [Physics: cannon-es & Rapier](http://localhost:5173/demos/c2-webgl/physics/) | GPU heavy |
| C2.10 | [React Three Fiber: Drei, Leva, postprocessing](http://localhost:5173/demos/c2-webgl/r3f-basics/) | GPU heavy |
| C2.11 | [R3F ecosystem: Rapier, uikit, XR](http://localhost:5173/demos/c2-webgl/r3f-ecosystem/) | GPU heavy, WebXR |
| C2.12 | [TresJS (Three.js for Vue)](http://localhost:5173/demos/c2-webgl/tresjs/) | GPU heavy |
| C2.13 | [Threlte (Three.js for Svelte)](http://localhost:5173/demos/c2-webgl/threlte/) | GPU heavy |
| C2.14 | [A-Frame (HTML for 3D & WebXR)](http://localhost:5173/demos/c2-webgl/aframe/) | GPU heavy, WebXR |
| C2.15 | [Babylon.js (WebGL or WebGPU)](http://localhost:5173/demos/c2-webgl/babylon/) | GPU heavy, WebGPU |
| C2.16 | [PlayCanvas engine](http://localhost:5173/demos/c2-webgl/playcanvas/) | GPU heavy |
| C2.17 | [Needle Engine](http://localhost:5173/demos/c2-webgl/needle/) | GPU heavy, Needs internet |
| C2.18 | [PixiJS v8 (+ GSAP PixiPlugin)](http://localhost:5173/demos/c2-webgl/pixi/) | GPU heavy |
| C2.19 | [Phaser (2D game engine)](http://localhost:5173/demos/c2-webgl/phaser/) | GPU heavy |
| C2.20 | [curtains.js: shaders on DOM images](http://localhost:5173/demos/c2-webgl/curtains/) | GPU heavy |
| C2.21 | [Shader playground & presets (Shadertoy-style, Vanta)](http://localhost:5173/demos/c2-webgl/shaders/) | GPU heavy |
| C2.22 | [deck.gl: data on the GPU](http://localhost:5173/demos/c2-webgl/deckgl/) | GPU heavy |
| C2.23 | [Rive runtime](http://localhost:5173/demos/c2-webgl/rive/) | Needs internet |
| C2.24 | [Spline runtime](http://localhost:5173/demos/c2-webgl/spline/) | Needs internet |
| C2.25 | [Exported runtimes: Unity, Godot, Flutter, Wonderland, Spine, Unicorn Studio](http://localhost:5173/demos/c2-webgl/runtimes/) | External tool |

### C3 · WebGPU (4)

| ID | Demo | Tags |
|---|---|---|
| C3.1 | [Raw WebGPU: compute particles](http://localhost:5173/demos/c3-webgpu/raw-compute/) | GPU heavy, WebGPU |
| C3.2 | [Three.js WebGPURenderer + TSL](http://localhost:5173/demos/c3-webgpu/three-tsl/) | GPU heavy, WebGPU |
| C3.3 | [TypeGPU: flocking in TypeScript shaders](http://localhost:5173/demos/c3-webgpu/typegpu/) | GPU heavy, WebGPU |
| C3.4 | [gpu-curtains: WebGPU shaders on DOM images](http://localhost:5173/demos/c3-webgpu/gpu-curtains/) | GPU heavy, WebGPU |

### C4 · HTML-in-Canvas (2)

| ID | Demo | Tags |
|---|---|---|
| C4.1 | [HTML-in-Canvas 2D: live DOM with canvas effects](http://localhost:5173/demos/c4-html-in-canvas/canvas-2d/) | Chrome/Edge only, Experimental |
| C4.2 | [HTML-in-Canvas WebGL: HTML as a texture](http://localhost:5173/demos/c4-html-in-canvas/webgl-texture/) | Chrome/Edge only, Experimental, GPU heavy |

### D · Video & image sequences (5)

| ID | Demo | Tags |
|---|---|---|
| D.1 | [Video formats, codecs & transparent video](http://localhost:5173/demos/d-video/formats/) |  |
| D.2 | [Scroll-scrubbed video (keyframes vs GOP)](http://localhost:5173/demos/d-video/scroll-scrub/) |  |
| D.3 | [Animated images: GIF, APNG, WebP, AVIF](http://localhost:5173/demos/d-video/animated-images/) |  |
| D.4 | [WebCodecs & requestVideoFrameCallback](http://localhost:5173/demos/d-video/webcodecs/) |  |
| D.5 | [Video as a WebGL texture](http://localhost:5173/demos/d-video/video-texture/) | GPU heavy |

### E · Immersive (WebXR) (1)

| ID | Demo | Tags |
|---|---|---|
| E.1 | [WebXR with Three.js: VR & AR](http://localhost:5173/demos/e-webxr/three-xr/) | WebXR, GPU heavy |

### Side families · Authoring tools & web-to-video (3)

| ID | Demo | Tags |
|---|---|---|
| S.1 | [Authoring tools: tool → file → runtime → branch](http://localhost:5173/demos/side/authoring/) |  |
| S.2 | [Remotion: React components as video](http://localhost:5173/demos/side/remotion/) |  |
| S.3 | [Motion Canvas: TypeScript → video](http://localhost:5173/demos/side/motion-canvas/) | External tool |

### Cross-cutting · Drivers, fundamentals, performance, accessibility, tooling (10)

| ID | Demo | Tags |
|---|---|---|
| X.1 | [Input drivers: pointer, drag, gestures, tilt, gamepad](http://localhost:5173/demos/cross/input/) | Asks permission |
| X.2 | [Audio-reactive motion: Tone.js & AnalyserNode](http://localhost:5173/demos/cross/audio/) | Asks permission |
| X.3 | [Camera & ML: hand tracking drives motion](http://localhost:5173/demos/cross/camera-ml/) | Asks permission |
| X.4 | [Physics as a driver: Matter.js vs Rapier 2D](http://localhost:5173/demos/cross/physics/) | GPU heavy |
| X.5 | [The 12 principles of animation, for interfaces](http://localhost:5173/demos/cross/principles/) |  |
| X.6 | [Easing, springs & interpolation](http://localhost:5173/demos/cross/easing-springs/) |  |
| X.7 | [Choreography: stagger, sequencing & FLIP](http://localhost:5173/demos/cross/choreography/) |  |
| X.8 | [Performance lab: property cost, CLS, INP, resolution, tools](http://localhost:5173/demos/cross/performance/) | GPU heavy |
| X.9 | [Accessibility lab: reduced motion, WCAG 2.2.2, 2.3.1, 2.3.3](http://localhost:5173/demos/cross/accessibility/) |  |
| X.10 | [Live tuning tools: Tweakpane, lil-gui, Leva](http://localhost:5173/demos/cross/tuning/) |  |
