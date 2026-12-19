import Two from 'two.js';
import Zdog from 'zdog';
import { $, $$ } from '@lab/util';

/* ---------------- Two.js ---------------- */
const twoHost = $('#two');
let two: Two | null = null;

function createTwo(type: 'svg' | 'canvas' | 'webgl') {
  if (two) { two.pause(); two.unbind('update'); twoHost.replaceChildren(); }
  const types = { svg: Two.Types.svg, canvas: Two.Types.canvas, webgl: Two.Types.webgl };
  two = new Two({ type: types[type], fitted: true, autostart: true }).appendTo(twoHost);

  const cx = two.width / 2, cy = two.height / 2;
  const colors = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd166', '#b48aff'];
  const group = two.makeGroup();
  const shapes = Array.from({ length: 10 }, (_, i) => {
    const s = i % 2 ? two!.makeStar(0, 0, 34, 16, 5) : two!.makeRoundedRectangle(0, 0, 54, 54, 12);
    s.fill = colors[i % colors.length];
    s.noStroke();
    group.add(s);
    return s;
  });
  group.translation.set(cx, cy);

  const ring = two.makeCircle(cx, cy, 130);
  ring.noFill();
  ring.stroke = '#2f3646';
  ring.linewidth = 2;
  ring.dashes = [6, 8];

  two.bind('update', (frameCount: number) => {
    const t = frameCount / 60;
    shapes.forEach((s, i) => {
      const a = (i / shapes.length) * Math.PI * 2 + t * 0.6;
      const r = 130 + Math.sin(t * 2 + i) * 25;
      s.translation.set(Math.cos(a) * r, Math.sin(a) * r);
      s.rotation = t * (i % 2 ? 2 : -1.5);
      s.scale = 0.8 + Math.sin(t * 3 + i) * 0.25;
    });
  });

  const el = two.renderer.domElement as Element;
  $('#two-info').textContent = `renderer element: <${el.tagName.toLowerCase()}>${type === 'svg' ? ` with ${el.querySelectorAll('*').length} SVG nodes` : ''} · same scene code`;
}

for (const r of $$<HTMLInputElement>('input[name=type]')) r.addEventListener('change', () => createTwo(r.value as 'svg' | 'canvas' | 'webgl'));
createTwo('svg');

/* ---------------- Zdog ---------------- */
let spinning = true;
const illo = new Zdog.Illustration({
  element: '.zdog-canvas',
  zoom: 1.6,
  dragRotate: true,
  onDragStart: () => { spinning = false; },
  onDragEnd: () => { spinning = true; },
});

// A little planet with a ring and an orbiting moon
new Zdog.Shape({ addTo: illo, stroke: 110, color: '#8ab4ff' });
new Zdog.Hemisphere({ addTo: illo, diameter: 110, color: '#5f8de0', backface: '#ff7ab6', rotate: { x: Zdog.TAU / 4 } });
new Zdog.Ellipse({ addTo: illo, diameter: 170, stroke: 6, color: '#ffd166', rotate: { x: Zdog.TAU / 4 + 0.3 } });
const orbit = new Zdog.Anchor({ addTo: illo, rotate: { z: 0.3 } });
new Zdog.Shape({ addTo: orbit, translate: { x: 120 }, stroke: 24, color: '#7dffb0' });
new Zdog.Box({ addTo: illo, width: 20, height: 20, depth: 20, translate: { y: -90 }, stroke: 4, color: '#b48aff', leftFace: '#ff7ab6', rightFace: '#7dffb0', topFace: '#ffd166' });

function animate() {
  if (spinning) illo.rotate.y += 0.008;
  orbit.rotate.y += 0.03;
  illo.updateRenderGraph();
  requestAnimationFrame(animate);
}
animate();
