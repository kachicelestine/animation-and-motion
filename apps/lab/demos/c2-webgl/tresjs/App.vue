<script setup lang="ts">
import { ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import Scene from './Scene.vue';

const count = ref(9);
const speed = ref(1);
const clicks = ref(0);
</script>

<template>
  <div class="row controls">
    <label>cubes <input v-model.number="count" type="range" min="1" max="25" /> <output>{{ count }}</output></label>
    <label>speed <input v-model.number="speed" type="range" min="0" max="3" step="0.05" /></label>
    <span class="readout">{{ clicks }} clicks · click a cube to change its color</span>
  </div>
  <div class="gl-stage">
    <!-- Everything inside TresCanvas is the Three.js scene. Scene.vue needs to be a child: useLoop() reads the canvas context. -->
    <TresCanvas clear-color="#0a0c12" :antialias="true">
      <TresPerspectiveCamera :position="[0, 4, 9]" :look-at="[0, 0, 0]" :fov="45" />
      <TresAmbientLight :intensity="0.4" />
      <TresDirectionalLight :position="[3, 6, 4]" :intensity="2.2" />
      <Scene :count="count" :speed="speed" @picked="clicks++" />
    </TresCanvas>
  </div>
</template>
