import { Renderer, Program, Mesh, Triangle } from 'ogl';
import createREGL from 'regl';
import * as twgl from 'twgl.js';
import { luma } from '@luma.gl/core';
import { webgl2Adapter } from '@luma.gl/webgl';
import { Model, ShaderInputs } from '@luma.gl/engine';
import { $, fail, fitCanvas, visibleLoop } from '@lab/util';

/**
 * One shared effect. `tint` is the only difference, so you can tell the canvases apart.
 * GLSL ES 1.0 (attribute/varying) runs in both WebGL1 (regl's default) and WebGL2.
 */
const effect = (tint: string) => /* glsl */ `
  float t = uTime * 0.6;
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 6.0;
  float v = sin(p.x + t) + sin(p.y * 1.3 - t * 1.1) + sin((p.x + p.y) * 0.7 + t * 0.7)
          + sin(length(p + vec2(sin(t * 0.5), cos(t * 0.4)) * 2.0) * 1.6 - t);
  vec3 col = 0.5 + 0.5 * cos(v * 1.4 + vec3(0.0, 2.0, 4.0));
  gl_FragColor = vec4(col * ${tint}, 1.0);`;

const VERT = /* glsl */ `
attribute vec2 position;
varying vec2 vUv;
void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }`;

const frag = (tint: string) => /* glsl */ `
precision mediump float;
uniform float uTime;
uniform float uAspect;
varying vec2 vUv;
void main() { ${effect(tint)} }`;

const FULLSCREEN_TRIANGLE = [-1, -1, 3, -1, -1, 3];

/* ---------------- OGL ---------------- */
function startOgl() {
  const canvas = $<HTMLCanvasElement>('#ogl-canvas');
  const renderer = new Renderer({ canvas, dpr: Math.min(devicePixelRatio, 2) });
  const gl = renderer.gl;
  const program = new Program(gl, {
    vertex: VERT,
    fragment: frag('vec3(1.0, 0.85, 0.85)'),
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 } },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  // OGL's Triangle has `position` and `uv`; we compute uv from position in the shader instead.
  new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect();
    renderer.setSize(width, height);
    program.uniforms.uAspect.value = width / height;
  }).observe(canvas);
  visibleLoop(canvas, (_dt, t) => {
    program.uniforms.uTime.value = t;
    renderer.render({ scene: mesh });
  });
}

/* ---------------- regl ---------------- */
function startRegl() {
  const canvas = $<HTMLCanvasElement>('#regl-canvas');
  fitCanvas(canvas);
  const regl = createREGL({ canvas });
  type Props = { time: number; aspect: number };
  const draw = regl<{ uTime: number; uAspect: number }, { position: number[][] }, Props>({
    vert: VERT,
    frag: frag('vec3(0.85, 1.0, 0.85)'),
    attributes: { position: [[-1, -1], [3, -1], [-1, 3]] },
    uniforms: { uTime: regl.prop<Props, 'time'>('time'), uAspect: regl.prop<Props, 'aspect'>('aspect') },
    count: 3,
  });
  visibleLoop(canvas, (_dt, t) => {
    regl.poll(); // picks up the new canvas size and sets the viewport
    regl.clear({ color: [0, 0, 0, 1] });
    draw({ time: t, aspect: canvas.width / canvas.height });
  });
}

/* ---------------- twgl.js ---------------- */
function startTwgl() {
  const canvas = $<HTMLCanvasElement>('#twgl-canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 unavailable');
  const programInfo = twgl.createProgramInfo(gl, [VERT, frag('vec3(0.85, 0.9, 1.0)')]);
  const bufferInfo = twgl.createBufferInfoFromArrays(gl, { position: { numComponents: 2, data: FULLSCREEN_TRIANGLE } });
  visibleLoop(canvas, (_dt, t) => {
    twgl.resizeCanvasToDisplaySize(canvas, Math.min(devicePixelRatio, 2));
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(programInfo.program);
    twgl.setBuffersAndAttributes(gl, programInfo, bufferInfo);
    twgl.setUniforms(programInfo, { uTime: t, uAspect: canvas.width / canvas.height });
    twgl.drawBufferInfo(gl, bufferInfo);
  });
}

/* ---------------- luma.gl ---------------- */
// luma.gl 9 passes uniforms in named uniform blocks, described by a small "shader module".
const LUMA_VS = /* glsl */ `#version 300 es
out vec2 vUv;
void main() {
  // No vertex buffer: build the full-screen triangle from the vertex index.
  vec2 pos = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;
const LUMA_FS = /* glsl */ `#version 300 es
precision highp float;
uniform appUniforms { float time; float aspect; } app;
in vec2 vUv;
out vec4 fragColor;
#define uTime app.time
#define uAspect app.aspect
#define gl_FragColor fragColor
void main() { ${effect('vec3(1.0, 0.95, 0.8)')} }`;

async function startLuma() {
  const canvas = $<HTMLCanvasElement>('#luma-canvas');
  const device = await luma.createDevice({
    adapters: [webgl2Adapter],
    createCanvasContext: { canvas, useDevicePixels: Math.min(devicePixelRatio, 2), autoResize: true },
  });
  const appModule = { name: 'app', uniformTypes: { time: 'f32', aspect: 'f32' } } as const;
  const shaderInputs = new ShaderInputs<{ app: { time: number; aspect: number } }>({ app: appModule });
  const model = new Model(device, { vs: LUMA_VS, fs: LUMA_FS, shaderInputs, topology: 'triangle-list', vertexCount: 3 });
  visibleLoop(canvas, (_dt, t) => {
    shaderInputs.setProps({ app: { time: t, aspect: canvas.clientWidth / Math.max(1, canvas.clientHeight) } });
    const pass = device.beginRenderPass({ clearColor: [0, 0, 0, 1] });
    model.draw(pass);
    pass.end();
    device.submit();
  });
}

for (const [id, start] of [['#ogl-canvas', startOgl], ['#regl-canvas', startRegl], ['#twgl-canvas', startTwgl], ['#luma-canvas', startLuma]] as const) {
  // Each library starts on its own, so one failing (e.g. no WebGL) doesn't hide the others.
  Promise.resolve().then(start).catch((err) => fail($(id).closest('.card')!, err));
}
