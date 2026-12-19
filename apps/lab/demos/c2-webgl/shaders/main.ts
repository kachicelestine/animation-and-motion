import * as THREE from 'three';
import { $, fail, fitCanvas, visibleLoop, whenVisible } from '@lab/util';

/* ---------------- Presets (Shadertoy-style mainImage functions) ---------------- */
const PRESETS: Record<string, string> = {
  'Plasma': `// Sum of sine waves → cosine palette.
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * 0.5;
  float v = sin(uv.x * 6.0 + t) + sin((uv.y * 5.0 - t) * 1.3)
          + sin(length(uv * 8.0 + vec2(sin(t), cos(t))) - t * 2.0);
  vec3 col = 0.5 + 0.5 * cos(v * 2.0 + vec3(0.0, 2.1, 4.2));
  fragColor = vec4(col, 1.0);
}`,
  'Raymarched blob': `// Sphere-tracing a signed distance field, displaced by sines.
float map(vec3 p) {
  float d = length(p) - 1.0;
  d += 0.12 * sin(p.x * 5.0 + iTime * 1.7) * sin(p.y * 5.0 + iTime * 1.3) * sin(p.z * 5.0 + iTime);
  return d * 0.7;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.001, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
}
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  vec2 m = iMouse.z > 0.0 ? (iMouse.xy / iResolution.xy - 0.5) * 3.0 : vec2(iTime * 0.2, 0.3);
  vec3 ro = vec3(3.0 * sin(m.x), m.y * 2.0, 3.0 * cos(m.x));
  vec3 fw = normalize(-ro), rt = normalize(cross(fw, vec3(0, 1, 0))), up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.6 + rt * uv.x + up * uv.y);
  float t = 0.0;
  for (int i = 0; i < 96; i++) {
    float d = map(ro + rd * t);
    if (d < 0.001 || t > 10.0) break;
    t += d;
  }
  vec3 col = vec3(0.04, 0.05, 0.08) + 0.05 * uv.y;
  if (t < 10.0) {
    vec3 n = normalAt(ro + rd * t);
    float diff = max(dot(n, normalize(vec3(0.6, 0.8, 0.4))), 0.0);
    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    col = (0.5 + 0.5 * cos(n * 2.0 + vec3(0, 2, 4))) * (0.25 + diff) + rim * 0.6;
  }
  fragColor = vec4(pow(col, vec3(0.4545)), 1.0);
}`,
  'Mouse metaballs': `// Five blobs plus one at the mouse; a field threshold makes them merge.
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.y;
  vec2 mouse = iMouse.xy / iResolution.y;
  float field = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 c = vec2(0.5 * iResolution.x / iResolution.y + 0.5 * sin(iTime * (0.5 + fi * 0.13) + fi * 2.0),
                  0.5 + 0.35 * cos(iTime * (0.7 + fi * 0.11) + fi));
    field += 0.012 / dot(uv - c, uv - c);
  }
  field += 0.01 / dot(uv - mouse, uv - mouse);
  float edge = smoothstep(0.95, 1.05, field);
  vec3 col = mix(vec3(0.04, 0.05, 0.08), 0.5 + 0.5 * cos(field * 0.4 + iTime + vec3(0, 2, 4)), edge);
  col += 0.3 * smoothstep(0.6, 1.0, field) * (1.0 - edge);
  fragColor = vec4(col, 1.0);
}`,
  'Tunnel': `// Polar coordinates turn a grid pattern into a tunnel.
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float r = length(uv), a = atan(uv.y, uv.x);
  vec2 st = vec2(a / 3.14159 * 4.0, 0.4 / r + iTime);
  vec2 g = abs(fract(st * 2.0) - 0.5);
  float line = smoothstep(0.06, 0.0, min(g.x, g.y));
  vec3 col = line * (0.5 + 0.5 * cos(st.y * 0.5 + vec3(0, 2, 4))) * smoothstep(0.0, 0.4, r);
  fragColor = vec4(col, 1.0);
}`,
};

