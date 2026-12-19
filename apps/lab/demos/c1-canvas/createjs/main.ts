import createjs from 'createjs-module';
import { $ } from '@lab/util';

const canvas = $<HTMLCanvasElement>('#stage');
const dpr = Math.min(devicePixelRatio, 2);
canvas.width = canvas.clientWidth * dpr;
canvas.height = canvas.clientHeight * dpr;

const stage = new createjs.Stage(canvas);
stage.scaleX = stage.scaleY = dpr;
stage.enableMouseOver(20);
const W = canvas.clientWidth, H = canvas.clientHeight;

// The Ticker drives everything; RAF mode syncs it to the display.
createjs.Ticker.timingMode = createjs.Ticker.RAF;
createjs.Ticker.addEventListener('tick', stage);

const colors = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd166', '#b48aff'];
const shapes = colors.map((color, i) => {
  const s = new createjs.Shape();
  if (i % 2) s.graphics.beginFill(color).drawPolyStar(0, 0, 45, 5, 0.5, -90);
  else s.graphics.beginFill(color).drawRoundRect(-40, -40, 80, 80, 16);
  s.x = (W / (colors.length + 1)) * (i + 1);
  s.y = H / 2;
  s.cursor = 'pointer';
  s.on('click', () => {
    createjs.Tween.get(s, { override: true })
      .to({ scaleX: 1.4, scaleY: 1.4, rotation: s.rotation + 180 }, 400, createjs.Ease.backOut)
      .to({ scaleX: 1, scaleY: 1 }, 600, createjs.Ease.elasticOut);
    $('#info').textContent = `Shape ${i + 1} clicked: a two-step tween chained with .to().to()`;
  });
  stage.addChild(s);
  return s;
});

function intro() {
  shapes.forEach((s, i) => {
    createjs.Tween.get(s, { override: true })
      .set({ y: -60, alpha: 0, rotation: 0, scaleX: 1, scaleY: 1 })
      .wait(i * 120)
      .to({ y: H / 2, alpha: 1 }, 900, createjs.Ease.bounceOut)
      .call(() => {
        // Then float forever
        createjs.Tween.get(s, { loop: true }).to({ y: H / 2 - 20 }, 1200 + i * 100, createjs.Ease.sineInOut).to({ y: H / 2 }, 1200 + i * 100, createjs.Ease.sineInOut);
      });
  });
}
intro();
$('#replay').addEventListener('click', intro);

const pauseBtn = $('#pause');
pauseBtn.addEventListener('click', () => {
  createjs.Ticker.paused = !createjs.Ticker.paused;
  pauseBtn.textContent = createjs.Ticker.paused ? 'Resume Ticker' : 'Pause Ticker';
});
