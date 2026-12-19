// Importing A-Frame defines the <a-*> custom elements and the global AFRAME object.
import 'aframe';
import { $ } from '@lab/util';

type ComponentThis = { el: HTMLElement & { object3D: { rotation: { z: number } } }; data: { speed: number; amount: number } };
const AFRAME = (window as unknown as {
  AFRAME: { registerComponent(name: string, def: Record<string, unknown>): void };
}).AFRAME;

// A custom component: a schema (its attribute's properties) plus lifecycle methods.
// tick() runs every frame inside A-Frame's render loop.
AFRAME.registerComponent('wobble', {
  schema: { speed: { type: 'number', default: 1 }, amount: { type: 'number', default: 10 } },
  tick(this: ComponentThis, time: number) {
    this.el.object3D.rotation.z = Math.sin((time / 1000) * this.data.speed) * (this.data.amount * Math.PI) / 180;
  },
});

// Add the scene only now, so the custom component exists before the entities initialize.
const tpl = $<HTMLTemplateElement>('#scene-tpl');
$('#markup').textContent = tpl.innerHTML.trim().replace(/\n {4}/g, '\n');
$('#host').append(tpl.content.cloneNode(true));

const log = $('#log');
for (const el of document.querySelectorAll('.clickable')) {
  el.addEventListener('click', () => { log.textContent = `click on <${el.tagName.toLowerCase()}> → animation__click started`; });
}
