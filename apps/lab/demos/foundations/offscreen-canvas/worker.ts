import { createParticles } from './particles';

self.onmessage = (e: MessageEvent<{ canvas: OffscreenCanvas; width: number; height: number }>) => {
  const { canvas, width, height } = e.data;
  canvas.width = width;
  canvas.height = height;
  const draw = createParticles(canvas.getContext('2d')!);
  // Workers have requestAnimationFrame when they own an OffscreenCanvas (Chrome, Firefox, Safari 17+).
  const raf: (cb: (t: number) => void) => void =
    typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb) => setTimeout(() => cb(performance.now()), 16);
  const frame = (t: number) => { draw(t / 1000); raf(frame); };
  raf(frame);
};
