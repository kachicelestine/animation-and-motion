import Konva from 'konva';
import { $ } from '@lab/util';

const host = $('#stage');
const stage = new Konva.Stage({ container: host as HTMLDivElement, width: host.clientWidth, height: host.clientHeight });

// Static background on its own layer: it is drawn once and never redrawn.
const bg = new Konva.Layer({ listening: false });
for (let i = 0; i < 40; i++) {
  bg.add(new Konva.Circle({ x: Math.random() * stage.width(), y: Math.random() * stage.height(), radius: Math.random() * 2 + 0.5, fill: '#2f3646' }));
}
const layer = new Konva.Layer();
stage.add(bg, layer);

const colors = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd166', '#b48aff'];
const shapes: Konva.Shape[] = [];
const cx = stage.width() / 2, cy = stage.height() / 2;

shapes.push(new Konva.Rect({ x: cx - 260, y: cy - 50, width: 100, height: 100, cornerRadius: 18, fill: colors[0], offset: { x: 50, y: 50 } }));
shapes.push(new Konva.Circle({ x: cx - 80, y: cy, radius: 55, fill: colors[1] }));
shapes.push(new Konva.RegularPolygon({ x: cx + 80, y: cy, sides: 6, radius: 60, fill: colors[2] }));
const star = new Konva.Star({ x: cx + 240, y: cy, numPoints: 6, innerRadius: 30, outerRadius: 65, fill: colors[3], stroke: '#fff', strokeWidth: 3 });
shapes.push(star);

for (const s of shapes) {
  s.draggable(true);
  s.shadowColor('black'); s.shadowBlur(16); s.shadowOpacity(0.4); s.shadowOffset({ x: 0, y: 8 });
  // Lift on drag
  s.on('dragstart', () => s.to({ scaleX: 1.15, scaleY: 1.15, shadowOffsetY: 18, duration: 0.15 }));
  s.on('dragend', () => s.to({ scaleX: 1, scaleY: 1, shadowOffsetY: 8, duration: 0.4, easing: Konva.Easings.ElasticEaseOut }));
  s.on('click tap', () => {
    s.to({ rotation: s.rotation() + 90, duration: 0.7, easing: Konva.Easings.BackEaseOut });
  });
  s.on('mouseenter', () => (stage.container().style.cursor = 'grab'));
  s.on('mouseleave', () => (stage.container().style.cursor = 'default'));
  layer.add(s);
}

// A small moon orbits the circle with a per-frame Konva.Animation
const moon = new Konva.Circle({ radius: 12, fill: '#fff', listening: false });
layer.add(moon);
const anim = new Konva.Animation((frame) => {
  const t = (frame?.time ?? 0) / 1000;
  const planet = shapes[1];
  moon.position({ x: planet.x() + Math.cos(t * 2) * 90, y: planet.y() + Math.sin(t * 2) * 90 });
}, layer);
anim.start();
$('#spin').addEventListener('click', () => (anim.isRunning() ? anim.stop() : anim.start()));

$('#tween-all').addEventListener('click', () => {
  shapes.forEach((s, i) => {
    new Konva.Tween({
      node: s,
      duration: 0.8,
      y: s.y() - 80,
      easing: Konva.Easings.EaseOut,
      onFinish() { this.reverse(); },
    }).play();
    setTimeout(() => s.to({ fill: colors[(colors.indexOf(String(s.fill())) + 1) % colors.length], duration: 0.4 }), i * 80);
  });
});

// Filters need a cached (bitmap) copy of the node. Caching also speeds up complex static shapes.
$<HTMLInputElement>('#blur').addEventListener('change', (e) => {
  if ((e.target as HTMLInputElement).checked) {
    star.cache();
    star.filters([Konva.Filters.Blur]);
    star.to({ blurRadius: 12, duration: 0.6 });
  } else {
    star.to({ blurRadius: 0, duration: 0.4, onFinish: () => { star.filters([]); star.clearCache(); } });
  }
});

new ResizeObserver(() => stage.size({ width: host.clientWidth, height: host.clientHeight })).observe(host);
