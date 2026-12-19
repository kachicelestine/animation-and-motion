import { $, clamp, damp, loop } from '@lab/util';

const track = $('#track');

/** Scrubs one video toward a target time and measures how long each seek takes. */
function scrubber(video: HTMLVideoElement, meter: HTMLElement) {
  let shown = 0; // the time we eased toward
  let seekStart = 0;
  const seeks: number[] = [];
  video.addEventListener('seeked', () => {
    seeks.push(performance.now() - seekStart);
    if (seeks.length > 30) seeks.shift();
    const avg = seeks.reduce((a, b) => a + b, 0) / seeks.length;
    meter.textContent = `seek avg ${avg.toFixed(0)} ms · max ${Math.max(...seeks).toFixed(0)} ms (last ${seeks.length})`;
  });
  video.addEventListener('error', () => { meter.textContent = 'this browser cannot decode the file'; });
  return (target: number, dt: number) => {
    if (!video.duration) return;
    shown = damp(shown, target * video.duration, 10, dt);
    // Only start a new seek when the previous one is done, and only for a visible change (~1 frame).
    if (!video.seeking && Math.abs(video.currentTime - shown) > 1 / 30) {
      seekStart = performance.now();
      video.currentTime = shown;
    }
  };
}

const scrubIntra = scrubber($<HTMLVideoElement>('#intra'), $('#m-intra'));
const scrubGop = scrubber($<HTMLVideoElement>('#gop'), $('#m-gop'));

loop((dt) => {
  const r = track.getBoundingClientRect();
  const progress = clamp(-r.top / (r.height - innerHeight), 0, 1);
  $('#progress').style.width = `${progress * 100}%`;
  scrubIntra(progress, dt);
  scrubGop(progress, dt);
});
