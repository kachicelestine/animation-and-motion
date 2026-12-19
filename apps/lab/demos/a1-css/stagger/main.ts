import { $, support } from '@lab/util';

support('#support', CSS.supports('order: sibling-index()'), 'sibling-index()', 'The left grid animates all tiles at once; the right grid uses the fallback.');
const N = 48;
for (const id of ['#native', '#fallback']) $(id).innerHTML = '<i></i>'.repeat(N);
$('#fallback').querySelectorAll<HTMLElement>('i').forEach((el, i) => {
  el.style.setProperty('--i', String(i));
  el.style.setProperty('--d', String(Math.abs(i + 1 - (N + 1) / 2)));
});

function replay() {
  for (const id of ['#native', '#fallback']) {
    const g = $(id);
    g.querySelectorAll<HTMLElement>('i').forEach((el) => (el.style.animation = 'none'));
    void g.offsetWidth;
    g.querySelectorAll<HTMLElement>('i').forEach((el) => (el.style.animation = ''));
  }
}
$('#replay').addEventListener('click', replay);
$('#mode').addEventListener('click', (e) => {
  const center = $('#native').classList.toggle('center');
  $('#fallback').classList.toggle('center', center);
  (e.currentTarget as HTMLElement).textContent = `Pattern: ${center ? 'from center' : 'in order'}`;
  replay();
});
