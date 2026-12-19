import lottie, { type AnimationItem } from 'lottie-web';
import { DotLottie as DotLottieSoftware } from '@lottiefiles/dotlottie-web';
import { DotLottie as DotLottieWebGL } from '@lottiefiles/dotlottie-web/webgl';
import { DotLottie as DotLottieWebGPU } from '@lottiefiles/dotlottie-web/webgpu';
// Serve the WebAssembly files from this app instead of a CDN, so the demo works offline.
import softwareWasm from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';
import webglWasm from '@lottiefiles/dotlottie-web/webgl/dotlottie-player.wasm?url';
import webgpuWasm from '@lottiefiles/dotlottie-web/webgpu/dotlottie-player.wasm?url';
import animationData from './anim.json';
import { $, $$, reducedMotion } from '@lab/util';

DotLottieSoftware.setWasmUrl(softwareWasm);
DotLottieWebGL.setWasmUrl(webglWasm);
DotLottieWebGPU.setWasmUrl(webgpuWasm);

const TOTAL = animationData.op - animationData.ip;
const state = { playing: !reducedMotion(), speed: 1, reverse: false, segment: null as [number, number] | null };

/* ---------------- lottie-web ---------------- */
let lw: AnimationItem | null = null;
const lwHost = $('#lw-host');

function createLottieWeb(renderer: 'svg' | 'canvas' | 'html') {
  lw?.destroy();
  lwHost.replaceChildren();
  lw = lottie.loadAnimation({
    container: lwHost,
    renderer,
    loop: true,
    autoplay: state.playing,
    // lottie-web mutates the data it is given, so pass a copy
    animationData: structuredClone(animationData),
  });
  lw.addEventListener('DOMLoaded', () => {
    applyLottieWeb();
    const nodes = lwHost.querySelectorAll('*').length;
    $('#lw-info').textContent = `renderer: ${renderer} · ${nodes} DOM nodes · ${lw!.totalFrames} frames @ ${animationData.fr} fps`;
  });
  lw.addEventListener('enterFrame', () => syncSlider(lw!.currentFrame));
}

function applyLottieWeb() {
  if (!lw) return;
  lw.setSpeed(state.speed);
  lw.setDirection(state.reverse ? -1 : 1);
  if (state.segment) lw.playSegments(state.segment, true);
  else lw.resetSegments(true);
  if (!state.playing) lw.pause();
}

/* ---------------- dotLottie ---------------- */
type AnyDotLottie = DotLottieSoftware | DotLottieWebGL | DotLottieWebGPU;
let dl: AnyDotLottie | null = null;
const dlHost = $('#dl-host');

function createDotLottie(kind: 'software' | 'webgl' | 'webgpu') {
  dl?.destroy();
  // A canvas can only ever have one kind of context, so each renderer gets a fresh canvas.
  const canvas = document.createElement('canvas');
  dlHost.replaceChildren(canvas);
  const Player = kind === 'webgl' ? DotLottieWebGL : kind === 'webgpu' ? DotLottieWebGPU : DotLottieSoftware;
  const info = $('#dl-info');
  info.textContent = `renderer: ${kind} · loading WASM…`;
  dl = new Player({ canvas, data: animationData, loop: true, autoplay: state.playing, speed: state.speed, mode: state.reverse ? 'reverse' : 'forward' });
  dl.addEventListener('load', () => {
    info.textContent = `renderer: ${kind} · ${Math.round(dl!.totalFrames)} frames · drawn by ThorVG (WASM)`;
    if (state.segment) dl!.setSegment(...state.segment);
  });
  dl.addEventListener('loadError', (e) => { info.textContent = `renderer: ${kind} failed: ${String((e as { error?: unknown }).error ?? 'unknown error')}`; });
  dl.addEventListener('frame', (e) => { if (!lw) syncSlider(e.currentFrame); });
}

function applyDotLottie() {
  if (!dl?.isLoaded) return;
  dl.setSpeed(state.speed);
  dl.setMode(state.reverse ? 'reverse' : 'forward');
  if (state.segment) dl.setSegment(...state.segment);
  else dl.resetSegment();
  if (state.playing) dl.play(); else dl.pause();
}

/* ---------------- shared controls ---------------- */
const frameInput = $<HTMLInputElement>('#frame');
let scrubbing = false;
function syncSlider(frame: number) {
  if (!scrubbing) frameInput.value = String(Math.round(frame));
}

const playBtn = $('#play');
const setPlaying = (on: boolean) => {
  state.playing = on;
  playBtn.textContent = on ? 'Pause' : 'Play';
  if (on) lw?.play(); else lw?.pause();
  if (dl?.isLoaded) { if (on) dl.play(); else dl.pause(); }
};
playBtn.addEventListener('click', () => setPlaying(!state.playing));

$<HTMLInputElement>('#speed').addEventListener('input', (e) => {
  state.speed = Number((e.target as HTMLInputElement).value);
  $('#speed-out').textContent = `${state.speed}×`;
  lw?.setSpeed(state.speed);
  if (dl?.isLoaded) dl.setSpeed(state.speed);
});
$<HTMLInputElement>('#reverse').addEventListener('change', (e) => {
  state.reverse = (e.target as HTMLInputElement).checked;
  lw?.setDirection(state.reverse ? -1 : 1);
  if (dl?.isLoaded) dl.setMode(state.reverse ? 'reverse' : 'forward');
});

frameInput.max = String(TOTAL - 1);
frameInput.addEventListener('pointerdown', () => { scrubbing = true; setPlaying(false); });
frameInput.addEventListener('pointerup', () => (scrubbing = false));
frameInput.addEventListener('input', () => {
  const f = Number(frameInput.value);
  setPlaying(false);
  lw?.goToAndStop(f, true);
  if (dl?.isLoaded) dl.setFrame(f);
});

for (const btn of $$<HTMLButtonElement>('[data-seg]')) {
  btn.addEventListener('click', () => {
    state.segment = btn.dataset.seg ? (btn.dataset.seg.split(',').map(Number) as [number, number]) : null;
    state.playing = true;
    applyLottieWeb();
    applyDotLottie();
    setPlaying(true);
  });
}

for (const r of $$<HTMLInputElement>('input[name=lw]')) r.addEventListener('change', () => createLottieWeb(r.value as 'svg' | 'canvas' | 'html'));
for (const r of $$<HTMLInputElement>('input[name=dl]')) r.addEventListener('change', () => createDotLottie(r.value as 'software' | 'webgl' | 'webgpu'));

const webgpuRadio = $<HTMLInputElement>('input[name=dl][value=webgpu]');
if (!('gpu' in navigator)) {
  webgpuRadio.disabled = true;
  webgpuRadio.parentElement!.title = 'WebGPU is not available in this browser';
}

playBtn.textContent = state.playing ? 'Pause' : 'Play';
createLottieWeb('svg');
createDotLottie('software');
