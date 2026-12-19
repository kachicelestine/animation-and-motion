import { $, blockMainThread, support } from '@lab/util';
import { createParticles } from './particles';

const size = (c: HTMLCanvasElement) => {
  const r = c.getBoundingClientRect();
  return { width: Math.round(r.width * devicePixelRatio), height: Math.round(r.height * devicePixelRatio) };
};

/* Main-thread canvas */
const main = $<HTMLCanvasElement>('#main');
Object.assign(main, size(main));
const draw = createParticles(main.getContext('2d')!);
const frame = (t: number) => { draw(t / 1000); requestAnimationFrame(frame); };
requestAnimationFrame(frame);

/* Worker canvas */
const workerCanvas = $<HTMLCanvasElement>('#worker');
if (support('#worker-card', 'transferControlToOffscreen' in workerCanvas, 'OffscreenCanvas')) {
  const offscreen = workerCanvas.transferControlToOffscreen();
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.postMessage({ canvas: offscreen, ...size(workerCanvas) }, [offscreen]);
}

$('#block').addEventListener('click', () => {
  $('#status').textContent = 'blocking…';
  requestAnimationFrame(() => setTimeout(() => { blockMainThread(2000); $('#status').textContent = 'done'; }));
});
