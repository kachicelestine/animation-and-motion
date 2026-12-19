# Motion Canvas (S.3)

The Motion Canvas editor with two scenes. The lab page `/demos/side/motion-canvas/` explains it and
links here.

```sh
pnpm dev:motion-canvas    # from the repo root → http://localhost:9000
```

- `src/scenes/intro.tsx`:
  - signals: a computed label, and a line whose ends follow two shapes;
  - `all()`, `sequence()`;
  - two time events, `grow` and `swap`, that you can drag on the editor's timeline to retime the scene
    without editing code.
- `src/scenes/code.tsx`: the `Code` node animates edits to a TypeScript snippet (`insert`, `replace`,
  `selection`) with Lezer highlighting.
- `*.meta` files are written by the editor. They store time events and render settings, so keep them.
- To render a video, open the editor's Rendering tab and choose the **Video (FFmpeg)** exporter. It comes
  from `@motion-canvas/ffmpeg`.

This app is separate from the lab because Motion Canvas 3.17.2, the latest release (February 2025),
needs Vite 4 or 5. The lab runs on Vite 8. Revideo is the maintained fork, if you plan to build on this.
