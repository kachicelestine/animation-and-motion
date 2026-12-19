/// <reference types="vite/client" />
declare const __LAB_ROOT__: string;
declare const __P5_VERSION__: string;

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}
declare module '*.svelte' {
  import type { Component } from 'svelte';
  const component: Component<Record<string, unknown>>;
  export default component;
}

// Libraries that ship without TypeScript types
declare module 'splitting';
declare module 'scrollmagic';
declare module 'velocity-animate';
declare module 'vivus';
declare module 'snapsvg-cjs';
declare module 'kute.js/dist/kute.min.js';
declare module 'flubber';
declare module 'createjs-module';
declare module 'aos';
declare module 'zdog';
declare module '@mojs/core';
declare module 'stats.js';
declare module 'spectorjs';
declare module 'vanta/dist/*';
declare module 'curtainsjs';
declare module 'aframe';

// GLSL files (and LYGIA modules) import as strings with #include lines inlined; see glslIncludes() in vite.config.ts
declare module '*.glsl' {
  const source: string;
  export default source;
}
