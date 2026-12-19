import { $, info } from '@lab/util';

// ---------- 1 · requestVideoFrameCallback ----------
const video = $<HTMLVideoElement>('#video');
const mirror = $<HTMLCanvasElement>('#mirror').getContext('2d')!;
const rvfcStats = $('#rvfc-stats');

if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
  let rafCount = 0;
  let frameCount = 0;
  let since = performance.now();
  let fps = '';
  const raf = () => { rafCount++; requestAnimationFrame(raf); };
  requestAnimationFrame(raf);

  const onFrame: VideoFrameRequestCallback = (_now, meta) => {
    frameCount++;
    mirror.drawImage(video, 0, 0, 960, 540);
    mirror.fillStyle = 'rgba(7,8,12,.75)';
    mirror.fillRect(0, 0, 960, 72);
    mirror.fillStyle = '#7dffb0';
    mirror.font = '600 26px ui-monospace, Consolas, monospace';
    mirror.fillText(`mediaTime ${meta.mediaTime.toFixed(3)} s · frame ≈ ${Math.round(meta.mediaTime * 30)} · presented ${meta.presentedFrames}`, 20, 46);
    const elapsed = performance.now() - since;
    if (elapsed > 1000) {
      fps = `${(frameCount / (elapsed / 1000)).toFixed(1)} video-frame callbacks/s vs ${(rafCount / (elapsed / 1000)).toFixed(0)} requestAnimationFrame callbacks/s (your display rate)`;
      frameCount = rafCount = 0;
      since = performance.now();
    }
    rvfcStats.textContent = `${fps} · processing ${meta.processingDuration !== undefined ? `${(meta.processingDuration * 1000).toFixed(1)} ms` : 'n/a'}`;
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback(onFrame);
} else {
  info(rvfcStats.closest('section')!, 'requestVideoFrameCallback is not supported in this browser.');
}

// ---------- 2 · WebCodecs encode → decode ----------
const W = 640, H = 360, FRAMES = 120, FPS = 30;
const source = $<HTMLCanvasElement>('#source');
const sctx = source.getContext('2d')!;
const decodedCtx = $<HTMLCanvasElement>('#decoded').getContext('2d')!;
const wcStats = $('#wc-stats');
const scrub = $<HTMLInputElement>('#scrub');
const encodeBtn = $<HTMLButtonElement>('#encode');

/** Draws frame i of a deterministic animation, so every frame is recognisable. */
function drawSource(i: number) {
  const t = i / FPS;
  sctx.fillStyle = '#0b0d13';
  sctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 6; k++) {
    const a = t * (1 + k * 0.3) + k;
    sctx.fillStyle = `hsl(${(k * 60 + i * 3) % 360} 80% 60%)`;
    sctx.beginPath();
    sctx.arc(W / 2 + Math.cos(a) * (60 + k * 25), H / 2 + Math.sin(a * 1.3) * (40 + k * 15), 18, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.fillStyle = '#fff';
  sctx.font = '700 44px ui-monospace, Consolas, monospace';
  sctx.fillText(`frame ${String(i).padStart(3, '0')}`, 24, 60);
}

/** Picks the first codec this browser can encode and decode. */
async function pickCodec() {
  for (const codec of ['vp8', 'vp09.00.10.08', 'avc1.42001f', 'av01.0.04M.08']) {
    const enc = await VideoEncoder.isConfigSupported({ codec, width: W, height: H, bitrate: 2_000_000, framerate: FPS }).catch(() => null);
    const dec = await VideoDecoder.isConfigSupported({ codec, codedWidth: W, codedHeight: H }).catch(() => null);
    if (enc?.supported && dec?.supported) return codec;
  }
  return null;
}

let chunks: EncodedVideoChunk[] = [];
let codec: string | null = null;

async function encodeAll(gop: number) {
  chunks = [];
  const encoder = new VideoEncoder({ output: (chunk) => chunks.push(chunk), error: (e) => { wcStats.textContent = `encoder error: ${e.message}`; } });
  encoder.configure({ codec: codec!, width: W, height: H, bitrate: 2_000_000, framerate: FPS });
  for (let i = 0; i < FRAMES; i++) {
    drawSource(i);
    const frame = new VideoFrame(source, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: i % gop === 0 });
    frame.close();
    if (i % 10 === 0) await new Promise((r) => setTimeout(r)); // let the page breathe
  }
  await encoder.flush();
  encoder.close();
  const bytes = chunks.reduce((n, c) => n + c.byteLength, 0);
  const keys = chunks.filter((c) => c.type === 'key').length;
  return { bytes, keys };
}

/** Decodes from the keyframe at or before `target` up to `target`, drawing only the last frame. */
async function showFrame(target: number) {
  let key = target;
  while (key > 0 && chunks[key].type !== 'key') key--;
  let decoded = 0;
  const started = performance.now();
  await new Promise<void>((resolve, reject) => {
    const decoder = new VideoDecoder({
      output: (frame) => {
        decoded++;
        if (decoded === target - key + 1) decodedCtx.drawImage(frame, 0, 0, W, H);
        frame.close();
      },
      error: (e) => reject(e),
    });
    decoder.configure({ codec: codec!, codedWidth: W, codedHeight: H });
    for (let i = key; i <= target; i++) decoder.decode(chunks[i]);
    decoder.flush().then(() => { decoder.close(); resolve(); }, reject);
  });
  return { key, decoded, ms: performance.now() - started };
}

async function startWebCodecs() {
  drawSource(0);
  if (!('VideoEncoder' in window) || !('VideoDecoder' in window)) {
    info(wcStats.closest('section')!, 'WebCodecs (VideoEncoder / VideoDecoder) is not available in this browser.');
    encodeBtn.disabled = true;
    return;
  }
  codec = await pickCodec();
  if (!codec) {
    wcStats.textContent = 'No codec here can both encode and decode 640×360.';
    encodeBtn.disabled = true;
    return;
  }
  wcStats.textContent = `codec: ${codec}. Press Encode.`;

  let summary = '';
  let pending: number | null = null;
  let running = false;
  const scrubTo = async (i: number) => {
    pending = i;
    if (running) return; // decode the latest request once the current one finishes
    running = true;
    while (pending !== null) {
      const target: number = pending;
      pending = null;
      drawSource(target);
      const r = await showFrame(target);
      wcStats.textContent = `${summary} · frame ${target}: keyframe ${r.key}, decoded ${r.decoded} frame${r.decoded === 1 ? '' : 's'} in ${r.ms.toFixed(1)} ms`;
    }
    running = false;
  };

  encodeBtn.addEventListener('click', async () => {
    encodeBtn.disabled = true;
    scrub.disabled = true;
    wcStats.textContent = 'encoding…';
    try {
      const { bytes, keys } = await encodeAll(Number($<HTMLSelectElement>('#gop').value));
      summary = `${codec}: ${FRAMES} frames, ${keys} keyframe${keys === 1 ? '' : 's'}, ${(bytes / 1024).toFixed(0)} KB`;
      scrub.disabled = false;
      await scrubTo(Number(scrub.value));
    } catch (err) {
      wcStats.textContent = `failed: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      encodeBtn.disabled = false;
    }
  });
  scrub.addEventListener('input', () => scrubTo(Number(scrub.value)));
}

startWebCodecs();
