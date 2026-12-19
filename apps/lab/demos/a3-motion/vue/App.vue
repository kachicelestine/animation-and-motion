<script setup lang="ts">
import { ref } from 'vue';
import { motion, AnimatePresence } from 'motion-v';

const open = ref(true);
const items = ref([1, 2, 3]);
let next = 4;
const add = () => items.value.unshift(next++);
const remove = (id: number) => (items.value = items.value.filter((i) => i !== id));
const wide = ref(false);
</script>

<template>
  <main class="page">
    <header class="demo-header">
      <div class="eyebrow">A3 · Motion</div>
      <h1>Motion for Vue</h1>
      <p>The same engine as Motion for React, as Vue components: <code>&lt;motion.div&gt;</code> with <code>animate</code>, <code>while-hover</code>, <code>layout</code>, and <code>&lt;AnimatePresence&gt;</code> for exits.</p>
    </header>
    <div class="grid two">
      <section class="card">
        <h2>AnimatePresence</h2>
        <button class="btn" @click="open = !open">Toggle panel</button>
        <AnimatePresence>
          <motion.div
            v-if="open"
            key="panel"
            class="panel"
            :initial="{ opacity: 0, y: 30, scale: 0.9 }"
            :animate="{ opacity: 1, y: 0, scale: 1 }"
            :exit="{ opacity: 0, y: -30, scale: 0.9 }"
            :transition="{ type: 'spring', bounce: 0.35 }"
          >I leave with an exit animation.</motion.div>
        </AnimatePresence>
      </section>

      <section class="card">
        <h2>Gestures</h2>
        <div class="stage">
          <motion.button
            class="gbtn"
            :while-hover="{ scale: 1.1, rotate: -2 }"
            :while-press="{ scale: 0.9 }"
            :transition="{ type: 'spring', stiffness: 500, damping: 15 }"
          >Hover &amp; press me</motion.button>
        </div>
      </section>

      <section class="card">
        <h2>List with layout + exit</h2>
        <button class="btn primary" @click="add">Add</button>
        <ul class="vlist">
          <AnimatePresence>
            <motion.li
              v-for="id in items"
              :key="id"
              layout
              :initial="{ opacity: 0, x: -30 }"
              :animate="{ opacity: 1, x: 0 }"
              :exit="{ opacity: 0, x: 40 }"
            >
              Item {{ id }} <button @click="remove(id)" aria-label="Remove">×</button>
            </motion.li>
          </AnimatePresence>
        </ul>
      </section>

      <section class="card">
        <h2>Layout</h2>
        <button class="btn" @click="wide = !wide">Toggle size</button>
        <div class="stage">
          <motion.div layout class="layout-box" :class="{ wide }" :transition="{ type: 'spring', bounce: 0.3 }" />
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.panel { margin-top: 12px; padding: 18px; border-radius: 12px; background: #2b4a86; font-weight: 700; }
.gbtn { padding: 16px 22px; border-radius: 14px; border: 0; background: linear-gradient(135deg, var(--accent), var(--accent-2)); color: #0b0d11; font-weight: 800; cursor: pointer; }
.vlist { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.vlist li { display: flex; justify-content: space-between; padding: 10px 14px; border-radius: 10px; background: var(--panel-2); border: 1px solid #2f3646; }
.vlist button { border: 0; background: none; color: var(--muted); cursor: pointer; font-size: 18px; }
.layout-box { width: 80px; height: 80px; border-radius: 18px; background: var(--accent-3); }
.layout-box.wide { width: 260px; height: 60px; border-radius: 30px; }
</style>
