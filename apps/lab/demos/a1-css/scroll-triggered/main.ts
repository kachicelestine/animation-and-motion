import { support } from '@lab/util';

const native = CSS.supports('timeline-trigger-name: --t');
support('#support', native, 'Native CSS scroll triggers', 'Running the IntersectionObserver fallback instead (same visual result).');

if (!native) {
  document.documentElement.classList.add('fallback');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) {
          el.classList.remove('out');
          el.classList.add('in');
          if (el.classList.contains('once')) io.unobserve(el);
        } else if (el.classList.contains('in')) {
          el.classList.replace('in', 'out');
        }
      }
    },
    { rootMargin: '-15% 0px -15% 0px' },
  );
  document.querySelectorAll('.trig').forEach((el) => io.observe(el));
}
