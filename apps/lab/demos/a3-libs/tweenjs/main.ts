import { Easing, Group, Tween } from '@tweenjs/tween.js';
import { $ } from '@lab/util';

const group = new Group();

// Tween.js never schedules frames itself. One loop drives every tween in the group.
const frame = (t: number) => {
  group.update(t);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

/* In / Out / InOut lanes for the chosen easing family */
const lanes = $('#lanes');
const kinds = ['In', 'Out', 'InOut'] as const;
lanes.innerHTML = kinds.map((k) => `<div class="tw-lane"><code>${k}</code><div class="tw-track"><div class="dot"></div></div></div>`).join('');

function start() {
  const family = $<HTMLSelectElement>('#family').value as keyof typeof Easing;
  lanes.querySelectorAll<HTMLElement>('.dot').forEach((dot, i) => {
    const max = dot.parentElement!.clientWidth - 30;
    const state = { x: 0 };
    const ease = (Easing[family] as Record<string, (k: number) => number>)[kinds[i]];
    const tween = new Tween(state)
      .to({ x: max }, 1400)
      .easing(ease)
      .onUpdate(() => (dot.style.transform = `translateX(${state.x}px)`))
      .start();
    group.add(tween);
  });
}
$('#start').addEventListener('click', start);
$('#family').addEventListener('change', start);
start();

/* Chain: right → down → left → up, then the chain loops */
const box = $('#chain-box');
const pos = { x: 0, y: 0, r: 0 };
const apply = () => (box.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${pos.r}deg)`);
const a = new Tween(pos).to({ x: 300, r: 90 }, 700).easing(Easing.Back.Out).onUpdate(apply);
const b = new Tween(pos).to({ y: 160, r: 180 }, 700).easing(Easing.Back.Out).onUpdate(apply);
const c = new Tween(pos).to({ x: 0, r: 270 }, 700).easing(Easing.Back.Out).onUpdate(apply);
const d = new Tween(pos).to({ y: 0, r: 360 }, 700).easing(Easing.Back.Out).onUpdate(apply)
  .onComplete(() => { pos.r = 0; });
a.chain(b); b.chain(c); c.chain(d); d.chain(a);
group.add(a, b, c, d);
a.start();
