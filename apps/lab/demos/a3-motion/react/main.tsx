import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion, Reorder, useScroll, useSpring, useTransform } from 'motion/react';

function Tabs() {
  const tabs = ['Overview', 'Layout', 'Gestures', 'Scroll'];
  const [active, setActive] = useState(tabs[0]);
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t} className="tab" role="tab" aria-selected={active === t} onClick={() => setActive(t)}>
          {/* Same layoutId in different places = Motion animates the pill between them */}
          {active === t && <motion.span layoutId="pill" className="pill" transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }} />}
          {t}
        </button>
      ))}
    </div>
  );
}

function Notifications() {
  const [items, setItems] = useState([1, 2, 3]);
  const [next, setNext] = useState(4);
  return (
    <>
      <button className="btn primary" onClick={() => { setItems([next, ...items]); setNext(next + 1); }}>Add notification</button>
      <ul className="notes">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((id) => (
            <motion.li
              key={id}
              layout
              className="note"
              initial={{ opacity: 0, x: -40, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', bounce: 0.3 }}
            >
              <span>Notification #{id}</span>
              <button aria-label="Dismiss" onClick={() => setItems(items.filter((i) => i !== id))}>×</button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}

function Expandable() {
  const [open, setOpen] = useState(false);
  return (
    <motion.div layout className="expand" onClick={() => setOpen(!open)} style={{ borderRadius: 16 }}>
      <motion.h3 layout="position" style={{ margin: 0 }}>Click to {open ? 'collapse' : 'expand'}</motion.h3>
      {open && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="desc">
          One <code>layout</code> prop: Motion measures the box before and after the render and animates the difference with transforms, correcting the text so it doesn't stretch.
        </motion.p>
      )}
    </motion.div>
  );
}

function ReorderList() {
  const [items, setItems] = useState(['🍎 Apple', '🍌 Banana', '🍒 Cherry', '🥝 Kiwi']);
  return (
    <Reorder.Group axis="y" values={items} onReorder={setItems} className="reorder">
      {items.map((i) => (
        <Reorder.Item key={i} value={i} whileDrag={{ scale: 1.05, boxShadow: '0 10px 30px #0008' }}>{i}</Reorder.Item>
      ))}
    </Reorder.Group>
  );
}

function ScrollBits() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  const hue = useTransform(scrollYProgress, [0, 1], [200, 340]);
  const bg = useTransform(hue, (h) => `hsl(${h} 70% 30%)`);
  return (
    <>
      <motion.div className="progress" style={{ scaleX }} />
      {[1, 2, 3, 4].map((n) => (
        <motion.div
          key={n}
          className="card scroll-card"
          style={{ background: bg, marginTop: 16 }}
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ amount: 0.5 }}
          transition={{ type: 'spring', bounce: 0.3 }}
        >
          whileInView #{n}
        </motion.div>
      ))}
    </>
  );
}

function App() {
  return (
    <main className="page">
      <header className="demo-header">
        <div className="eyebrow">A3 · Motion</div>
        <h1>Motion for React</h1>
        <p>Declarative animation: describe the target state in props, and Motion animates whenever it changes. Layout animations, exit animations, drag and scroll come from the same component.</p>
      </header>
      <div className="grid two">
        <section className="card"><h2>Shared layout (<code>layoutId</code>)</h2><Tabs /></section>
        <section className="card"><h2>Gestures</h2>
          <div className="drag-area">
            <motion.div className="draggable" drag dragConstraints={{ left: -120, right: 120, top: -60, bottom: 60 }} dragElastic={0.2}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9, rotate: 10 }} whileDrag={{ scale: 1.15 }} />
          </div>
        </section>
        <section className="card"><h2><code>AnimatePresence</code> (exit)</h2><Notifications /></section>
        <section className="card"><h2><code>layout</code> &amp; <code>Reorder</code></h2><Expandable /><ReorderList /></section>
      </div>
      <h2 className="section-title"><code>useScroll</code> / <code>useSpring</code> / <code>whileInView</code></h2>
      <ScrollBits />
      <div className="spacer">End</div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
