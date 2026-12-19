#!/usr/bin/env node
/**
 * Generates every video / image asset the lab needs, locally, with the ffmpeg binary from
 * `ffmpeg-static`. Nothing is copied from the internet except one glTF model (CC0 / CC-BY 4.0).
 *
 *   pnpm media            # generate what's missing
 *   pnpm media --force    # regenerate everything
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const media = join(root, 'media');
const frames = join(media, 'frames');
const models = join(root, 'models');
const force = process.argv.includes('--force');
for (const d of [media, frames, models]) mkdirSync(d, { recursive: true });

function run(label, out, args) {
  if (!force && existsSync(out)) return console.log(`  skip  ${label}`);
  process.stdout.write(`  make  ${label} … `);
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...args, out], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) {
    console.log('FAILED');
    process.exitCode = 1;
  } else console.log('ok');
}

// A test pattern with a running timestamp: handy for checking frame-accurate seeking.
const testsrc = ['-f', 'lavfi', '-i', 'testsrc2=size=960x540:rate=30:duration=6'];
// A smooth Mandelbrot zoom: continuous motion, so scrubbing looks like film.
// end_pts counts frames, not seconds: the zoom must last d * r frames to span the whole clip.
// Rendered at twice the size and scaled down: the anti-aliasing removes pixel noise, which looks
// better and compresses far better (noise is what costs the most bits).
const zoom = (s, d, r = 30) => {
  const [w, h] = s.split('x').map(Number);
  return ['-f', 'lavfi', '-i', `mandelbrot=size=${w * 2}x${h * 2}:rate=${r}:maxiter=300:start_scale=2.5:end_scale=0.01:end_pts=${d * r}:inner=convergence,trim=duration=${d},scale=${w}:${h}:flags=area`];
};
// A soft orange blob on a transparent background, orbiting: used for alpha video.
const blob =
  "color=c=black@0:size=512x512:rate=30:duration=4,format=rgba," +
  "geq=r='255':g='140+80*sin(T*3)':b='60':" +
  "a='255*max(0,1-hypot(X-256-140*cos(2*PI*T/4),Y-256-140*sin(2*PI*T/4))/110)'";
// A rotating ring "spinner": source for the sprite sheet.
const spinner =
  "color=c=black@0:size=128x128:rate=32:duration=1,format=rgba," +
  "geq=r='120+120*mod(atan2(Y-64,X-64)+PI-2*PI*T,2*PI)/(2*PI)':g='160':b='255':" +
  "a='if(between(hypot(X-64,Y-64),34,56),255*mod(atan2(Y-64,X-64)+PI-2*PI*T,2*PI)/(2*PI),0)'";

console.log('Generating media into public/media …');
run('clip.mp4 (H.264)', join(media, 'clip.mp4'), [...testsrc, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart']);
run('clip.webm (VP9)', join(media, 'clip.webm'), [...testsrc, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1']);
run('clip-av1.mp4 (AV1)', join(media, 'clip-av1.mp4'), [...testsrc, '-t', '3', '-c:v', 'libaom-av1', '-crf', '40', '-cpu-used', '8', '-row-mt', '1', '-pix_fmt', 'yuv420p']);
// Scrubbing needs keyframes everywhere (-g 1 = every frame is a keyframe), or seeks stutter.
run('scrub.mp4 (all-intra H.264)', join(media, 'scrub.mp4'), [...zoom('640x360', 5), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '1', '-crf', '26', '-movflags', '+faststart']);
run('scrub-gop.mp4 (normal GOP, for comparison)', join(media, 'scrub-gop.mp4'), [...zoom('640x360', 5), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '150', '-crf', '26', '-movflags', '+faststart']);
// The same pair as WebM: Chromium builds without proprietary codecs (Playwright's, some Linux distros) can't play H.264.
// The all-intra clip is VP8: libvpx-vp9 spends ~1 MB per second on all-keyframe video whatever the rate control
// (measured: CRF 50, capped bitrate, max-intra-rate), while VP8 intra frames cost about a fifth of that.
run('scrub.webm (all-intra VP8)', join(media, 'scrub.webm'), [...zoom('640x360', 5), '-c:v', 'libvpx', '-g', '1', '-b:v', '0', '-crf', '30', '-qmax', '50']);
run('scrub-gop.webm (normal GOP VP9)', join(media, 'scrub-gop.webm'), [...zoom('640x360', 5), '-c:v', 'libvpx-vp9', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4', '-b:v', '1000k', '-g', '150']);
run('alpha.webm (VP9 + alpha)', join(media, 'alpha.webm'), ['-f', 'lavfi', '-i', blob, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '30', '-auto-alt-ref', '0']);

const seqDone = readdirSync(frames).filter((f) => f.endsWith('.webp')).length >= 120;
if (force || !seqDone) {
  run('frames/f_###.webp (120-frame image sequence)', join(frames, 'f_%03d.webp'), [...zoom('960x540', 4), '-start_number', '0', '-c:v', 'libwebp', '-quality', '70']);
} else console.log('  skip  frames/f_###.webp');

run('sprite.png (8×4 sprite sheet)', join(media, 'sprite.png'), ['-f', 'lavfi', '-i', spinner, '-vf', 'tile=8x4', '-frames:v', '1', '-update', '1']);

const small = ['-f', 'lavfi', '-i', 'gradients=size=320x180:rate=20:duration=3:speed=0.03:n=4,format=rgb24'];
run('anim.gif', join(media, 'anim.gif'), [...small, '-vf', 'split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer', '-loop', '0']);
run('anim.apng', join(media, 'anim.apng'), [...small, '-f', 'apng', '-plays', '0']);
run('anim.webp', join(media, 'anim.webp'), [...small, '-c:v', 'libwebp_anim', '-loop', '0', '-quality', '70']);
run('anim.avif', join(media, 'anim.avif'), [...small, '-c:v', 'libaom-av1', '-crf', '35', '-cpu-used', '8', '-pix_fmt', 'yuv420p', '-f', 'avif']);

// glTF model: Fox from the Khronos glTF sample assets (model CC0, rigging/animation CC-BY 4.0 by tomkranis).
const fox = join(models, 'Fox.glb');
if (force || !existsSync(fox)) {
  process.stdout.write('  get   models/Fox.glb … ');
  try {
    const res = await fetch('https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Fox/glTF-Binary/Fox.glb');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(fox, Buffer.from(await res.arrayBuffer()));
    writeFileSync(join(models, 'CREDITS.txt'),
      'Fox.glb: Khronos glTF Sample Assets. Model by PixelMannen (CC0). Rigging and animation by tomkranis (CC-BY 4.0).\n' +
      'Conversion by @AsoboStudio and @scurest (CC-BY 4.0). https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox\n');
    console.log('ok');
  } catch (e) {
    console.log(`FAILED (${e.message}). Three.js demos will fall back to a procedural mesh.`);
  }
} else console.log('  skip  models/Fox.glb');

// MediaPipe hand-tracking model (Apache-2.0), for X.3. Kept locally so the demo works offline;
// without it the page loads the same file from Google's model storage.
const hand = join(models, 'hand_landmarker.task');
if (force || !existsSync(hand)) {
  process.stdout.write('  get   models/hand_landmarker.task … ');
  try {
    const res = await fetch('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(hand, Buffer.from(await res.arrayBuffer()));
    console.log('ok');
  } catch (e) {
    console.log(`FAILED (${e.message}). X.3 will load the model from the internet instead.`);
  }
} else console.log('  skip  models/hand_landmarker.task');

console.log(process.exitCode ? 'Done, with errors.' : 'Done.');
