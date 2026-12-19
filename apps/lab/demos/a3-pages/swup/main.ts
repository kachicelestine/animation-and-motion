import Swup from 'swup';
import SwupPreloadPlugin from '@swup/preload-plugin';
import { $ } from '@lab/util';

const swup = new Swup({
  containers: ['#swup'],
  plugins: [new SwupPreloadPlugin({ preloadHoveredLinks: true })],
});

// Show the html classes Swup toggles, live.
const log = $('#log');
let finished = 0;
const show = () => {
  const classes = [...document.documentElement.classList].filter((c) => c.startsWith('is-') || c.startsWith('to-'));
  log.textContent = `html classes: ${classes.join(' ') || '–'}` + (finished ? ` · transition #${finished} finished` : '');
};
new MutationObserver(show).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

// Every step of a visit has a hook (visit:start, content:replace, visit:end…).
// Swup also updates document.title for you.
swup.hooks.on('visit:end', () => { finished++; show(); });
