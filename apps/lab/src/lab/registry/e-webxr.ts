import type { Branch } from './types';

export const e: Branch = {
  key: 'e',
  title: 'E · Immersive (WebXR)',
  blurb: 'The WebXR Device API gives a page the headset pose, controllers, hands and (in AR) real-world surfaces; the page renders each eye through WebGL or WebGPU. E.1 is plain Three.js. Other engines with WebXR in this lab: React Three Fiber + @react-three/xr (C2.11), A-Frame (C2.14), Needle Engine (C2.17).',
  demos: [
    {
      id: 'E.1', path: 'demos/e-webxr/three-xr/', title: 'WebXR with Three.js: VR & AR',
      covers: ['navigator.xr.isSessionSupported', 'VRButton / ARButton', 'renderer.setAnimationLoop (headset frame rate)', 'controllers: select (pop) & squeeze (grab)', 'hand tracking with primitive hand models', 'AR hit-test reticle: tap to place', 'IWER emulator (Meta) for testing without a headset'],
      tags: ['xr', 'gpu'],
      try: ['Without a headset: press "Use the built-in headset emulator", then "Enter VR", and move the emulated controllers in the emulator panel.', 'In VR: point at a shape and pull the trigger (pop), or hold the grip to carry it.', 'On an AR-capable phone: "Start AR", then tap a surface to place shapes.', 'On the desktop: click shapes to pop them.'],
      notice: ['The same scene and animation code serve desktop, VR and AR; only the input and the background change.', 'Springs and short pops read well in XR; large motion the user did not cause can make people sick.'],
    },
  ],
};
