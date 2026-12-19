import { $, fail, fitCanvas, info, visibleLoop } from '@lab/util';
import { HOW_TO_ENABLE, enableLayout, features, onPaint, renderSupportTable, texElement } from '../html-in-canvas';

const canvas = $<HTMLCanvasElement>('#c');
const panel = $<HTMLDivElement>('#panel');
const stats = $('#stats');
const wind = $<HTMLInputElement>('#wind');

renderSupportTable($('#support-table'));

// The panel is ordinary DOM: these listeners just change its text and CSS.
const headline = $<HTMLInputElement>('#headline');
const syncTitle = () => { $('#panel-title').textContent = headline.value || ' '; };
headline.addEventListener('input', syncTitle);
$<HTMLInputElement>('#hue').addEventListener('input', (e) => panel.style.setProperty('--hue', (e.target as HTMLInputElement).value));
const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour12: false }); };
tick();
setInterval(tick, 1000);

const VS = /* glsl */ `#version 300 es
in vec2 aGrid;              // 0..1 across the flag
uniform float uTime, uWind, uAspect, uPanelAspect;
out vec2 vUv;
out float vShade;
void main() {
  // Pinned at the left edge: the wave grows toward the free edge, like cloth on a pole.
  float amp = uWind * aGrid.x;
  float phase = aGrid.x * 6.0 - uTime * 2.6 + aGrid.y * 1.4;
  float z = (sin(phase) * 0.12 + sin(phase * 0.47 + aGrid.y * 3.0) * 0.05) * amp;
  float slope = cos(phase) * 0.72 * amp;
  vShade = 0.78 - 0.22 * clamp(slope, -1.0, 1.0);
  vec3 pos = vec3((aGrid.x - 0.5) * uPanelAspect * 1.25, (aGrid.y - 0.5) * 1.25 + z * 0.25, z);
  // A tiny perspective camera at z = 2.4 (focal length 2.2).
  float w = 2.4 - pos.z;
  gl_Position = vec4(pos.x * 2.2 / uAspect, pos.y * 2.2, 0.0, w);
  vUv = vec2(aGrid.x, 1.0 - aGrid.y); // texture rows run top to bottom
}`;

const FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
in float vShade;
out vec4 color;
void main() {
  vec4 tex = texture(uTex, vUv);
  vec3 bg = vec3(0.043, 0.051, 0.075);
  color = vec4(mix(bg, tex.rgb * vShade, tex.a), 1.0);
}`;

function compile(gl: WebGL2RenderingContext) {
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader error');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link error');
  return prog;
}

/** Fallback texture: the same panel redrawn by hand with Canvas 2D. Every detail must be re-implemented. */
function drawPanelBy2D(ctx: CanvasRenderingContext2D, t: number) {
  const { width: w, height: h } = ctx.canvas;
  const hue = Number($<HTMLInputElement>('#hue').value);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 36);
  ctx.clip();
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 1.2);
  g.addColorStop(0, `hsl(${hue} 80% 45%)`);
  g.addColorStop(1, `hsl(${hue + 70} 70% 18%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('CANVAS 2D · REDRAWN BY HAND', 52, 76);
  ctx.fillStyle = '#fff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(headline.value, 52, 160, w - 104); // no wrapping: fillText can only squeeze
  ctx.font = '600 40px ui-monospace, Consolas, monospace';
  ctx.fillText($('#clock').textContent ?? '', 52, 400);
  ctx.fillStyle = 'rgba(255,255,255,.2)';
  ctx.beginPath();
  ctx.roundRect(52, 450, w - 104, 16, 8);
  ctx.fill();
  const x = ((Math.sin(t * 1.05) + 1) / 2) * (w - 104 - 0.4 * (w - 104));
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(52 + x, 450, 0.4 * (w - 104), 16, 8);
  ctx.fill();
  ctx.restore();
}

function start() {
  const html = features.webgl;
  if (html) {
    enableLayout(canvas);
    stats.textContent = 'texture: the live HTML panel';
  } else {
    info('.demo-header', HOW_TO_ENABLE);
    $('#fallback').append(panel); // show the real panel as DOM for comparison
    stats.textContent = 'texture: Canvas 2D redraw (HTML-in-Canvas unavailable)';
  }

  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) throw new Error('WebGL 2 is unavailable.');
  const prog = compile(gl);
  gl.useProgram(prog);

  // A 64×36 grid of vertices, two triangles per cell.
  const cols = 64, rows = 36;
  const verts = new Float32Array((cols + 1) * (rows + 1) * 2);
  for (let y = 0, i = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) { verts[i++] = x / cols; verts[i++] = y / rows; }
  const idx = new Uint16Array(cols * rows * 6);
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const a = y * (cols + 1) + x, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.set([a, b, c, b, d, c], i);
    i += 6;
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aGrid');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uTime = u('uTime'), uWind = u('uWind'), uAspect = u('uAspect'), uPanelAspect = u('uPanelAspect');
  gl.uniform1f(uPanelAspect, 16 / 9);
  let dpr = 1;
  fitCanvas(canvas, 2, (w, h, ratio) => { dpr = ratio; gl.viewport(0, 0, w, h); });

  const t0 = performance.now();
  const drawFlag = () => {
    gl.uniform1f(uTime, (performance.now() - t0) / 1000);
    gl.uniform1f(uWind, Number(wind.value));
    gl.uniform1f(uAspect, canvas.width / canvas.height);
    gl.clearColor(0.043, 0.051, 0.075, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  };

  if (html) {
    // Upload the panel whenever the browser repaints the canvas children, then draw.
    const allocated = { w: 0, h: 0 };
    onPaint(canvas, () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      texElement(gl, panel, Math.round(panel.offsetWidth * dpr), Math.round(panel.offsetHeight * dpr), allocated);
      drawFlag();
    }, () => true);
  } else {
    const panel2d = document.createElement('canvas');
    panel2d.width = 960;
    panel2d.height = 540;
    const ctx = panel2d.getContext('2d')!;
    visibleLoop(canvas, (_dt, t) => {
      drawPanelBy2D(ctx, t);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, panel2d);
      drawFlag();
    });
  }
}

try {
  start();
} catch (err) {
  fail('.controls', err);
}
