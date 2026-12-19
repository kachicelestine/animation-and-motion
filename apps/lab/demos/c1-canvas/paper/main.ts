import paper from 'paper';
import { $ } from '@lab/util';

const canvas = $<HTMLCanvasElement>('#c');
paper.setup(canvas); // the `resize` attribute on the canvas lets Paper track its CSS size
const { view } = paper;
const smoothBox = $<HTMLInputElement>('#smooth');
const selectedBox = $<HTMLInputElement>('#selected');

/* --- A wave: a path whose segment points move every frame --- */
const wave = new paper.Path({ strokeColor: '#8ab4ff', strokeWidth: 4, strokeCap: 'round' });
const POINTS = 14;
for (let i = 0; i <= POINTS; i++) wave.add(new paper.Point(0, 0));

/* --- A blob you can edit: drag segments, add and remove them --- */
const blob = new paper.Path.Circle({ center: view.center, radius: 110, fillColor: '#ff7ab6', strokeColor: '#ffd1e6', strokeWidth: 2 });
blob.fillColor = new paper.Color({ gradient: { stops: ['#ff7ab6', '#8a5cff'] }, origin: blob.bounds.topLeft, destination: blob.bounds.bottomRight }) as unknown as paper.Color;
blob.flatten(60); // more segments to drag

const label = new paper.PointText({ point: [20, 30], fillColor: '#9aa4b6', fontFamily: 'ui-monospace, monospace', fontSize: 12 });

function layout() {
  const w = view.size.width, h = view.size.height;
  for (let i = 0; i <= POINTS; i++) wave.segments[i].point = new paper.Point((w / POINTS) * i, h * 0.82);
}
layout();
view.onResize = layout;

view.onFrame = (event: { time: number; delta: number }) => {
  const h = view.size.height;
  for (let i = 0; i <= POINTS; i++) {
    const seg = wave.segments[i];
    seg.point.y = h * 0.82 + Math.sin(event.time * 2.2 + i * 0.7) * 30 * Math.sin(event.time * 0.6 + i * 0.25);
  }
  if (smoothBox.checked) wave.smooth({ type: 'continuous' });
  else for (const s of wave.segments) { s.handleIn = new paper.Point(0, 0); s.handleOut = new paper.Point(0, 0); }
  if (!dragged) blob.rotate(event.delta * 10); // degrees per second; hold still while editing
  wave.selected = blob.selected = selectedBox.checked;
  label.content = `${blob.segments.length} blob segments · ${wave.segments.length} wave segments`;
};

/* --- Editing with a Tool and hit testing --- */
const tool = new paper.Tool();
let dragged: paper.Segment | null = null;
tool.onMouseDown = (e: paper.ToolEvent) => {
  const hit = paper.project.hitTest(e.point, { segments: true, stroke: true, fill: false, tolerance: 8 });
  if (!hit || hit.item !== blob) return;
  if (hit.type === 'segment') {
    if (e.modifiers.shift && blob.segments.length > 4) hit.segment.remove();
    else dragged = hit.segment;
  } else if (hit.type === 'stroke') {
    // Insert a new segment at the clicked spot on the curve and start dragging it
    dragged = blob.divideAt(hit.location) ? blob.segments[hit.location.index + 1] : null;
  }
};
tool.onMouseDrag = (e: paper.ToolEvent) => {
  if (dragged) dragged.point = dragged.point.add(e.delta);
};
tool.onMouseUp = () => {
  dragged = null;
  if (smoothBox.checked) blob.smooth({ type: 'catmull-rom' });
};
