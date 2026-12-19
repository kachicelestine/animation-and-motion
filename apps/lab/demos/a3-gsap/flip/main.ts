import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { $, $$ } from '@lab/util';

gsap.registerPlugin(Flip);

const grid = $('#grid');
const featured = $('#featured');
const colors = ['blue', 'pink', 'green'];
grid.innerHTML = Array.from({ length: 15 }, (_, i) => `<div class="tile ${colors[i % 3]}" data-flip-id="t${i}">${i + 1}</div>`).join('');
const tiles = () => $$('.tile');

/** The whole Flip pattern: record → mutate → animate from the recorded state. */
function flip(mutate: () => void, extra: Flip.FromToVars = {}) {
  const state = Flip.getState(tiles());
  mutate();
  Flip.from(state, {
    duration: 0.7, ease: 'power3.inOut', absolute: true, stagger: 0.02, nested: true,
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.5 }),
    onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0, duration: 0.4 }),
    ...extra,
  });
}

$('#layout').addEventListener('click', () => flip(() => grid.classList.toggle('list')));

$$<HTMLButtonElement>('[data-filter]').forEach((b) =>
  b.addEventListener('click', () => {
    const f = b.dataset.filter!;
    flip(() => tiles().forEach((t) => t.classList.toggle('hidden', f !== 'all' && !t.classList.contains(f))));
  }),
);

// Reparenting: move the tile into another container; Flip animates across parents.
document.addEventListener('click', (e) => {
  const tile = (e.target as HTMLElement).closest<HTMLElement>('.tile');
  if (!tile) return;
  flip(() => {
    const current = featured.querySelector('.tile');
    if (current) grid.prepend(current);
    if (current !== tile) featured.append(tile);
  }, { scale: true });
});
