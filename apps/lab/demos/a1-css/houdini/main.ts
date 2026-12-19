import { support } from '@lab/util';

if (support('#support', 'paintWorklet' in CSS, 'CSS Paint API (Houdini)', 'Chromium only; the cards show a plain background.')) {
  // `new URL(…, import.meta.url)` makes Vite ship worklet.js as a separate file, which addModule() needs.
  (CSS as unknown as { paintWorklet: { addModule(url: string): Promise<void> } }).paintWorklet
    .addModule(new URL('./worklet.js', import.meta.url).href)
    .then(() => document.body.classList.add('supported'));
}
