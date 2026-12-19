/**
 * S.2 Remotion. The composition (<Video>) is an ordinary React component whose output depends
 * only on useCurrentFrame() and its props. The Player plays it in the page; `npx remotion render`
 * would turn the same component into an MP4 (headless Chrome screenshots every frame, ffmpeg encodes).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Player, Thumbnail, type PlayerRef } from '@remotion/player';
import { AbsoluteFill, Easing, interpolate, interpolateColors, random, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { reducedMotion } from '@lab/util';

const FPS = 30;
const DURATION = 180; // 6 s
const W = 1280;
const H = 720;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type VideoProps = {
  title: string;
  accent: string;
  values: number[];
  damping: number;
  /** false = use Math.random() during render, which Remotion forbids: watch the particles flicker. */
  deterministic: boolean;
};

// ─── The composition ────────────────────────────────────────────────────────────────────────

function Video({ title, accent, values, damping, deterministic }: VideoProps) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const bg = interpolateColors(frame, [0, durationInFrames - 1], ['#0b1020', '#22102c']);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 25% 15%, ${accent}40, transparent 55%), ${bg}`, color: 'white', fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      <Particles deterministic={deterministic} accent={accent} />
      {/* Inside a Sequence, useCurrentFrame() counts from the Sequence's start. */}
      <Sequence durationInFrames={75} name="Title">
        <Title text={title} damping={damping} accent={accent} />
      </Sequence>
      <Sequence from={60} durationInFrames={90} name="Chart">
        <Chart values={values} damping={damping} accent={accent} />
      </Sequence>
      <Sequence from={140} name="Outro">
        <Outro accent={accent} />
      </Sequence>
      <ProgressBar accent={accent} />
    </AbsoluteFill>
  );
}

function Title({ text, damping, accent }: { text: string; damping: number; accent: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const exit = interpolate(frame, [55, 74], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const underline = spring({ frame, fps, delay: words.length * 5, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: 1 - exit, transform: `translateY(${-exit * 60}px)` }}>
      <h1 style={{ fontSize: 96, lineHeight: 1.05, margin: 0, display: 'flex', gap: '0 26px', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 1100, letterSpacing: '-0.03em', textAlign: 'center' }}>
        {words.map((w, i) => {
          // Stagger = the same spring, delayed 5 frames per word.
          const s = spring({ frame, fps, delay: i * 5, config: { damping } });
          return (
            <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - s) * 90}px) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.5) }}>
              {w}
            </span>
          );
        })}
      </h1>
      <div style={{ marginTop: 32, height: 8, width: underline * 420, background: accent, borderRadius: 4 }} />
    </AbsoluteFill>
  );
}

function Chart({ values, damping, accent }: { values: number[]; damping: number; accent: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = Math.max(1, ...values);
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [75, 89], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ padding: '110px 150px 120px', justifyContent: 'flex-end', opacity: enter * (1 - exit), transform: `translateY(${(1 - enter) * 40}px)` }}>
      <div style={{ fontSize: 34, fontWeight: 700, marginBottom: 28, opacity: 0.85 }}>Your numbers, as a chart</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 28, height: 400 }}>
        {values.map((v, i) => {
          // Low damping overshoots: the bars bounce past their value and settle.
          const s = spring({ frame, fps, delay: 6 + i * 4, config: { damping } });
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: 30, fontVariantNumeric: 'tabular-nums' }}>{Math.round(v * Math.min(s, 1))}</div>
              <div style={{ width: '100%', height: Math.max(0, (v / max) * 320 * s), background: `linear-gradient(${accent}, ${accent}66)`, borderRadius: '10px 10px 4px 4px' }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

function Outro({ accent }: { accent: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const text = interpolate(frame, [10, 25], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ width: 180, height: 180, borderRadius: '50%', background: accent, transform: `scale(${s})`, boxShadow: `0 0 120px ${accent}` }} />
      <div style={{ marginTop: 40, fontSize: 44, fontWeight: 700, opacity: text, transform: `translateY(${(1 - text) * 20}px)` }}>Rendered frame by frame</div>
    </AbsoluteFill>
  );
}

function Particles({ deterministic, accent }: { deterministic: boolean; accent: string }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill>
      {Array.from({ length: 48 }, (_, i) => {
        // random(seed) returns the same number for the same seed, in every render and on every
        // machine. Math.random() returns a new one each render: the frame is no longer reproducible.
        const r = (k: string) => (deterministic ? random(`${k}${i}`) : Math.random());
        const speed = 0.4 + r('s') * 1.6;
        const x = (r('x') * width + frame * speed * 3) % width;
        const y = r('y') * height + Math.sin((frame + i * 9) / 18) * 12;
        const size = 2 + r('r') * 5;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: accent, opacity: 0.25 + r('o') * 0.45 }} />;
      })}
    </AbsoluteFill>
  );
}

function ProgressBar({ accent }: { accent: string }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return <div style={{ position: 'absolute', left: 0, bottom: 0, height: 6, width: `${(frame / (durationInFrames - 1)) * 100}%`, background: accent }} />;
}

// ─── The page around it ─────────────────────────────────────────────────────────────────────

const video = { component: Video, durationInFrames: DURATION, fps: FPS, compositionWidth: W, compositionHeight: H };
// Constant style objects: a new object on every render would make the Player redo its layout work.
const playerStyle = { width: '100%', aspectRatio: `${W} / ${H}` };
const thumbStyle = { width: '100%' };

function parseValues(s: string) {
  const v = s.split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0).slice(0, 8);
  return v.length ? v : [1];
}

/**
 * Shows the Player's frame without React state: the event listener writes the text directly.
 *
 * Why: the Player dispatches 'frameupdate' from inside its own useEffect. A setState there is a
 * "nested passive update"; at 30 per second on a busy machine React counts past its limit of 50 and
 * logs "Maximum update depth exceeded". Keeping the frame in App's state is worse still: it
 * re-renders the Player and every thumbnail on every frame. A value that changes every frame
 * belongs in the DOM (or a ref), not in React state.
 */
function FrameReadout({ player }: { player: React.RefObject<PlayerRef | null> }) {
  const out = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const p = player.current;
    const el = out.current;
    if (!p || !el) return;
    let frame = p.getCurrentFrame();
    let playing = p.isPlaying();
    const render = () => {
      el.textContent = `frame ${String(frame).padStart(3, ' ')} / ${DURATION - 1} · ${(frame / FPS).toFixed(2)} s · ${playing ? 'playing' : 'paused'}`;
    };
    const onFrame = (e: { detail: { frame: number } }) => { frame = e.detail.frame; render(); };
    const onPlay = () => { playing = true; render(); };
    const onPause = () => { playing = false; render(); };
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    render();
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
    };
  }, [player]);
  return <span className="readout" ref={out} />;
}

function App() {
  const player = useRef<PlayerRef>(null);
  const [title, setTitle] = useState('Motion is a function of time');
  const [accent, setAccent] = useState('#8ab4ff');
  const [valuesText, setValuesText] = useState('12, 30, 22, 48, 36, 18');
  const [damping, setDamping] = useState(12);
  const [deterministic, setDeterministic] = useState(true);

  const inputProps = useMemo<VideoProps>(
    () => ({ title, accent, values: parseValues(valuesText), damping, deterministic }),
    [title, accent, valuesText, damping, deterministic],
  );

  return (
    <>
      <div className="grid two">
        <section className="card" style={{ gridColumn: '1 / -1' }}>
          <h2>The Player</h2>
          <div className="player-wrap">
            <Player
              ref={player}
              {...video}
              inputProps={inputProps}
              style={playerStyle}
              controls
              loop
              clickToPlay
              showPlaybackRateControl
              // The video has no sound. Starting muted lets autoplay work without a click.
              initiallyMuted
              autoPlay={!reducedMotion()}
            />
          </div>
          <div className="row">
            <FrameReadout player={player} />
            <span style={{ flex: 1 }} />
            {[0, 20, 42, 100, 150].map((f) => (
              <button key={f} className="btn" onClick={() => { player.current?.pause(); player.current?.seekTo(f); }}>
                Go to frame {f}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Props drive the video</h2>
          <p>A Remotion video takes props like any component, so one composition can render thousands of personalised videos. Edit them and the Player updates immediately.</p>
          <div className="props">
            <label htmlFor="t">title</label>
            <input id="t" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
            <label htmlFor="a">accent</label>
            <input id="a" type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
            <label htmlFor="v">values</label>
            <input id="v" type="text" value={valuesText} onChange={(e) => setValuesText(e.target.value)} />
            <label htmlFor="d">spring damping: {damping}</label>
            <input id="d" type="range" min={3} max={200} value={damping} onChange={(e) => setDamping(Number(e.target.value))} />
          </div>
        </section>

        <section className="card">
          <h2>Determinism: two renders of frame 42</h2>
          <p>
            The renderer splits the video across browser tabs and machines, so a frame must look the same however and wherever it is rendered. These two thumbnails each render frame 42 separately.
          </p>
          <label className="inline">
            <input type="checkbox" checked={deterministic} onChange={(e) => setDeterministic(e.target.checked)} />
            Use <code>random(seed)</code> (untick for <code>Math.random()</code>)
          </label>
          <div className="frames" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {['render A', 'render B'].map((label) => (
              <figure key={label}>
                <div className="thumb">
                  <Thumbnail {...video} inputProps={inputProps} frameToDisplay={42} style={thumbStyle} />
                </div>
                <figcaption>{label}</figcaption>
              </figure>
            ))}
          </div>
          <p>{deterministic ? 'Identical: every particle position comes from a seeded random number.' : 'Different: each render rolled new random numbers. In the Player the particles flicker; in a rendered MP4, frames rendered on different machines would not match.'}</p>
        </section>

        <section className="card" style={{ gridColumn: '1 / -1' }}>
          <h2>The timeline as data: any frame, in any order</h2>
          <p>Each thumbnail renders a single frame directly, without playing the frames before it. This is what lets the renderer work on many frames in parallel.</p>
          <div className="frames">
            {[10, 45, 95, 160].map((f) => (
              <figure key={f}>
                <div className="thumb">
                  <Thumbnail {...video} inputProps={inputProps} frameToDisplay={f} style={thumbStyle} />
                </div>
                <figcaption>frame {f} ({(f / FPS).toFixed(1)} s)</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="card" style={{ gridColumn: '1 / -1' }}>
          <h2>From this page to an MP4</h2>
          <ol className="pipeline">
            <li>Register the component as a <code>&lt;Composition&gt;</code> with width, height, fps and duration (the same numbers the Player gets here).</li>
            <li><code>npx remotion render</code> starts headless Chrome, opens the composition, and for each frame sets the frame number, waits for <code>delayRender()</code> handles (fonts, images, data), and takes a screenshot.</li>
            <li>Several tabs render ranges of frames at once; ffmpeg encodes the screenshots and mixes the audio into MP4, WebM, ProRes or GIF.</li>
            <li>Remotion Lambda / Cloud Run split one video across many cloud functions for minutes-to-seconds renders.</li>
          </ol>
          <pre>{`npx create-video@latest        # new Remotion project (Studio, CLI renderer, templates)
npx remotion studio             # timeline editor in the browser
npx remotion render MyVideo out.mp4 --props='{"title":"Hello"}'`}</pre>
          <p>
            Rendering needs Node and a headless Chrome download, so this lab only uses the Player. Licence: Remotion is free for individuals and companies of up to three people;
            larger companies need a company licence (that is the warning the Player logs in the console). See remotion.dev/license.
          </p>
        </section>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
