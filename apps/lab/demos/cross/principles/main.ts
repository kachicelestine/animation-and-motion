/**
 * X.5 The 12 principles. Each principle is a tiny scene played with the Web Animations API,
 * once with the principle applied (on) and once without (off).
 */
import { $, reducedMotion } from '@lab/util';

type Principle = {
  title: string;
  on: string; // button label when the principle is applied
  off: string;
  desc: string;
  html: string;
  play: (stage: HTMLElement, on: boolean) => void | Promise<void>;
};

const q = <T extends HTMLElement = HTMLElement>(stage: HTMLElement, sel: string) => $<T>(sel, stage);
const EASE_IN = 'cubic-bezier(.55, 0, 1, .45)';
const EASE_OUT = 'cubic-bezier(0, .55, .45, 1)';
const EASE_IN_OUT = 'cubic-bezier(.65, 0, .35, 1)';

const principles: Principle[] = [
  {
    title: 'Squash & stretch',
    on: 'with squash & stretch', off: 'rigid',
    desc: 'Things deform as they speed up and hit things, keeping their volume (scaleX = 1 / scaleY). It tells the eye the object is soft and how hard the impact was. In UI: a button that squashes slightly on press.',
    html: '<div class="floor"></div><div class="ball"></div>',
    play(stage, on) {
      const s = (x: number, y: number) => (on ? ` scale(${x}, ${y})` : '');
      q(stage, '.ball').animate(
        [
          { transform: `translateY(-110px)${s(1, 1)}`, easing: EASE_IN },
          { transform: `translateY(-10px)${s(0.85, 1.18)}`, offset: 0.43, easing: 'linear' },
          { transform: `translateY(0)${s(1.35, 0.65)}`, offset: 0.5, easing: 'linear' },
          { transform: `translateY(-10px)${s(0.9, 1.12)}`, offset: 0.57, easing: EASE_OUT },
          { transform: `translateY(-110px)${s(1, 1)}` },
        ],
        { duration: 1100, iterations: 3 },
      );
    },
  },
  {
    title: 'Anticipation',
    on: 'with anticipation', off: 'no wind-up',
    desc: 'A small move in the opposite direction before the main action prepares the viewer for it. In UI: a card that dips a few pixels before it flies off, or a drawer that pulls back before it opens.',
    html: '<div class="floor"></div><div class="sq" style="left: 30px; bottom: 24px"></div>',
    play(stage, on) {
      const frames = on
        ? [
            { transform: 'translateX(0) scale(1, 1)', easing: EASE_IN_OUT },
            { transform: 'translateX(-20px) scale(1.12, .84)', offset: 0.3 },
            { transform: 'translateX(-20px) scale(1.12, .84)', offset: 0.42, easing: EASE_IN_OUT },
            { transform: 'translateX(205px) scale(.94, 1.06)', offset: 0.8, easing: EASE_OUT },
            { transform: 'translateX(190px) scale(1, 1)' },
          ]
        : [
            { transform: 'translateX(0)' },
            { transform: 'translateX(0)', offset: 0.42, easing: EASE_IN_OUT },
            { transform: 'translateX(190px)' },
          ];
      q(stage, '.sq').animate(frames, { duration: 1300, fill: 'both' });
    },
  },
  {
    title: 'Staging',
    on: 'staged', off: 'everything moves',
    desc: 'Present one idea at a time so it reads at once. When something important changes, the rest steps back. In UI: dim the page behind a dialog; animate only the element the user should look at.',
    html: '<div class="row6">' + Array.from({ length: 6 }, (_, i) => `<div class="sq small${i === 3 ? ' hero' : ''}"></div>`).join('') + '</div>',
    play(stage, on) {
      stage.querySelectorAll<HTMLElement>('.sq').forEach((el, i) => {
        const hero = i === 3;
        const peak = on
          ? hero ? { transform: 'translateY(-14px) scale(1.6)', opacity: 1 } : { transform: 'scale(.9)', opacity: 0.25 }
          : { transform: `translateY(${-6 - ((i * 7) % 12)}px) scale(1.25) rotate(${i % 2 ? 12 : -12}deg)`, opacity: 1 };
        el.animate([{ transform: 'none', opacity: 1 }, { ...peak, offset: 0.25 }, { ...peak, offset: 0.75 }, { transform: 'none', opacity: 1 }], {
          duration: 2000, easing: EASE_IN_OUT, delay: on ? 0 : i * 40,
        });
      });
    },
  },
  {
    title: 'Straight ahead & pose to pose',
    on: 'pose to pose', off: 'straight ahead',
    desc: 'Pose to pose: plan the key poses and let the computer fill the frames in between (keyframes and easing). Straight ahead: compute each frame from the previous one (a simulation): more spontaneous, less predictable. Replay straight ahead: the path changes every time.',
    html: '<div class="leaf"></div>',
    play(stage, on) {
      const leaf = q(stage, '.leaf');
      if (on) {
        leaf.animate(
          [
            { transform: 'translate(0, 0) rotate(-20deg)' },
            { transform: 'translate(70px, 35px) rotate(30deg)' },
            { transform: 'translate(-30px, 75px) rotate(-25deg)' },
            { transform: 'translate(50px, 115px) rotate(20deg)' },
            { transform: 'translate(0, 130px) rotate(0deg)' },
          ],
          { duration: 2400, easing: EASE_IN_OUT, fill: 'both' },
        );
      } else {
        // Simulate: each frame = previous frame + gravity, drag and a random gust.
        let x = 0, y = 0, vx = 0, vy = 0, a = -20;
        const frames: Keyframe[] = [];
        for (let i = 0; i < 72; i++) {
          vx += (Math.random() - 0.5) * 60 - vx * 0.08;
          vy += 9 - vy * 0.25;
          x = Math.max(-110, Math.min(110, x + vx * 0.033));
          y = Math.min(130, y + vy * 0.033);
          a += vx * 0.05;
          frames.push({ transform: `translate(${x}px, ${y}px) rotate(${a}deg)` });
        }
        leaf.animate(frames, { duration: 2400, easing: 'linear', fill: 'both' });
      }
    },
  },
  {
    title: 'Follow through & overlapping action',
    on: 'parts settle after', off: 'everything stops together',
    desc: 'When a body stops, its loose parts keep moving and settle a little later. Different parts move on slightly different timings. In UI: a sheet slides in and its content arrives a moment later; an icon\'s badge swings when the icon stops.',
    html: '<div class="cart"><div class="tag"></div></div>',
    play(stage, on) {
      q(stage, '.cart').animate([{ transform: 'translateX(0)', easing: EASE_IN_OUT }, { transform: 'translateX(170px)', offset: 0.55 }, { transform: 'translateX(170px)' }], { duration: 1600, fill: 'both' });
      if (on) {
        q(stage, '.tag').animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(28deg)', offset: 0.2 }, // lags behind as the cart accelerates
            { transform: 'rotate(0)', offset: 0.42 },
            { transform: 'rotate(-38deg)', offset: 0.62 }, // swings on when the cart stops
            { transform: 'rotate(18deg)', offset: 0.75 },
            { transform: 'rotate(-8deg)', offset: 0.87 },
            { transform: 'rotate(0)' },
          ],
          { duration: 1600, easing: 'ease-in-out' },
        );
      }
    },
  },
  {
    title: 'Slow in & slow out',
    on: 'eased', off: 'linear',
    desc: 'Real objects accelerate and decelerate. Linear motion starts and stops abruptly and looks mechanical. In UI: ease-out to enter, ease-in to leave, ease-in-out to move within the screen.',
    html: '<div class="track"></div><div class="dot"></div>',
    play(stage, on) {
      const w = stage.clientWidth - 50;
      q(stage, '.dot').animate([{ transform: 'translateX(0)' }, { transform: `translateX(${w}px)` }], { duration: 1200, easing: on ? EASE_IN_OUT : 'linear', direction: 'alternate', iterations: 4 });
    },
  },
  {
    title: 'Arcs',
    on: 'arc', off: 'straight line',
    desc: 'Natural motion follows curves. Animate x and y with different easings (here ease-in on x, ease-out on y, on two nested elements) and a straight path becomes an arc. CSS offset-path can also move along any curve.',
    html: '<div class="arc-x"><div class="arc-y"></div></div>',
    play(stage, on) {
      const w = stage.clientWidth - 80;
      const opts = { duration: 1400, direction: 'alternate' as const, iterations: 4 };
      q(stage, '.arc-x').animate([{ transform: 'translateX(0)' }, { transform: `translateX(${w}px)` }], { ...opts, easing: on ? 'cubic-bezier(.12, 0, .39, 0)' : EASE_IN_OUT });
      q(stage, '.arc-y').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110px)' }], { ...opts, easing: on ? 'cubic-bezier(.61, 1, .88, 1)' : EASE_IN_OUT });
    },
  },
  {
    title: 'Secondary action',
    on: 'with secondary action', off: 'primary only',
    desc: 'A smaller action that supports the main one adds life without stealing focus. The main action here is the badge appearing; the bell\'s wiggle is the secondary action that draws the eye to it.',
    html: '<div class="bell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a1 1 0 0 1 1 1v1.1A6 6 0 0 1 18 10v4l2 3H4l2-3v-4a6 6 0 0 1 5-5.9V3a1 1 0 0 1 1-1zm-2 17h4a2 2 0 0 1-4 0z"/></svg><div class="badge">3</div></div>',
    play(stage, on) {
      q(stage, '.badge').animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 400, delay: 150, easing: EASE_OUT, fill: 'both' });
      if (on) {
        q(stage, '.bell').animate(
          ['0', '16deg', '-13deg', '9deg', '-5deg', '2deg', '0'].map((r) => ({ transform: `rotate(${r})` })),
          { duration: 800, easing: 'ease-in-out' },
        );
      }
    },
  },
  {
    title: 'Timing',
    on: 'heavy', off: 'light',
    desc: 'The number of frames an action takes gives it weight. Light things fall fast and bounce; heavy things land hard, barely bounce and shake what they hit. In UI, small elements move fast (150–250 ms) and large panels slower (300–500 ms).',
    html: '<div class="floor"></div><div class="sq" style="left: calc(50% - 22px); bottom: 24px"></div>',
    play(stage, on) {
      const box = q(stage, '.sq');
      if (on) {
        box.animate(
          [
            { transform: 'translateY(-120px)', easing: 'cubic-bezier(.6, 0, 1, 1)' },
            { transform: 'translateY(0) scale(1.15, .85)', offset: 0.55, easing: EASE_OUT },
            { transform: 'translateY(-4px) scale(1, 1)', offset: 0.7, easing: EASE_IN },
            { transform: 'translateY(0)' },
          ],
          { duration: 900, fill: 'both' },
        );
        stage.animate(['0', '-3px', '3px', '-2px', '0'].map((y) => ({ transform: `translateY(${y})` })), { duration: 260, delay: 495 });
      } else {
        box.animate(
          [
            { transform: 'translateY(-120px)', easing: EASE_IN },
            { transform: 'translateY(0)', offset: 0.35, easing: EASE_OUT },
            { transform: 'translateY(-50px)', offset: 0.55, easing: EASE_IN },
            { transform: 'translateY(0)', offset: 0.72, easing: EASE_OUT },
            { transform: 'translateY(-16px)', offset: 0.85, easing: EASE_IN },
            { transform: 'translateY(0)' },
          ],
          { duration: 900, fill: 'both' },
        );
      }
    },
  },
  {
    title: 'Exaggeration',
    on: 'exaggerated', off: 'realistic',
    desc: 'Push motion past realism so the message gets through. A realistic 3 px shake goes unnoticed; a clear shake says "wrong password" at a glance. Keep it short, and don\'t exaggerate everything or nothing stands out.',
    html: '<div class="field">••••••••</div>',
    play(stage, on) {
      const xs = on ? [0, -18, 15, -11, 8, -4, 0] : [0, 3, -3, 2, -2, 0];
      q(stage, '.field').animate(
        xs.map((x, i) => ({ transform: `translateX(${x}px)${on ? ` rotate(${x * 0.15}deg)` : ''}`, borderColor: on && i > 0 && i < xs.length - 1 ? '#ff6b6b' : '#475066' })),
        { duration: on ? 520 : 300, easing: 'ease-in-out' },
      );
    },
  },
  {
    title: 'Solid drawing',
    on: 'in 3D', off: 'flat',
    desc: 'Give things volume and a consistent space: perspective, light, depth. The flat flip squeezes a 2D card; the solid flip turns it through 3D space with perspective and shading.',
    html: '<div class="flip"><div class="face front">front</div><div class="face back">back</div><div class="shade"></div></div>',
    async play(stage, on) {
      const card = q(stage, '.flip');
      card.classList.toggle('flat', !on);
      const front = q(stage, '.front');
      const back = q(stage, '.back');
      if (on) {
        back.style.visibility = '';
        card.animate([{ transform: 'perspective(500px) rotateY(0)' }, { transform: 'perspective(500px) rotateY(180deg)', offset: 0.45 }, { transform: 'perspective(500px) rotateY(180deg)', offset: 0.55 }, { transform: 'perspective(500px) rotateY(360deg)' }], { duration: 2000, easing: EASE_IN_OUT });
        q(stage, '.shade').animate([{ opacity: 0 }, { opacity: 0.35, offset: 0.22 }, { opacity: 0, offset: 0.45 }, { opacity: 0, offset: 0.55 }, { opacity: 0.35, offset: 0.77 }, { opacity: 0 }], { duration: 2000, easing: EASE_IN_OUT });
      } else {
        const half = (from: number, to: number, ease: string) => card.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], { duration: 450, easing: ease }).finished;
        for (const showBack of [true, false]) {
          await half(1, 0, EASE_IN);
          front.style.visibility = showBack ? 'hidden' : '';
          back.style.visibility = showBack ? 'visible' : 'hidden';
          await half(0, 1, EASE_OUT);
          if (showBack) await new Promise((r) => setTimeout(r, 200));
        }
      }
    },
  },
  {
    title: 'Appeal',
    on: 'with character', off: 'mechanical',
    desc: 'Motion with personality is pleasant to watch: here, staggered timing, overshoot, squash and colour. Appeal is the sum of the other eleven principles. Use it where it helps (loading, success, onboarding), not on every control.',
    html: '<div class="loader"></div>',
    play(stage, on) {
      const box = q(stage, '.loader');
      if (!on) {
        box.innerHTML = '<div class="spinner"></div>';
        box.firstElementChild!.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 900, iterations: 3, easing: 'linear' });
        return;
      }
      box.innerHTML = '<div class="d"></div><div class="d"></div><div class="d"></div>';
      box.querySelectorAll<HTMLElement>('.d').forEach((d, i) =>
        d.animate(
          [
            { transform: 'translateY(0) scale(1.3, .7)', easing: EASE_OUT },
            { transform: 'translateY(-34px) scale(.9, 1.1)', offset: 0.45, easing: EASE_IN },
            { transform: 'translateY(0) scale(1.3, .7)', offset: 0.9 },
            { transform: 'translateY(0) scale(1, 1)' },
          ],
          { duration: 700, delay: i * 120, iterations: 4 },
        ),
      );
    },
  },
];

