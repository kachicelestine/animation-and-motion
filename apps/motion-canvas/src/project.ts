import { makeProject } from '@motion-canvas/core';
import intro from './scenes/intro?scene';
import code from './scenes/code?scene';

export default makeProject({
  scenes: [intro, code],
});
