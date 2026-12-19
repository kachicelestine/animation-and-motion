import {
  AbstractEngine, Animation, ArcRotateCamera, BounceEase, Color3, Color4, CubicEase, DynamicTexture, EasingFunction, Engine,
  HemisphericLight, MeshBuilder, ParticleSystem, PointLight, Scene, StandardMaterial, Vector3, WebGPUEngine,
} from '@babylonjs/core';
import { $, $$, fail } from '@lab/util';

const stage = $('#stage');
const info = $('#info');
let engine: AbstractEngine | null = null;
let scene: Scene | null = null;
let replay = () => {};

/** A soft dot texture drawn on a canvas, so the particle system needs no image file. */
function dotTexture(scene: Scene) {
  const tex = new DynamicTexture('dot', 64, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  tex.hasAlpha = true;
  tex.update();
  return tex;
}

function buildScene(engine: AbstractEngine) {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.04, 0.05, 0.07, 1);
  const camera = new ArcRotateCamera('cam', -Math.PI / 2, 1.1, 11, new Vector3(0, 1, 0), scene);
  camera.attachControl(true);
  camera.lowerRadiusLimit = 5;
  camera.upperRadiusLimit = 20;
  new HemisphericLight('sky', new Vector3(0, 1, 0), scene).intensity = 0.6;
  const point = new PointLight('point', new Vector3(2, 4, -2), scene);
  point.intensity = 0.8;

  const mat = (hex: string) => {
    const m = new StandardMaterial(hex, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.3, 0.3, 0.3);
    return m;
  };
  const ground = MeshBuilder.CreateGround('ground', { width: 14, height: 14 }, scene);
  ground.material = mat('#151922');

  // 1. Keyframed position with a cubic ease (Babylon's Animation class: property path + keys).
  const box = MeshBuilder.CreateBox('box', { size: 1 }, scene);
  box.material = mat('#8ab4ff');
  box.position.set(-3, 0.5, 0);
  const slide = new Animation('slide', 'position.x', 60, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_YOYO);
  slide.setKeys([{ frame: 0, value: -3 }, { frame: 90, value: 3 }]);
  const cubic = new CubicEase();
  cubic.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
  slide.setEasingFunction(cubic);
  box.animations.push(slide);

  // 2. A bouncing sphere: BounceEase on the way down.
  const ball = MeshBuilder.CreateSphere('ball', { diameter: 1, segments: 32 }, scene);
  ball.material = mat('#ff7ab6');
  ball.position.set(0, 0.5, 2.5);
  const drop = new Animation('drop', 'position.y', 60, Animation.ANIMATIONTYPE_FLOAT, Animation.ANIMATIONLOOPMODE_CYCLE);
  drop.setKeys([{ frame: 0, value: 4 }, { frame: 80, value: 0.5 }, { frame: 120, value: 0.5 }]);
  const bounce = new BounceEase(3, 2);
  bounce.setEasingMode(EasingFunction.EASINGMODE_EASEOUT);
  drop.setEasingFunction(bounce);
  ball.animations.push(drop);

  // 3. Per-frame code: the render loop's observable.
  const knot = MeshBuilder.CreateTorusKnot('knot', { radius: 0.8, tube: 0.25, radialSegments: 128 }, scene);
  knot.material = mat('#7dffb0');
  knot.position.set(0, 2, -2);
  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() / 1000;
    knot.rotation.y += dt;
    knot.rotation.x += dt * 0.5;
  });

  // 4. GPU-friendly particles from a fountain.
  const particles = new ParticleSystem('sparks', 2000, scene);
  particles.particleTexture = dotTexture(scene);
  particles.emitter = new Vector3(3, 0.1, 2.5);
  particles.minEmitBox = new Vector3(-0.1, 0, -0.1);
  particles.maxEmitBox = new Vector3(0.1, 0, 0.1);
  particles.color1 = new Color4(1, 0.8, 0.4, 1);
  particles.color2 = new Color4(1, 0.4, 0.7, 1);
  particles.colorDead = new Color4(0.2, 0.2, 0.5, 0);
  particles.minSize = 0.05;
  particles.maxSize = 0.18;
  particles.minLifeTime = 0.6;
  particles.maxLifeTime = 1.6;
  particles.emitRate = 400;
  particles.gravity = new Vector3(0, -6, 0);
  particles.direction1 = new Vector3(-1, 6, -1);
  particles.direction2 = new Vector3(1, 7, 1);
  particles.blendMode = ParticleSystem.BLENDMODE_ADD;
  particles.start();

  replay = () => {
    scene.beginAnimation(box, 0, 90, true);
    scene.beginAnimation(ball, 0, 120, true);
  };
  replay();
  return scene;
}

async function start(kind: 'webgl' | 'webgpu') {
  scene?.dispose();
  engine?.dispose();
  stage.replaceChildren();
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  stage.append(canvas);

  if (kind === 'webgpu') {
    if (!(await WebGPUEngine.IsSupportedAsync)) {
      info.textContent = 'WebGPU is not available in this browser. Showing WebGL2.';
      return start('webgl');
    }
    const gpu = new WebGPUEngine(canvas, { antialias: true });
    await gpu.initAsync();
    engine = gpu;
  } else {
    engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true });
  }
  const current = engine;
  scene = buildScene(current);
  const s = scene;
  current.runRenderLoop(() => s.render());
  info.textContent = `${current.name} · ${current.description}`;
  for (const b of $$('[data-engine]')) b.setAttribute('aria-pressed', String(b.dataset.engine === kind));
}

new ResizeObserver(() => engine?.resize()).observe(stage);
// Stop rendering while the canvas is off screen.
new IntersectionObserver(([e]) => {
  if (!engine || !scene) return;
  const s = scene;
  if (e.isIntersecting) engine.runRenderLoop(() => s.render());
  else engine.stopRenderLoop();
}).observe(stage);

for (const btn of $$<HTMLButtonElement>('[data-engine]')) {
  btn.addEventListener('click', () => start(btn.dataset.engine as 'webgl' | 'webgpu').catch((err) => fail('.controls', err)));
}
$('#replay').addEventListener('click', () => replay());
$('#inspector').addEventListener('click', () => { scene?.debugLayer.show({ embedMode: true }).catch((err) => fail('.controls', err)); });

start('webgl').catch((err) => fail('.controls', err));
