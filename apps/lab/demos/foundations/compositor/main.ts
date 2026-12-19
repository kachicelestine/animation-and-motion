import { $, blockMainThread } from '@lab/util';

/* JS-driven box: needs the main thread every frame */
const jsBox = $('.js-raf');
const start = performance.now();
const tick = (now: number) => {
  const t = ((now - start) / 2000) % 2;
  const p = t < 1 ? t : 2 - t; // ping-pong
  const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  jsBox.style.transform = `translateX(${eased * Math.min(520, innerWidth * 0.6)}px)`;
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);

$('#block').addEventListener('click', () => {
  $('#status').textContent = 'blocking…';
  // Let the label paint first, then block.
  requestAnimationFrame(() => setTimeout(() => {
    blockMainThread(2000);
    $('#status').textContent = 'done: which boxes kept moving?';
  }));
});
$('#wc').addEventListener('change', (e) => document.body.classList.toggle('will-change', (e.target as HTMLInputElement).checked));

/* Layout thrashing */
const bars = $('#bars');
bars.innerHTML = '<i></i>'.repeat(400);
const items = Array.from(bars.children) as HTMLElement[];
function run(batched: boolean) {
  items.forEach((el) => (el.style.width = ''));
  void bars.offsetWidth;
  const t0 = performance.now();
  if (batched) {
    const widths = items.map((el) => el.offsetWidth); // all reads
    items.forEach((el, i) => (el.style.width = `${widths[i] * (0.4 + Math.random() * 0.6)}px`)); // all writes
  } else {
    for (const el of items) {
      const w = el.offsetWidth; // read → forces layout because the previous write invalidated it
      el.style.width = `${w * (0.4 + Math.random() * 0.6)}px`; // write
    }
  }
  void bars.offsetWidth;
  const ms = performance.now() - t0;
  $('#timing').textContent = `${batched ? 'Batched' : 'Interleaved'}: ${ms.toFixed(2)} ms`;
}
$('#thrash').addEventListener('click', () => run(false));
$('#batch').addEventListener('click', () => run(true));
