import { addTransitionType, startTransition, useState, ViewTransition } from 'react';
import { createRoot } from 'react-dom/client';

const supported = typeof document.startViewTransition === 'function';

/* 1. enter / exit: list items that appear and disappear */
function ItemList() {
  const [items, setItems] = useState([1, 2, 3]);
  const [next, setNext] = useState(4);
  const add = () => startTransition(() => { setItems((list) => [next, ...list]); setNext((n) => n + 1); });
  const remove = (id: number) => startTransition(() => setItems((list) => list.filter((i) => i !== id)));
  const shuffle = () => startTransition(() => setItems((list) => [...list].sort(() => Math.random() - 0.5)));
  return (
    <>
      <div className="row">
        <button className="btn primary" onClick={add}>Add item</button>
        <button className="btn" onClick={shuffle}>Shuffle</button>
      </div>
      <ul className="list">
        {items.map((id) => (
          // enter/exit are view-transition-class names; CSS decides what they look like.
          // Moving items get the default "update" animation (the group morphs to its new box).
          <ViewTransition key={id} enter="pop-in" exit="pop-out">
            <li className="item">
              <span>Item #{id}</span>
              <button aria-label={`Remove item ${id}`} onClick={() => remove(id)}>×</button>
            </li>
          </ViewTransition>
        ))}
      </ul>
    </>
  );
}

/* 2. Transition types: the slide direction depends on which way you move */
const TABS = [
  { title: 'Plan', body: 'Sketch the motion first. What moves, and why?' },
  { title: 'Build', body: 'Use the platform: CSS, WAAPI, and view transitions before reaching for a library.' },
  { title: 'Tune', body: 'Adjust timing and easing with real devices in hand.' },
  { title: 'Ship', body: 'Respect prefers-reduced-motion and test on slow hardware.' },
];
const slide = { forward: 'slide-forward', backward: 'slide-backward', default: 'auto' };

function Tabs() {
  const [index, setIndex] = useState(0);
  const go = (to: number) => {
    if (to === index) return;
    startTransition(() => {
      addTransitionType(to > index ? 'forward' : 'backward');
      setIndex(to);
    });
  };
  return (
    <>
      <div className="tabbar" role="tablist">
        {TABS.map((t, i) => (
          <button key={t.title} className="btn" role="tab" aria-pressed={i === index} aria-selected={i === index} onClick={() => go(i)}>{t.title}</button>
        ))}
      </div>
      {/* A new key means a new element: the old panel exits and the new one enters. */}
      <ViewTransition key={index} enter={slide} exit={slide}>
        <div className="panel" role="tabpanel">
          <h3>{index + 1}. {TABS[index].title}</h3>
          <p>{TABS[index].body}</p>
        </div>
      </ViewTransition>
    </>
  );
}

/* 3. Shared element: the same name on the thumbnail and on the detail hero */
const PHOTOS = [
  { id: 'dawn', title: 'Dawn', bg: 'linear-gradient(135deg,#ff9a8b,#ff6a88)' },
  { id: 'lagoon', title: 'Lagoon', bg: 'linear-gradient(135deg,#43cea2,#185a9d)' },
  { id: 'dusk', title: 'Dusk', bg: 'linear-gradient(135deg,#7f53ac,#647dee)' },
  { id: 'citrus', title: 'Citrus', bg: 'linear-gradient(135deg,#f7971e,#ffd200)' },
];

function Gallery() {
  const [open, setOpen] = useState<string | null>(null);
  const photo = PHOTOS.find((p) => p.id === open);
  const select = (id: string | null) => startTransition(() => setOpen(id));
  if (photo) {
    return (
      <div className="detail">
        <ViewTransition name={`photo-${photo.id}`}>
          <div className="hero" style={{ background: photo.bg }} />
        </ViewTransition>
        <div>
          <h3>{photo.title}</h3>
          <p>The square you clicked morphed into this one, because both have <code>name="photo-{photo.id}"</code>. Only one of them is mounted at a time.</p>
          <button className="btn" onClick={() => select(null)}>← Back</button>
        </div>
      </div>
    );
  }
  return (
    <div className="gallery">
      {PHOTOS.map((p) => (
        <ViewTransition key={p.id} name={`photo-${p.id}`}>
          <button className="thumb" style={{ background: p.bg }} aria-label={`Open ${p.title}`} onClick={() => select(p.id)} />
        </ViewTransition>
      ))}
    </div>
  );
}

/* 4. Urgent vs transition updates */
function Compare() {
  const [right, setRight] = useState(false);
  return (
    <div className="compare">
      <div className={`track${right ? ' right' : ''}`}>
        <ViewTransition name="mover">
          <div className="mover" />
        </ViewTransition>
      </div>
      <div className="row">
        <button className="btn" onClick={() => setRight((r) => !r)}>Urgent setState (jumps)</button>
        <button className="btn primary" onClick={() => startTransition(() => setRight((r) => !r))}>startTransition (animates)</button>
      </div>
    </div>
  );
}

function App() {
  return (
    <main className="page">
      <header className="demo-header">
        <div className="eyebrow">A3 · Framework-native</div>
        <h1>React <code>&lt;ViewTransition&gt;</code></h1>
        <p>React 19.3 can wrap a render in <code>document.startViewTransition()</code> for you. You mark parts of the tree with <code>&lt;ViewTransition&gt;</code>, and any update inside <code>startTransition</code> animates them. Urgent updates (plain <code>setState</code> in a click) don't.</p>
      </header>
      {!supported && <div className="support no">This browser has no <code>document.startViewTransition</code>. React still updates the UI, just without animation.</div>}
      <div className="grid two">
        <section className="card"><h2><code>enter</code> / <code>exit</code> / update</h2><ItemList /></section>
        <section className="card"><h2>Transition types (<code>addTransitionType</code>)</h2><Tabs /></section>
        <section className="card"><h2>Shared element (<code>name</code>)</h2><Gallery /></section>
        <section className="card"><h2>Urgent vs transition</h2><Compare /></section>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