// ─── Cards ──────────────────────────────────────────────────────────────────────────────────
const host = $('#cards');
type Card = { p: Principle; stage: HTMLElement; btn: HTMLButtonElement; on: boolean; replay: () => void };
const cards: Card[] = principles.map((p, i) => {
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = `
    <h2><span class="p-num">${i + 1}</span>${p.title}</h2>
    <div class="p-stage" tabindex="0" role="button" aria-label="Replay ${p.title}">${p.html}</div>
    <div class="row p-toggle"><button class="btn" aria-pressed="true"></button><span class="desc">click the stage to replay</span></div>
    <p class="desc">${p.desc}</p>`;
  host.append(card);
  const stage = $('.p-stage', card);
  const btn = $<HTMLButtonElement>('button', card);
  const c: Card = {
    p, stage, btn, on: true,
    replay() {
      // Cancel whatever is running in this stage, then play the chosen version.
      stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      stage.querySelectorAll<HTMLElement>('[style*="visibility"]').forEach((el) => (el.style.visibility = ''));
      // A cancelled animation rejects its .finished promise (AbortError): expected when replaying mid-flip.
      Promise.resolve(p.play(stage, c.on)).catch((e) => { if (!(e instanceof DOMException && e.name === 'AbortError')) throw e; });
    },
  };
  const label = () => {
    btn.textContent = c.on ? `On: ${p.on}` : `Off: ${p.off}`;
    btn.setAttribute('aria-pressed', String(c.on));
  };
  label();
  btn.addEventListener('click', () => { c.on = !c.on; label(); c.replay(); });
  stage.addEventListener('click', () => c.replay());
  stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.replay(); } });
  return c;
});

// Play each card once when it first scrolls into view (unless the user prefers reduced motion).
if (!reducedMotion()) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      cards.find((c) => c.stage === e.target)?.replay();
    }
  }, { threshold: 0.6 });
  cards.forEach((c) => io.observe(c.stage));
}

const setAll = (on: boolean) => cards.forEach((c) => { c.on = on; c.btn.textContent = on ? `On: ${c.p.on}` : `Off: ${c.p.off}`; c.btn.setAttribute('aria-pressed', String(on)); c.replay(); });
$('#play-all').addEventListener('click', () => cards.forEach((c) => c.replay()));
$('#all-off').addEventListener('click', () => setAll(false));
$('#all-on').addEventListener('click', () => setAll(true));
