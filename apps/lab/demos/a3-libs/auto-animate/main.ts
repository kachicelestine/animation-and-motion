import autoAnimate from '@formkit/auto-animate';
import { $, $$ } from '@lab/util';

const withList = $('#with');
const withoutList = $('#without');
autoAnimate(withList); // that's the whole integration

let items = [42, 7, 19, 3];
function render() {
  for (const list of [withList, withoutList]) {
    // Reuse existing <li> nodes by key so AutoAnimate sees moves, not delete + insert.
    const existing = new Map([...list.children].map((li) => [Number((li as HTMLElement).dataset.id), li]));
    items.forEach((n) => {
      const li = existing.get(n) ?? Object.assign(document.createElement('li'), { innerHTML: `<span>Item ${n}</span><button aria-label="Remove">×</button>` });
      (li as HTMLElement).dataset.id = String(n);
      list.append(li);
      existing.delete(n);
    });
    existing.forEach((li) => li.remove());
  }
}
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('li button');
  if (btn) {
    const id = Number((btn.parentElement as HTMLElement).dataset.id);
    items = items.filter((i) => i !== id);
    render();
  }
});
$$<HTMLButtonElement>('[data-act]').forEach((b) =>
  b.addEventListener('click', () => {
    if (b.dataset.act === 'add') items = [...items, Math.ceil(Math.random() * 99)].filter((v, i, a) => a.indexOf(v) === i);
    if (b.dataset.act === 'sort') items = [...items].sort((a, c) => a - c);
    if (b.dataset.act === 'shuffle') items = [...items].sort(() => Math.random() - 0.5);
    render();
  }),
);
render();
