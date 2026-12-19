import './no-cdn'; // must run before p5 is imported
import p5 from 'p5';
import { $, $$ } from '@lab/util';

// The Friendly Error System helps beginners but slows sketches down. Turn it off in production.
p5.disableFriendlyErrors = true;

const host = $('#sketch');
let instance: p5 | null = null;

/** 2D: noise-driven orbiting circles that follow the mouse. */
function sketch2d(p: p5) {
  let cx = 0, cy = 0;
  p.setup = () => {
    p.createCanvas(host.clientWidth, host.clientHeight);
    p.noStroke();
    p.colorMode(p.HSB, 360, 100, 100, 1);
    cx = p.width / 2; cy = p.height / 2;
  };
  p.draw = () => {
    p.background(230, 40, 4, 0.16);
    // Ease the center toward the mouse (when the mouse is over the canvas)
    const inside = p.mouseX > 0 && p.mouseX < p.width && p.mouseY > 0 && p.mouseY < p.height;
    cx = p.lerp(cx, inside ? p.mouseX : p.width / 2, 0.06);
    cy = p.lerp(cy, inside ? p.mouseY : p.height / 2, 0.06);
    for (let i = 0; i < 24; i++) {
      const n = p.noise(i * 0.15, p.frameCount * 0.01);
      const r = 60 + n * 200;
      const a = (i / 24) * p.TWO_PI + p.frameCount * 0.004;
      p.fill((200 + n * 160) % 360, 70, 100, 0.85);
      p.circle(cx + p.cos(a) * r, cy + p.sin(a) * r, 8 + n * 30);
    }
  };
  p.windowResized = () => p.resizeCanvas(host.clientWidth, host.clientHeight);
}

/** WEBGL: a field of rotating boxes with lighting; mouse orbits the camera. */
function sketchWebgl(p: p5) {
  p.setup = () => {
    p.createCanvas(host.clientWidth, host.clientHeight, p.WEBGL);
    p.noStroke();
  };
  p.draw = () => {
    p.background(7, 8, 12);
    p.orbitControl(); // drag to orbit, wheel to zoom
    p.ambientLight(60);
    p.directionalLight(255, 255, 255, 0.5, 0.6, -1);
    p.pointLight(255, 122, 182, 0, -200, 200);
    const t = p.frameCount * 0.01;
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        const h = 20 + (p.noise(x * 0.3, z * 0.3, t) * 140);
        p.push();
        p.translate(x * 50, 0, z * 50);
        p.rotateY(t + x * 0.1);
        p.specularMaterial(138, 180, 255);
        p.shininess(20);
        p.box(30, h, 30);
        p.pop();
      }
    }
  };
  p.windowResized = () => p.resizeCanvas(host.clientWidth, host.clientHeight);
}

function start(mode: '2d' | 'webgl') {
  instance?.remove();
  host.replaceChildren();
  instance = new p5(mode === 'webgl' ? sketchWebgl : sketch2d, host);
  $('#info').textContent = mode === 'webgl' ? 'drag to orbit the camera, scroll to zoom' : 'move the mouse over the sketch';
  for (const b of $$('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
}

for (const b of $$<HTMLButtonElement>('[data-mode]')) b.addEventListener('click', () => start(b.dataset.mode as '2d' | 'webgl'));
start('2d');

// Pause the draw loop while the sketch is off-screen
new IntersectionObserver(([e]) => { if (e.isIntersecting) instance?.loop(); else instance?.noLoop(); }).observe(host);
