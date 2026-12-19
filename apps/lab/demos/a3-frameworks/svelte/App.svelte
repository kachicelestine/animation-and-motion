<script lang="ts">
  import { fade, fly, scale, slide, blur, crossfade } from 'svelte/transition';
  import { flip } from 'svelte/animate';
  import { Spring, Tween } from 'svelte/motion';
  import { cubicOut, elasticOut, quintOut } from 'svelte/easing';

  /* 1. Built-in transitions */
  const kinds = { fade, fly, scale, slide, blur } as const;
  type Kind = keyof typeof kinds;
  let kind = $state<Kind>('fly');
  let visible = $state(true);
  const params = $derived(kind === 'fly' ? { y: 40, duration: 400 } : { duration: 400 });
  // A directive needs a plain function name, so pick the transition inside a wrapper.
  const chosen = (node: Element, p: object) => kinds[kind](node, p);

  /* 2. animate:flip + crossfade between two lists */
  type Todo = { id: number; text: string; done: boolean };
  let todos = $state<Todo[]>([
    { id: 1, text: 'Sketch the motion', done: false },
    { id: 2, text: 'Pick easings', done: false },
    { id: 3, text: 'Test reduced motion', done: true },
    { id: 4, text: 'Profile on a phone', done: false },
  ]);
  let nextId = 5;
  const [send, receive] = crossfade({
    duration: 400,
    fallback: (node) => scale(node, { start: 0.6, duration: 250 }),
  });
  const toggle = (t: Todo) => (t.done = !t.done);
  const addTodo = () => todos.push({ id: nextId, text: `Task ${nextId++}`, done: false });
  const shuffle = () => (todos = [...todos].sort(() => Math.random() - 0.5));

  /* 3. Spring: a reactive value that chases its target with physics */
  const pos = new Spring({ x: 0, y: 0 }, { stiffness: 0.1, damping: 0.25 });
  let stiffness = $state(0.1);
  let damping = $state(0.25);
  $effect(() => { pos.stiffness = stiffness; pos.damping = damping; });
  function move(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    pos.target = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  }

  /* 4. Tween: a reactive value with duration + easing */
  const progress = new Tween(0, { duration: 800, easing: cubicOut });
  const bounce = new Tween(0, { duration: 1200, easing: elasticOut });
</script>

<main class="page">
  <header class="demo-header">
    <div class="eyebrow">A3 · Framework-native</div>
    <h1>Svelte transitions &amp; motion</h1>
    <p>Svelte has animation built in: <code>transition:</code> directives that run when an element enters or leaves, <code>animate:flip</code> for reordering, and <code>Spring</code> / <code>Tween</code> classes for animated values. Where it can, Svelte turns a transition into a CSS animation, so it runs off the main thread.</p>
  </header>

  <div class="grid two">
    <section class="card">
      <h2>Transitions: <code>transition:{kind}</code></h2>
      <div class="row">
        {#each Object.keys(kinds) as k (k)}
          <button class="btn" aria-pressed={kind === k} onclick={() => (kind = k as Kind)}>{k}</button>
        {/each}
        <button class="btn primary" onclick={() => (visible = !visible)}>Toggle</button>
      </div>
      <div class="slot">
        {#if visible}
          {#key kind}
            <div class="panel" transition:chosen={params}>I use <b>{kind}</b>.</div>
          {/key}
        {/if}
      </div>
      <div class="slot">
        {#if visible}
          <div class="panel" in:fly={{ x: -60, duration: 500, easing: quintOut }} out:fade={{ duration: 200 }}>Different <code>in:</code> and <code>out:</code> animations.</div>
        {/if}
      </div>
    </section>

    <section class="card">
      <h2><code>animate:flip</code> + <code>crossfade</code></h2>
      <div class="row">
        <button class="btn primary" onclick={addTodo}>Add</button>
        <button class="btn" onclick={shuffle}>Shuffle</button>
      </div>
      <div class="lists">
        {#each [false, true] as done (done)}
          <div>
            <h3>{done ? 'Done' : 'To do'}</h3>
            <ul class="todo">
              {#each todos.filter((t) => t.done === done) as t (t.id)}
                <li in:receive={{ key: t.id }} out:send={{ key: t.id }} animate:flip={{ duration: 350 }}>
                  <label><input type="checkbox" checked={t.done} onchange={() => toggle(t)} /> {t.text}</label>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
      <p class="readout">Tick a box: the item flies to the other list (crossfade). The rest slide into place (flip).</p>
    </section>

    <section class="card">
      <h2><code>Spring</code></h2>
      <div class="spring-area" role="presentation" onpointermove={move} onpointerleave={() => (pos.target = { x: 0, y: 0 })}>
        <div class="ball" style="transform: translate({pos.current.x}px, {pos.current.y}px)"></div>
      </div>
      <div class="row">
        <label>stiffness <input type="range" min="0.02" max="0.5" step="0.01" bind:value={stiffness} /> {stiffness}</label>
        <label>damping <input type="range" min="0.05" max="1" step="0.01" bind:value={damping} /> {damping}</label>
      </div>
    </section>

    <section class="card">
      <h2><code>Tween</code></h2>
      <div class="row">
        <button class="btn" onclick={() => { progress.target = Math.random(); bounce.target = Math.random(); }}>Random</button>
        <button class="btn" onclick={() => { progress.target = 0; bounce.target = 0; }}>Reset</button>
      </div>
      <div class="bar"><div style="width: {progress.current * 100}%"></div></div>
      <div class="readout">cubicOut: {(progress.current * 100).toFixed(1)}%</div>
      <div class="bar"><div style="width: {bounce.current * 100}%"></div></div>
      <div class="readout">elasticOut: {(bounce.current * 100).toFixed(1)}%</div>
    </section>
  </div>
</main>

<style>
  .slot { position: relative; min-height: 64px; margin-top: 12px; }
  .panel { padding: 16px; border-radius: 12px; background: var(--panel-2); border: 1px solid #2f3646; }
  .lists { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .lists h3 { margin: 12px 0 6px; color: var(--muted); font-size: 13px; text-transform: uppercase; letter-spacing: .08em; }
  .todo { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; min-height: 160px; align-content: start; }
  .todo li { padding: 10px 12px; border-radius: 10px; background: var(--panel-2); border: 1px solid #2f3646; }
  .spring-area { height: 220px; border-radius: 12px; background: #0e1116; display: grid; place-items: center; overflow: hidden; }
  .ball { width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-2)); pointer-events: none; }
  .bar { height: 14px; border-radius: 99px; background: #0e1116; overflow: hidden; margin-top: 12px; }
  .bar div { height: 100%; background: var(--accent-3); }
</style>
