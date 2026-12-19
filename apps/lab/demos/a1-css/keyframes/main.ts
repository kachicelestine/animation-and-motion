import { $ } from '@lab/util';

/** Restart CSS animations: remove them, force a style flush, put them back. */
function restart(root: HTMLElement) {
  const els = [root, ...root.querySelectorAll<HTMLElement>('*')];
  els.forEach((el) => (el.style.animation = 'none'));
  void root.offsetWidth;
  els.forEach((el) => (el.style.animation = ''));
}
$('#replay-seq').addEventListener('click', () => restart($('#seq')));
$('#replay-fill').addEventListener('click', () => restart($('#fill')));

const ctrl = $('#ctrl');
$('#pause').addEventListener('click', (e) => {
  const paused = ctrl.style.animationPlayState === 'paused';
  ctrl.style.animationPlayState = paused ? 'running' : 'paused';
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!paused));
});
$<HTMLSelectElement>('#dir').addEventListener('change', (e) => (ctrl.style.animationDirection = (e.target as HTMLSelectElement).value));
$<HTMLSelectElement>('#count').addEventListener('change', (e) => {
  ctrl.style.animationIterationCount = (e.target as HTMLSelectElement).value;
  restart(ctrl);
});
