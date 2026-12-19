/** Status tags shown on the atlas and in the lab bar. */
export type Tag =
  | 'chromium' //    only Chrome / Edge today
  | 'experimental' // origin trial or flag
  | 'legacy' //      shown for completeness; avoid in new work
  | 'at-risk' //     project activity has stalled
  | 'network' //     loads assets from the internet
  | 'permission' //  asks for camera / mic / motion sensors
  | 'gpu' //         heavy GPU work; a discrete GPU helps
  | 'webgpu' //      needs WebGPU (falls back or explains when missing)
  | 'xr' //          needs a headset or the Immersive Web Emulator extension
  | 'external' //    needs a tool outside this repo (info page or separate app)
  | 'multi-page'; // navigates between several HTML pages

export interface Demo {
  /** Tree id, e.g. "A1.6". */
  id: string;
  /** Folder under apps/lab, with trailing slash. The page is `${path}index.html`. */
  path: string;
  title: string;
  /** Tree leaves this page covers. */
  covers: string[];
  tags?: Tag[];
  /** Main source file inside the folder (for the "Open source" link). Default: main.ts */
  src?: string;
  /** Step-by-step: what to do on the page. */
  try: string[];
  /** What you should see or learn. */
  notice: string[];
  /** Console errors matching these patterns don't fail the smoke test (expected, e.g. missing GPU). */
  allowErrors?: string[];
  /** Skip in automated tests (e.g. needs a camera). The page still gets a load check. */
  smoke?: 'full' | 'load-only';
}

export interface Branch {
  key: string;
  title: string;
  blurb: string;
  demos: Demo[];
}
