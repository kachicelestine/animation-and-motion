// Needle Engine ships its own Three.js fork (@needle-tools/three). This page imports nothing from
// 'three' directly: mixing classes from two Three.js copies in one scene breaks instanceof checks.
// Needle's helpers (ObjectUtils, getBoundingBox) create objects with its own copy.
import { Behaviour, ObjectUtils, OrbitControls, addComponent, findObjectOfType, getBoundingBox, onStart } from '@needle-tools/engine';
import { $ } from '@lab/util';

const speedIn = $<HTMLInputElement>('#speed');

/** A Needle component: moves its object around a circle every frame. */
class Orbit extends Behaviour {
  radius = 1;
  height = 1;
  speed = 1;
  offset = 0;

  update() {
    const t = this.context.time.time * this.speed * Number(speedIn.value) + this.offset;
    this.gameObject.position.set(Math.cos(t) * this.radius, this.height + Math.sin(t * 2) * this.height * 0.2, Math.sin(t) * this.radius);
    this.gameObject.rotation.y += this.context.time.deltaTime * 2;
  }
}

// onStart runs once the <needle-engine> context has loaded its scene.
onStart((ctx) => {
  // Size the orbiting shapes from the loaded model's bounds (the fox is ~80 units tall).
  const bounds = getBoundingBox(ctx.scene);
  const unit = Math.max(bounds.max.y - bounds.min.y, 1);
  const colors = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd27a', '#b07bff', '#4fd2ff'];
  colors.forEach((color, i) => {
    const mesh = ObjectUtils.createPrimitive(i % 2 ? 'Sphere' : 'RoundedCube', {
      parent: ctx.scene,
      color,
      scale: unit * (i % 2 ? 0.1 : 0.12),
      castShadow: true,
    });
    addComponent(mesh, Orbit, { radius: unit * (0.9 + (i % 3) * 0.25), height: unit * (0.4 + (i % 2) * 0.3), speed: 0.4 + i * 0.12, offset: (i / colors.length) * Math.PI * 2 });
  });

  const controls = findObjectOfType(OrbitControls, ctx);
  if (controls) {
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;
  }
  $('#info').textContent = `context ready · ${colors.length} Orbit behaviours added from code`;
});
