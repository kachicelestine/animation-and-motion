import type { Branch } from './types';

export const side: Branch = {
  key: 'side',
  title: 'Side families · Authoring tools & web-to-video',
  blurb:
    'Two families sit beside the main tree. Authoring tools (After Effects, Rive, Spline, Webflow, Framer, Blender …) export a file that a runtime plays on one of the branches. Web-to-video tools go the other way: they use web technology to make a video file. Remotion screenshots React pages frame by frame; Motion Canvas draws a generator-driven Canvas 2D scene.',
  demos: [
    {
      id: 'S.1', path: 'demos/side/authoring/', title: 'Authoring tools: tool → file → runtime → branch',
      covers: ['Webflow Interactions, Framer', 'After Effects → Lottie / dotLottie', 'Cavalry, LottieFiles Creator, Jitter', 'Rive, Spline, Unicorn Studio', 'SVGator, Adobe Animate (CreateJS)', 'Blender / C4D → glTF, Unity, Godot', 'Figma Smart Animate (handoff only)'],
      try: ['Filter the table by branch (A, B, C, D).', 'Follow a link in the last column to the demo that runs that runtime.', 'Read "Questions to ask" before picking a tool for a project.'],
      notice: ['Picking a design tool also picks a runtime: its download size, what it renders with, and what code can change at run time.', 'Figma prototypes are a handoff format: nothing from them runs in production.'],
    },
    {
      id: 'S.2', path: 'demos/side/remotion/', title: 'Remotion: React components as video', src: 'main.tsx',
      covers: ['useCurrentFrame / useVideoConfig', 'interpolate, interpolateColors, Easing', 'spring() with delay (stagger)', '<Sequence> (relative time)', 'random(seed) vs Math.random()', '@remotion/player + <Thumbnail>', 'inputProps: parametric video', 'render pipeline: headless Chrome → ffmpeg'],
      try: ['Play and scrub the Player; use the "Go to frame" buttons.', 'Edit the title, accent and values: the video updates immediately.', 'Drag damping down to 3: the words and bars overshoot and bounce.', 'Untick "Use random(seed)" and compare the two renders of frame 42.'],
      notice: ['Nothing in the video uses a clock: every pixel is computed from the frame number and the props.', 'The thumbnails render single frames out of order. The renderer relies on the same property to split work across tabs and machines.', 'The Player logs a licence note (a warning, not an error): Remotion is free for individuals and companies of up to three people.'],
    },
    {
      id: 'S.3', path: 'demos/side/motion-canvas/', title: 'Motion Canvas: TypeScript → video',
      covers: ['generator timeline: yield*, all(), sequence()', 'waitUntil() time events edited in the timeline', 'signals and computed values', 'Code node: animated diffs', 'editor: scrubbing, hot reload, render panel', 'image sequence and FFmpeg exporters', 'Remotion vs Motion Canvas vs Revideo'],
      tags: ['external'],
      try: ['Run `pnpm dev:motion-canvas` in a second terminal, then press "Check again".', 'Open (or embed) the editor and play the two scenes.', 'Drag the "grow" and "swap" markers in the timeline.', 'Render a few seconds with the Image sequence exporter, then with Video (FFmpeg).'],
      notice: ['The code says what happens in order; the timeline says when. Designers can retime without editing code.', 'Motion Canvas 3.17 needs Vite 4 or 5, so it is a separate app (apps/motion-canvas) rather than a page of the lab.'],
      // When the editor is not running, the status check's fetch is refused and Chrome logs it.
      allowErrors: ['ERR_CONNECTION_REFUSED http://localhost:9000/'],
    },
  ],
};
