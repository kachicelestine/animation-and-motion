import { Application } from '@splinetool/runtime';
import { $, whenVisible } from '@lab/util';

const canvas = $<HTMLCanvasElement>('#spline');
const urlIn = $<HTMLInputElement>('#url');
const status = $('#status');
const eventsLog = $('#events');
let app: Application | null = null;
let spinning: { name: string; stop: () => void } | null = null;

function log(line: string) {
  eventsLog.textContent = `${line}\n${eventsLog.textContent === 'events will appear here' ? '' : eventsLog.textContent}`.slice(0, 2000);
}

/** Spin one object from code, on our own animation frame loop. */
function spin(name: string) {
  spinning?.stop();
  if (spinning?.name === name) { spinning = null; return; }
  const obj = app?.findObjectByName(name);
  if (!obj) return;
  let id = 0, last = performance.now();
  const tick = (now: number) => {
    obj.rotation.y += ((now - last) / 1000) * 2;
    last = now;
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  spinning = { name, stop: () => cancelAnimationFrame(id) };
}

async function load(url: string) {
  spinning?.stop();
  spinning = null;
  app?.dispose();
  status.textContent = 'loading…';
  app = new Application(canvas);
  try {
    await app.load(url);
  } catch (err) {
    status.textContent = `Could not load the scene (${(err as Error).message}). Offline, or not a .splinecode URL?`;
    return;
  }
  const objects = app.getAllObjects().filter((o) => o.name);
  // Typed as always returning an object, but it can return undefined (it does for the sample scene).
  const events = (app.getSplineEvents() as ReturnType<Application['getSplineEvents']> | undefined) ?? {};
  status.textContent = `${objects.length} objects · ${Object.keys(events).length} event types`;
  $('#objects').replaceChildren(...objects.slice(0, 60).map((o) => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = o.name;
    b.addEventListener('click', () => spin(o.name));
    return b;
  }));
  app.addEventListener('mouseDown', (e) => log(`mouseDown → ${e.target.name}`));
  app.addEventListener('mouseHover', (e) => log(`mouseHover → ${e.target.name}`));
}

$('#load').addEventListener('click', () => load(urlIn.value.trim()));
// The scene is large: load it when the canvas is about to be seen.
whenVisible(canvas, () => load(urlIn.value.trim()));
