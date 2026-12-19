# Web Animation & Motion: Family Tree (revised 2026-12-18)

Legend: `[+]` added in review · `[~]` corrected or updated · `[legacy]` avoid for new work ·
`[Chromium]` Chrome/Edge only · `[OT]` origin trial · `[Baseline]` works in all major engines

How to read it: branches A–E split by **render target** (who paints the pixels).
Some things apply to every branch, so they are listed once at the end instead of under each branch:
**drivers** (what moves an animation forward), **fundamentals**, **performance**, **accessibility**, **tooling**.
Tweening engines are also render-target agnostic: GSAP can animate a DOM element, an SVG path, or a Three.js shader uniform.

Every branch is built as runnable demos in the lab: `pnpm dev` opens the atlas. The IDs (L.1, A1.6, C2.3, X.8 …)
are listed in [TESTING.md](TESTING.md#9-demo-catalogue), and [README.md](README.md) covers setup.

```
WEB ANIMATION & MOTION
│
├── LEVEL 0: HARDWARE / OS
│   GPU ← native graphics APIs: Metal (Apple) · Direct3D 11/12 (Windows) · Vulkan / OpenGL (Linux, Android)
│   [+] Display refresh 60 / 90 / 120 Hz → frame budget 16.7 / 11.1 / 8.3 ms
│
└── LEVEL 1: BROWSER RENDERING ENGINE  (Blink = Chrome/Edge · WebKit = Safari · Gecko = Firefox)
    │   Frame pipeline: JS → Style → Layout → Paint → Composite (GPU)
    │   [+] Main thread vs compositor thread: transform and opacity (often filter) animate on the
    │       compositor with no layout or paint → will-change, layer promotion, layout thrashing
    │   Heartbeat for JS animation: requestAnimationFrame()
    │   [+] document.timeline · element.getAnimations() · requestVideoFrameCallback()
    │   Helpers: IntersectionObserver, ResizeObserver, prefers-reduced-motion
    │   [+] OffscreenCanvas + Web Workers (render canvas off the main thread)
    │   [+] Page Visibility (pause when tab hidden) · scrollend event
    │
    ├── BRANCH A: DOM / CSS  (you move HTML elements; the browser draws them)
    │   ├── A1. Native CSS
    │   │   ├── Transitions (hover, state changes)
    │   │   │   └── [+] @starting-style + transition-behavior: allow-discrete (enter/exit, to/from display:none)
    │   │   ├── @keyframes animations (time-based loops and sequences)
    │   │   ├── [+] Animatable primitives
    │   │   │   ├── Individual transforms: translate / rotate / scale
    │   │   │   ├── @property: typed custom properties → animate gradients, numbers, angles
    │   │   │   ├── interpolate-size / calc-size(): animate to height:auto [Chromium]
    │   │   │   ├── clip-path · mask · filter · backdrop-filter · mix-blend-mode
    │   │   │   ├── offset-path (CSS motion path)
    │   │   │   └── Variable fonts: font-variation-settings / font-weight
    │   │   ├── [+] Easing: cubic-bezier() · steps() (sprite sheets) · linear() (springs and bounces in pure CSS)
    │   │   ├── [+] Stagger helpers: sibling-index() / sibling-count() [Chromium]
    │   │   ├── Scroll-DRIVEN animations: animation-timeline: scroll() / view()
    │   │   │       [~] Baseline: Chrome 115, Safari 26, Firefox 159 (Oct 2026)
    │   │   ├── Scroll-TRIGGERED animations (play once when reached)
    │   │   │       [~] now real CSS: timeline-trigger + animation-trigger [Chromium, Chrome 146 release notes]
    │   │   │       IntersectionObserver fallback elsewhere
    │   │   ├── [+] Scroll-state container queries: scroll-state(stuck / snapped / scrollable) [Chromium]
    │   │   ├── View Transitions API  [~] now three kinds
    │   │   │   ├── Same-document: document.startViewTransition() (SPA)
    │   │   │   ├── Cross-document: @view-transition { navigation: auto } (MPA)
    │   │   │   └── Element-scoped: element.startViewTransition() [Chromium, Chrome 147]
    │   │   ├── [+] Native UI elements: popover · <dialog> · <details> (::details-content)
    │   │   └── [+] Houdini Paint API (paint worklet) [Chromium] · Animation Worklet [abandoned]
    │   │
    │   ├── A2. Web Animations API (WAAPI): JS control over the same CSS engine
    │   │   ├── element.animate() · Animation: play / pause / reverse / playbackRate / finished
    │   │   ├── [+] KeyframeEffect · commitStyles() · composite: add / accumulate
    │   │   └── [+] ScrollTimeline / ViewTimeline objects (scroll-driven from JS)
    │   │
    │   └── A3. JS libraries (sit on top of A1/A2 + rAF)
    │       ├── Core tweening engines (render-target agnostic: they tween any number)
    │       │   ├── GSAP  ← industry standard for agency sites
    │       │   │   │   [~] 100% free incl. every plugin since 30 Apr 2025 (Webflow owns it; v3.13)
    │       │   │   ├── Scroll: ScrollTrigger, ScrollSmoother, Observer, [+] ScrollTo
    │       │   │   ├── Text: SplitText (rewritten in 3.13), ScrambleText, [+] TextPlugin
    │       │   │   ├── Layout morphs: Flip
    │       │   │   ├── Interaction: Draggable, Inertia
    │       │   │   ├── [+] Paths: MotionPath, MorphSVG, DrawSVG (see B)
    │       │   │   ├── [+] Physics: Physics2D, PhysicsProps
    │       │   │   ├── Easing: CustomEase, CustomBounce, CustomWiggle, [+] EasePack
    │       │   │   └── [+] Tooling / bridges: GSDevTools, PixiPlugin, gsap.matchMedia() (reduced motion)
    │       │   ├── Motion (formerly Framer Motion): React / Vue / vanilla
    │       │   │   ├── [+] Hybrid engine: runs on WAAPI when it can, JS otherwise
    │       │   │   ├── [+] Layout animations (layout, layoutId), AnimatePresence (exit), gestures, scroll()
    │       │   │   └── [+] Motion+ (paid extras, e.g. animateView)
    │       │   ├── Anime.js  [~] v4 (2025): modular rewrite with timeline, draggable, scroll observer, WAAPI mode
    │       │   ├── React Spring (physics-based)
    │       │   ├── AutoAnimate (zero-config list/layout animation)
    │       │   ├── [+] Tween.js (tiny, common alongside Three.js)
    │       │   └── [+] [legacy] Velocity.js · Popmotion (folded into Motion) · ScrollMagic · Mo.js
    │       ├── [+] Framework-native transitions
    │       │   ├── React: <ViewTransition> (stable in React 19.3, Sep 2026) · react-transition-group [legacy]
    │       │   ├── Vue: <Transition> / <TransitionGroup>
    │       │   ├── Svelte: transition: / animate: directives, svelte/motion (Spring, Tween)
    │       │   ├── Angular: animate.enter / animate.leave + CSS (@angular/animations deprecated in v20.2)
    │       │   └── Astro: <ClientRouter /> (view transitions)
    │       ├── Smooth scroll: Lenis, Locomotive Scroll (v5 is built on Lenis), GSAP ScrollSmoother
    │       ├── Page transitions: Barba.js, Swup, Taxi.js (native alternative: cross-document view transitions)
    │       ├── [+] Text splitting / typing: Splitting.js, SplitType, Typed.js (or GSAP SplitText)
    │       ├── [+] Animated numbers: NumberFlow, CountUp.js
    │       ├── Cursor followers: Cuberto Mouse Follower (on GSAP), custom builds
    │       └── Reveal-on-scroll: AOS [legacy] (native scroll-driven / scroll-triggered CSS covers this)
    │
    ├── BRANCH B: SVG  (vector shapes inside the DOM)
    │   ├── SMIL <animate>, <animateMotion> [legacy, still supported]
    │   ├── CSS / WAAPI applied to SVG: stroke-dasharray line drawing, transforms,
    │   │       [+] d: path() morphing (not in Safari)
    │   ├── GSAP MorphSVG · DrawSVG · MotionPath
    │   ├── [+] SVG.js (active) · Flubber (shape interpolation) · KUTE.js
    │   ├── [+] D3 (d3-transition): data-driven SVG / canvas animation
    │   ├── [+] SVG filters: feTurbulence / feDisplacementMap (distortion, liquid effects)
    │   ├── Vivus, Snap.svg [legacy] (line drawing)
    │   └── Lottie  [~] lottie-web's SVG renderer is legacy; the current player is dotLottie (see Side Family, → C)
    │
    ├── BRANCH C: <canvas>  (you paint every pixel, every frame)
    │   │
    │   ├── C1. Canvas 2D context  [~] immediate-mode 2D API; browsers usually GPU-accelerate it,
    │   │   │                          but you get no shader access (not really "CPU")
    │   │   ├── p5.js (also has a WEBGL mode) · Paper.js · Konva · Fabric.js
    │   │   ├── [+] Two.js (one API → SVG / Canvas / WebGL) · Zdog (flat pseudo-3D) · CreateJS/EaselJS [legacy]
    │   │   ├── [+] Sprite sheets and image sequences (drawImage per frame; Apple-style scroll-scrubbed products)
    │   │   └── [+] Generative techniques: noise (simplex), flow fields, particle systems
    │   │
    │   ├── C2. ★ WebGL ★  canvas.getContext('webgl2')
    │   │   │   What it is: JS binding to OpenGL ES (WebGL1 = ES 2.0, WebGL2 = ES 3.0)
    │   │   │   Under it: ANGLE translates the calls → Direct3D / Metal / Vulkan / OpenGL → GPU (Level 0)
    │   │   │             (ANGLE: Chrome on all platforms, Safari, Firefox on Windows)
    │   │   │   Language: GLSL ES shaders (vertex + fragment)
    │   │   │
    │   │   ├── Thin wrappers: OGL · regl · twgl.js · [+] luma.gl
    │   │   ├── 3D engines
    │   │   │   ├── Three.js  ← Lusion and most award-site studios
    │   │   │   │   │   [~] not every one: Active Theory is known for its own in-house framework
    │   │   │   │   ├── React Three Fiber (R3F) → Drei, @react-three/postprocessing,
    │   │   │   │   │       [+] @react-three/rapier, @react-three/xr, uikit, Leva
    │   │   │   │   ├── [+] Other bindings: TresJS (Vue) · Threlte (Svelte) · A-Frame (HTML / WebXR)
    │   │   │   │   ├── [+] pmndrs/postprocessing (bloom, depth of field, etc.)
    │   │   │   │   ├── [+] Gaussian splatting: Spark (World Labs) · Three.js native splat renderer (r186)
    │   │   │   │   └── Theatre.js (visual timeline editor for Three/R3F)
    │   │   │   │           [~] at risk: last public release v0.7 (Aug 2023); 1.0 work moved to a private repo
    │   │   │   ├── Babylon.js
    │   │   │   ├── PlayCanvas
    │   │   │   └── [+] Needle Engine (Unity / Blender → three.js) · Wonderland Engine
    │   │   ├── 2D on GPU: PixiJS · [+] Phaser (2D game engine) · Spine / DragonBones runtimes (2D skeletal)
    │   │   ├── Image/shader effects on DOM content: custom GLSL ·
    │   │   │       curtains.js [~] superseded by gpu-curtains (WebGPU rewrite by the same author)
    │   │   ├── [+] Shader resources: Shadertoy · LYGIA (shader function library) · glslify ·
    │   │   │       ShaderGradient · Vanta.js (preset backgrounds)
    │   │   ├── [+] Physics: Rapier (WASM) · cannon-es
    │   │   ├── [+] Data viz on GPU: deck.gl (on luma.gl)
    │   │   ├── [+] Whole-app canvas renderers: Flutter Web (Skia CanvasKit / Skwasm)
    │   │   └── Exported runtimes: Spline, Rive, Unity, Unicorn Studio → see Side Family
    │   │
    │   ├── C3. WebGPU  (WebGL's successor: modern API + compute shaders)
    │   │   │   Language: WGSL
    │   │   │   [~] Browser implementations (not engines): Dawn (Chromium) · wgpu (Firefox) · WebKit's own on Metal (Safari)
    │   │   │   [+] Support: Chrome/Edge 113+ · Safari 26 · Firefox 141 (Windows), 145+ (Apple Silicon macOS);
    │   │   │       Linux still rolling out in Firefox and Chromium
    │   │   ├── Three.js WebGPURenderer + TSL
    │   │   │       [~] TSL compiles to WGSL or GLSL; the renderer falls back to WebGL2 by itself
    │   │   ├── Babylon.js · PixiJS v8 · [+] PlayCanvas · TypeGPU · gpu-curtains
    │   │   ├── [+] Main reason to use it: compute shaders → millions of GPU particles, fluid / cloth simulation
    │   │   └── [~] Not animation, footnote only: ML compute (Transformers.js / ONNX Runtime Web)
    │   │
    │   └── [+] C4. HTML-in-Canvas  [OT, Chromium 148–160]
    │           Draws live DOM into canvas / WebGL / WebGPU textures: shader effects on real HTML (bridges A and C)
    │
    ├── [+] BRANCH D: VIDEO & IMAGE SEQUENCES  (motion rendered ahead of time; the browser only plays it)
    │   ├── <video>: MP4 (H.264 / HEVC / AV1) · WebM (VP9 / AV1)
    │   ├── Transparent video: WebM VP9 alpha (Chrome, Firefox) + HEVC with alpha (Safari)
    │   ├── Scroll-scrubbed video (currentTime driven by scroll; encode with frequent keyframes)
    │   ├── Image sequences on canvas (see C1)
    │   ├── Animated images: GIF · APNG · animated WebP · animated AVIF
    │   ├── WebCodecs (frame-accurate decoding) · requestVideoFrameCallback()
    │   └── Video as a WebGL / WebGPU texture
    │
    └── [+] BRANCH E: IMMERSIVE (WebXR Device API: VR / AR sessions, rendered through C2 / C3)
        └── Three.js · Babylon.js · A-Frame · Needle Engine · @react-three/xr · PlayCanvas


── SIDE FAMILY: AUTHORING TOOLS → FILE → RUNTIME → BRANCH ──
    Webflow Interactions (GSAP-powered) → A · Framer (Motion) → A
    After Effects (+ Bodymovin / LottieFiles plugin) → Lottie JSON / .lottie →
        lottie-web [legacy; SVG / canvas / HTML] or [~] dotLottie (ThorVG in WASM: Software / WebGL2 / WebGPU) → B / C
    [+] Cavalry · LottieFiles Creator · Jitter → Lottie (Jitter also exports video / GIF → D)
    Rive → .riv → Rive runtime (C++ → WASM; Rive Renderer on WebGL2, or Canvas 2D) → C
    Spline → scene → @splinetool/runtime (Three.js-based) → C2
    [+] Unicorn Studio → scene JSON → Unicorn SDK (no-code WebGL shader effects) → C2
    [+] SVGator → animated SVG (CSS or JS) → B
    [+] Adobe Animate → HTML5 Canvas (CreateJS) → C1 [legacy]
    [+] Blender / Cinema 4D / Houdini → glTF / GLB (+ Draco / meshopt / KTX2 via gltf-transform) → C2 / C3
    [+] Unity → WebGL build (WebGPU experimental in Unity 6) · Godot → web export → C2
    [+] Figma prototypes (Smart Animate): design handoff only, no production runtime

── [+] SIDE FAMILY: WEB TECH → VIDEO OUTPUT ──
    Remotion (React → MP4) · Motion Canvas (TypeScript → video)


── [+] CROSS-CUTTING 1: DRIVERS (what moves an animation forward; any branch) ──
    Time (clock / rAF) · Scroll (position, velocity) · Pointer, cursor, drag, gestures
    State and routing (enter / exit, view transitions) · Device sensors (DeviceOrientation tilt)
    Audio (Web Audio AnalyserNode, Tone.js) · Camera / ML (MediaPipe hand and face tracking) · Gamepad
    Physics simulation: Matter.js (2D) · Rapier · cannon-es

── [+] CROSS-CUTTING 2: MOTION DESIGN FUNDAMENTALS ──
    12 principles of animation · easing curves · duration-based vs spring (stiffness / damping / mass)
    Choreography: stagger, overlap, sequencing · interruptibility (retarget mid-animation)
    FLIP technique (First, Last, Invert, Play) · interpolation: lerp / damp, colour spaces (oklch)

── [+] CROSS-CUTTING 3: PERFORMANCE ──
    Compositor-only properties · avoid layout thrashing · frame budget at 60 / 120 Hz
    content-visibility · lazy-init WebGL · cap devicePixelRatio · dispose GPU resources
    Core Web Vitals affected by motion: INP, CLS
    Tools: DevTools Performance + Animations panels · Rendering tab (paint flashing, layer borders) ·
           Spector.js · stats.js · r3f-perf · GSDevTools

── [+] CROSS-CUTTING 4: ACCESSIBILITY ──
    prefers-reduced-motion (reduce motion, don't just delete it)
    WCAG 2.2.2 Pause, Stop, Hide (A) · 2.3.1 Three Flashes (A) · 2.3.3 Animation from Interactions (AAA)
    Keep reading order, focus and semantics when text is split or content is drawn into canvas

── [+] CROSS-CUTTING 5: LIVE TUNING TOOLS ──
    Tweakpane · lil-gui · Leva · Theatre.js Studio · GSDevTools
```
