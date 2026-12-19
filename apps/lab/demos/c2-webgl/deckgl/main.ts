import { Deck, OrthographicView, COORDINATE_SYSTEM } from '@deck.gl/core';
import { ArcLayer, ScatterplotLayer } from '@deck.gl/layers';
import { $, fail } from '@lab/util';

type Point = { position: [number, number]; color: [number, number, number]; radius: number };
type Arc = { from: [number, number]; to: [number, number] };

const stage = $<HTMLDivElement>('#stage');
const countSel = $<HTMLSelectElement>('#count');
const durationIn = $<HTMLInputElement>('#duration');
const arcsIn = $<HTMLInputElement>('#arcs');

const hsl = (h: number, s = 0.7, l = 0.6): [number, number, number] => {
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
};

/** Each layout maps point i of n to a position and color. */
const layouts: { name: string; at: (i: number, n: number) => Point }[] = [
  { name: 'grid', at: (i, n) => {
    const side = Math.ceil(Math.sqrt(n)), x = i % side, y = Math.floor(i / side);
    return { position: [(x / side - 0.5) * 700, (y / side - 0.5) * 700], color: hsl(x / side), radius: 1.2 };
  } },
  { name: 'spiral galaxy', at: (i, n) => {
    const t = i / n, arm = i % 3, a = t * 22 + (arm * Math.PI * 2) / 3, r = t * 360 + (Math.random() - 0.5) * 30;
    return { position: [Math.cos(a) * r, Math.sin(a) * r], color: hsl(0.55 + t * 0.4), radius: 1 + (1 - t) * 1.5 };
  } },
  { name: 'clusters', at: (i) => {
    const c = i % 6, ca = (c / 6) * Math.PI * 2, rr = Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * 40, ra = Math.random() * Math.PI * 2;
    return { position: [Math.cos(ca) * 230 + Math.cos(ra) * rr, Math.sin(ca) * 230 + Math.sin(ra) * rr], color: hsl(c / 6), radius: 1.4 };
  } },
  { name: 'sine field', at: (i, n) => {
    const x = (i / n) * 900 - 450, band = i % 40;
    return { position: [x, Math.sin(x / 60 + band * 0.3) * 120 + (band - 20) * 8], color: hsl(band / 40, 0.8, 0.65), radius: 1.1 };
  } },
];

let layoutIndex = 0;
let points: Point[] = [];
let arcs: Arc[] = [];

function generate() {
  const n = Number(countSel.value);
  const layout = layouts[layoutIndex % layouts.length];
  points = Array.from({ length: n }, (_, i) => layout.at(i, n));
  // A few hundred arcs from the center to sampled points.
  arcs = Array.from({ length: 300 }, (_, i) => ({ from: [0, 0] as [number, number], to: points[Math.floor((i / 300) * n)].position }));
  $('#info').textContent = `${n.toLocaleString()} points · layout: ${layout.name}`;
}

function layers() {
  const duration = Number(durationIn.value);
  const easing = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
  return [
    new ScatterplotLayer<Point>({
      id: 'points',
      data: points,
      coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
      getPosition: (d) => d.position,
      getFillColor: (d) => d.color,
      getRadius: (d) => d.radius,
      radiusUnits: 'pixels',
      opacity: 0.85,
      // The interesting part: interpolate attribute changes on the GPU.
      transitions: { getPosition: { duration, easing }, getFillColor: { duration, easing }, getRadius: { duration, easing } },
    }),
    new ArcLayer<Arc>({
      id: 'arcs',
      data: arcs,
      visible: arcsIn.checked,
      coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
      getSourcePosition: (d) => [...d.from, 0],
      getTargetPosition: (d) => [...d.to, 0],
      getSourceColor: [138, 180, 255, 120],
      getTargetColor: [255, 122, 182, 160],
      getWidth: 1,
      getHeight: 0.4,
      transitions: { getTargetPosition: { duration, easing } },
    }),
  ];
}

try {
  generate();
  const deck = new Deck({
    parent: stage,
    views: new OrthographicView({ id: '2d' }),
    initialViewState: { target: [0, 0, 0], zoom: 0, minZoom: -2, maxZoom: 6 },
    controller: true,
    layers: layers(),
  });
  const update = () => deck.setProps({ layers: layers() });
  $('#shuffle').addEventListener('click', () => { layoutIndex++; generate(); update(); });
  countSel.addEventListener('change', () => { generate(); update(); });
  arcsIn.addEventListener('change', update);
} catch (err) {
  fail('.controls', err);
}
