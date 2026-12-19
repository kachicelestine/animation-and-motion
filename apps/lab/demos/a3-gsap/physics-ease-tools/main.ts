import { gsap } from 'gsap';
import { Physics2DPlugin } from 'gsap/Physics2DPlugin';
import { PhysicsPropsPlugin } from 'gsap/PhysicsPropsPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { CustomBounce } from 'gsap/CustomBounce';
import { CustomWiggle } from 'gsap/CustomWiggle';
import { RoughEase, SlowMo, ExpoScaleEase } from 'gsap/EasePack';
import { GSDevTools } from 'gsap/GSDevTools';
import { $ } from '@lab/util';

gsap.registerPlugin(Physics2DPlugin, PhysicsPropsPlugin, CustomEase, CustomBounce, CustomWiggle, RoughEase, SlowMo, ExpoScaleEase, GSDevTools);

/* Physics2D confetti */
const stage = $('#confetti');
$('#burst').addEventListener('click', () => {
  for (let i = 0; i < 80; i++) {
    const c = document.createElement('i');
    c.style.background = `hsl(${gsap.utils.random(0, 360)} 90% 65%)`;
    stage.append(c);
    gsap.to(c, {
      duration: 2.5,
      physics2D: { velocity: gsap.utils.random(350, 650), angle: gsap.utils.random(240, 300), gravity: 500 },
      rotation: gsap.utils.random(-720, 720),
      opacity: 0,
      ease: 'none',
      onComplete: () => c.remove(),
    });
  }
});

/* PhysicsProps: velocity + friction per property */
$('#kick').addEventListener('click', () => {
  gsap.set('#pp', { x: 0, rotation: 0 });
  gsap.to('#pp', { duration: 2.5, physicsProps: { x: { velocity: 500, friction: 0.25 }, rotation: { velocity: 720, friction: 0.15 } } });
});

/* Ease visualizer */
CustomEase.create('hop', 'M0,0 C0.2,0 0.3,1.3 0.5,1.3 0.7,1.3 0.8,1 1,1');
CustomBounce.create('myBounce', { strength: 0.6, squash: 2 });
CustomWiggle.create('myWiggle', { wiggles: 8, type: 'easeOut' });
const eases: [string, string | gsap.EaseFunction][] = [
  ['power3.inOut', 'power3.inOut'],
  ['CustomEase "hop"', 'hop'],
  ['CustomBounce', 'myBounce'],
  ['CustomWiggle', 'myWiggle'],
  ['RoughEase', RoughEase.ease.config({ strength: 1.5, points: 20, taper: 'none', randomize: true }) as unknown as gsap.EaseFunction],
  ['SlowMo', SlowMo.ease.config(0.6, 0.7, false) as unknown as gsap.EaseFunction],
  ['ExpoScaleEase', ExpoScaleEase.config(1, 8) as unknown as gsap.EaseFunction],
];
$('#eases').innerHTML = eases.map(([n]) => `<div class="ease-row"><code>${n}</code><div class="ease-track"><div class="dot"></div></div></div>`).join('');
const runEases = () =>
  document.querySelectorAll<HTMLElement>('.ease-track .dot').forEach((dot, i) => {
    const track = dot.parentElement!;
    gsap.fromTo(dot, { x: 0 }, { x: track.clientWidth - 30, duration: 1.6, ease: eases[i][1] as gsap.EaseString });
  });
$('#run-eases').addEventListener('click', runEases);
runEases();

/* GSDevTools on a timeline */
const tl = gsap.timeline({ id: 'demo', repeat: -1, repeatDelay: 0.3 });
tl.from('.dt', { y: -60, opacity: 0, stagger: 0.12, ease: 'back.out(2)' })
  .to('.dt', { rotation: 180, borderRadius: '50%', stagger: 0.1, ease: 'power2.inOut' })
  .to('.dt', { y: 40, ease: 'myBounce', stagger: 0.05, duration: 1 })
  .to('.dt', { y: 0, rotation: 0, borderRadius: '9px', stagger: 0.05 });
GSDevTools.create({ animation: tl, css: { zIndex: 100 } });
