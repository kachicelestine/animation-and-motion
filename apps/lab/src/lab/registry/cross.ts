import type { Branch } from './types';

export const cross: Branch = {
  key: 'cross',
  title: 'Cross-cutting · Drivers, fundamentals, performance, accessibility, tooling',
  blurb:
    'These apply to every branch. Drivers decide what moves an animation forward (input, sound, the camera, physics). Fundamentals decide how it should move (principles, easing and springs, choreography). Performance and accessibility decide whether everyone can run it and use it. Tuning tools shorten the loop of change, watch, adjust.',
  demos: [
    {
      id: 'X.1', path: 'demos/cross/input/', title: 'Input drivers: pointer, drag, gestures, tilt, gamepad',
      covers: ['pointer events, getCoalescedEvents / getPredictedEvents', 'lerp vs frame-rate independent damp', 'drag with setPointerCapture, inertia, rubber-band edges, snapping', 'two-pointer pinch / rotate / pan, ctrl+wheel trackpad pinch', 'DeviceOrientation (+ iOS permission)', 'Gamepad API polling, dead zone, vibrationActuator'],
      tags: ['permission'],
      try: ['Move the pointer over pad 1; switch the simulated display rate to 30 and 144 Hz.', 'Fling the card in pad 2; drag it past an edge; tick "snap".', 'Pinch the tile with two fingers (or Ctrl + wheel, Shift + wheel).', 'On a phone, press "Enable motion sensors" and tilt it.', 'Connect a game controller and press a button.'],
      notice: ['The pink (per-frame lerp) dot changes speed with the refresh rate; the blue (damp) dot does not.', 'Direct manipulation (pinch, drag) follows the fingers exactly; smoothing and inertia start only after release.'],
    },
    {
      id: 'X.2', path: 'demos/cross/audio/', title: 'Audio-reactive motion: Tone.js & AnalyserNode',
      covers: ['Tone.start() after a user gesture', 'Tone.Sequence + Transport', 'Tone.Draw: visuals at audio time', 'Analyser FFT and waveform', 'RMS level with attack / release', 'microphone input (UserMedia)'],
      tags: ['permission'],
      try: ['Press "Start audio" (turn the volume down first).', 'Click steps in the sequencer while it plays.', 'Turn on the microphone and clap.'],
      notice: ['The ring is driven by scheduled events and ignores the microphone; the bars and glow are driven by analysis and react to anything.'],
    },
    {
      id: 'X.3', path: 'demos/cross/camera-ml/', title: 'Camera & ML: hand tracking drives motion',
      covers: ['getUserMedia', 'MediaPipe HandLandmarker (WASM + WebGL, on device)', 'requestVideoFrameCallback: one inference per camera frame', 'One Euro filter', 'pinch gesture with hysteresis', 'grab and throw'],
      tags: ['permission'],
      smoke: 'load-only',
      // MediaPipe prints its start-up INFO line through console.error when the CPU delegate starts.
      allowErrors: ['Created TensorFlow Lite XNNPACK delegate'],
      try: ['Press "Start camera" and allow access.', 'Point with your index finger: the particles follow.', 'Pinch near the yellow ball to grab it, move, release to throw.', 'Untick the One Euro filter and hold your hand still.'],
      notice: ['Inference runs at the camera rate (about 30/s); the animation runs at the display rate from the latest result.', 'The model loads from /models (run `pnpm media` once); if it is missing the page fetches it from Google.'],
    },
    {
      id: 'X.4', path: 'demos/cross/physics/', title: 'Physics as a driver: Matter.js vs Rapier 2D',
      covers: ['Matter.js', 'Rapier 2D (WASM)', 'fixed timestep with an accumulator', 'interpolation between steps', 'drag via velocity', 'freeing WASM memory'],
      tags: ['gpu'],
      try: ['Drag bodies in both worlds.', 'Drop 40 more several times and compare the step times.', 'Set ¼× speed and untick "interpolate".', 'Press Explode.'],
      notice: ['Both worlds start from the same bodies but diverge: different solvers.', 'Without interpolation the motion stutters at slow speed or on high-refresh displays.'],
    },
    {
      id: 'X.5', path: 'demos/cross/principles/', title: 'The 12 principles of animation, for interfaces',
      covers: ['squash & stretch', 'anticipation', 'staging', 'straight ahead vs pose to pose', 'follow through & overlapping action', 'slow in & slow out', 'arcs', 'secondary action', 'timing', 'exaggeration', 'solid drawing', 'appeal'],
      try: ['Scroll through: each card plays once.', 'Toggle each principle off and on; click a stage to replay.', 'Press "All principles off", then "All principles on".'],
      notice: ['With all principles off, the motion still "works" but looks mechanical.', 'Arcs come from giving x and y different easings on nested elements.'],
    },
    {
      id: 'X.6', path: 'demos/cross/easing-springs/', title: 'Easing, springs & interpolation',
      covers: ['cubic-bezier editor', 'spring: stiffness, damping, mass, velocity', 'damping ratio', 'spring → CSS linear()', 'interruption: transition vs spring', 'colour spaces: srgb, oklab, oklch', 'legacy vs modern colour interpolation'],
      try: ['Drag the Bézier handles; try the out-back preset.', 'Lower the damping until the spring bounces; copy the CSS.', 'Click "Toggle position" quickly several times.', 'Tick "freeze both at the halfway point".'],
      notice: ['Only the spring keeps its momentum when reversed mid-flight.', 'The two swatches go between the same colours but pass through different ones.'],
    },
    {
      id: 'X.7', path: 'demos/cross/choreography/', title: 'Choreography: stagger, sequencing & FLIP',
      covers: ['stagger by index, row, distance, random', 'ripple from a point', 'all at once vs sequential vs overlapping', 'FLIP by hand with WAAPI', 'interruptible FLIP', 'enter / exit in a FLIP'],
      try: ['Pick stagger patterns; click the grid for a ripple.', 'Compare the three sequencing modes.', 'Shuffle, filter, add and remove tiles; set duration to 2000 ms and click quickly.'],
      notice: ['Overlapping keeps the order of sequential in about half the time.', 'An interrupted FLIP continues from where the tiles are on screen.'],
    },
    {
      id: 'X.8', path: 'demos/cross/performance/', title: 'Performance lab: property cost, CLS, INP, resolution, tools',
      covers: ['composite vs layout vs paint properties', 'Long Animation Frames API', 'layout-shift entries (CLS) and hadRecentInput', 'Event Timing (INP), yielding before work', 'devicePixelRatio and fill rate', 'stats.js', 'Spector.js', 'content-visibility: auto'],
      tags: ['gpu'],
      try: ['Measure transform, then left/top, with 1000 elements.', 'Open the banner both ways and compare the shift.', 'Click both INP buttons.', 'Switch the canvas pixel ratio; capture a frame with Spector.js.', 'Restyle the list with and without content-visibility.'],
      notice: ['Transform boxes keep the main thread free even with many elements.', 'Pixel cost grows with the square of the pixel ratio.'],
    },
    {
      id: 'X.9', path: 'demos/cross/accessibility/', title: 'Accessibility lab: reduced motion, WCAG 2.2.2, 2.3.1, 2.3.3',
      covers: ['prefers-reduced-motion + a site setting', 'reduce, don\'t remove', 'WCAG 2.2.2 Pause, Stop, Hide (carousel, ticker)', 'WCAG 2.3.1 flash thresholds (checker, no fast flashes shown)', 'WCAG 2.3.3 Animation from Interactions', 'live regions', 'accessible split text', 'canvas descriptions'],
      try: ['Switch the site motion setting to "reduce", then use every card.', 'Hover or tab into the carousel: it pauses.', 'Move the flash sliders and read the verdict.', 'Turn on a screen reader (Narrator: Win+Ctrl+Enter) and read the two split headings and the chart.'],
      notice: ['Reduced motion still shows every change, with fades instead of travel.', 'The flash checker explains failures without ever showing a fast flash.'],
    },
    {
      id: 'X.10', path: 'demos/cross/tuning/', title: 'Live tuning tools: Tweakpane, lil-gui, Leva', src: 'main.tsx',
      covers: ['Tweakpane bindings, folders, graph monitor', 'lil-gui', 'Leva useControls (React)', 'keeping several panels in sync', 'export values as JSON'],
      try: ['Change values in any panel: the other two follow.', 'Press Randomise (Tweakpane), then "reset to defaults" (lil-gui).', 'Copy the JSON.'],
      notice: ['All three edit the same object, which the canvas reads every frame: no re-render, no rebuild.'],
    },
  ],
};
