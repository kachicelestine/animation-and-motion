/**
 * X.2 Audio-reactive motion. Everything audio is created after the Start click: browsers keep an
 * AudioContext suspended until a user gesture, and Tone.start() resumes it.
 */
import * as Tone from 'tone';
import { $, damp, fitCanvas, reducedMotion, visibleLoop } from '@lab/util';

const ROWS = [
  { name: 'kick', steps: [0, 4, 8, 12, 14] },
  { name: 'hat', steps: [2, 6, 10, 13, 15] },
  { name: 'chord', steps: [0, 7, 10] },
];
const pattern = ROWS.map((r) => Array.from({ length: 16 }, (_, i) => r.steps.includes(i)));

// ─── Sequencer grid (works before audio starts) ─────────────────────────────────────────────
const seqEl = $('#seq');
const cells: HTMLButtonElement[][] = [];
ROWS.forEach((row, r) => {
  const label = document.createElement('span');
  label.textContent = row.name;
  seqEl.append(label);
  cells[r] = [];
  for (let s = 0; s < 16; s++) {
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', String(pattern[r][s]));
    b.setAttribute('aria-label', `${row.name} step ${s + 1}`);
    b.addEventListener('click', () => {
      pattern[r][s] = !pattern[r][s];
      b.setAttribute('aria-pressed', String(pattern[r][s]));
    });
    seqEl.append(b);
    cells[r][s] = b;
  }
});
function showStep(step: number) {
  cells.forEach((row) => row.forEach((b, i) => b.classList.toggle('now', i === step)));
}

// ─── Audio graph ────────────────────────────────────────────────────────────────────────────
type Audio = {
  fft: Tone.Analyser;
  wave: Tone.Analyser;
  seq: Tone.Sequence<number>;
  mic: Tone.UserMedia | null;
};
let audio: Audio | null = null;
let kickPulse = 0; // set by scheduled events, decays in the draw loop
let chordPulse = 0;

function build(): Audio {
  const bus = new Tone.Gain(1);
  const fft = new Tone.Analyser('fft', 64);
  const wave = new Tone.Analyser('waveform', 512);
  bus.fan(fft, wave);
  bus.toDestination();

  const kick = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 6, envelope: { attack: 0.001, decay: 0.35, sustain: 0 } }).connect(bus);
  const hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -16 }).connect(bus);
  const chord = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0.2, release: 0.6 }, volume: -14 }).connect(bus);
  const chords = [['C4', 'E4', 'G4', 'B4'], ['A3', 'C4', 'E4', 'G4'], ['F3', 'A3', 'C4', 'E4'], ['G3', 'B3', 'D4', 'F4']];
  let bar = 0;

  const draw = Tone.getDraw();
  const seq = new Tone.Sequence<number>(
    (time, step) => {
      // `time` is the AudioContext time the step will sound, slightly in the future.
      if (step === 0) bar = (bar + 1) % chords.length;
      if (pattern[0][step]) kick.triggerAttackRelease('C1', '8n', time);
      if (pattern[1][step]) hat.triggerAttackRelease('32n', time);
      if (pattern[2][step]) chord.triggerAttackRelease(chords[bar], '8n', time);
      // Run the visual when that time arrives, not now.
      draw.schedule(() => {
        showStep(step);
        if (pattern[0][step]) kickPulse = 1;
        if (pattern[2][step]) chordPulse = 1;
      }, time);
    },
    Array.from({ length: 16 }, (_, i) => i),
    '16n',
  );
  return { fft, wave, seq, mic: null };
}

const startBtn = $<HTMLButtonElement>('#start');
const stopBtn = $<HTMLButtonElement>('#stop');
const micBtn = $<HTMLButtonElement>('#mic');
const bpm = $<HTMLInputElement>('#bpm');
const vol = $<HTMLInputElement>('#vol');