const HEADER = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMouse;
uniform int iFrame;
out vec4 labFragColor;
`;
const FOOTER = `
void main() { vec4 c = vec4(0.0); mainImage(c, gl_FragCoord.xy); labFragColor = c; }`;
const HEADER_LINES = HEADER.split('\n').length - 1;
const VS = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;

const canvas = $<HTMLCanvasElement>('#c');
const code = $<HTMLTextAreaElement>('#code');
const errors = $('#errors');
const presetSel = $<HTMLSelectElement>('#preset');
for (const name of Object.keys(PRESETS)) presetSel.add(new Option(name, name));

const gl = canvas.getContext('webgl2');
if (!gl) fail('.controls', new Error('WebGL2 is unavailable.'));
else startPlayground(gl);

function startPlayground(gl: WebGL2RenderingContext) {
  fitCanvas(canvas, 1.5, (w, h) => gl.viewport(0, 0, w, h));
  let program: WebGLProgram | null = null;
  let loc: Record<string, WebGLUniformLocation | null> = {};

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s) ?? '';
      gl.deleteShader(s);
      // Shift line numbers so they match the textarea, not the wrapped source.
      throw new Error(log.replace(/ERROR: 0:(\d+)/g, (_, n) => `line ${Number(n) - HEADER_LINES}`));
    }
    return s;
  };

  const compile = () => {
    try {
      const p = gl.createProgram()!;
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEADER + code.value + FOOTER));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link failed');
      if (program) gl.deleteProgram(program);
      program = p;
      loc = Object.fromEntries(['iResolution', 'iTime', 'iMouse', 'iFrame'].map((n) => [n, gl.getUniformLocation(p, n)]));
      errors.textContent = '✓ compiled';
    } catch (err) {
      // Keep the previous program running; show the error next to the code.
      errors.textContent = (err as Error).message.trim();
    }
  };

  const load = (name: string) => { code.value = PRESETS[name]; compile(); };
  presetSel.addEventListener('change', () => load(presetSel.value));
  $('#run').addEventListener('click', compile);
  code.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); compile(); }
    if (e.key === 'Tab') { // insert a tab instead of leaving the editor
      e.preventDefault();
      code.setRangeText('\t', code.selectionStart, code.selectionEnd, 'end');
    }
  });
  load(presetSel.value);

  // iMouse: xy = position in pixels (origin bottom-left), z > 0 while the button is down.
  const mouse = [0, 0, 0, 0];
  const toPixels = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse[0] = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse[1] = (1 - (e.clientY - r.top) / r.height) * canvas.height;
  };
  canvas.addEventListener('pointermove', toPixels);
  canvas.addEventListener('pointerdown', (e) => { toPixels(e); mouse[2] = 1; });
  addEventListener('pointerup', () => { mouse[2] = 0; });

  let time = 0, frame = 0, frames = 0, acc = 0;
  const pause = $<HTMLInputElement>('#pause');
  visibleLoop(canvas, (dt) => {
    if (!pause.checked) time += dt;
    if (!program) return;
    gl.useProgram(program);
    gl.uniform3f(loc.iResolution, canvas.width, canvas.height, 1);
    gl.uniform1f(loc.iTime, time);
    gl.uniform4f(loc.iMouse, mouse[0], mouse[1], mouse[2], mouse[3]);
    gl.uniform1i(loc.iFrame, frame++);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frames++; acc += dt;
    if (acc > 0.5) {
      $('#stats').textContent = `${Math.round(frames / acc)} fps · ${(canvas.width * canvas.height).toLocaleString()} pixels per frame`;
      frames = 0; acc = 0;
    }
  });
}

/* ---------------- Vanta ---------------- */
type VantaEffect = { destroy(): void };
const effects: Record<string, () => Promise<{ default: (opts: Record<string, unknown>) => VantaEffect }>> = {
  fog: () => import('vanta/dist/vanta.fog.min'),
  halo: () => import('vanta/dist/vanta.halo.min'),
  cells: () => import('vanta/dist/vanta.cells.min'),
  waves: () => import('vanta/dist/vanta.waves.min'),
  net: () => import('vanta/dist/vanta.net.min'),
};
const vantaHost = $('#vanta');
const vantaSel = $<HTMLSelectElement>('#vanta-effect');
let vanta: VantaEffect | null = null;

async function showVanta(name: string) {
  vanta?.destroy();
  vanta = null;
  try {
    const mod = await effects[name]();
    // The UMD builds export the effect function; depending on CommonJS interop it may sit one level deeper.
    const make = (typeof mod.default === 'function' ? mod.default : (mod.default as unknown as { default: typeof mod.default }).default);
    vanta = make({
      el: vantaHost,
      THREE, // Vanta takes the Three.js namespace as an option instead of importing it
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      backgroundColor: 0x0a0c12,
      color: 0x3d63ad,
      color2: 0xff7ab6,
      highlightColor: 0xff7ab6,
      midtoneColor: 0x3d63ad,
      lowlightColor: 0x0a0c12,
      baseColor: 0x0a0c12,
    });
    $('#vanta-info').textContent = `VANTA.${name.toUpperCase()} running`;
  } catch (err) {
    $('#vanta-info').textContent = `VANTA.${name.toUpperCase()} failed on this Three.js version: ${(err as Error).message}`;
  }
}
vantaSel.addEventListener('change', () => showVanta(vantaSel.value));
whenVisible(vantaHost, () => showVanta(vantaSel.value));
