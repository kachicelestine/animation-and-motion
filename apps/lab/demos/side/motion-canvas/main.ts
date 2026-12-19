/**
 * S.3 Motion Canvas launcher. The project itself lives in apps/motion-canvas (its own Vite 5);
 * this page shows its source, checks whether its editor is running and can embed it.
 */
import { $ } from '@lab/util';
import introSource from '../../../../motion-canvas/src/scenes/intro.tsx?raw';

const EDITOR = 'http://localhost:9000/';
const status = $('#status');
const embed = $<HTMLButtonElement>('#embed');

$('#src-intro').textContent = introSource;

async function check() {
  status.className = 'support info';
  status.textContent = `Checking ${EDITOR} …`;
  try {
    // no-cors: we only need to know that something answers, not to read the response.
    // When nothing listens, Chrome also logs "net::ERR_CONNECTION_REFUSED" in the console; that is expected.
    await fetch(EDITOR, { mode: 'no-cors', cache: 'no-store' });
    status.className = 'support ok';
    status.textContent = `The editor is running at ${EDITOR}`;
    embed.disabled = false;
  } catch {
    status.className = 'support no';
    status.textContent = 'The editor is not running. Start it with: pnpm dev:motion-canvas';
    embed.disabled = true;
  }
}

embed.addEventListener('click', () => {
  if (document.getElementById('editor')) return;
  const frame = document.createElement('iframe');
  frame.id = 'editor';
  frame.src = EDITOR;
  frame.title = 'Motion Canvas editor';
  $('#embed-slot').append(frame);
  $('#embed-title').hidden = false;
  frame.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('#recheck').addEventListener('click', check);

check();
