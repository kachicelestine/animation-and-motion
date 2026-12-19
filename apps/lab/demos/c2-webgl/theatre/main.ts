import * as THREE from 'three';
import { getProject, types, val, type __UNSTABLE_Project_OnDiskState } from '@theatre/core';
import * as studioModule from '@theatre/studio';
import type { IStudio } from '@theatre/studio';
import { $, visibleLoop } from '@lab/util';

// @theatre/studio is CommonJS with `exports.default = studio`. Depending on the bundler's interop,
// the default import is either the studio or the whole exports object, so unwrap until we find it.
const unwrap = (m: unknown): IStudio => {
  let cur = m as { default?: unknown; initialize?: unknown };
  for (let i = 0; i < 3 && typeof cur.initialize !== 'function'; i++) cur = cur.default as typeof cur;
  return cur as unknown as IStudio;
};
const studio = unwrap(studioModule);

/* ---------------- Studio (the editor UI) ---------------- */
// Initialize hidden: the studio only appears (and only checks for updates) when you ask for it.
studio.initialize();
studio.ui.hide();
const toggle = $('#studio-toggle');
const syncToggle = () => {
  toggle.setAttribute('aria-pressed', String(!studio.ui.isHidden));
  toggle.textContent = studio.ui.isHidden ? 'Show studio' : 'Hide studio';
};
toggle.addEventListener('click', () => { if (studio.ui.isHidden) studio.ui.restore(); else studio.ui.hide(); syncToggle(); });
addEventListener('keyup', () => setTimeout(syncToggle)); // the studio's own Alt+\ shortcut

/* ---------------- Keyframes, generated as Theatre's save-file format ---------------- */
const PROJECT = 'Lab C2.7';
type Value = number | { r: number; g: number; b: number; a: number };
const tracks: Record<string, Record<string, [number, Value][]>> = {
  Cube: {
    '["position","x"]': [[0, -2.5], [2, 2.5], [4, 2.5], [6, -2.5]],
    '["position","y"]': [[0, 0], [1, 1.6], [2, 0], [3, 1.2], [4, 0], [5, 0.8], [6, 0]],
    '["rotation","y"]': [[0, 0], [6, Math.PI * 4]],
    '["scale"]': [[0, 1], [2, 1], [2.4, 1.5], [3, 1], [6, 1]],
  },
  Light: {
    '["color"]': [[0, { r: 0.55, g: 0.7, b: 1, a: 1 }], [3, { r: 1, g: 0.45, b: 0.7, a: 1 }], [6, { r: 0.55, g: 0.7, b: 1, a: 1 }]],
    '["intensity"]': [[0, 2], [3, 6], [6, 2]],
  },
};
let nextId = 0;
const id = () => `lab${nextId++}`;
const state = {
  definitionVersion: '0.4.0', // the format @theatre/core 0.7 reads
  revisionHistory: ['lab-initial'],
  sheetsById: {
    Scene: {
      staticOverrides: { byObject: {} },
      sequence: {
        type: 'PositionalSequence',
        length: 6,
        subUnitsPerUnit: 30,
        tracksByObject: Object.fromEntries(Object.entries(tracks).map(([obj, props]) => {
          const trackIdByPropPath: Record<string, string> = {};
          const trackData: Record<string, unknown> = {};
          for (const [path, keys] of Object.entries(props)) {
            const trackId = id();
            trackIdByPropPath[path] = trackId;
            trackData[trackId] = {
              type: 'BasicKeyframedTrack',
              __debugName: `${obj}:${path}`,
              // handles = bezier curve [leftX, leftY, rightX, rightY]; this is an ease-in-out.
              keyframes: keys.map(([position, value]) => ({ id: id(), position, value, handles: [0.5, 1, 0.5, 0], connectedRight: true, type: 'bezier' })),
            };
          }
          return [obj, { trackIdByPropPath, trackData }];
        })),
      },
    },
  },
} as unknown as __UNSTABLE_Project_OnDiskState;

const project = getProject(PROJECT, { state });
const sheet = project.sheet('Scene');

const cubeObj = sheet.object('Cube', {
  position: { x: types.number(0, { range: [-4, 4] }), y: types.number(0, { range: [-1, 3] }), z: 0 },
  rotation: { x: 0, y: types.number(0, { range: [-Math.PI * 4, Math.PI * 4] }), z: 0 },
  scale: types.number(1, { range: [0.2, 3] }),
});
const lightObj = sheet.object('Light', {
  color: types.rgba({ r: 0.55, g: 0.7, b: 1, a: 1 }),
  intensity: types.number(2, { range: [0, 10] }),
});

/* ---------------- Three.js scene driven by Theatre values ---------------- */
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0c12);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
camera.position.set(0, 2.5, 9);
camera.lookAt(0, 0.6, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const light = new THREE.PointLight(0xffffff, 2, 0, 0.5);
light.position.set(0, 4, 3);
scene.add(light);
const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
cube.position.y = 0.5;
scene.add(cube);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x151922 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

cubeObj.onValuesChange((v) => {
  cube.position.set(v.position.x, v.position.y + 0.5 * v.scale, v.position.z);
  cube.rotation.set(v.rotation.x, v.rotation.y, v.rotation.z);
  cube.scale.setScalar(v.scale);
});
lightObj.onValuesChange((v) => {
  light.color.setRGB(v.color.r, v.color.g, v.color.b);
  cube.material.emissive.setRGB(v.color.r * 0.15, v.color.g * 0.15, v.color.b * 0.15);
  light.intensity = v.intensity;
});

new ResizeObserver(() => {
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
}).observe(stage);

const play = () => sheet.sequence.play({ iterationCount: Infinity });
project.ready.then(play);
$('#play').addEventListener('click', play);
$('#pause').addEventListener('click', () => sheet.sequence.pause());
$('#reset').addEventListener('click', () => {
  studio.__experimental.__experimental_clearPersistentStorage();
  location.reload();
});

visibleLoop(stage, () => {
  $('#pos').textContent = `sequence.position ${val(sheet.sequence.pointer.position).toFixed(2)} / ${val(sheet.sequence.pointer.length)} s`;
  renderer.render(scene, camera);
});
