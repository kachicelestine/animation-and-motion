import { $, fail, fitCanvas, support, visibleLoop } from '@lab/util';

const canvas = $<HTMLCanvasElement>('#c');
const countIn = $<HTMLInputElement>('#count');
const speedIn = $<HTMLInputElement>('#speed');
const additive = $<HTMLInputElement>('#additive');
const stats = $('#stats');

const VS = /* glsl */ `#version 300 es
// per-vertex: a unit triangle
layout(location = 0) in vec2 a_pos;
// per-instance (divisor 1): orbit radius, angle offset, speed, size, hue
layout(location = 1) in vec4 a_orbit;   // radius, phase, speed, size
layout(location = 2) in float a_hue;

uniform float u_time;
uniform vec2 u_aspect;   // keeps circles round on wide canvases
out vec3 v_color;

vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.);
  return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y);
}

void main() {
  float a = a_orbit.y + u_time * a_orbit.z;
  // spin each triangle around its own center
  float s = sin(a * 3.), c = cos(a * 3.);
  vec2 local = mat2(c, -s, s, c) * a_pos * a_orbit.w;
  // orbit around the center, with a slow breathing radius
  float r = a_orbit.x * (0.85 + 0.15 * sin(u_time * 0.7 + a_orbit.y * 4.));
  vec2 center = vec2(cos(a), sin(a)) * r;
  gl_Position = vec4((center + local) * u_aspect, 0., 1.);
  v_color = hsv2rgb(vec3(a_hue + u_time * 0.03, 0.65, 1.));
}`;

const FS = /* glsl */ `#version 300 es
precision mediump float;
in vec3 v_color;
out vec4 outColor;
void main() { outColor = vec4(v_color * 0.6, 0.6); }`;

$('#vs-src').textContent = VS;

const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: false });
if (support('.demo-header', !!gl, 'WebGL2', 'Your GPU or browser has WebGL2 disabled.') && gl) {
  try {
    start(gl);
  } catch (err) {
    fail('.controls', err);
  }
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader error');
  return sh;
}

function start(gl: WebGL2RenderingContext) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link error');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uAspect = gl.getUniformLocation(prog, 'u_aspect');

  // A vertex array object remembers the buffer layout, so drawing is just bind + draw.
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const tri = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tri);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, -0.866, -0.5, 0.866, -0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const MAX = Number(countIn.max);
  const inst = new Float32Array(MAX * 5);
  for (let i = 0; i < MAX; i++) {
    const r = Math.sqrt(Math.random()) * 0.95;
    inst.set([r, Math.random() * Math.PI * 2, (0.15 + Math.random() * 0.6) * (Math.random() < 0.5 ? -1 : 1) / (0.3 + r), 0.004 + Math.random() * 0.014, r * 0.6 + Math.random() * 0.1], i * 5);
  }
  const instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
  gl.vertexAttribDivisor(1, 1); // advance once per instance, not per vertex
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
  gl.vertexAttribDivisor(2, 1);
  gl.bindVertexArray(null);

  let aspect: [number, number] = [1, 1];
  fitCanvas(canvas, 2, (w, h) => {
    gl.viewport(0, 0, w, h);
    aspect = w > h ? [h / w, 1] : [1, w / h];
  });

  countIn.addEventListener('input', () => { $('#count-out').textContent = Number(countIn.value).toLocaleString(); });

  let time = 0;
  let frames = 0, acc = 0;
  visibleLoop(canvas, (dt) => {
    time += dt * Number(speedIn.value);
    gl.clearColor(0.03, 0.03, 0.05, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    if (additive.checked) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.uniform1f(uTime, time);
    gl.uniform2f(uAspect, aspect[0], aspect[1]);
    gl.bindVertexArray(vao);
    const n = Number(countIn.value);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, n);

    frames++; acc += dt;
    if (acc > 0.5) {
      stats.textContent = `${Math.round(frames / acc)} fps · 1 draw call · ${(n * 3).toLocaleString()} vertices`;
      frames = 0; acc = 0;
    }
  });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stats.textContent = 'WebGL context lost (GPU reset). Reload the page.'; });
}
