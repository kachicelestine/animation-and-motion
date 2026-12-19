/**
 * Scene 1: the generator IS the timeline. Each `yield*` waits for an animation to finish,
 * `all()` runs animations in parallel, `sequence()` staggers them, and `waitUntil('name')`
 * pauses until a time event you can drag in the editor's timeline (no code change needed).
 * Signals make properties reactive: the label and the arrow follow the shapes automatically.
 */
import { Circle, Line, makeScene2D, Rect, Txt } from '@motion-canvas/2d';
import { all, createRef, createSignal, easeInOutCubic, easeOutBack, makeRef, sequence, waitFor, waitUntil } from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  view.fill('#0b0d11');

  const radius = createSignal(80);
  const circle = createRef<Circle>();
  const box = createRef<Rect>();
  const dots: Circle[] = [];

  view.add(
    <>
      <Txt y={-400} fill="#9aa3b2" fontFamily="system-ui, sans-serif" fontSize={34} text="Generators are the timeline · signals keep things in sync" />
      {/* Points are functions of the shapes' positions: the arrow updates on its own. */}
      <Line
        points={[() => circle().position(), () => box().position()]}
        startOffset={() => radius() + 16}
        endOffset={110}
        stroke="#475066"
        lineWidth={6}
        lineDash={[20, 12]}
        endArrow
        arrowSize={18}
      />
      <Circle ref={circle} x={-360} size={() => radius() * 2} fill="#8ab4ff" />
      <Rect ref={box} x={360} size={160} radius={24} fill="#ff7ab6" />
      <Txt
        y={280}
        fill="#e7e9ee"
        fontFamily="ui-monospace, Consolas, monospace"
        fontSize={36}
        text={() => `radius ${radius().toFixed(0)}  ·  area ${Math.round(Math.PI * radius() ** 2)}`}
      />
      {Array.from({ length: 12 }, (_, i) => (
        <Circle ref={makeRef(dots, i)} x={-440 + i * 80} y={380} size={28} fill="#7dffb0" scale={0} />
      ))}
    </>,
  );

  yield* waitUntil('grow'); // drag the "grow" marker in the timeline to retime this beat
  yield* radius(160, 1, easeOutBack);
  yield* all(circle().position.y(-120, 0.8), box().position.y(120, 0.8), box().rotation(180, 0.8));

  yield* waitUntil('swap');
  yield* all(circle().position.x(360, 1, easeInOutCubic), box().position.x(-360, 1, easeInOutCubic));

  // Stagger: start each dot 0.06 s after the previous one.
  yield* sequence(0.06, ...dots.map((d) => d.scale(1, 0.4, easeOutBack)));
  yield* waitFor(0.3);
  yield* all(
    radius(80, 0.8),
    circle().position([-360, 0], 0.8),
    box().position([360, 0], 0.8),
    box().rotation(0, 0.8),
    sequence(0.04, ...dots.map((d) => d.scale(0, 0.3))),
  );
});
