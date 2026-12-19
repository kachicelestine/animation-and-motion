import { support } from '@lab/util';

support('#support', CSS.supports('container-type: scroll-state'), 'Scroll-state container queries', 'Snap still works; the styling reactions do not.');
