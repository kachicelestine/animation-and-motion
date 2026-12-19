import * as PIXI from 'pixi.js';
import { Application, BlurFilter, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { gsap } from 'gsap';
import { PixiPlugin } from 'gsap/PixiPlugin';
import { $, $$, fail } from '@lab/util';

gsap.registerPlugin(PixiPlugin);
PixiPlugin.registerPIXI(PIXI); // the plugin needs Pixi's classes (e.g. to create a BlurFilter for `blur`)

const stage = $('#stage');
const countIn = $<HTMLInputElement>('#count');
const blurIn = $<HTMLInputElement>('#blur');
const stats = $('#stats');
const preference = (new URLSearchParams(location.search).get('renderer') === 'webgpu' ? 'webgpu' : 'webgl') as 'webgl' | 'webgpu';
for (const b of $$<HTMLButtonElement>('[data-renderer]')) {
  b.setAttribute('aria-pressed', String(b.dataset.renderer === preference));
  b.addEventListener('click', () => { location.search = `?renderer=${b.dataset.renderer}`; });
}

type Mover = Sprite & { vx: number; vy: number; spin: number };

async function start() {
  const app = new Application();
  await app.init({ resizeTo: stage, background: '#0a0c12', antialias: true, preference, resolution: Math.min(devicePixelRatio, 2), autoDensity: true });
  stage.append(app.canvas);

  // One texture drawn once with Graphics, shared by every sprite → one batch.
  const shape = new Graphics().roundRect(0, 0, 26, 26, 7).fill(0xffffff).circle(13, 13, 5).fill(0x0a0c12);
  const texture: Texture = app.renderer.generateTexture(shape);

  const layer = new Container();
  app.stage.addChild(layer);
  const movers: Mover[] = [];
  const blur = new BlurFilter({ strength: 6 });

  const setCount = (n: number) => {
    while (movers.length < n) {
      const s = new Sprite(texture) as Mover;
      s.anchor.set(0.5);
      s.position.set(Math.random() * app.screen.width, Math.random() * app.screen.height);
      s.vx = (Math.random() - 0.5) * 240;
      s.vy = (Math.random() - 0.5) * 240;
      s.spin = (Math.random() - 0.5) * 4;
      s.tint = new PIXI.Color({ h: Math.random() * 360, s: 70, l: 65 });
      s.scale.set(0.4 + Math.random() * 0.6);
      layer.addChild(s);
      movers.push(s);
    }
    while (movers.length > n) layer.removeChild(movers.pop()!).destroy();
  };
  setCount(Number(countIn.value));
  countIn.addEventListener('input', () => {
    $('#count-out').textContent = Number(countIn.value).toLocaleString();
    setCount(Number(countIn.value));
  });
  blurIn.addEventListener('change', () => { layer.filters = blurIn.checked ? [blur] : []; });

  // A logo that GSAP tweens with PixiPlugin on click.
  const logo = new Container();
  logo.addChild(new Graphics().star(0, 0, 5, 60, 28).fill(0xffffff));
  logo.addChild(new Text({ text: 'Pixi', style: { fill: 0x0a0c12, fontSize: 20, fontWeight: '700' }, anchor: 0.5 }));
  logo.position.set(app.screen.width / 2, app.screen.height / 2);
  app.stage.addChild(logo);
  gsap.to(logo, { pixi: { rotation: 360 }, duration: 8, repeat: -1, ease: 'none' });

  app.stage.eventMode = 'static';
  app.stage.hitArea = app.screen;
  app.stage.on('pointerdown', (e) => {
    gsap.to(logo, {
      pixi: { x: e.global.x, y: e.global.y, tint: Math.random() * 0xffffff, scale: 0.6 + Math.random(), blur: 8 },
      duration: 0.9,
      ease: 'power3.out',
      onComplete: () => { gsap.to(logo, { pixi: { blur: 0 }, duration: 0.4 }); },
    });
  });

  // The ticker is Pixi's frame loop. deltaMS is the frame time in milliseconds.
  let frames = 0, acc = 0;
  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 1 / 15);
    const { width: w, height: h } = app.screen;
    for (const s of movers) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rotation += s.spin * dt;
      if (s.x < 0 || s.x > w) { s.vx *= -1; s.x = Math.max(0, Math.min(w, s.x)); }
      if (s.y < 0 || s.y > h) { s.vy *= -1; s.y = Math.max(0, Math.min(h, s.y)); }
    }
    frames++; acc += dt;
    if (acc > 0.5) {
      stats.textContent = `${Math.round(frames / acc)} fps · ${movers.length.toLocaleString()} sprites · ${app.renderer.name}`;
      frames = 0; acc = 0;
    }
  });

  // Stop Pixi's ticker while off screen. (GSAP tweens run on GSAP's own ticker.)
  new IntersectionObserver(([e]) => { if (e.isIntersecting) app.ticker.start(); else app.ticker.stop(); }).observe(stage);
}

start().catch((err) => fail('.controls', err));
