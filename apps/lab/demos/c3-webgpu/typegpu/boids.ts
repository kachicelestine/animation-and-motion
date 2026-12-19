import { d, std, tgpu } from 'typegpu';

// One schema is three things at once: a WGSL struct, a CPU buffer layout, and a TypeScript type.
export const Boid = d.struct({ pos: d.vec2f, vel: d.vec2f });
export const Params = d.struct({
  separation: d.f32,
  alignment: d.f32,
  cohesion: d.f32,
  radius: d.f32,
  maxSpeed: d.f32,
  aspect: d.f32,
  dt: d.f32,
  pointerForce: d.f32,
  pointer: d.vec2f,
});

// The simulation reads this frame's boids and writes next frame's (two buffers, swapped each frame).
export const simLayout = tgpu.bindGroupLayout({
  params: { uniform: Params },
  current: { storage: d.arrayOf(Boid), access: 'readonly' },
  next: { storage: d.arrayOf(Boid), access: 'mutable' },
});
export const drawLayout = tgpu.bindGroupLayout({
  params: { uniform: Params },
  boids: { storage: d.arrayOf(Boid), access: 'readonly' },
});

// One GPU thread per boid. Each looks at every other boid and applies the three flocking rules:
// separation (avoid crowding), alignment (match the neighbors' heading), cohesion (move to their center).
// 'use gpu' marks TypeScript that the build plugin compiles to WGSL. This file uses std.add / std.mul
// for vector math so it type-checks with standard TypeScript (TypeGPU's tsover fork allows a + b).
export const simulate = tgpu.computeFn({
  workgroupSize: [64],
  in: { gid: d.builtin.globalInvocationId },
})(({ gid }) => {
  'use gpu';
  const count = simLayout.$.current.length;
  const i = gid.x;
  if (i >= count) {
    return;
  }
  const params = Params(simLayout.$.params);
  const me = Boid(simLayout.$.current[i]);

  let separation = d.vec2f(0, 0);
  let alignment = d.vec2f(0, 0);
  let center = d.vec2f(0, 0);
  let neighbors = d.f32(0);
  for (let j = d.u32(0); j < count; j++) {
    const other = Boid(simLayout.$.current[j]);
    const offset = std.sub(other.pos, me.pos);
    const dist = std.length(offset);
    if (j !== i && dist < params.radius) {
      separation = std.sub(separation, std.mul(offset, 1 / std.max(dist * dist, 0.0001)));
      alignment = std.add(alignment, other.vel);
      center = std.add(center, other.pos);
      neighbors += 1;
    }
  }

  let acc = d.vec2f(0, 0);
  if (neighbors > 0) {
    const avgVel = std.mul(alignment, 1 / neighbors);
    const avgPos = std.mul(center, 1 / neighbors);
    acc = std.add(acc, std.mul(separation, params.separation * 0.004));
    acc = std.add(acc, std.mul(std.sub(avgVel, me.vel), params.alignment * 2));
    acc = std.add(acc, std.mul(std.sub(avgPos, me.pos), params.cohesion * 6));
  }
  // The pointer attracts (positive force) or scatters (negative force) nearby boids.
  const toPointer = std.sub(params.pointer, me.pos);
  const pointerDist2 = std.dot(toPointer, toPointer) + 0.02;
  acc = std.add(acc, std.mul(std.normalize(toPointer), (params.pointerForce * 0.25) / pointerDist2));

  let vel = std.add(me.vel, std.mul(acc, params.dt));
  const speed = std.length(vel);
  const clamped = std.mul(std.normalize(vel), std.clamp(speed, params.maxSpeed * 0.4, params.maxSpeed));
  vel = std.select(d.vec2f(params.maxSpeed, 0), clamped, speed > 0.00001);

  // Move, and wrap around the edges (x spans -aspect..aspect, y spans -1..1).
  let pos = std.add(me.pos, std.mul(vel, params.dt));
  const bounds = d.vec2f(params.aspect, 1);
  pos = std.select(pos, std.sub(pos, std.mul(std.mul(std.sign(pos), bounds), 2)), std.gt(std.abs(pos), bounds));

  // Vectors are references in TypeGPU shaders: store copies, not the local variables themselves.
  simLayout.$.next[i].pos = d.vec2f(pos);
  simLayout.$.next[i].vel = d.vec2f(vel);
});

// Each boid is one triangle, pointed along its velocity and colored by its heading.
export const boidVertex = tgpu.vertexFn({
  in: { vid: d.builtin.vertexIndex, iid: d.builtin.instanceIndex },
  out: { pos: d.builtin.position, color: d.vec3f },
})(({ vid, iid }) => {
  'use gpu';
  const boid = Boid(drawLayout.$.boids[iid]);
  const dir = std.normalize(boid.vel);
  const side = d.vec2f(-dir.y, dir.x);
  // corners in the boid's own frame: the tip, then the two back corners
  const corner = std.select(std.select(d.vec2f(0.6, -1), d.vec2f(-0.6, -1), vid === 1), d.vec2f(0, 1.6), vid === 0);
  const world = std.add(boid.pos, std.mul(std.add(std.mul(dir, corner.y), std.mul(side, corner.x)), 0.011));
  const heading = std.atan2(dir.y, dir.x) / (Math.PI * 2);
  const phase = std.mul(std.add(d.vec3f(heading, heading, heading), d.vec3f(0, 0.33, 0.67)), Math.PI * 2);
  const color = std.add(d.vec3f(0.55, 0.55, 0.55), std.mul(std.cos(phase), 0.45));
  return { pos: d.vec4f(world.x / drawLayout.$.params.aspect, world.y, 0, 1), color };
});

export const boidFragment = tgpu.fragmentFn({
  in: { color: d.vec3f },
  out: d.vec4f,
})(({ color }) => {
  'use gpu';
  return d.vec4f(color, 1);
});
