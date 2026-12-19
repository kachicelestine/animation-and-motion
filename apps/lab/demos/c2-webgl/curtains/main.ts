import { Curtains, Plane } from 'curtainsjs';
import { $, $$, damp, fail } from '@lab/util';

const vertexShader = /* glsl */ `
precision mediump float;
attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat4 uSamplerMatrix;   // curtains.js names it after the data-sampler attribute + "Matrix"
uniform float uTime;
uniform float uHover;
uniform float uScroll;          // smoothed scroll velocity
uniform vec2 uMouse;            // pointer in plane space (-1..1)
varying vec2 vTextureCoord;
varying vec2 vVertexPosition;

void main() {
  vec3 pos = aVertexPosition;
  // Bend the plane with scroll velocity: the middle lags behind the edges.
  pos.y += (1.0 - pos.x * pos.x) * uScroll * 0.0035;
  // A ripple around the pointer while hovering.
  float d = distance(pos.xy, uMouse);
  pos.z += sin(d * 12.0 - uTime * 0.12) * 0.03 * uHover * smoothstep(1.2, 0.0, d);
  gl_Position = uPMatrix * uMVMatrix * vec4(pos, 1.0);
  vTextureCoord = (uSamplerMatrix * vec4(aTextureCoord, 0.0, 1.0)).xy;
  vVertexPosition = pos.xy;
}`;

const fragmentShader = /* glsl */ `
precision mediump float;
uniform sampler2D uSampler;
uniform float uTime;
uniform float uHover;
uniform float uScroll;
uniform vec2 uMouse;
varying vec2 vTextureCoord;
varying vec2 vVertexPosition;

void main() {
  vec2 uv = vTextureCoord;
  float d = distance(vVertexPosition, uMouse);
  uv += normalize(vVertexPosition - uMouse + 0.0001) * sin(d * 20.0 - uTime * 0.15) * 0.006 * uHover * smoothstep(1.0, 0.0, d);
  // RGB split grows with scroll speed.
  float shift = uScroll * 0.00025;
  vec4 col = vec4(
    texture2D(uSampler, uv + vec2(0.0, shift)).r,
    texture2D(uSampler, uv).g,
    texture2D(uSampler, uv - vec2(0.0, shift)).b,
    1.0);
  gl_FragColor = col;
}`;

try {
  const curtains = new Curtains({ container: 'curtains', pixelRatio: Math.min(1.5, devicePixelRatio), watchScroll: true });
  curtains.onError(() => {
    // No WebGL: the plain <img> elements stay visible.
    fail('.demo-header', new Error('WebGL is unavailable; showing the plain images.'));
  });

  let velocity = 0;
  curtains.onScroll(() => {
    const deltas = curtains.getScrollDeltas();
    velocity = Math.max(-60, Math.min(60, velocity + deltas.y));
  });

  const planes: { plane: InstanceType<typeof Plane>; hover: number; target: number }[] = [];
  for (const el of $$('.plane')) {
    const plane = new Plane(curtains, el, {
      vertexShader,
      fragmentShader,
      widthSegments: 24,
      heightSegments: 24,
      uniforms: {
        time: { name: 'uTime', type: '1f', value: 0 },
        hover: { name: 'uHover', type: '1f', value: 0 },
        scroll: { name: 'uScroll', type: '1f', value: 0 },
        mouse: { name: 'uMouse', type: '2f', value: [10, 10] },
      },
    });
    const entry = { plane, hover: 0, target: 0 };
    planes.push(entry);
    plane.onReady(() => el.classList.add('gl-ready'));
    el.addEventListener('pointerenter', () => { entry.target = 1; });
    el.addEventListener('pointerleave', () => { entry.target = 0; });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      plane.uniforms.mouse.value = [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)];
    });
  }

  // One update per frame for all planes, from curtains' own render loop.
  let last = performance.now();
  curtains.onRender(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 1 / 15);
    last = now;
    velocity = damp(velocity, 0, 6, dt); // ease scroll velocity back to zero
    for (const p of planes) {
      p.hover = damp(p.hover, p.target, 8, dt);
      p.plane.uniforms.time.value += 1;
      p.plane.uniforms.hover.value = p.hover;
      p.plane.uniforms.scroll.value = velocity;
    }
    $('#hud').textContent = `scroll velocity ${velocity.toFixed(1)}`;
  });
} catch (err) {
  fail('.demo-header', err);
}
