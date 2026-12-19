import { Core, Renderer, Transition } from '@unseenco/taxi';
import gsap from 'gsap';
import { $ } from '@lab/util';

// Taxi types done() as Function, so reuse its own parameter types.
type LeaveProps = Parameters<Transition['onLeave']>[0];
type EnterProps = Parameters<Transition['onEnter']>[0];

const log = (msg: string) => { $('#log').textContent = msg; };

/* Transitions: how to get from one page to the next */
class Fade extends Transition {
  onLeave({ from, done }: LeaveProps) {
    log('Fade.onLeave');
    gsap.to(from, { opacity: 0, y: -20, duration: 0.3, onComplete: () => done() });
  }
  onEnter({ to, done }: EnterProps) {
    scrollTo(0, 0);
    log('Fade.onEnter');
    gsap.from(to, { opacity: 0, y: 20, duration: 0.45, ease: 'power3.out', onComplete: () => done() });
  }
}

class Wipe extends Transition {
  onLeave({ done }: LeaveProps) {
    log('Wipe.onLeave');
    gsap.fromTo('.wipe', { scaleY: 0, transformOrigin: 'bottom' }, { scaleY: 1, duration: 0.45, ease: 'power3.in', onComplete: () => done() });
  }
  onEnter({ done }: EnterProps) {
    scrollTo(0, 0);
    log('Wipe.onEnter');
    gsap.fromTo('.wipe', { scaleY: 1, transformOrigin: 'top' }, { scaleY: 0, duration: 0.55, ease: 'power3.out', onComplete: () => done() });
  }
}

/* Renderers: what a type of page does when it arrives */
class HomeRenderer extends Renderer {
  onEnterCompleted() {
    gsap.from('.hero.home', { scale: 0.85, duration: 0.7, ease: 'back.out(2)' });
  }
}
class AboutRenderer extends Renderer {
  onEnterCompleted() {
    gsap.from('.cards .card', { y: 30, opacity: 0, stagger: 0.08, duration: 0.5 });
  }
}

const taxi = new Core({
  renderers: { default: HomeRenderer, home: HomeRenderer, about: AboutRenderer },
  transitions: { default: Fade, wipe: Wipe },
  enablePrefetch: 'hover',
  allowInterruption: false,
});

let finished = 0;
taxi.on('NAVIGATE_END', () => log(`NAVIGATE_END · transition #${++finished} finished`));
