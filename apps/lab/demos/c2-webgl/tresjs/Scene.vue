<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue';
import { useLoop } from '@tresjs/core';
import type { Group } from 'three';

const props = defineProps<{ count: number; speed: number }>();
const emit = defineEmits<{ picked: [] }>();

const palette = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd27a', '#b07bff'];
const colors = reactive<Record<number, number>>({});
const hovered = reactive<Record<number, boolean>>({});

// Lay the cubes out in a ring; the layout is reactive to `count`.
const cubes = computed(() => Array.from({ length: props.count }, (_, i) => {
  const a = (i / props.count) * Math.PI * 2;
  return { i, position: [Math.cos(a) * 3, 0, Math.sin(a) * 3] as [number, number, number] };
}));

const ring = shallowRef<Group>();
const { onBeforeRender } = useLoop();
// Per-frame work writes straight to Three.js objects: no Vue reactivity involved, so no re-render.
onBeforeRender(({ delta, elapsed }) => {
  if (!ring.value) return;
  ring.value.rotation.y += delta * 0.4 * props.speed;
  ring.value.children.forEach((cube, i) => {
    cube.position.y = Math.sin(elapsed * 2 * props.speed + i * 0.7) * 0.5;
    cube.rotation.x += delta * props.speed;
    const target = hovered[i] ? 1.4 : 1;
    cube.scale.setScalar(cube.scale.x + (target - cube.scale.x) * (1 - Math.exp(-10 * delta)));
  });
});

function pick(i: number) {
  colors[i] = ((colors[i] ?? i) + 1) % palette.length;
  emit('picked');
}
</script>

<template>
  <TresGroup ref="ring">
    <TresMesh
      v-for="cube in cubes"
      :key="cube.i"
      :position="cube.position"
      @click="pick(cube.i)"
      @pointerenter="hovered[cube.i] = true"
      @pointerleave="hovered[cube.i] = false"
    >
      <TresBoxGeometry :args="[0.8, 0.8, 0.8]" />
      <TresMeshStandardMaterial :color="palette[(colors[cube.i] ?? cube.i) % palette.length]" :roughness="0.35" :metalness="0.2" />
    </TresMesh>
  </TresGroup>
  <TresMesh :rotation-x="-Math.PI / 2" :position-y="-1.2">
    <TresCircleGeometry :args="[6, 64]" />
    <TresMeshStandardMaterial color="#151922" />
  </TresMesh>
</template>
