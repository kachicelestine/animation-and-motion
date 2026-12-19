import { $$ } from '@lab/util';

// Filter the pipeline table by output branch.
const buttons = $$<HTMLButtonElement>('.filter button');
for (const btn of buttons) {
  btn.addEventListener('click', () => {
    const branch = btn.dataset.branch!;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === btn));
    for (const row of $$<HTMLTableRowElement>('#pipe tbody tr')) {
      row.hidden = branch !== 'all' && !row.dataset.branch!.split(' ').includes(branch);
    }
  });
}
