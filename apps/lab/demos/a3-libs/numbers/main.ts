import 'number-flow'; // registers <number-flow>
import { continuous } from 'number-flow/plugins';
import { CountUp } from 'countup.js';
import { $, $$ } from '@lab/util';

const flow = $('#flow') as HTMLElementTagNameMap['number-flow'];
const formatSel = $<HTMLSelectElement>('#format');
const localeSel = $<HTMLSelectElement>('#locale');
const continuousBox = $<HTMLInputElement>('#continuous');

let value = 1234.5;

// NumberFlow accepts most Intl options (not notation: 'scientific' | 'engineering').
type Format = NonNullable<HTMLElementTagNameMap['number-flow']['format']>;
function intlFormat(): Format {
  switch (formatSel.value) {
    case 'currency': return { style: 'currency', currency: 'USD' };
    case 'percent': return { style: 'percent', maximumFractionDigits: 1 };
    case 'compact': return { notation: 'compact', maximumFractionDigits: 1 };
    default: return { maximumFractionDigits: 1 };
  }
}
// Percent formats 0.5 as 50%, so scale the value for that format.
const display = () => (formatSel.value === 'percent' ? value / 10000 : value);

/* CountUp: format each frame with the same Intl options */
const countUp = new CountUp('countup', display(), {
  duration: 1.2,
  decimalPlaces: 6, // CountUp rounds each frame to this before formatting; Intl does the real rounding
  formattingFn: (n) => new Intl.NumberFormat(localeSel.value, intlFormat()).format(n),
});
countUp.start();

function render() {
  flow.locales = localeSel.value;
  flow.format = intlFormat();
  flow.plugins = continuousBox.checked ? [continuous] : [];
  flow.update(display());
  countUp.update(display());
}

$('#randomize').addEventListener('click', () => { value = Math.round(Math.random() * 99999) / 10; render(); });
$('#up').addEventListener('click', () => { value += 1; render(); });
$('#down').addEventListener('click', () => { value -= 1; render(); });
for (const el of [formatSel, localeSel, continuousBox]) el.addEventListener('change', render);

render();

/* Scroll spy stats */
for (const el of $$('[data-count]')) {
  new CountUp(el, Number(el.dataset.count), {
    decimalPlaces: Number(el.dataset.decimals ?? 0),
    prefix: el.dataset.prefix ?? '',
    suffix: el.dataset.suffix ?? '',
    duration: 2,
    enableScrollSpy: true,
    scrollSpyOnce: true,
  });
}
