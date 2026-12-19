import { $, support } from '@lab/util';

const scoped = 'startViewTransition' in HTMLElement.prototype;
support('#support', scoped, 'Element-scoped view transitions', 'Falling back to document-level transitions (a second one cancels the first).');
$('#mode').textContent = scoped ? 'none needed: scoped transitions run concurrently' : 'startViewTransition' in document ? 'document.startViewTransition (one at a time)' : 'no animation';

const data: Record<string, string[]> = {
  a: ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'],
  b: ['One', 'Two', 'Three', 'Four', 'Five', 'Six'],
};
function render(key: string) {
  $('#' + key).innerHTML = data[key]
    .map((t, i) => `<li style="view-transition-name: ${key}-${t}; --c: hsl(${(t.length * 53 + i * 0) % 360} 80% 65%)">${t}</li>`)
    .join('');
}
document.querySelectorAll<HTMLButtonElement>('[data-shuffle]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const key = btn.dataset.shuffle!;
    const update = () => { data[key] = [...data[key]].sort(() => Math.random() - 0.5); render(key); };
    const list = $('#' + key) as HTMLElement & { startViewTransition?: (cb: () => void) => ViewTransition };
    if (list.startViewTransition) list.startViewTransition(update);
    else if ('startViewTransition' in document) document.startViewTransition(update);
    else update();
  }),
);
render('a');
render('b');
