import { $, fitCanvas, info } from '@lab/util';
import { HOW_TO_ENABLE, drawElement, enableLayout, features, onPaint, renderSupportTable } from '../html-in-canvas';

const canvas = $<HTMLCanvasElement>('#c');
const card = $<HTMLFormElement>('#card');
const effectSel = $<HTMLSelectElement>('#effect');
const stats = $('#stats');

renderSupportTable($('#support-table'));

// The form works the same whether the canvas draws it or it is ordinary DOM.
card.addEventListener('submit', (e) => e.preventDefault());
let clicks = 0;
$('#count').addEventListener('click', () => { clicks++; $('#count').textContent = `Clicked ${clicks} time${clicks === 1 ? '' : 's'}`; });
$<HTMLInputElement>('#name').addEventListener('input', (e) => { $('#name-out').textContent = (e.target as HTMLInputElement).value || '…'; });
$<HTMLInputElement>('#hue').addEventListener('input', (e) => card.style.setProperty('--hue', (e.target as HTMLInputElement).value));
const bold = $<HTMLInputElement>('#bold');
const syncBold = () => $('.hic-title').classList.toggle('bold', bold.checked);
bold.addEventListener('change', syncBold);
syncBold();

if (!features.drawElementImage) {
  // No HTML-in-Canvas: children of a canvas are fallback content and never shown, so move the
  // form out of the canvas and show it as ordinary DOM.
  info('.demo-header', HOW_TO_ENABLE);
  $('#fallback').append(card);
  canvas.hidden = true;
  effectSel.disabled = true;
  stats.textContent = 'HTML-in-Canvas unavailable: showing plain DOM';
} else {
  enableLayout(canvas);
  const ctx = canvas.getContext('2d')!;
  let dpr = 1;
  fitCanvas(canvas, 2, (_w, _h, ratio) => { dpr = ratio; });
  const start = performance.now();

  const draw = () => {
    const t = (performance.now() - start) / 1000;
    const w = canvas.width / dpr, h = canvas.height / dpr;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const x = (w - cw) / 2, y = (h - ch) / 2 - (effectSel.value === 'reflection' ? 50 : 0);
    ctx.reset();
    ctx.scale(dpr, dpr); // draw in CSS pixels

    switch (effectSel.value) {
      case 'wobble': {
        // Canvas transforms apply to the element image like any other drawing.
        ctx.translate(w / 2, h / 2);
        ctx.rotate(Math.sin(t * 1.3) * 0.08);
        ctx.transform(1, 0, Math.sin(t * 0.9) * 0.15, 1, 0, 0);
        ctx.scale(1 + Math.sin(t * 2.1) * 0.03, 1 + Math.cos(t * 1.7) * 0.03);
        drawElement(ctx, card, -cw / 2, -ch / 2);
        break;
      }
      case 'reflection': {
        drawElement(ctx, card, x, y);
        // A mirrored copy below, faded out with a gradient.
        ctx.save();
        ctx.translate(0, (y + ch) * 2 + 8);
        ctx.scale(1, -1);
        ctx.globalAlpha = 0.35;
        drawElement(ctx, card, x, y);
        ctx.restore();
        const fade = ctx.createLinearGradient(0, y + ch, 0, y + ch * 1.6);
        fade.addColorStop(0, 'rgba(11,13,19,0)');
        fade.addColorStop(1, 'rgba(11,13,19,1)');
        ctx.fillStyle = fade;
        ctx.fillRect(0, y + ch + 4, w, ch);
        // The reflection must not steal clicks: draw the real one last so it owns hit testing.
        drawElement(ctx, card, x, y);
        break;
      }
      case 'slices': {
        // Horizontal strips of the element, each shifted by a different amount.
        const strips = 12;
        for (let i = 0; i < strips; i++) {
          const sy = (ch / strips) * i;
          const shift = Math.sin(t * 6 + i * 1.7) * 14 * Math.max(0, Math.sin(t * 1.5));
          ctx.save();
          ctx.beginPath();
          ctx.rect(x + shift - 40, y + sy, cw + 80, ch / strips + 0.5);
          ctx.clip();
          drawElement(ctx, card, x + shift, y);
          ctx.restore();
        }
        break;
      }
      default:
        drawElement(ctx, card, x, y);
    }
  };

  // Redraw on the canvas paint event (fired when the form changes: typing, the spinner, hover…)
  // and every frame while an animated effect is selected.
  const painter = onPaint(canvas, draw, () => effectSel.value !== 'none' && effectSel.value !== 'reflection');
  effectSel.addEventListener('change', () => painter.kick());
  stats.textContent = features.requestPaint ? 'redrawing on canvas paint events' : 'redrawing every animation frame (no requestPaint)';
}
