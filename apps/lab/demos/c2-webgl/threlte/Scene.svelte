<script lang="ts">
  import { T, useTask } from '@threlte/core';
  import { OrbitControls, interactivity, useCursor } from '@threlte/extras';
  import { Spring, Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { stiffness, damping }: { stiffness: number; damping: number } = $props();

  // Adds onclick / onpointerenter / onpointerleave to every <T.Mesh> in this Canvas.
  interactivity();
  const { onPointerEnter, onPointerLeave } = useCursor();

  const shapes = [
    { kind: 'box', x: -2.4, color: '#8ab4ff' },
    { kind: 'knot', x: 0, color: '#ff7ab6' },
    { kind: 'ico', x: 2.4, color: '#7dffb0' },
  ] as const;

  // One Spring per shape for scale, one Tween for the click spin.
  const scales = shapes.map(() => new Spring(1));
  const spins = shapes.map(() => new Tween(0, { duration: 900, easing: cubicOut }));

  // Keep the springs' settings in sync with the sliders.
  $effect(() => {
    for (const s of scales) { s.stiffness = stiffness; s.damping = damping; }
  });

  let time = $state(0);
  useTask((delta) => { time += delta; });
</script>

<T.PerspectiveCamera makeDefault position={[0, 2, 8]} fov={45}>
  <OrbitControls enableDamping enablePan={false} />
</T.PerspectiveCamera>
<T.AmbientLight intensity={0.35} />
<T.DirectionalLight position={[3, 6, 4]} intensity={2.2} />

{#each shapes as shape, i (shape.kind)}
  <T.Mesh
    position={[shape.x, Math.sin(time * 1.5 + i) * 0.3, 0]}
    rotation={[time * 0.4, time * 0.6 + spins[i].current, 0]}
    scale={scales[i].current}
    onpointerenter={() => { scales[i].target = 1.5; onPointerEnter(); }}
    onpointerleave={() => { scales[i].target = 1; onPointerLeave(); }}
    onclick={() => spins[i].target += Math.PI * 2}
  >
    {#if shape.kind === 'box'}
      <T.BoxGeometry args={[1.2, 1.2, 1.2]} />
    {:else if shape.kind === 'knot'}
      <T.TorusKnotGeometry args={[0.55, 0.2, 160, 24]} />
    {:else}
      <T.IcosahedronGeometry args={[0.85, 0]} />
    {/if}
    <T.MeshStandardMaterial color={shape.color} roughness={0.3} metalness={0.3} flatShading={shape.kind === 'ico'} />
  </T.Mesh>
{/each}

<T.Mesh rotation.x={-Math.PI / 2} position.y={-1.4}>
  <T.CircleGeometry args={[7, 64]} />
  <T.MeshStandardMaterial color="#151922" />
</T.Mesh>
