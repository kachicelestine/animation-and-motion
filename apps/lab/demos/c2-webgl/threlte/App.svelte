<script lang="ts">
  import { Canvas } from '@threlte/core';
  import Scene from './Scene.svelte';

  let stiffness = $state(0.15);
  let damping = $state(0.35);
</script>

<div class="row controls">
  <label>spring stiffness <input type="range" min="0.02" max="0.5" step="0.01" bind:value={stiffness} /> <output>{stiffness}</output></label>
  <label>damping <input type="range" min="0.05" max="1" step="0.01" bind:value={damping} /> <output>{damping}</output></label>
  <span class="readout">Hover a shape: its scale springs up. Click: it spins.</span>
</div>
<div class="gl-stage">
  <Canvas>
    <Scene {stiffness} {damping} />
  </Canvas>
</div>
