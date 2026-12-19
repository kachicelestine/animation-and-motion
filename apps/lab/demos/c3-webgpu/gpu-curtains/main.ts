import { GPUCurtains, Plane } from 'gpu-curtains';
import { $, $$, damp, fail, support } from '@lab/util';

// gpu-curtains adds the declarations these shaders use: `attributes` (position, uv), the camera and
// model matrices, getOutputPosition(), getUVCover(), `texturesMatrices`, `defaultSampler`, one texture
// per <img> (named by its data-texture-name attribute) and the `params` uniforms declared below.
const vertexShader = /* wgsl */ `
struct VSOutput {
  @builtin(position) position: vec4f,
  @location(0) uvA: vec2f,
  @location(1) uvB: vec2f,
  @location(2) local: vec2f,
};

@vertex fn main(attributes: Attributes) -> VSOutput {
  var out: VSOutput;
  var pos = attributes.position;
  // Bend with scroll velocity: the middle of the plane lags behind its edges.
  pos.y += (1.0 - pos.x * pos.x) * params.scroll * 0.004;
  // Bulge toward the viewer while the transition runs (peaks halfway).
  pos.z += sin(params.progress * 3.14159) * (1.0 - min(length(pos.xy), 1.0)) * 0.25;
  out.position = getOutputPosition(pos);
  // "object-fit: cover" for each texture, so the image keeps its aspect ratio.
  out.uvA = getUVCover(attributes.uv, texturesMatrices.frameA.matrix);
  out.uvB = getUVCover(attributes.uv, texturesMatrices.frameB.matrix);
  out.local = attributes.uv;
  return out;
}`;

const fragmentShader = /* wgsl */ `
struct VSOutput {
  @builtin(position) position: vec4f,
  @location(0) uvA: vec2f,
  @location(1) uvB: vec2f,
  @location(2) local: vec2f,
};

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453);
}

// Smooth value noise: random values on a grid, blended between grid points.
fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

@fragment fn main(in: VSOutput) -> @location(0) vec4f {
  // RGB split grows with scroll speed.
  let shift = vec2f(0.0, params.scroll * 0.0003);
  let a = vec3f(
    textureSample(frameA, defaultSampler, in.uvA + shift).r,
    textureSample(frameA, defaultSampler, in.uvA).g,
    textureSample(frameA, defaultSampler, in.uvA - shift).b);
  let b = textureSample(frameB, defaultSampler, in.uvB).rgb;

  // Dissolve: each pixel switches to frame B once progress passes its noise value.
  let n = noise(in.local * 5.0) * 0.7 + noise(in.local * 23.0) * 0.3;
  let edge = 0.06;
  let p = params.progress * (1.0 + 2.0 * edge) - edge;
  let t = smoothstep(p - edge, p + edge, n);
  let glow = (1.0 - abs(t * 2.0 - 1.0)) * vec3f(1.0, 0.45, 0.75);
  return vec4f(mix(b, a, t) + glow * 0.8, 1.0);
}`;

$('#fs-src').textContent = fragmentShader.trim();

async function start() {
  // Without WebGPU the plain <img> elements stay visible.
  if (!support('.demo-header', 'gpu' in navigator, 'WebGPU', 'The plain images stay visible. Compare C2.20 for the WebGL version.')) return;

  const gpuCurtains = new GPUCurtains({ container: '#gpu-curtains', pixelRatio: Math.min(1.5, devicePixelRatio), watchScroll: true });
  // setDevice() reports a missing adapter or device through onError instead of throwing.
  let failed = false;
  gpuCurtains.onError((message) => {
    failed = true;
    fail('.demo-header', new Error(`WebGPU: ${message || 'could not create a device'}. The plain images stay visible.`));
  });
  await gpuCurtains.setDevice();
  if (failed) return;

  const planes: { plane: Plane; progress: number; target: number }[] = [];
  for (const el of $$('.plane')) {
    const plane = new Plane(gpuCurtains, el, {
      label: el.querySelector('img')?.alt,
      widthSegments: 24,
      heightSegments: 24,
      shaders: {
        vertex: { code: vertexShader, entryPoint: 'main' },
        fragment: { code: fragmentShader, entryPoint: 'main' },
      },
      uniforms: {
        params: {
          struct: {
            progress: { type: 'f32', value: 0 },
            scroll: { type: 'f32', value: 0 },
          },
        },
      },
    });
    const entry = { plane, progress: 0, target: 0 };
    planes.push(entry);
    plane.onReady(() => el.classList.add('gpu-ready'));
    el.addEventListener('pointerenter', () => { entry.target = 1; });
    el.addEventListener('pointerleave', () => { entry.target = 0; });
  }

  // Scroll velocity from the page's own scroll position, eased back to zero.
  let velocity = 0;
  let lastScroll = scrollY;
  let last = performance.now();
  gpuCurtains.onBeforeRender(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 1 / 15);
    last = now;
    velocity = Math.max(-60, Math.min(60, velocity + (scrollY - lastScroll) * 0.5));
    lastScroll = scrollY;
    velocity = damp(velocity, 0, 6, dt);
    for (const p of planes) {
      p.progress = damp(p.progress, p.target, 4, dt);
      p.plane.uniforms.params.progress.value = p.progress;
      p.plane.uniforms.params.scroll.value = velocity;
    }
    $('#hud').textContent = `scroll velocity ${velocity.toFixed(1)}`;
  });
}

start().catch((err) => fail('.demo-header', err));
