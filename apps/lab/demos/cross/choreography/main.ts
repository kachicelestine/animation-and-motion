/** X.7 Stagger patterns, sequencing with overlap, and a hand-written FLIP. */
import { $, reducedMotion } from '@lab/util';

const RM = reducedMotion();
const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';

// ─── 1 · Stagger ────────────────────────────────────────────────────────────────────────────
const COLS = 14;
const ROWS = 7;
const dotsEl = $('#dots');
const dots = Array.from({ length: COLS * ROWS }, () => dotsEl.appendChild(document.createElement('i')));
const stagger = $<HTMLInputElement>('#stagger');
const staggerOut = () => ($('#stagger-o').textContent = stagger.value);
stagger.addEventListener('input', staggerOut);
staggerOut();

type Order = (i: number, origin?: { c: number; r: number }) => number;
const center = { c: (COLS - 1) / 2, r: (ROWS - 1) / 2 };
const dist = (i: number, o: { c: number; r: number }) => Math.hypot((i % COLS) - o.c, Math.floor(i / COLS) - o.r);
const randomRank = dots.map(() => Math.random() * COLS);
const ORDERS: Record<string, Order> = {
  index: (i) => i / 2,
  rows: (i) => Math.floor(i / COLS) * 2,
  'from centre': (i) => dist(i, center),
  random: (i) => randomRank[i],
  ripple: (i, o) => dist(i, o ?? center),
};
let order = 'from centre';

function playStagger(origin?: { c: number; r: number }) {
  const step = Number(stagger.value);
  dots.forEach((d, i) => {
    d.getAnimations().forEach((a) => a.cancel());
    d.animate(
      [
        { transform: 'scale(1)', background: '#3a4357' },
        { transform: 'scale(1.6)', background: `hsl(${210 + dist(i, center) * 12} 90% 70%)`, offset: 0.35 },
        { transform: 'scale(1)', background: '#3a4357' },
      ],
      { duration: 700, delay: ORDERS[order](i, origin) * step, easing: 'ease-in-out' },
    );
  });
}
for (const name of Object.keys(ORDERS)) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = name === 'ripple' ? 'ripple (click the grid)' : name;
  b.setAttribute('aria-pressed', String(name === order));
  b.addEventListener('click', () => {
    order = name;
    $('#patterns').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    playStagger();
  });
  $('#patterns').append(b);
}
dotsEl.addEventListener('click', (e) => {
  const i = dots.indexOf(e.target as HTMLElement);
  if (i < 0) return;
  order = 'ripple';
  $('#patterns').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.textContent!.startsWith('ripple'))));
  playStagger({ c: i % COLS, r: Math.floor(i / COLS) });
});

// ─── 2 · Sequencing and overlap ─────────────────────────────────────────────────────────────
const parts = ['.ic', '.t', '.b', '.acts'].map((s) => $(s, $('#notif')));
const PART_NAMES = ['icon', 'title', 'body', 'actions'];
const DUR = 360;
const MODES: Record<string, (i: number) => number> = {
  'all at once': () => 0,
  sequential: (i) => i * (DUR + 80),
  overlapping: (i) => i * DUR * 0.35,
};
function playSeq(mode: string) {
  const delayOf = MODES[mode];
  parts.forEach((p, i) => {
    p.getAnimations().forEach((a) => a.cancel());
    p.animate(
      [{ opacity: 0, transform: i === 0 ? 'scale(.4) rotate(-20deg)' : 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: RM ? 1 : DUR, delay: RM ? 0 : delayOf(i), easing: EASE_OUT, fill: 'backwards' },
    );
  });
  const total = delayOf(parts.length - 1) + DUR;
  $('#timeline').innerHTML = parts
    .map((_, i) => `<div class="bar-row"><span>${PART_NAMES[i]}</span><div class="lane"><div class="seg" style="left:${(delayOf(i) / 1700) * 100}%; width:${(DUR / 1700) * 100}%"></div></div></div>`)
    .join('');
  $('#seq-out').textContent = `${mode}: total ${total} ms`;
}
for (const mode of Object.keys(MODES)) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = mode;
  b.addEventListener('click', () => playSeq(mode));
  $('#seq-modes').append(b);
}
playSeq('overlapping');

