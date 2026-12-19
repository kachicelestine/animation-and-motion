import { $ } from '@lab/util';

const dlg = $<HTMLDialogElement>('#dlg');
$('#open-dialog').addEventListener('click', () => dlg.showModal());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click on backdrop closes
