import { support } from '@lab/util';

support('#support', CSS.supports('animation-timeline: view()'), 'Scroll-driven animations', 'Content stays visible, just without the scroll effects.');
