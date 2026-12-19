import { $ } from '@lab/util';

/* State changes + transitionend log */
const flip = $('#flip');
const toggleFlip = () => flip.classList.toggle('on');
flip.addEventListener('click', toggleFlip);
flip.addEventListener('keydown', (e) => e.key === 'Enter' && toggleFlip());
flip.addEventListener('transitionend', (e) => {
  $('#log').textContent = `transitionend: ${e.propertyName} after ${e.elapsedTime}s`;
});

/* Enter & exit */
const items = $('#items');
let n = 0;
function add() {
  const li = document.createElement('li');
  li.innerHTML = `<span>Item ${++n}</span><button aria-label="Remove">×</button>`;
  li.querySelector('button')!.addEventListener('click', () => {
    li.classList.add('leaving'); // transitions to display:none
    li.addEventListener('transitionend', () => li.remove(), { once: true });
  });
  items.append(li);
}
$('#add').addEventListener('click', add);
$('#no-starting').addEventListener('change', (e) => items.classList.toggle('no-start', (e.target as HTMLInputElement).checked));
add(); add(); add();

/* display toggles */
$('#toggle-discrete').addEventListener('click', () => $('#discrete').classList.toggle('hide'));
$('#toggle-normal').addEventListener('click', () => $('#normal').classList.toggle('hide'));
