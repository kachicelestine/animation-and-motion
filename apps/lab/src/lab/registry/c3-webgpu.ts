import type { Branch } from './types';

export const c3: Branch = {
  key: 'c3',
  title: 'C3 · WebGPU',
  blurb: 'The successor to WebGL: a modern GPU API (modeled on Vulkan, Metal and Direct3D 12) with compute shaders and WGSL. Raw WebGPU, Three.js’s WebGPURenderer with its node shader language (TSL), TypeGPU, and gpu-curtains.',
  demos: [
    {
      id: 'C3.1', path: 'demos/c3-webgpu/raw-compute/', title: 'Raw WebGPU: compute particles',
      covers: ['navigator.gpu → adapter → device', 'WGSL compute shader', 'storage buffers', 'compute pass + render pass in one command encoder', 'instancing without vertex buffers'],
      tags: ['gpu', 'webgpu'],
      try: ['Move the pointer over the particles; set "pointer pull" negative to push them away.', 'Raise the count to 2,000,000 and compare the fps with C2.1 (WebGL, no compute).'],
      notice: ['The particles never leave the GPU: the compute pass updates the buffer and the render pass reads the same buffer.', 'Without WebGPU (older browsers, some Linux GPUs) the page says so instead of drawing.'],
    },
    {
      id: 'C3.2', path: 'demos/c3-webgpu/three-tsl/', title: 'Three.js WebGPURenderer + TSL',
      covers: ['WebGPURenderer with automatic WebGL 2 fallback', 'TSL node materials (positionNode, colorNode)', 'TSL compute shaders on instancedArray buffers', 'instanced sprites read from a storage buffer', 'renderer.debug.getShaderAsync: the generated WGSL/GLSL'],
      tags: ['gpu', 'webgpu'],
      try: ['Click the canvas to send a pulse through the particles.', 'Press "Show fragment shader", then switch the backend to WebGL 2 and press it again: the same TSL becomes GLSL instead of WGSL.', 'Raise the particle count to 1,000,000.'],
      notice: ['The material code is plain JavaScript (shown on the page), yet it runs on the GPU.', 'The compute shader also runs on the WebGL 2 backend, which Three.js emulates with transform feedback.'],
    },
    {
      id: 'C3.3', path: 'demos/c3-webgpu/typegpu/', title: 'TypeGPU: flocking in TypeScript shaders',
      covers: ['typed schemas (d.struct) shared by CPU and GPU', "'use gpu' TypeScript compiled to WGSL (unplugin-typegpu)", 'bind group layouts & ping-pong buffers', 'compute + render in one command encoder', 'boids: separation, alignment, cohesion', 'tgpu.resolve: the generated WGSL'],
      tags: ['gpu', 'webgpu'],
      try: ['Move the pointer through the flock (negative pointer force scatters it, positive attracts).', 'Set cohesion to 0, then alignment to 0: watch the flock dissolve into a swarm, then into noise.', 'Compare the TypeScript on the left with the WGSL on the right.'],
      notice: ['No boid follows a path. The flock’s shapes emerge from three local rules applied to every boid every frame.', 'Each frame checks every pair of boids: 4,096 boids is 16.8 million checks, done in parallel on the GPU.'],
    },
    {
      id: 'C3.4', path: 'demos/c3-webgpu/gpu-curtains/', title: 'gpu-curtains: WebGPU shaders on DOM images',
      covers: ['GPUCurtains + Plane synced to DOM elements', 'WGSL vertex & fragment shaders', 'several textures per plane (data-texture-name)', 'getUVCover: object-fit cover in a shader', 'noise dissolve transition', 'scroll-velocity bend & RGB split'],
      tags: ['gpu', 'webgpu'],
      try: ['Hover an image: it dissolves into the next frame along a glowing noise edge.', 'Scroll quickly up and down: the planes bend and split their colors.', 'Open C2.20 (curtains.js) next to it: the same idea in WebGL and GLSL.'],
      notice: ['The <img> elements stay in the page for layout, screen readers and browsers without WebGPU; only their pixels are drawn by the GPU.'],
    },
  ],
};
