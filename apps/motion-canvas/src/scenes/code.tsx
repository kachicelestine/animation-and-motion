/**
 * Scene 2: code as a first-class node. Motion Canvas diffs the text and animates insertions,
 * deletions and replacements token by token, which is why it is popular for programming videos.
 */
import { Code, LezerHighlighter, makeScene2D, Txt } from '@motion-canvas/2d';
import { createRef, DEFAULT, waitFor } from '@motion-canvas/core';
import { parser } from '@lezer/javascript';

Code.defaultHighlighter = new LezerHighlighter(parser.configure({ dialect: 'ts' }));

export default makeScene2D(function* (view) {
  view.fill('#0b0d11');
  const code = createRef<Code>();

  view.add(
    <>
      <Txt y={-400} fill="#9aa3b2" fontFamily="system-ui, sans-serif" fontSize={34} text="Code edits animate as diffs" />
      <Code
        ref={code}
        x={-620}
        offsetX={-1}
        fontSize={38}
        fontFamily="'Cascadia Code', 'JetBrains Mono', Consolas, monospace"
        code={'function tween(from: number, to: number) {\n  return from;\n}'}
      />
    </>,
  );

  yield* waitFor(0.6);
  // findFirstRange(string) builds a RegExp from the string, so pass global (/g) regex literals with * ( ) escaped.
  // [line, column]: right before the ")" of the parameter list.
  yield* code().code.insert([0, 39], ', t: number', 0.6);
  yield* code().code.replace(code().findFirstRange(/return from;/g), 'return from + (to - from) * t;', 0.8);
  yield* waitFor(0.4);

  // Dim everything except a range, then restore.
  yield* code().selection(code().findFirstRange(/\(to - from\) \* t/g), 0.6);
  yield* waitFor(0.6);
  yield* code().selection(DEFAULT, 0.6);

  yield* code().code.prepend(0.8)`const smoothstep = (t: number) => t * t * (3 - 2 * t);\n\n`;
  yield* code().code.replace(code().findFirstRange(/\* t;/g), '* smoothstep(t);', 0.8);
  yield* waitFor(1);
});
