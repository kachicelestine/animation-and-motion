/** Same particle system for both canvases. Works with a normal or an offscreen 2D context. */
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function createParticles(ctx: Ctx, count = 600) {
  const ps = Array.from({ length: count }, () => ({ a: Math.random() * Math.PI * 2, r: 20 + Math.random() * 140, s: 0.3 + Math.random() * 1.2, h: 190 + Math.random() * 140 }));
  return (t: number) => {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = 'rgba(7, 9, 12, 0.25)';
    ctx.fillRect(0, 0, w, h);
    for (const p of ps) {
      const a = p.a + t * p.s;
      const r = p.r * (1 + 0.25 * Math.sin(t * 2 + p.r));
      ctx.fillStyle = `hsl(${p.h} 90% 65%)`;
      ctx.fillRect(w / 2 + Math.cos(a) * r * (w / 400), h / 2 + Math.sin(a) * r * (h / 400), 2.5, 2.5);
    }
  };
}
