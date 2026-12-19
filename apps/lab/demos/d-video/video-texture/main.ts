import { $, fail, fitCanvas, visibleLoop } from '@lab/util';

const VS = /* glsl */ `#version 300 es
out vec2 vUv;
void main() {
  // One triangle that covers the screen; no vertex buffer needed.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  // Video rows run top to bottom, so flip v: the bottom of the screen samples the bottom of the frame.
  vUv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uVideo;
uniform float uTime, uStrength;
uniform int uEffect;
uniform vec2 uRes;           // canvas size in pixels
uniform float uVideoAspect;  // video width / height
in vec2 vUv;
out vec4 color;

void main() {
  // Fit the video inside the canvas without stretching ("object-fit: contain").
  float canvasAspect = uRes.x / uRes.y;
  vec2 uv = vUv - 0.5;
  if (canvasAspect > uVideoAspect) uv.x *= canvasAspect / uVideoAspect;
  else uv.y *= uVideoAspect / canvasAspect;
  uv += 0.5;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) { color = vec4(0.04, 0.05, 0.07, 1.0); return; }

  vec3 c;
  if (uEffect == 1) {            // RGB split, wobbling over time
    vec2 off = vec2(0.012 * uStrength * sin(uTime * 2.0), 0.004 * uStrength);
    c = vec3(texture(uVideo, uv + off).r, texture(uVideo, uv).g, texture(uVideo, uv - off).b);
  } else if (uEffect == 2) {     // pixelate: snap UVs to a coarse grid
    float cells = mix(200.0, 18.0, uStrength);
    vec2 grid = vec2(cells * uVideoAspect, cells);
    c = texture(uVideo, (floor(uv * grid) + 0.5) / grid).rgb;
  } else if (uEffect == 3) {     // ripple from the center
    vec2 d = uv - 0.5;
    float r = length(d);
    uv += d / max(r, 1e-4) * sin(r * 40.0 - uTime * 4.0) * 0.01 * uStrength;
    c = texture(uVideo, uv).rgb;
  } else if (uEffect == 4) {     // CRT: scanlines, curvature-free vignette, slight bloom
    c = texture(uVideo, uv).rgb;
    float scan = 0.5 + 0.5 * sin(uv.y * uRes.y * 1.6);
    c *= mix(1.0, 0.6 + 0.4 * scan, uStrength);
    c *= 1.0 - uStrength * 0.6 * pow(length(uv - 0.5) * 1.3, 2.0);
    c += texture(uVideo, uv + vec2(0.002, 0.0)).rgb * 0.15 * uStrength;
  } else {
    c = texture(uVideo, uv).rgb;
  }
  color = vec4(c, 1.0);
}`;

$('#fs-src').textContent = FS.replace(/^#version.*\n/, '').trim();

function start() {
  const canvas = $<HTMLCanvasElement>('#c');
  const video = $<HTMLVideoElement>('#video');
  const stats = $('#stats');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL 2 is unavailable.');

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
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Until the first frame arrives, a 1×1 dark texture.
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 18, 255]));

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uTime = u('uTime'), uStrength = u('uStrength'), uEffect = u('uEffect'), uRes = u('uRes'), uVideoAspect = u('uVideoAspect');
  fitCanvas(canvas, 2, (w, h) => gl.viewport(0, 0, w, h));

  // Upload only when the video presents a new frame.
  let uploads = 0, renders = 0, newFrame = false;
  const hasRVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  if (hasRVFC) {
    const onFrame = () => { newFrame = true; video.requestVideoFrameCallback(onFrame); };
    video.requestVideoFrameCallback(onFrame);
  }

  const toggle = $<HTMLButtonElement>('#toggle');
  toggle.addEventListener('click', () => {
    if (video.paused) video.play(); else video.pause();
    toggle.textContent = video.paused ? 'Play video' : 'Pause video';
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { video.pause(); toggle.textContent = 'Play video'; }

  let acc = 0;
  visibleLoop(canvas, (dt, t) => {
    // Without requestVideoFrameCallback, upload every frame while the video has data.
    if ((newFrame || (!hasRVFC && !video.paused)) && video.readyState >= 2) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      uploads++;
      newFrame = false;
    }
    gl.uniform1f(uTime, t);
    gl.uniform1f(uStrength, Number($<HTMLInputElement>('#strength').value));
    gl.uniform1i(uEffect, Number($<HTMLSelectElement>('#effect').value));
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uVideoAspect, video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    renders++;
    acc += dt;
    if (acc > 1) {
      stats.textContent = `${(renders / acc).toFixed(0)} renders/s · ${(uploads / acc).toFixed(0)} texture uploads/s${hasRVFC ? ' (only on new video frames)' : ''}`;
      renders = uploads = 0;
      acc = 0;
    }
  });
}

try {
  start();
} catch (err) {
  fail('.controls', err);
}