// ─── 3 · FLIP ───────────────────────────────────────────────────────────────────────────────
const grid = $('#flip');
const flipOn = $<HTMLInputElement>('#flip-on');
const flipDur = $<HTMLInputElement>('#flip-dur');
const durOut = () => ($('#flip-dur-o').textContent = flipDur.value);
flipDur.addEventListener('input', durOut);
durOut();
let nextId = 1;
const FILTERS = ['all', 'odd', 'even'] as const;
let filter = 0;

function makeTile() {
  const id = nextId++;
  const t = document.createElement('div');
  t.className = 'tile';
  t.dataset.id = String(id);
  t.textContent = String(id);
  t.style.background = `hsl(${(id * 47) % 360} 80% 72%)`;
  return t;
}
for (let i = 0; i < 14; i++) grid.append(makeTile());

/**
 * Run `mutate` (any DOM change) and animate every tile from where it was to where it is now.
 * New tiles fade in; tiles that `mutate` marks for removal fade out in place first.
 */
function flip(mutate: () => HTMLElement[] | void) {
  const tiles = [...grid.children] as HTMLElement[];
  // FIRST — includes any transform still running, so an interrupted FLIP starts from what you see.
  const first = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
  const leaving = mutate() ?? [];
  if (!flipOn.checked || RM) {
    leaving.forEach((t) => t.remove());
    return;
  }
  // Leaving tiles: take them out of the layout at their current spot, then fade them out.
  const host = grid.getBoundingClientRect();
  for (const t of leaving) {
    const r = first.get(t)!;
    t.getAnimations().forEach((a) => a.cancel());
    Object.assign(t.style, { position: 'absolute', left: `${r.left - host.left}px`, top: `${r.top - host.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', pointerEvents: 'none' });
    t.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 250, easing: 'ease-in' }).finished.then(() => t.remove(), () => t.remove());
  }
  grid.style.position = 'relative';
  const duration = Number(flipDur.value);
  for (const t of [...grid.children] as HTMLElement[]) {
    if (leaving.includes(t) || t.hidden) continue;
    const f = first.get(t);
    t.getAnimations().forEach((a) => a.cancel()); // LAST must be measured without the old animation
    const l = t.getBoundingClientRect();
    if (!f) {
      t.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration, easing: EASE_OUT });
      continue;
    }
    // INVERT: where it was, relative to where it is (origin top-left, so scale doesn't shift it).
    const dx = f.left - l.left;
    const dy = f.top - l.top;
    const sx = f.width / l.width;
    const sy = f.height / l.height;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue;
    // PLAY
    t.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration, easing: EASE_OUT });
  }
}

$('#shuffle').addEventListener('click', () =>
  flip(() => {
    const tiles = [...grid.children].filter((t) => !(t as HTMLElement).style.position);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    grid.append(...tiles);
  }),
);
$('#filter').addEventListener('click', () =>
  flip(() => {
    filter = (filter + 1) % FILTERS.length;
    $('#filter-o').textContent = FILTERS[filter];
    for (const t of grid.children as HTMLCollectionOf<HTMLElement>) {
      const id = Number(t.dataset.id);
      t.hidden = FILTERS[filter] === 'odd' ? id % 2 === 0 : FILTERS[filter] === 'even' ? id % 2 === 1 : false;
    }
  }),
);
$('#add').addEventListener('click', () => flip(() => { grid.prepend(makeTile()); }));
$('#remove').addEventListener('click', () =>
  flip(() => {
    const visible = [...grid.children].filter((t) => !(t as HTMLElement).hidden && !(t as HTMLElement).style.position) as HTMLElement[];
    return visible.length ? [visible[Math.floor(Math.random() * visible.length)]] : [];
  }),
);
$('#widen').addEventListener('click', () =>
  flip(() => {
    const visible = [...grid.children].filter((t) => !(t as HTMLElement).hidden) as HTMLElement[];
    visible[Math.min(2, visible.length - 1)]?.classList.toggle('wide');
  }),
);
