import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { TextPlugin } from 'gsap/TextPlugin';
import { $$ } from '@lab/util';

gsap.registerPlugin(SplitText, ScrambleTextPlugin, TextPlugin);

const runs: Record<string, () => gsap.core.Animation> = {};

// Wait for fonts: splitting before the font loads measures the wrong line breaks.
document.fonts.ready.then(() => {
  const chars = SplitText.create('#chars', { type: 'chars' });
  runs.chars = () => gsap.from(chars.chars, { y: 40, opacity: 0, rotation: () => gsap.utils.random(-40, 40), stagger: 0.02, duration: 0.6, ease: 'back.out(2)' });

  const words = SplitText.create('#words', { type: 'words' });
  runs.words = () => gsap.from(words.words, { y: 30, opacity: 0, rotationX: -90, transformOrigin: '50% 100%', stagger: 0.08, duration: 0.7, ease: 'power3.out' });

  let linesAnim: gsap.core.Animation | undefined;
  SplitText.create('#lines', {
    type: 'lines',
    mask: 'lines', // wraps each line in an overflow:hidden element
    autoSplit: true, // re-split on resize / font load
    onSplit(self) {
      linesAnim = gsap.from(self.lines, { yPercent: 110, stagger: 0.1, duration: 0.9, ease: 'expo.out' });
      return linesAnim; // returning the animation lets SplitText revert and recreate it on re-split
    },
  });
  runs.lines = () => linesAnim!.restart();

  runs.scramble = () => gsap.to('#scramble', { duration: 2, scrambleText: { text: 'ACCESS GRANTED ✓', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&', revealDelay: 0.4, speed: 0.4 } });

  runs.typed = () => gsap.fromTo('#typed', { text: '' }, { text: 'TextPlugin types this out, character by character.', duration: 2.4, ease: 'none' });

  Object.entries(runs).forEach(([k, run]) => k !== 'lines' && run()); // lines already played in onSplit
});

$$<HTMLButtonElement>('[data-replay]').forEach((b) =>
  b.addEventListener('click', () => {
    if (b.dataset.replay === 'scramble') gsap.set('#scramble', { text: 'DECRYPTING MESSAGE' });
    runs[b.dataset.replay!]?.();
  }),
);
