import { $, $$ } from '@lab/util';

const CODECS: [string, string][] = [
  ['H.264 (AVC)', 'video/mp4; codecs="avc1.640028"'],
  ['HEVC (H.265)', 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
  ['AV1 in MP4', 'video/mp4; codecs="av01.0.05M.08"'],
  ['VP9 in WebM', 'video/webm; codecs="vp9"'],
  ['AV1 in WebM', 'video/webm; codecs="av01.0.05M.08"'],
  ['VP8 in WebM', 'video/webm; codecs="vp8"'],
];

async function fillCaps() {
  const probe = document.createElement('video');
  const rows = $('#caps');
  for (const [name, type] of CODECS) {
    const can = probe.canPlayType(type);
    const tr = document.createElement('tr');
    const cell = (text: string, cls = '') => { const td = document.createElement('td'); td.textContent = text; if (cls) td.className = cls; tr.append(td); return td; };
    cell(name);
    cell(type, 'mono');
    cell(can || '""', can === 'probably' ? 'yes' : can === 'maybe' ? 'maybe' : 'no');
    const [sup, smooth, eff] = [cell('…'), cell('…'), cell('…')];
    rows.append(tr);
    if (!('mediaCapabilities' in navigator)) { sup.textContent = smooth.textContent = eff.textContent = 'n/a'; continue; }
    try {
      const info = await navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: { contentType: type, width: 1280, height: 720, bitrate: 2_000_000, framerate: 30 },
      });
      for (const [td, ok] of [[sup, info.supported], [smooth, info.smooth], [eff, info.powerEfficient]] as const) {
        td.textContent = ok ? 'yes' : 'no';
        td.className = ok ? 'yes' : 'no';
      }
    } catch {
      sup.textContent = smooth.textContent = eff.textContent = 'error';
    }
  }
}

const multi = $<HTMLVideoElement>('#multi');
const showChosen = () => { $('#chosen').textContent = multi.currentSrc ? multi.currentSrc.split('/').pop()! : 'none of them'; };
multi.addEventListener('loadedmetadata', showChosen);
if (multi.readyState >= 1) showChosen();

$<HTMLInputElement>('#checker').addEventListener('change', (e) => {
  $('#alpha-stage').classList.toggle('colorful', !(e.target as HTMLInputElement).checked);
});

async function fillSizes() {
  const files: [string, string][] = [['clip-av1.mp4', 'AV1'], ['clip.webm', 'VP9'], ['clip.mp4', 'H.264'], ['alpha.webm', 'VP9 + alpha']];
  for (const [file, codec] of files) {
    const tr = document.createElement('tr');
    let size = '?';
    try {
      const res = await fetch(`/media/${file}`, { method: 'HEAD' });
      const len = Number(res.headers.get('content-length'));
      if (len) size = `${(len / 1024).toFixed(0)} KB`;
    } catch { /* size stays unknown */ }
    for (const text of [file, codec, size]) { const td = document.createElement('td'); td.textContent = text; tr.append(td); }
    $('#sizes').append(tr);
  }
}

// Respect reduced motion: no autoplay, show controls so the user can start the video.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const applyMotionPref = () => {
  for (const v of $$<HTMLVideoElement>('video')) {
    v.controls = reduce.matches;
    if (reduce.matches) v.pause();
    else v.play().catch(() => { v.controls = true; });
  }
};
reduce.addEventListener('change', applyMotionPref);
applyMotionPref();

fillCaps();
fillSizes();
