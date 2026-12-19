<script setup lang="ts">
import { computed, ref } from 'vue';

/* 1. <Transition> */
const show = ref(true);

/* 2. mode="out-in" */
const views = ['Inbox', 'Drafts', 'Sent'] as const;
const view = ref<(typeof views)[number]>('Inbox');
const mode = ref<'out-in' | 'in-out' | 'default'>('out-in');
const vueMode = computed(() => (mode.value === 'default' ? undefined : mode.value));

/* 3. <TransitionGroup> */
const items = ref([1, 2, 3, 4, 5, 6]);
let next = 7;
const add = () => items.value.splice(Math.floor(Math.random() * (items.value.length + 1)), 0, next++);
const remove = (id: number) => (items.value = items.value.filter((i) => i !== id));
const shuffle = () => (items.value = [...items.value].sort(() => Math.random() - 0.5));

/* 4. JavaScript hooks: Vue calls these, we animate with WAAPI and call done() */
const query = ref('');
const words = ['animation', 'easing', 'spring', 'keyframe', 'timeline', 'stagger', 'tween', 'transform', 'opacity', 'composite'];
const filtered = computed(() => words.filter((w) => w.includes(query.value.toLowerCase())));
function onEnter(el: Element, done: () => void) {
  const i = Number((el as HTMLElement).dataset.index) || 0;
  el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
    duration: 300, delay: i * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards',
  }).finished.then(done);
}
function onLeave(el: Element, done: () => void) {
  el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.8)' }], { duration: 200, easing: 'ease-in' }).finished.then(done);
}
</script>

<template>
  <main class="page">
    <header class="demo-header">
      <div class="eyebrow">A3 · Framework-native</div>
      <h1>Vue <code>&lt;Transition&gt;</code> &amp; <code>&lt;TransitionGroup&gt;</code></h1>
      <p>Vue adds and removes classes at the right moments (<code>v-enter-from</code>, <code>v-enter-active</code>, <code>v-leave-to</code>, <code>v-move</code>…) and waits for your CSS to finish before it removes an element. No library needed.</p>
    </header>

    <div class="grid two">
      <section class="card">
        <h2><code>&lt;Transition&gt;</code> with CSS classes</h2>
        <button class="btn" @click="show = !show">Toggle</button>
        <div class="slot">
          <Transition name="pop" appear>
            <div v-if="show" class="panel">I fade, slide and scale. Inspect me while toggling to see the classes change.</div>
          </Transition>
        </div>
      </section>

      <section class="card">
        <h2>Switching views: <code>mode</code></h2>
        <div class="row">
          <button v-for="v in views" :key="v" class="btn" :aria-pressed="view === v" @click="view = v">{{ v }}</button>
        </div>
        <div class="row">
          <label v-for="m in (['out-in', 'in-out', 'default'] as const)" :key="m"><input v-model="mode" type="radio" :value="m" /> {{ m }}</label>
        </div>
        <div class="slot">
          <Transition name="slide" :mode="vueMode">
            <div :key="view" class="panel view">{{ view }}: {{ view === 'Inbox' ? 12 : view === 'Drafts' ? 3 : 48 }} messages</div>
          </Transition>
        </div>
        <p class="readout">out-in: old leaves, then new enters. default: both at once (they overlap).</p>
      </section>

      <section class="card">
        <h2><code>&lt;TransitionGroup&gt;</code> + move</h2>
        <div class="row">
          <button class="btn primary" @click="add">Add</button>
          <button class="btn" @click="shuffle">Shuffle</button>
        </div>
        <TransitionGroup name="list" tag="ul" class="list">
          <li v-for="id in items" :key="id" class="chip" @click="remove(id)">{{ id }}</li>
        </TransitionGroup>
        <p class="readout">Click a chip to remove it. The others glide into place thanks to <code>.list-move</code> (FLIP under the hood).</p>
      </section>

      <section class="card">
        <h2>JavaScript hooks (<code>@enter</code> / <code>@leave</code>)</h2>
        <input v-model="query" class="search" placeholder="Filter words…" />
        <TransitionGroup tag="ul" class="words" :css="false" @enter="onEnter" @leave="onLeave">
          <li v-for="(w, i) in filtered" :key="w" :data-index="i">{{ w }}</li>
        </TransitionGroup>
      </section>
    </div>
  </main>
</template>

<style>
.slot { position: relative; min-height: 90px; margin-top: 12px; }
.panel { padding: 16px; border-radius: 12px; background: var(--panel-2); border: 1px solid #2f3646; }
.view { font-size: 20px; font-weight: 700; }

.pop-enter-active { transition: all .45s cubic-bezier(.2, 1.3, .4, 1); }
.pop-leave-active { transition: all .25s ease-in; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(20px) scale(.9); }

.slide-enter-active, .slide-leave-active { transition: all .3s ease; }
.slide-enter-from { opacity: 0; transform: translateX(40px); }
.slide-leave-to { opacity: 0; transform: translateX(-40px); }

.list { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-wrap: wrap; gap: 8px; position: relative; min-height: 120px; }
.chip { width: 56px; height: 56px; border-radius: 14px; display: grid; place-items: center; font-weight: 800; background: linear-gradient(135deg, var(--accent), var(--accent-2)); color: #0b0d12; cursor: pointer; }
.list-move, .list-enter-active, .list-leave-active { transition: all .5s cubic-bezier(.2, .8, .2, 1); }
.list-enter-from, .list-leave-to { opacity: 0; transform: scale(.3); }
/* Take leaving items out of the flow so the others can move into the gap */
.list-leave-active { position: absolute; }

.search { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid #2f3646; background: #0e1116; color: var(--text); font: inherit; }
.words { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
.words li { padding: 6px 10px; border-radius: 999px; background: var(--panel-2); border: 1px solid #2f3646; }
</style>
