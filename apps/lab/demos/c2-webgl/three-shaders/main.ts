import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
// GLSL source from LYGIA; #include lines are inlined by glslIncludes() in vite.config.ts.
import snoise from 'lygia/generative/snoise.glsl';
import palette from 'lygia/color/palette.glsl';
import { $, damp, visibleLoop } from '@lab/util';

const stage = $('#stage');
const ampIn = $<HTMLInputElement>('#amp');
const freqIn = $<HTMLInputElement>('#freq');
const speedIn = $<HTMLInputElement>('#speed');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080c);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
camera.position.set(0, 0, 5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableZoom = false;

const vertexShader = /* glsl */ `
${snoise}
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform vec3 uMouse;     // hit point in object space
uniform float uHover;    // 0..1, eased in JS
varying vec3 vPos;
varying float vNoise;

void main() {
  float n = snoise(position * uFreq + vec3(0.0, 0.0, uTime));
  // a soft bump around the mouse hit point
  float bump = uHover * smoothstep(0.9, 0.0, distance(position, uMouse)) * 0.45;
  vec3 displaced = position + normal * (n * uAmp + bump);
  vNoise = n;
  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const fragmentShader = /* glsl */ `
${palette}
varying vec3 vPos;
varying float vNoise;
uniform float uTime;

void main() {
  // Flat normal from screen-space derivatives: no need to recompute normals after displacement.
  vec3 nrm = normalize(cross(dFdx(vPos), dFdy(vPos)));
  float light = 0.35 + 0.65 * max(dot(nrm, normalize(vec3(0.5, 0.8, 0.6))), 0.0);
  float rim = pow(1.0 - abs(dot(nrm, normalize(-vPos))), 3.0);
  // Inigo Quilez cosine palette, via LYGIA
  vec3 col = palette(vNoise * 0.5 + 0.5 + uTime * 0.05,
                     vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67));
  gl_FragColor = vec4(col * light + rim * 0.6, 1.0);
}`;

$('#vs-src').textContent = vertexShader.replace(snoise, '#include "lygia/generative/snoise.glsl"\n');

const uniforms = {
  uTime: { value: 0 },
  uAmp: { value: 0.3 },
  uFreq: { value: 1.4 },
  uMouse: { value: new THREE.Vector3(10, 10, 10) },
  uHover: { value: 0 },
};
const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms });
const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 64), material);
scene.add(blob);

$<HTMLInputElement>('#wire').addEventListener('change', (e) => { material.wireframe = (e.target as HTMLInputElement).checked; });

new ResizeObserver(() => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
}).observe(stage);

// Raycast against the undisplaced sphere: cheap, and close enough to place the bump.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hitSphere = new THREE.Sphere(new THREE.Vector3(), 1.3);
let hovering = false;
renderer.domElement.addEventListener('pointermove', (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.ray.intersectSphere(hitSphere, new THREE.Vector3());
  hovering = !!hit;
  if (hit) uniforms.uMouse.value.copy(blob.worldToLocal(hit));
});
renderer.domElement.addEventListener('pointerleave', () => { hovering = false; });

let frames = 0, acc = 0;
visibleLoop(stage, (dt) => {
  uniforms.uTime.value += dt * Number(speedIn.value);
  uniforms.uAmp.value = Number(ampIn.value);
  uniforms.uFreq.value = Number(freqIn.value);
  uniforms.uHover.value = damp(uniforms.uHover.value, hovering ? 1 : 0, 6, dt);
  blob.rotation.y += dt * 0.15;
  controls.update();
  renderer.render(scene, camera);
  frames++; acc += dt;
  if (acc > 0.5) {
    $('#stats').textContent = `${Math.round(frames / acc)} fps · ${blob.geometry.attributes.position.count.toLocaleString()} vertices displaced on the GPU`;
    frames = 0; acc = 0;
  }
});
