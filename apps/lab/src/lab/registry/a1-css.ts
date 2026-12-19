import type { Branch } from './types';

export const a1: Branch = {
  key: 'a1',
  title: 'A1 · Native CSS',
  blurb: 'Animation with no JavaScript library: transitions, keyframes, modern animatable primitives, easing, stagger, scroll-driven and scroll-triggered animation, scroll-state queries, view transitions, native UI elements and Houdini.',
  demos: [
    {
      id: 'A1.1', path: 'demos/a1-css/transitions/', title: 'Transitions & @starting-style',
      covers: ['transition', 'transitionend', '@starting-style', 'transition-behavior: allow-discrete'],
      try: [
        'Hover and Tab-focus the buttons in the first card: each property has its own duration and delay.',
        'Click the card in “State changes” to toggle it.',
        'Add and remove list items: they animate in from <code>@starting-style</code> and out to <code>display: none</code>.',
      ],
      notice: [
        'Transitions only run between two states; they can’t loop.',
        'Without <code>@starting-style</code>, a newly inserted element has no “before” state, so it just pops in.',
        '<code>allow-discrete</code> keeps <code>display</code> at its old value until the exit transition ends.',
      ],
    },
    {
      id: 'A1.2', path: 'demos/a1-css/keyframes/', title: '@keyframes animations',
      covers: ['@keyframes', 'animation-delay', 'fill-mode', 'direction', 'play-state', 'iteration-count'],
      try: [
        'Watch the loops: pulse, spin and a bounce with per-keyframe easing.',
        'Press <b>Replay</b> in the fill-mode card and compare the four boxes during the 1 s delay and after the end.',
        'Use the controls to pause, reverse and change the iteration count.',
      ],
      notice: [
        '<code>backwards</code> applies the first keyframe during the delay; <code>forwards</code> keeps the last one after the end.',
        'A keyframe can set its own <code>animation-timing-function</code> for the next segment (the bounce uses this).',
      ],
    },
    {
      id: 'A1.3', path: 'demos/a1-css/primitives/', title: 'Animatable primitives',
      covers: ['translate / rotate / scale', '@property', 'interpolate-size', 'clip-path', 'mask', 'filter', 'backdrop-filter', 'mix-blend-mode', 'offset-path', 'variable fonts'],
      try: [
        'Individual transforms: one box combines two animations that would overwrite each other with <code>transform</code>.',
        '@property: watch the gradient border rotate and the number count up, with no JavaScript.',
        'Click <b>Toggle</b> on the auto-height panel.',
        'Hover the clip-path and mask cards; drag nothing, just watch the glass and blend cards.',
        'Hover the variable-font letters.',
      ],
      notice: [
        'An unregistered custom property can’t be interpolated: it flips halfway. <code>@property</code> gives it a type.',
        'Animating to <code>height: auto</code> needs <code>interpolate-size</code> (Chromium); other browsers snap.',
        'Variable fonts animate weight and width smoothly because the axes are continuous.',
      ],
    },
    {
      id: 'A1.4', path: 'demos/a1-css/easing/', title: 'Easing: cubic-bezier, steps(), linear() springs',
      src: 'main.ts',
      covers: ['cubic-bezier()', 'steps()', 'linear()', 'sprite sheets', 'spring → linear()'],
      try: [
        'Press <b>Run race</b> and compare how each easing gets to the same place.',
        'Drag the spring sliders: the generated <code>linear()</code> string and the curve update live.',
        'Watch the sprite sheet played with <code>steps()</code>.',
      ],
      notice: [
        'Every curve is sampled from the browser itself via WAAPI, so what you see is exactly what CSS does.',
        '<code>linear()</code> with enough points can fake any curve, including springs and bounces, in pure CSS.',
        '<code>steps(8)</code> jumps between frames instead of sliding, which is what a sprite sheet needs.',
      ],
    },
    {
      id: 'A1.5', path: 'demos/a1-css/stagger/', title: 'Stagger with sibling-index()',
      tags: ['chromium'],
      covers: ['sibling-index()', 'sibling-count()', '--i fallback'],
      try: ['Press <b>Replay</b>. Compare the left grid (pure CSS) with the right grid (JS sets <code>--i</code>).', 'Switch the pattern between “in order” and “from center”.'],
      notice: ['Both grids should look identical. The left one needs no JavaScript at all, but only works in Chromium for now.'],
    },
    {
      id: 'A1.6', path: 'demos/a1-css/scroll-driven/', title: 'Scroll-driven animations',
      covers: ['animation-timeline: scroll()', 'view()', 'animation-range', 'view-timeline-name', 'timeline-scope', 'parallax', 'horizontal scroll'],
      try: ['Scroll slowly down the page and back up.', 'Watch the top progress bar, the reveals, the parallax layers and the horizontal section.'],
      notice: [
        'Animation progress follows scroll position exactly, in both directions. Stop scrolling and it stops.',
        'These run off the main thread, so they stay smooth even during jank.',
        'Baseline since Firefox 159 (Oct 2026); older browsers show the content without animation.',
      ],
    },
    {
      id: 'A1.7', path: 'demos/a1-css/scroll-triggered/', title: 'Scroll-triggered animations',
      tags: ['chromium'],
      covers: ['timeline-trigger', 'animation-trigger', 'play-forwards / play-backwards', 'IntersectionObserver fallback'],
      try: ['Read the banner: it says whether native CSS triggers or the IntersectionObserver fallback is running.', 'Scroll down past the cards, then back up.'],
      notice: [
        'Unlike scroll-driven animation, these play on their own clock once triggered: a quick flick still gets the full animation.',
        'Section 1 plays backwards when you scroll back up; section 2 plays only once.',
      ],
    },
    {
      id: 'A1.8', path: 'demos/a1-css/scroll-state/', title: 'Scroll-state queries & scroll snap',
      tags: ['chromium'],
      covers: ['scroll-state(stuck)', 'scroll-state(snapped)', 'scroll-state(scrollable)', 'scroll-snap'],
      try: ['Scroll the page: the header restyles once it sticks.', 'Swipe or scroll the carousel: the snapped card grows.', 'Scroll the small box: the top and bottom fade hints appear only when there is more to scroll.'],
      notice: ['All of this is CSS-only. Before scroll-state queries it needed scroll listeners or IntersectionObserver.'],
    },
    {
      id: 'A1.9', path: 'demos/a1-css/view-transitions-spa/', title: 'View transitions (same-document)',
      covers: ['document.startViewTransition()', 'view-transition-name', 'view-transition-class', 'transition types'],
      try: ['Toggle grid / list layout.', 'Click a tile to open it, then press Back. The tile morphs into the hero image.', 'Use Next / Previous in the detail view: the slide direction comes from transition types.'],
      notice: ['The browser screenshots the old state, updates the DOM, then animates between snapshots. You write zero tweening code.'],
    },
    {
      id: 'A1.10', path: 'demos/a1-css/view-transitions-mpa/', title: 'View transitions (cross-document)',
      tags: ['multi-page'],
      covers: ['@view-transition { navigation: auto }', 'pagereveal', 'MPA morphs'],
      try: ['Click a card. This is a real navigation to another HTML page.', 'Use the browser Back button.'],
      notice: ['Full page loads still morph the shared card. Unsupported browsers just navigate normally.'],
    },
    {
      id: 'A1.11', path: 'demos/a1-css/view-transitions-scoped/', title: 'Element-scoped view transitions',
      tags: ['chromium'],
      covers: ['element.startViewTransition()', 'concurrent transitions', 'nested transitions'],
      try: ['Click <b>Shuffle</b> on the left list, then immediately on the right list.', 'Type in the input while a transition runs.'],
      notice: ['Two transitions run at the same time, and the rest of the page stays interactive. With document-level transitions the second one would cancel the first.'],
    },
    {
      id: 'A1.12', path: 'demos/a1-css/native-ui/', title: 'Popover, dialog & details',
      covers: ['popover', '<dialog>', '::backdrop', '::details-content', '@starting-style', 'overlay'],
      try: ['Open and close the popover (also with Esc and by clicking outside).', 'Open the dialog; close it.', 'Expand and collapse the accordion.'],
      notice: ['Entry and exit both animate, including to and from <code>display: none</code> and the top layer.'],
    },
    {
      id: 'A1.13', path: 'demos/a1-css/houdini/', title: 'Houdini Paint API',
      tags: ['chromium'],
      covers: ['CSS.paintWorklet', 'paint()', 'animating worklet inputs with @property', 'Animation Worklet (abandoned)'],
      try: ['Hover the cards. The backgrounds are drawn by a JavaScript paint worklet, driven by animated CSS custom properties.'],
      notice: ['The worklet repaints whenever an input property changes, so a CSS animation on <code>--t</code> animates the drawing.'],
    },
  ],
};
