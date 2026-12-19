import type { Branch } from './types';

export const d: Branch = {
  key: 'd',
  title: 'D · Video & image sequences',
  blurb: 'Motion rendered ahead of time: the browser only decodes and shows frames, usually on dedicated hardware. Codecs and transparent video, scroll-scrubbing, animated images, frame-accurate access (WebCodecs, requestVideoFrameCallback), and video as a GPU texture. Image sequences on canvas are in C1.',
  demos: [
    {
      id: 'D.1', path: 'demos/d-video/formats/', title: 'Video formats, codecs & transparent video',
      covers: ['<video> with several <source>s (AV1 → VP9 → H.264)', 'canPlayType & MediaCapabilities.decodingInfo', 'VP9 WebM with alpha (HEVC alpha for Safari)', 'autoplay rules: muted + playsinline', 'prefers-reduced-motion for video'],
      try: ['Read which codecs this browser decodes, and which are hardware-accelerated ("power-efficient").', 'See which file the first player picked.', 'Toggle the checkerboard behind the transparent video.'],
      notice: ['The same 6-second clip is several times smaller in AV1 than in H.264.', 'The alpha video blends over live CSS: no green screen, no canvas.'],
    },
    {
      id: 'D.2', path: 'demos/d-video/scroll-scrub/', title: 'Scroll-scrubbed video (keyframes vs GOP)',
      covers: ['currentTime driven by scroll', 'easing toward the target time', 'one seek at a time (video.seeking)', 'all-intra encoding (-g 1) vs a normal GOP'],
      try: ['Scroll slowly down, then back up, watching both videos.', 'Compare the seek-time meters.'],
      notice: ['The all-keyframe video follows the scroll smoothly; the normal one lags and jumps, worst when scrolling backward.', 'Chromium builds without H.264 (and Firefox on some systems) use the VP9 copies.'],
    },
    {
      id: 'D.3', path: 'demos/d-video/animated-images/', title: 'Animated images: GIF, APNG, WebP, AVIF',
      covers: ['GIF · APNG · animated WebP · animated AVIF', 'file size comparison', 'ImageDecoder (WebCodecs): play, pause, step, speed', '<picture> + prefers-reduced-motion → still frame'],
      try: ['Compare the four images and their sizes.', 'In "Frame control", pause, step and change the speed.', 'Emulate reduced motion in DevTools (Rendering tab) and watch the last image stop.'],
      notice: ['An <img> animation cannot be paused or scrubbed; ImageDecoder decodes the same file frame by frame.', 'GIF is the largest and has visible color banding.'],
    },
    {
      id: 'D.4', path: 'demos/d-video/webcodecs/', title: 'WebCodecs & requestVideoFrameCallback',
      covers: ['requestVideoFrameCallback metadata (mediaTime, presentedFrames)', 'VideoFrame from a canvas', 'VideoEncoder → EncodedVideoChunk', 'VideoDecoder: decode from the previous keyframe', 'keyframe interval vs file size vs seek cost'],
      try: ['Compare video-frame callbacks per second with requestAnimationFrame per second.', 'Press Encode, then drag the frame slider; try each keyframe interval.'],
      notice: ['Video frame callbacks fire at the video’s frame rate (30/s), not the display’s.', 'With one keyframe, frame 119 needs 120 decodes; with all keyframes it needs one, but the file grows.'],
    },
    {
      id: 'D.5', path: 'demos/d-video/video-texture/', title: 'Video as a WebGL texture',
      covers: ['texImage2D from a <video>', 'upload only on new frames (requestVideoFrameCallback)', 'shader effects on video', 'aspect-correct fit in a shader', 'WebGPU importExternalTexture & Three.js VideoTexture (explained)'],
      tags: ['gpu'],
      try: ['Switch effects and drag the strength.', 'Read the stats: renders per second vs texture uploads per second.', 'Pause the video: rendering continues, uploads stop.'],
      notice: ['The canvas redraws at the display rate, but the texture changes only 30 times per second.'],
    },
  ],
};
