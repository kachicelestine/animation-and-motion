import '@fontsource-variable/roboto-flex/full.css';
import { $, cssSupports } from '@lab/util';

$('#toggle-h').addEventListener('click', () => $('#panel').classList.toggle('open'));
$('#is-support').textContent = cssSupports('interpolate-size: allow-keywords')
  ? 'interpolate-size: supported, so the height animates.'
  : 'interpolate-size: not supported here, so the height snaps (graceful fallback).';

$('#unreg').addEventListener('change', (e) => $('.counter').classList.toggle('unreg', (e.target as HTMLInputElement).checked));

const vf = $('#vf');
[...'Motion'].forEach((ch, i) => {
  const s = document.createElement('span');
  s.textContent = ch;
  s.style.setProperty('--i', String(i));
  vf.append(s);
});
