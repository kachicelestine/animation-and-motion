import { $, support } from '@lab/util';

const hasVT = support('#support', 'startViewTransition' in document, 'View Transitions API', 'Updates still happen, just without animation.');

const items = Array.from({ length: 9 }, (_, i) => ({
  id: i,
  name: ['Aurora', 'Basalt', 'Cobalt', 'Dune', 'Ember', 'Fjord', 'Glacier', 'Haze', 'Iris'][i],
  bg: `linear-gradient(${30 + i * 37}deg, hsl(${(i * 47) % 360} 70% 55%), hsl(${(i * 47 + 80) % 360} 70% 35%))`,
}));
let order = items.map((i) => i.id);
let listMode = false;
let open: number | null = null;
const app = $('#app');

/** Run a DOM update inside a view transition when available. */
function transition(update: () => void, types: string[] = []) {
  if (!hasVT) return update();
  try {
    document.startViewTransition({ update, types });
  } catch {
    document.startViewTransition(update); // older signature without types
  }
}

function render() {
  if (open === null) {
    app.innerHTML = `<div class="gallery ${listMode ? 'list' : ''}">${order
      .map((id) => {
        const it = items[id];
        return `<button class="tile" data-id="${id}" style="view-transition-name: tile-${id}">
          <div class="img" style="background:${it.bg}; view-transition-name: img-${id}"></div><span class="label">${it.name}</span></button>`;
      })
      .join('')}</div>`;
  } else {
    const it = items[open];
    app.innerHTML = `<article class="detail">
        <div class="img" style="background:${it.bg}; view-transition-name: img-${open}"></div>
        <div style="view-transition-name: detail-body">
          <h2>${it.name}</h2>
          <p class="desc">The hero image is the same element name as the tile it came from (<code>img-${open}</code>), so the browser morphs size and position.</p>
          <div class="row"><button class="btn" id="prev">← Previous</button><button class="btn primary" id="back">Back to gallery</button><button class="btn" id="next">Next →</button></div>
        </div></article>`;
  }
}

app.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const tile = t.closest<HTMLElement>('.tile');
  if (tile) return transition(() => { open = +tile.dataset.id!; render(); });
  if (t.id === 'back') return transition(() => { open = null; render(); });
  if (t.id === 'next' || t.id === 'prev') {
    const dir = t.id === 'next' ? 1 : -1;
    return transition(() => { open = (open! + dir + items.length) % items.length; render(); }, [dir > 0 ? 'forward' : 'backward']);
  }
});
$('#layout').addEventListener('click', (e) => {
  transition(() => { listMode = !listMode; render(); });
  (e.currentTarget as HTMLElement).textContent = `Layout: ${listMode ? 'grid' : 'list'}`;
});
$('#shuffle').addEventListener('click', () => transition(() => { order = [...order].sort(() => Math.random() - 0.5); render(); }));
render();
