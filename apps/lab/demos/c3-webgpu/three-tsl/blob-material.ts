import * as THREE from 'three/webgpu';
import { color, mix, mx_noise_float, normalLocal, positionLocal, smoothstep, time, uniform } from 'three/tsl';

// Uniforms: values the page changes every frame without rebuilding the shader.
export const blob = {
  amplitude: uniform(0.3),
  frequency: uniform(1.4),
  speed: uniform(0.35),
};

export function makeBlobMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.3, metalness: 0.15 });

  // 3D noise sampled at each vertex position, drifting over time.
  const noise = mx_noise_float(positionLocal.mul(blob.frequency).add(time.mul(blob.speed)));

  // Vertex stage: push every vertex out along its normal by the noise value.
  material.positionNode = positionLocal.add(normalLocal.mul(noise.mul(blob.amplitude)));

  // Fragment stage: blue in the valleys, pink on the peaks; the peaks also glow.
  material.colorNode = mix(color('#2b4dff'), color('#ff5fa8'), smoothstep(-0.5, 0.5, noise));
  material.emissiveNode = color('#ff3d8b').mul(smoothstep(0.25, 0.8, noise));

  return material;
}
