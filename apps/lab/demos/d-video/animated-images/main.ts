import { $, info } from '@lab/util';

const FILES = [
  { file: 'anim.gif', type: 'image/gif', name: 'GIF', note: '256 colors, LZW compression (1987)' },
  { file: 'anim.apng', type: 'image/apng', name: 'APNG', note: 'lossless, full color + alpha; also used by stickers' },
  { file: 'anim.webp', type: 'image/webp', name: 'Animated WebP', note: 'lossy or lossless + alpha' },
  { file: 'anim.avif', type: 'image/avif', name: 'Animated AVIF', note: 'AV1 frames: smallest, newest' },
];

async function sizeOf(url: string) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    const len = Number(res.headers.get('content-length'));
    return len ? `${(len / 1024).toFixed(0)} KB` : '?';
  } catch {
    return '?';
  }
}

for (const f of FILES) {
  const fig = document.createElement('figure');
  const img = document.createElement('img');
  img.src = `/media/${f.file}`;
  img.alt = `${f.name}: drifting color gradients`;
  const cap = document.createElement('figcaption');
  cap.innerHTML = `<b>${f.name}</b> · <span class="size">…</span> · ${f.note}`;
  img.addEventListener('error', () => { cap.append(' · not supported in this browser'); });
  fig.append(img, cap);
  $('#formats').append(fig);
  sizeOf(img.src).then((s) => { cap.querySelector('.size')!.textContent = s; });
}

// ---------- ImageDecoder: decode frames, then play them on a canvas at any speed ----------
const canvas = $<HTMLCanvasElement>('#dec');
const ctx = canvas.getContext('2d')!;
const fileSel = $<HTMLSelectElement>('#file');
const playBtn = $<HTMLButtonElement>('#play');
const frameIn = $<HTMLInputElement>('#frame');
const speedIn = $<HTMLInputElement>('#speed');
const decStats = $('#dec-stats');

async function startDecoder() {
  if (!('ImageDecoder' in window)) {
    info($('#dec-stats').closest('section')!, 'ImageDecoder (WebCodecs) is not available in this browser (Chromium has it; Firefox and Safari ship parts of WebCodecs but not ImageDecoder yet).');
    for (const el of [fileSel, playBtn, frameIn, speedIn, $<HTMLButtonElement>('#step')]) el.disabled = true;
    return;
  }
  for (const f of FILES) {
    if (await ImageDecoder.isTypeSupported(f.type)) fileSel.add(new Option(`${f.name} (${f.file})`, f.file));
  }

  let decoder: ImageDecoder | null = null;
  let frameCount = 1;
  let index = 0;
  let playing = true;
  let nextAt = 0;
  let busy = false;

  const show = async (i: number) => {
    if (!decoder || busy) return 0;
    busy = true;
    try {
      const { image } = await decoder.decode({ frameIndex: i });
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const duration = (image.duration ?? 100_000) / 1000; // microseconds → ms
      image.close(); // VideoFrames hold decoder memory: close them promptly
      frameIn.value = String(i);
      decStats.textContent = `frame ${i + 1} / ${frameCount} · ${duration.toFixed(0)} ms per frame in the file`;
      return duration;
    } finally {
      busy = false;
    }
  };

  const open = async () => {
    decoder?.close();
    const f = FILES.find((x) => x.file === fileSel.value)!;
    const res = await fetch(`/media/${f.file}`);
    decoder = new ImageDecoder({ data: res.body!, type: f.type });
    await decoder.tracks.ready;
    await decoder.completed; // the whole file is in, so frameCount is final
    frameCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
    frameIn.max = String(frameCount - 1);
    index = 0;
    await show(0);
  };

  fileSel.addEventListener('change', open);
  playBtn.addEventListener('click', () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; });
  $('#step').addEventListener('click', () => { playing = false; playBtn.textContent = 'Play'; index = (index + 1) % frameCount; show(index); });
  frameIn.addEventListener('input', () => { playing = false; playBtn.textContent = 'Play'; index = Number(frameIn.value); show(index); });

  const tick = async (now: number) => {
    if (playing && decoder && now >= nextAt && !busy) {
      index = (index + 1) % frameCount;
      const ms = await show(index);
      nextAt = now + ms / Number(speedIn.value);
    }
    requestAnimationFrame(tick);
  };
  await open();
  requestAnimationFrame(tick);
}

startDecoder().catch((err) => { decStats.textContent = `ImageDecoder failed: ${err instanceof Error ? err.message : String(err)}`; });
