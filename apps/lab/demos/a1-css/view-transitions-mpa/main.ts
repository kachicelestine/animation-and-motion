import { support } from '@lab/util';

support('#support', 'onpagereveal' in window && CSS.supports('selector(::view-transition)'), 'Cross-document view transitions', 'Navigation still works, without the morph.');
