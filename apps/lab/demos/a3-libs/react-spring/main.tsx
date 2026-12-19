import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animated, config, useSpring, useTrail, useTransition } from '@react-spring/web';

const PRESETS = ['default', 'gentle', 'wobbly', 'stiff', 'slow', 'molasses'] as const;
const COLORS = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd27a', '#c5a8ff', '#8fe3ff'];

function Ball({ on, preset, color }: { on: boolean; preset: (typeof PRESETS)[number]; color: string }) {
  // No duration: the motion comes from tension and friction. Toggling mid-flight retargets smoothly.
  const style = useSpring({ x: on ? 1 : 0, config: config[preset] });
  return (
    <div className="spring-track">
      <animated.div
        className="ball"
        style={{ background: color, transform: style.x.to((x) => `translateX(calc(${x} * (min(100vw, 1100px) - 220px)))`) }}
      />
      <span>config.{preset}</span>
    </div>
  );
}

function Trail({ open }: { open: boolean }) {
  const words = ['Springs', 'follow', 'each', 'other'];
  const trail = useTrail(words.length, { opacity: open ? 1 : 0, y: open ? 0 : 40, config: { mass: 1, tension: 500, friction: 30 } });
  return (
    <div className="trail">
      {trail.map((s, i) => <animated.div key={words[i]} style={s}>{words[i]}</animated.div>)}
    </div>
  );
}

function TransitionList() {
  const [items, setItems] = useState([1, 2, 3]);
  const [next, setNext] = useState(4);
  const transitions = useTransition(items, {
    from: { opacity: 0, x: -40, height: 0 },
    enter: { opacity: 1, x: 0, height: 48 },
    leave: { opacity: 0, x: 60, height: 0 },
    keys: (i) => i,
  });
  return (
    <>
      <button className="btn primary" onClick={() => { setItems([...items, next]); setNext(next + 1); }}>Add</button>
      <div className="tlist">
        {transitions((style, id) => (
          <animated.div style={style} className="titem">
            Item {id}
            <button aria-label="Remove" onClick={() => setItems((all) => all.filter((x) => x !== id))}>×</button>
          </animated.div>
        ))}
      </div>
    </>
  );
}

function App() {
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(true);
  return (
    <main className="page">
      <header className="demo-header">
        <div className="eyebrow">A3 · Other engines</div>
        <h1>React Spring</h1>
        <p>Physics-based animation for React. Instead of a duration and an easing curve, you set tension, friction and mass. Interrupting a spring keeps its velocity, so rapid toggles never jump.</p>
      </header>
      <section className="card">
        <div className="row"><h2 style={{ margin: 0 }}>Config presets</h2><button className="btn primary" onClick={() => setOn(!on)}>Toggle (click rapidly)</button></div>
        {PRESETS.map((p, i) => <Ball key={p} on={on} preset={p} color={COLORS[i]} />)}
      </section>
      <div className="grid two" style={{ marginTop: 18 }}>
        <section className="card"><h2><code>useTrail</code></h2><Trail open={open} /><button className="btn" onClick={() => setOpen(!open)}>Toggle</button></section>
        <section className="card"><h2><code>useTransition</code></h2><TransitionList /></section>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