startBtn.addEventListener('click', async () => {
  await Tone.start();
  audio ??= build();
  const transport = Tone.getTransport();
  transport.bpm.value = Number(bpm.value);
  Tone.getDestination().volume.value = Number(vol.value);
  audio.seq.start(0);
  transport.start('+0.05');
  startBtn.disabled = true;
  stopBtn.disabled = false;
  micBtn.disabled = false;
  $('#out').textContent = `AudioContext ${Tone.getContext().state} · sample rate ${Tone.getContext().sampleRate} Hz · lookAhead ${(Tone.getContext().lookAhead * 1000).toFixed(0)} ms`;
});
stopBtn.addEventListener('click', () => {
  Tone.getTransport().stop();
  audio?.seq.stop();
  showStep(-1);
  startBtn.disabled = false;
  stopBtn.disabled = true;
});
bpm.addEventListener('input', () => {
  $('#bpm-out').textContent = bpm.value;
  Tone.getTransport().bpm.rampTo(Number(bpm.value), 0.2);
});
vol.addEventListener('input', () => { if (audio) Tone.getDestination().volume.rampTo(Number(vol.value), 0.05); });

micBtn.addEventListener('click', async () => {
  if (!audio) return;
  if (audio.mic) {
    audio.mic.close();
    audio.mic.dispose();
    audio.mic = null;
    micBtn.setAttribute('aria-pressed', 'false');
    return;
  }
  try {
    const mic = new Tone.UserMedia();
    await mic.open(); // asks for permission
    mic.fan(audio.fft, audio.wave); // analysers only, never the speakers
    audio.mic = mic;
    micBtn.setAttribute('aria-pressed', 'true');
  } catch (err) {
    $('#out').textContent = `Microphone unavailable: ${err instanceof Error ? err.message : String(err)}`;
  }
});

// ─── Drawing ────────────────────────────────────────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#viz');
const ctx = canvas.getContext('2d')!;
let W = 0;
let H = 0;
let dpr = 1;
fitCanvas(canvas, 2, (w, h, d) => { W = w / d; H = h / d; dpr = d; });
let level = 0;
const calm = reducedMotion() ? 0.35 : 1;

visibleLoop(canvas, (dt) => {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(0, 0, W, H);

  const spectrum = audio ? (audio.fft.getValue() as Float32Array) : null;
  const wave = audio ? (audio.wave.getValue() as Float32Array) : null;

  // Loudness (RMS) with fast attack / slow release, like a VU meter.
  let rms = 0;
  if (wave) {
    for (const s of wave) rms += s * s;
    rms = Math.sqrt(rms / wave.length);
  }
  level = rms > level ? damp(level, rms, 30, dt) : damp(level, rms, 4, dt);

  const glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.6);
  glow.addColorStop(0, `rgba(138, 180, 255, ${Math.min(0.5, level * 2.5 * calm)})`);
  glow.addColorStop(1, 'rgba(138, 180, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // FFT bars (dB → 0..1).
  if (spectrum) {
    const n = spectrum.length;
    const bw = W / n;
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(1, (spectrum[i] + 100) / 80));
      const h = v * H * 0.8;
      ctx.fillStyle = `hsl(${220 - i * 2.4} 90% ${50 + v * 20}%)`;
      ctx.fillRect(i * bw + 1, H - h, bw - 2, h);
    }
  }

  // Waveform.
  if (wave) {
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < wave.length; i++) {
      const x = (i / (wave.length - 1)) * W;
      const y = H / 2 + wave[i] * H * 0.35;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Scheduled ring (kick) and dots (chord).
  kickPulse = damp(kickPulse, 0, 7, dt);
  chordPulse = damp(chordPulse, 0, 4, dt);
  const r = 40 + kickPulse * 50 * calm;
  ctx.strokeStyle = `rgba(255, 122, 182, ${0.35 + kickPulse * 0.65})`;
  ctx.lineWidth = 4 + kickPulse * 8 * calm;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + performance.now() / 4000;
    const d = r + 30 + chordPulse * 40 * calm;
    ctx.fillStyle = `rgba(255, 210, 122, ${0.2 + chordPulse * 0.8})`;
    ctx.beginPath();
    ctx.arc(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, 5 + chordPulse * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!audio) {
    ctx.fillStyle = '#9aa3b2';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Press "Start audio"', W / 2, H / 2 + 4);
  }
});
