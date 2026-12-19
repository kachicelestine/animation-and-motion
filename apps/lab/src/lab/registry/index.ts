import type { Branch, Demo } from './types';
import { foundations } from './foundations';
import { a1 } from './a1-css';
import { a2 } from './a2-waapi';
import { a3 } from './a3-libraries';
import { b } from './b-svg';
import { c1 } from './c1-canvas2d';
import { c2 } from './c2-webgl';
import { c3 } from './c3-webgpu';
import { c4 } from './c4-html-in-canvas';
import { d } from './d-video';
import { e } from './e-webxr';
import { side } from './side';
import { cross } from './cross';

/** Every branch of TREE.md, in tree order. The atlas, lab bar and smoke tests all read this. */
export const branches: Branch[] = [foundations, a1, a2, a3, b, c1, c2, c3, c4, d, e, side, cross];

export function allDemos(): Demo[] {
  return branches.flatMap((b) => b.demos);
}

/** Longest-prefix match, so multi-page demos (e.g. /demos/a3-pages/barba/about.html) resolve too. */
export function findDemo(pathname: string): Demo | undefined {
  const p = decodeURIComponent(pathname).replace(/^\//, '').replace(/index\.html$/, '');
  return allDemos()
    .filter((d) => p.startsWith(d.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

export type { Branch, Demo };
