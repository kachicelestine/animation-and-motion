import { common, d, tgpu } from 'typegpu';
import { $, fail, support, visibleLoop } from '@lab/util';
import { Boid, boidFragment, boidVertex, drawLayout, Params, simLayout, simulate } from './boids';
// The exact source of boids.ts, shown on the page.
import boidsSource from './boids.ts?raw';

$('#ts-src').textContent = boidsSource.trim();

const canvas = $<HTMLCanvasElement>('#c');
const stats = $('#stats');
const countSel = $<HTMLSelectElement>('#count');
const slider = (id: string) => $<HTMLInputElement>(id);
const sep = slider('#sep'), ali = slider('#ali'), coh = slider('#coh'), rad = slider('#rad'), spd = slider('#spd'), ptr = slider('#ptr');

async function start() {
  if (!support('.demo-header', 'gpu' in navigator, 'WebGPU', 'TypeGPU needs WebGPU: try Chrome/Edge 113+, Safari 26, or Firefox 141+ on Windows.')) return;
  const root = await tgpu.init().catch((err: unknown) => {
    throw new Error(`WebGPU: ${err instanceof Error ? err.message : String(err)}`);
  });
  const context = root.configureContext({ canvas, alphaMode: 'premultiplied' });
  common.attachAutoResizer({ root, canvas });

  const simPipeline = root.createComputePipeline({ compute: simulate });
  const drawPipeline = root.createRenderPipeline({ vertex: boidVertex, fragment: boidFragment });
  $('#wgsl-src').textContent = tgpu.resolve([simPipeline]);

  const params = root.createUniform(Params);

  // Two buffers of boids. Each frame the simulation reads one and writes the other; then they swap.
  let count = 0;
  let simGroups: ReturnType<typeof makeGroups>['sim'];
  let drawGroups: ReturnType<typeof makeGroups>['draw'];
  let destroy = () => {};
  function makeGroups(n: number) {
    const initial = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      return { pos: d.vec2f((Math.random() * 2 - 1) * 1.6, Math.random() * 2 - 1), vel: d.vec2f(Math.cos(a) * 0.3, Math.sin(a) * 0.3) };
    });
    const a = root.createBuffer(d.arrayOf(Boid, n), initial).$usage('storage');
    const b = root.createBuffer(d.arrayOf(Boid, n), initial).$usage('storage');
    return {
      sim: [root.createBindGroup(simLayout, { params, current: a, next: b }), root.createBindGroup(simLayout, { params, current: b, next: a })] as const,
      // draw what the simulation just wrote
      draw: [root.createBindGroup(drawLayout, { params, boids: b }), root.createBindGroup(drawLayout, { params, boids: a })] as const,
      destroy: () => { a.destroy(); b.destroy(); },
    };
  }
  const rebuild = () => {
    destroy();
    count = Number(countSel.value);
    const groups = makeGroups(count);
    simGroups = groups.sim;
    drawGroups = groups.draw;
    destroy = groups.destroy;
  };
  rebuild();
  countSel.addEventListener('change', rebuild);
  $('#reset').addEventListener('click', rebuild);

  const pointer = { x: 0, y: 0, inside: false };
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (((e.clientX - r.left) / r.width) * 2 - 1) * (r.width / r.height);
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });

  let frame = 0, frames = 0, acc = 0;
  visibleLoop(canvas, (dt) => {
    params.write({
      separation: Number(sep.value),
      alignment: Number(ali.value),
      cohesion: Number(coh.value),
      radius: Number(rad.value),
      maxSpeed: Number(spd.value),
      aspect: canvas.width / canvas.height,
      dt: Math.min(dt, 1 / 30),
      pointerForce: pointer.inside ? Number(ptr.value) : 0,
      pointer: d.vec2f(pointer.x, pointer.y),
    });

    const encoder = root.createCommandEncoder();
    simPipeline.with(encoder).with(simGroups[frame % 2]).dispatchWorkgroups(Math.ceil(count / 64));
    drawPipeline.with(encoder).with(drawGroups[frame % 2])
      .withColorAttachment({ view: context, clearValue: [0.02, 0.025, 0.04, 1] })
      .draw(3, count);
    encoder.submit();
    frame++;

    frames++; acc += dt;
    if (acc > 0.5) {
      stats.textContent = `${Math.round(frames / acc)} fps · ${count.toLocaleString()} boids · ${(count * count / 1e6).toFixed(1)}M neighbor checks per frame`;
      frames = 0; acc = 0;
    }
  });
}

start().catch((err) => fail('.controls', err));
