import { Canvas, Circle, Rect, Triangle, Textbox, util, type FabricObject } from 'fabric';
import { $ } from '@lab/util';

const host = $('#host');

const canvas = new Canvas('c', {
  width: host.clientWidth,
  height: host.clientHeight,
  backgroundColor: '#07080c',
  selectionColor: 'rgba(138,180,255,0.15)',
  selectionBorderColor: '#8ab4ff',
});

const common = { originX: 'center' as const, originY: 'center' as const, cornerColor: '#fff', borderColor: '#8ab4ff', transparentCorners: false, cornerStyle: 'circle' as const };
const w = canvas.getWidth(), h = canvas.getHeight();
const objects: FabricObject[] = [
  new Rect({ ...common, left: w * 0.2, top: h * 0.45, width: 120, height: 120, rx: 18, ry: 18, fill: '#8ab4ff' }),
  new Circle({ ...common, left: w * 0.4, top: h * 0.5, radius: 65, fill: '#ff7ab6' }),
  new Triangle({ ...common, left: w * 0.6, top: h * 0.45, width: 140, height: 120, fill: '#7dffb0' }),
  new Textbox('Edit me', { ...common, left: w * 0.8, top: h * 0.5, width: 180, fontSize: 36, fontWeight: 800, fill: '#ffd166', textAlign: 'center', fontFamily: 'system-ui' }),
];
canvas.add(...objects);

const render = () => canvas.requestRenderAll();

$('#spin').addEventListener('click', () => {
  const targets = canvas.getActiveObjects().length ? canvas.getActiveObjects() : objects;
  for (const o of targets) {
    o.animate({ angle: (o.angle ?? 0) + 360 }, { duration: 1200, easing: util.ease.easeOutBounce, onChange: render });
  }
});

$('#scatter').addEventListener('click', () => {
  canvas.discardActiveObject();
  for (const o of objects) {
    o.animate(
      { left: 80 + Math.random() * (canvas.getWidth() - 160), top: 80 + Math.random() * (canvas.getHeight() - 160), angle: Math.random() * 90 - 45 },
      { duration: 900, easing: util.ease.easeOutElastic, onChange: render, onComplete: () => o.setCoords() },
    );
  }
});

const palette = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd166', '#b48aff'];
$('#color').addEventListener('click', () => {
  objects.forEach((o, i) => {
    // Fabric can animate colors too (it interpolates in RGB)
    o.animate({ fill: palette[(palette.indexOf(String(o.fill)) + 1 + i) % palette.length] }, { duration: 600, onChange: render });
  });
});

$('#json').addEventListener('click', () => {
  console.info('[fabric] canvas.toJSON()', canvas.toJSON());
  $('#info').textContent = 'The canvas was serialized to JSON. Open the DevTools console to see it.';
});

canvas.on('selection:created', (e) => { $('#info').textContent = `Selected ${e.selected?.length ?? 0} object(s). Drag the handles to scale and rotate.`; });
canvas.on('selection:cleared', () => { $('#info').textContent = 'Click an object to select it. Shift-click selects several.'; });

new ResizeObserver(() => canvas.setDimensions({ width: host.clientWidth, height: host.clientHeight })).observe(host);
