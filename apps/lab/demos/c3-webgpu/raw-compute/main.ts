import { $, fail, fitCanvas, support, visibleLoop } from '@lab/util';

const COMPUTE = /* wgsl */ `
struct Particle { pos: vec2f, vel: vec2f };
struct Params { dt: f32, time: f32, flow: f32, pull: f32, mouse: vec2f, aspect: f32, pad: f32 };

@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;

// A cheap divergence-free-looking swirl: rotate a sine field.
fn flowAt(p: vec2f, t: f32) -> vec2f {
  let a = sin(p.y * 3.1 + t * 0.4) + cos(p.x * 2.3 - t * 0.3);
  let b = cos(p.x * 2.9 + t * 0.5) - sin(p.y * 2.1 + t * 0.2);
  return vec2f(a, b);
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&particles)) { return; }
  var p = particles[i];
  let toMouse = params.mouse - p.pos;
  let d2 = dot(toMouse, toMouse) + 0.02;
  var acc = flowAt(p.pos * 1.5, params.time) * params.flow * 0.6;
  acc += normalize(toMouse) * params.pull * 0.12 / d2;
  p.vel = (p.vel + acc * params.dt) * 0.985;          // integrate + drag
  p.pos += p.vel * params.dt;
  // wrap around the edges; x spans -aspect..aspect so particles fill a wide canvas
  let bounds = vec2f(params.aspect, 1.0);
  p.pos = select(p.pos, -sign(p.pos) * bounds * 0.999, abs(p.pos) > bounds);
  particles[i] = p;
}`;

const RENDER = /* wgsl */ `
struct Particle { pos: vec2f, vel: vec2f };
struct Params { dt: f32, time: f32, flow: f32, pull: f32, mouse: vec2f, aspect: f32, pad: f32 };
@group(0) @binding(0) var<storage, read> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;

struct VSOut { @builtin(position) pos: vec4f, @location(0) color: vec3f, @location(1) uv: vec2f };

@vertex
fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> VSOut {
  // Two triangles per particle, built from the vertex index: no vertex buffer.
  var corners = array<vec2f, 6>(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1));
  let p = particles[i];
  let size = 0.0035;
  var out: VSOut;
  let c = corners[v];
  // Simulation x runs -aspect..aspect; clip space is -1..1, so divide x by the aspect ratio.
  out.pos = vec4f((p.pos.x + c.x * size) / params.aspect, p.pos.y + c.y * size, 0.0, 1.0);
  let speed = clamp(length(p.vel) * 1.5, 0.0, 1.0);
  out.color = mix(vec3f(0.25, 0.45, 1.0), vec3f(1.0, 0.45, 0.75), speed);
  out.uv = c;
  return out;
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let a = smoothstep(1.0, 0.0, length(in.uv)) * 0.35;
  return vec4f(in.color * a, a); // premultiplied, added on top (additive)
}`;

$('#cs-src').textContent = COMPUTE.trim();

const canvas = $<HTMLCanvasElement>('#c');
const countSel = $<HTMLSelectElement>('#count');
const flowIn = $<HTMLInputElement>('#flow');
const pullIn = $<HTMLInputElement>('#pull');
const stats = $('#stats');

async function start() {
  if (!support('.demo-header', 'gpu' in navigator, 'WebGPU', 'Try Chrome/Edge 113+, Safari 26, or Firefox 141+ on Windows.')) return;
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error('No WebGPU adapter (the GPU may be blocklisted).');
  // requestDevice can fail even with an adapter (driver or shader-compiler problems).
  const device = await adapter.requestDevice().catch((err: unknown) => {
    throw new Error(`WebGPU device unavailable: ${err instanceof Error ? err.message : String(err)}`);
  });
  device.lost.then((info) => { stats.textContent = `GPU device lost: ${info.message}`; });

  const context = canvas.getContext('webgpu')!;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });
  let aspect = 1;
  fitCanvas(canvas, 2, (w, h) => { aspect = w / h; });

  const params = new Float32Array(8);
  const paramBuf = device.createBuffer({ size: params.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  const computePipeline = device.createComputePipeline({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: COMPUTE }), entryPoint: 'main' },
  });
  const renderModule = device.createShaderModule({ code: RENDER });
  const renderPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: renderModule, entryPoint: 'vs' },
    fragment: {
      module: renderModule,
      entryPoint: 'fs',
      targets: [{ format, blend: { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } } }],
    },
    primitive: { topology: 'triangle-list' },
  });

  let count = 0;
  let particleBuf: GPUBuffer | null = null;
  let computeGroup: GPUBindGroup, renderGroup: GPUBindGroup;
  const build = () => {
    count = Number(countSel.value);
    particleBuf?.destroy();
    const data = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * 0.9, a = Math.random() * Math.PI * 2;
      data.set([Math.cos(a) * r * aspect, Math.sin(a) * r, 0, 0], i * 4);
    }
    particleBuf = device.createBuffer({ size: data.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(particleBuf, 0, data);
    computeGroup = device.createBindGroup({ layout: computePipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: particleBuf } }, { binding: 1, resource: { buffer: paramBuf } }] });
    renderGroup = device.createBindGroup({ layout: renderPipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: particleBuf } }, { binding: 1, resource: { buffer: paramBuf } }] });
  };
  build();
  countSel.addEventListener('change', build);
  $('#reset').addEventListener('click', build);

  const mouse = [10, 10];
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse[0] = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse[1] = -(((e.clientY - r.top) / r.height) * 2 - 1);
  });
  canvas.addEventListener('pointerleave', () => { mouse[0] = 10; mouse[1] = 10; });

  let time = 0, frames = 0, acc = 0;
  visibleLoop(canvas, (dt) => {
    time += dt;
    // Pointer in simulation space: x scaled by the aspect ratio, like the particle positions.
    params.set([dt, time, Number(flowIn.value), Number(pullIn.value), mouse[0] * aspect, mouse[1], aspect, 0]);
    device.queue.writeBuffer(paramBuf, 0, params);

    const encoder = device.createCommandEncoder();
    const cpass = encoder.beginComputePass();
    cpass.setPipeline(computePipeline);
    cpass.setBindGroup(0, computeGroup);
    cpass.dispatchWorkgroups(Math.ceil(count / 256));
    cpass.end();

    const rpass = encoder.beginRenderPass({
      colorAttachments: [{ view: context.getCurrentTexture().createView(), clearValue: { r: 0.02, g: 0.025, b: 0.04, a: 1 }, loadOp: 'clear', storeOp: 'store' }],
    });
    rpass.setPipeline(renderPipeline);
    rpass.setBindGroup(0, renderGroup);
    rpass.draw(6, count);
    rpass.end();
    device.queue.submit([encoder.finish()]);

    frames++; acc += dt;
    if (acc > 0.5) {
      stats.textContent = `${Math.round(frames / acc)} fps · ${count.toLocaleString()} particles · ${Math.ceil(count / 256).toLocaleString()} workgroups`;
      frames = 0; acc = 0;
    }
  });
}

start().catch((err) => fail('.controls', err));
