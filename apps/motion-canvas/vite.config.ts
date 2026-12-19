import { defineConfig } from 'vite';
import motionCanvas from '@motion-canvas/vite-plugin';
import ffmpeg from '@motion-canvas/ffmpeg';

// motionCanvas() serves the editor (timeline, scrubbing, render panel) for src/project.ts.
// ffmpeg() adds a "Video (FFmpeg)" exporter to the render panel; without it, Motion Canvas
// exports a PNG image sequence.
export default defineConfig({
  plugins: [motionCanvas(), ffmpeg()],
  server: { port: 9000, strictPort: true },
});
