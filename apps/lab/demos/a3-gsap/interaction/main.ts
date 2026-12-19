import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { $ } from '@lab/util';

gsap.registerPlugin(Draggable, InertiaPlugin);

const GRID = 80;
Draggable.create('.throw', {
  bounds: '#arena',
  inertia: true, // momentum after release
  edgeResistance: 0.65,
  snap: { x: (v) => Math.round(v / GRID) * GRID, y: (v) => Math.round(v / GRID) * GRID },
  onPress() { gsap.to(this.target, { scale: 1.1, boxShadow: '0 20px 50px #000a', duration: 0.2 }); },
  onRelease() { gsap.to(this.target, { scale: 1, boxShadow: '0 0 0 #0000', duration: 0.3 }); },
});

Draggable.create('#knob', {
  type: 'rotation',
  inertia: true,
  onDrag() { $('#knob-val').textContent = `${Math.round(this.rotation)}°`; },
  onThrowUpdate() { $('#knob-val').textContent = `${Math.round(this.rotation)}°`; },
});

const slider = $('#slider');
Draggable.create('#handle', {
  type: 'x',
  bounds: slider,
  inertia: true,
  onDrag: update,
  onThrowUpdate: update,
});
function update(this: Draggable) {
  const pct = (this.x / slider.clientWidth) * 100;
  $('#fill').style.width = `${pct}%`;
  $('#slider-val').textContent = `${Math.round(pct)}%`;
}
