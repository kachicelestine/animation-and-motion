import * as pc from 'playcanvas';
import { $, fail } from '@lab/util';

/**
 * PlayCanvas requires each Script class to have its *own* static `scriptName`. In a normal project
 * you write `static scriptName = 'spinner'`. This lab compiles class fields as assignments
 * (`useDefineForClassFields: false` in tsconfig.json, which some other demos need). That assignment
 * would go through the `scriptName` setter that Script inherits, and the class would never get its
 * own property. Defining the property directly works under either setting.
 */
function setScriptName(type: typeof pc.Script, name: string) {
  Object.defineProperty(type, 'scriptName', { value: name });
}

/** Spins its entity around Y. */
class Spinner extends pc.Script {
  speed = 45; // degrees per second
  update(dt: number) {
    this.entity.rotate(0, this.speed * dt, 0);
  }
}

/** Moves its entity up and down with an ease-in-out curve: a hand-written tween on the engine loop. */
class Bob extends pc.Script {
  height = 1;
  period = 2;
  phase = 0;
  private base = new pc.Vec3();
  initialize() {
    this.base.copy(this.entity.getLocalPosition());
  }
  update(dt: number) {
    this.phase = (this.phase + dt / this.period) % 1;
    const pingPong = this.phase < 0.5 ? this.phase * 2 : 2 - this.phase * 2;
    const eased = -(Math.cos(Math.PI * pingPong) - 1) / 2; // easeInOutSine
    this.entity.setLocalPosition(this.base.x, this.base.y + eased * this.height, this.base.z);
  }
}

setScriptName(Spinner, 'spinner');
setScriptName(Bob, 'bob');

try {
  const canvas = $<HTMLCanvasElement>('#c');
  const stage = $('#stage');
  const app = new pc.Application(canvas, { mouse: new pc.Mouse(canvas), touch: new pc.TouchDevice(canvas) });
  app.setCanvasFillMode(pc.FILLMODE_NONE);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.graphicsDevice.maxPixelRatio = Math.min(devicePixelRatio, 2);
  new ResizeObserver(() => app.resizeCanvas(stage.clientWidth, stage.clientHeight)).observe(stage);

  app.scene.ambientLight = new pc.Color(0.15, 0.17, 0.22);

  const camera = new pc.Entity('camera');
  camera.addComponent('camera', { clearColor: new pc.Color(0.04, 0.05, 0.07), fov: 45 });
  camera.setPosition(0, 3.5, 10);
  camera.lookAt(0, 1, 0);
  app.root.addChild(camera);

  const light = new pc.Entity('light');
  light.addComponent('light', { type: 'directional', color: new pc.Color(1, 1, 1), intensity: 1.4, castShadows: true, shadowDistance: 20, shadowResolution: 1024 });
  light.setEulerAngles(50, 30, 0);
  app.root.addChild(light);

  const material = (hex: string) => {
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color().fromString(hex);
    m.gloss = 0.6;
    m.metalness = 0.2;
    m.useMetalness = true;
    m.update();
    return m;
  };

  const ground = new pc.Entity('ground');
  ground.addComponent('render', { type: 'plane', material: material('#151922'), castShadows: false });
  ground.setLocalScale(16, 1, 16);
  app.root.addChild(ground);

  const shapes = [['box', '#8ab4ff', -3], ['sphere', '#ff7ab6', -1], ['cone', '#7dffb0', 1], ['torus', '#ffd27a', 3]] as const;
  shapes.forEach(([type, color, x], i) => {
    const e = new pc.Entity(type);
    e.addComponent('render', { type, material: material(color), castShadows: true });
    e.setLocalPosition(x, 0.8, 0);
    e.addComponent('script');
    const spin = e.script!.create(Spinner);
    if (spin) spin.speed = 30 + i * 25;
    e.script!.create(Bob, { properties: { height: 1 + i * 0.3, period: 1.6 + i * 0.4, phase: i * 0.2 } });
    app.root.addChild(e);
  });

  // Click anywhere: cycle the light color.
  const colors = ['#ffffff', '#ffb3d9', '#9ad0ff', '#ffe29a'];
  let ci = 0;
  app.mouse!.on(pc.EVENT_MOUSEDOWN, () => {
    ci = (ci + 1) % colors.length;
    light.light!.color = new pc.Color().fromString(colors[ci]);
    $('#info').textContent = `light color ${colors[ci]}`;
  });

  app.start();

  // Pause the engine while the canvas is off screen.
  new IntersectionObserver(([entry]) => {
    app.timeScale = entry.isIntersecting ? 1 : 0;
    app.autoRender = entry.isIntersecting;
  }).observe(stage);
} catch (err) {
  fail('.controls', err);
}
