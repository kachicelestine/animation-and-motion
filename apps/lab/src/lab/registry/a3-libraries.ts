import type { Branch } from './types';

export const a3: Branch = {
  key: 'a3',
  title: 'A3 · JavaScript libraries',
  blurb: 'Tweening engines, framework-native transitions, smooth scroll, page transitions, text, numbers and cursors. These sit on top of CSS / WAAPI / rAF.',
  demos: [
    /* ---------- GSAP ---------- */
    {
      id: 'A3.1', path: 'demos/a3-gsap/core/', title: 'GSAP core: tweens, timelines, stagger',
      covers: ['gsap.to / from / fromTo', 'timeline + labels + position parameter', 'stagger', 'quickTo', 'gsap.matchMedia()', 'tweening non-DOM objects'],
      try: [
        'Use the timeline transport: play, pause, reverse, seek to a label, change timeScale.',
        'Move your mouse over the quickTo card: the follower uses <code>gsap.quickTo</code>.',
        'Turn on reduced motion in DevTools → Rendering and reload: <code>gsap.matchMedia()</code> swaps the big motion for a fade.',
      ],
      notice: ['The position parameter (<code>"-=0.3"</code>, <code>"&lt;"</code>, labels) is how GSAP choreographs overlap.', 'GSAP tweens any number on any object; the counter animates a plain JS object.'],
    },
    {
      id: 'A3.2', path: 'demos/a3-gsap/scroll/', title: 'GSAP ScrollTrigger, ScrollTo, Observer',
      covers: ['ScrollTrigger: scrub, pin, snap, batch, toggleActions', 'ScrollToPlugin', 'Observer'],
      try: ['Scroll through the page. Watch the pinned section and the scrubbed timeline.', 'Use the nav buttons (ScrollTo) to jump to sections.', 'In the Observer box, swipe, wheel or drag up and down.'],
      notice: ['<code>scrub: 1</code> adds a 1 s catch-up so the motion feels smooth.', 'The pinned panel stays put while its timeline plays, then releases.', 'The markers (start/end lines) are on, so you can see the trigger points.'],
    },
    {
      id: 'A3.3', path: 'demos/a3-gsap/scroll-smoother/', title: 'GSAP ScrollSmoother',
      covers: ['ScrollSmoother', 'data-speed parallax', 'data-lag'],
      try: ['Scroll with the mouse wheel. The page glides.', 'Watch the elements with <code>data-speed</code> and <code>data-lag</code>.'],
      notice: ['ScrollSmoother keeps native scrolling but moves the content with a transform. That is why it needs a wrapper and a content element.'],
    },
    {
      id: 'A3.4', path: 'demos/a3-gsap/text/', title: 'GSAP SplitText, ScrambleText, TextPlugin',
      covers: ['SplitText (chars / words / lines, mask, autoSplit)', 'ScrambleTextPlugin', 'TextPlugin'],
      try: ['Press each Replay button.', 'Resize the window: <code>autoSplit</code> re-splits lines and the animation still works.'],
      notice: ['SplitText adds <code>aria-label</code> so screen readers still read the whole sentence, not single letters.'],
    },
    {
      id: 'A3.5', path: 'demos/a3-gsap/flip/', title: 'GSAP Flip',
      covers: ['Flip.getState / Flip.from', 'layout changes', 'filtering', 'reparenting'],
      try: ['Toggle grid / list.', 'Filter by colour.', 'Click a tile to move it into the “featured” slot (reparenting).'],
      notice: ['Flip records positions, lets you change the DOM freely, then animates from old to new. This is the FLIP technique (see X.7).'],
    },
    {
      id: 'A3.6', path: 'demos/a3-gsap/interaction/', title: 'GSAP Draggable & Inertia',
      covers: ['Draggable', 'InertiaPlugin', 'bounds', 'snap', 'rotation drag'],
      try: ['Throw the cards: they keep momentum and snap to the grid.', 'Spin the knob.', 'Drag the slider handle.'],
      notice: ['Inertia measures release velocity and decelerates naturally. Snapping picks the landing spot before the throw ends.'],
    },
    {
      id: 'A3.7', path: 'demos/a3-gsap/physics-ease-tools/', title: 'GSAP physics, custom eases & GSDevTools',
      covers: ['Physics2DPlugin', 'PhysicsPropsPlugin', 'CustomEase', 'CustomBounce', 'CustomWiggle', 'EasePack (RoughEase, SlowMo, ExpoScaleEase)', 'GSDevTools'],
      try: ['Click <b>Confetti</b> (Physics2D).', 'Compare the eases in the visualizer.', 'Use the GSDevTools panel at the bottom to scrub, loop and slow the timeline.'],
      notice: ['GSDevTools is a timeline debugger you can add to any page during development.'],
    },
    /* ---------- Motion ---------- */
    {
      id: 'A3.8', path: 'demos/a3-motion/vanilla/', title: 'Motion (vanilla JS)',
      covers: ['animate()', 'springs', 'stagger', 'scroll()', 'inView()', 'hover() / press()', 'animateLayout()', 'hybrid WAAPI engine'],
      try: ['Click the spring buttons.', 'Hover and press the cards.', 'Scroll: the progress bar and inView reveals are Motion.', 'Press <b>Reorder</b> to run a layout animation.'],
      notice: ['Motion runs on WAAPI when it can (hardware accelerated) and falls back to its JS engine for springs and non-CSS values.'],
    },
    {
      id: 'A3.9', path: 'demos/a3-motion/react/', title: 'Motion for React', src: 'main.tsx',
      covers: ['motion components', 'layout & layoutId', 'AnimatePresence', 'drag', 'whileHover / whileTap', 'useScroll / useSpring / useTransform', 'Reorder'],
      try: ['Click tabs: the underline glides between them (layoutId).', 'Add and remove notifications (AnimatePresence exit animations).', 'Drag the card and the list items (Reorder).', 'Scroll the page.'],
      notice: ['Layout animations come from a single <code>layout</code> prop: Motion measures before and after each render and animates the difference.'],
    },
    {
      id: 'A3.10', path: 'demos/a3-motion/vue/', title: 'Motion for Vue', src: 'App.vue',
      covers: ['motion-v', '<motion.div>', 'AnimatePresence', 'layout', 'gestures'],
      try: ['Toggle the panel, add list items, hover and press the buttons.'],
      notice: ['Same engine and props as Motion for React, written as Vue components.'],
    },
    /* ---------- Other engines ---------- */
    {
      id: 'A3.11', path: 'demos/a3-libs/animejs/', title: 'Anime.js v5',
      covers: ['animate()', 'createTimeline()', 'stagger()', 'createDraggable()', 'onScroll()', 'splitText()', 'createLayout()', 'svg.createDrawable()', 'waapi.animate()'],
      try: ['Replay each card. Drag the draggable. Scroll for the onScroll card.'],
      notice: ['v4/v5 are modular: import only what you use. <code>waapi.animate()</code> uses the browser engine with the same API.'],
    },
    {
      id: 'A3.12', path: 'demos/a3-libs/react-spring/', title: 'React Spring', src: 'main.tsx',
      covers: ['useSpring', 'useTrail', 'useTransition', 'spring configs', 'interruptible animation'],
      try: ['Click the toggle rapidly: springs retarget mid-motion without jumps.', 'Compare the config presets.'],
      notice: ['There is no duration: motion comes from tension and friction, so interruptions stay smooth.'],
    },
    {
      id: 'A3.13', path: 'demos/a3-libs/auto-animate/', title: 'AutoAnimate',
      covers: ['autoAnimate(parent)', 'add / remove / sort'],
      try: ['Add, remove, sort and shuffle the list.'],
      notice: ['One line of setup: <code>autoAnimate(list)</code>. It watches DOM changes and animates them.'],
    },
    {
      id: 'A3.14', path: 'demos/a3-libs/tweenjs/', title: 'Tween.js',
      covers: ['new Tween()', 'chain', 'yoyo / repeat', 'Easing', 'manual update loop'],
      try: ['Press Start. Then try different easing families.'],
      notice: ['Tween.js has no render loop of its own: you call <code>group.update()</code> every frame. That is why it pairs well with Three.js.'],
    },
    {
      id: 'A3.15', path: 'demos/a3-libs/legacy/', title: 'Legacy libraries', tags: ['legacy'],
      covers: ['Velocity.js', 'Popmotion', 'ScrollMagic', 'Mo.js', 'AOS'],
      try: ['Run each card, then scroll for ScrollMagic and AOS.'],
      notice: ['All still work, but each has a modern replacement: WAAPI, Motion, ScrollTrigger / scroll-driven CSS, and native scroll triggers.'],
    },
    /* ---------- Framework-native ---------- */
    {
      id: 'A3.16', path: 'demos/a3-frameworks/react-view-transition/', title: 'React <ViewTransition>', src: 'main.tsx',
      covers: ['<ViewTransition> (React 19.3)', 'startTransition', 'enter / exit / share', 'name prop'],
      try: ['Open and close items; switch tabs. All animations come from React wrapping updates in view transitions.'],
      notice: ['React decides when to call <code>startViewTransition</code>: updates inside <code>startTransition</code> animate, urgent ones don’t.'],
    },
    {
      id: 'A3.17', path: 'demos/a3-frameworks/vue-transition/', title: 'Vue <Transition> & <TransitionGroup>', src: 'App.vue',
      covers: ['<Transition>', 'mode="out-in"', '<TransitionGroup> move classes', 'JS hooks'],
      try: ['Toggle, switch views, shuffle and add/remove list items.'],
      notice: ['Vue adds <code>-enter-from</code>, <code>-leave-to</code> and <code>-move</code> classes; your CSS does the animating.'],
    },
    {
      id: 'A3.18', path: 'demos/a3-frameworks/svelte/', title: 'Svelte transitions & motion', src: 'App.svelte',
      covers: ['transition: / in: / out:', 'animate:flip', 'svelte/motion Spring', 'svelte/motion Tween'],
      try: ['Toggle items, shuffle the list, move the mouse over the spring card.'],
      notice: ['Svelte compiles transitions to CSS animations where possible; <code>Spring</code> and <code>Tween</code> are reactive values.'],
    },
    {
      id: 'A3.19', path: 'demos/a3-frameworks/angular/', title: 'Angular animate.enter / animate.leave',
      covers: ['animate.enter', 'animate.leave', 'signals', '@angular/animations (deprecated)'],
      try: ['Add and remove toasts; toggle the panel.'],
      notice: ['Angular adds the CSS class on enter and waits for the leave animation before removing the element. No animation DSL needed.'],
    },
    {
      id: 'A3.20', path: 'demos/a3-frameworks/astro/', title: 'Astro <ClientRouter />', tags: ['external', 'multi-page'],
      covers: ['Astro ClientRouter', 'transition:name', 'transition:animate', 'transition:persist'],
      try: ['Run <code>pnpm dev:astro</code> in a second terminal, then click the link on this page.'],
      notice: ['Astro is its own framework, so this demo is a separate app in <code>apps/astro-transitions</code>.'],
      smoke: 'load-only',
      allowErrors: ['ERR_CONNECTION_REFUSED'], // the status check pings :4321 even when the Astro server is off
    },
    /* ---------- Scroll, pages, text, numbers, cursor ---------- */
    {
      id: 'A3.21', path: 'demos/a3-scroll/lenis/', title: 'Lenis smooth scroll',
      covers: ['Lenis', 'lerp vs duration', 'scrollTo', 'GSAP ScrollTrigger integration'],
      try: ['Scroll with the wheel. Toggle Lenis off and compare.', 'Change the lerp slider.'],
      notice: ['Lenis keeps the real scroll position (unlike older libraries), so <code>position: sticky</code> and scroll-driven CSS still work.'],
    },
    {
      id: 'A3.22', path: 'demos/a3-scroll/locomotive/', title: 'Locomotive Scroll v5',
      covers: ['Locomotive Scroll v5 (built on Lenis)', 'data-scroll-speed', 'data-scroll in-view classes'],
      try: ['Scroll. Watch parallax speeds and the in-view class toggles.'],
      notice: ['v5 delegates smooth scrolling to Lenis and adds parallax and in-view detection on top.'],
    },
    {
      id: 'A3.23', path: 'demos/a3-pages/barba/', title: 'Barba.js page transitions', tags: ['multi-page'],
      covers: ['@barba/core', 'leave / enter hooks', 'GSAP-powered transition'],
      try: ['Click between Home and About. The URL changes, but the page doesn’t fully reload.'],
      notice: ['Barba fetches the next page, swaps the <code>data-barba="container"</code>, and runs your leave/enter animations.'],
    },
    {
      id: 'A3.24', path: 'demos/a3-pages/swup/', title: 'Swup page transitions', tags: ['multi-page'],
      covers: ['swup', 'CSS-class based transitions', 'cache & preload'],
      try: ['Click between pages. Hover a link first to preload it.'],
      notice: ['Swup is CSS-first: it adds <code>is-animating</code> / <code>is-leaving</code> classes and waits for your CSS transitions.'],
    },
    {
      id: 'A3.25', path: 'demos/a3-pages/taxi/', title: 'Taxi.js page transitions', tags: ['multi-page'],
      covers: ['@unseenco/taxi', 'Renderer & Transition classes'],
      try: ['Click between pages.'],
      notice: ['Taxi splits work into Renderers (per page type) and Transitions (between pages).'],
    },
    {
      id: 'A3.26', path: 'demos/a3-libs/text/', title: 'Splitting.js, SplitType, Typed.js',
      covers: ['Splitting.js', 'SplitType', 'Typed.js'],
      try: ['Replay the cards. Watch the typing loop.'],
      notice: ['Splitting.js exposes <code>--char-index</code> CSS variables, so the stagger is pure CSS.'],
    },
    {
      id: 'A3.27', path: 'demos/a3-libs/numbers/', title: 'NumberFlow & CountUp.js',
      covers: ['number-flow', 'CountUp.js', 'Intl.NumberFormat'],
      try: ['Press Randomize a few times. Change the format.'],
      notice: ['NumberFlow rolls individual digits (each digit is its own animated column); CountUp tweens the whole value.'],
    },
    {
      id: 'A3.28', path: 'demos/a3-libs/cursor/', title: 'Cursor followers & magnetic buttons',
      covers: ['Cuberto mouse-follower', 'custom lerp cursor', 'magnetic hover'],
      try: ['Move the mouse around. Hover the buttons and the text.'],
      notice: ['Followers lag behind on purpose: each frame they move a fraction of the way to the pointer (lerp).'],
    },
  ],
};
