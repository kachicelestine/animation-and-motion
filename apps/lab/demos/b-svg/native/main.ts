import { $, support } from '@lab/util';

/* --- SMIL control from JS --- */
const smil = $<SVGSVGElement>('#smil');
const pauseBtn = $('#smil-pause');
pauseBtn.addEventListener('click', () => {
  if (smil.animationsPaused()) { smil.unpauseAnimations(); pauseBtn.textContent = 'Pause all SMIL'; }
  else { smil.pauseAnimations(); pauseBtn.textContent = 'Resume SMIL'; }
});
$('#smil-restart').addEventListener('click', () => smil.setCurrentTime(0));
setInterval(() => { $('#smil-time').textContent = `t = ${smil.getCurrentTime().toFixed(1)}s`; }, 100);

/* --- Line drawing --- */
const sig = $('#sig');
const draw = () => { sig.classList.remove('drawn'); void sig.getBoundingClientRect(); sig.classList.add('drawn'); };
$('#draw').addEventListener('click', draw);
draw();

/* --- d: path() morph --- */
// Two 10-point shapes with identical command structure.
function polygon(radius: (i: number) => number, points = 10, cx = 100, cy = 100) {
  const pts = Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2 - Math.PI / 2;
    return `${(cx + Math.cos(a) * radius(i)).toFixed(1)} ${(cy + Math.sin(a) * radius(i)).toFixed(1)}`;
  });
  return `M${pts[0]} ${pts.slice(1).map((p) => `L${p}`).join(' ')} Z`;
}
const star = polygon((i) => (i % 2 ? 38 : 92));
const decagon = polygon(() => 80);

const morph = $<SVGPathElement>('#morph');
const dOk = support('#d-support', CSS.supports('d', 'path("M0 0")'), 'CSS d: path()', 'Safari can’t transition path data in CSS yet. GSAP MorphSVG (B.2) or Flubber (B.3) work everywhere.');
morph.setAttribute('d', star);
let alt = false;
$('#morph-btn').addEventListener('click', () => {
  alt = !alt;
  morph.classList.toggle('alt', alt);
  if (dOk) morph.style.setProperty('d', `path("${alt ? decagon : star}")`);
  else morph.setAttribute('d', alt ? decagon : star);
});

/* --- WAAPI on SVG geometry properties --- */
$('#pulse').animate([{ r: '20px', fill: '#8ab4ff' }, { r: '44px', fill: '#ff7ab6' }, { r: '20px', fill: '#8ab4ff' }], {
  duration: 1800, iterations: Infinity, easing: 'ease-in-out',
});
$('#slide').animate([{ cx: '160px' }, { cx: '270px' }], {
  duration: 1200, iterations: Infinity, direction: 'alternate', easing: 'cubic-bezier(.6,0,.4,1)',
});

/* --- Hamburger toggle --- */
const burger = $('#burger');
burger.addEventListener('click', () => burger.setAttribute('aria-pressed', String(burger.getAttribute('aria-pressed') !== 'true')));
