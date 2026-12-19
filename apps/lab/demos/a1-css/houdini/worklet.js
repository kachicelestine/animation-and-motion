/* Paint worklets run in their own scope: no DOM, no timers, just a 2D-like context. */
registerPaint('ripples', class {
  static get inputProperties() { return ['--t']; }
  paint(ctx, size, props) {
    const t = parseFloat(props.get('--t')) || 0;
    const cx = size.width / 2, cy = size.height / 2, max = Math.hypot(cx, cy);
    for (let i = 0; i < 6; i++) {
      const p = (t + i / 6) % 1;
      ctx.strokeStyle = `rgba(138, 180, 255, ${1 - p})`;
      ctx.lineWidth = 2 + 10 * (1 - p);
      ctx.beginPath();
      ctx.arc(cx, cy, p * max, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
});

registerPaint('blobs', class {
  static get inputProperties() { return ['--t', '--seed', '--blob-color']; }
  paint(ctx, size, props) {
    const t = parseFloat(props.get('--t')) || 0;
    let seed = parseFloat(props.get('--seed')) || 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = String(props.get('--blob-color')).trim() || '#8ab4ff';
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2 + t * Math.PI * 2 * (rand() > 0.5 ? 1 : -1);
      const r = 20 + rand() * 60;
      const x = size.width / 2 + Math.cos(a) * size.width * 0.32;
      const y = size.height / 2 + Math.sin(a * 1.3) * size.height * 0.3;
      ctx.globalAlpha = 0.25 + rand() * 0.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
});
