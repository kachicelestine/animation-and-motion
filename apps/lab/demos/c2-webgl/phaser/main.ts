import * as Phaser from 'phaser';
import { $, fail } from '@lab/util';

class MainScene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private stars!: Phaser.Physics.Arcade.Group;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private burst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private scoreText!: Phaser.GameObjects.Text;
  private score = 0;
  private jumpQueued = false;

  constructor() { super('main'); }

  /** Draw every texture once with Graphics and bake it into the texture cache. */
  private makeTextures() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x8ab4ff).fillRoundedRect(0, 0, 32, 40, 8).fillStyle(0x0a0c12).fillCircle(11, 14, 3).fillCircle(21, 14, 3);
    g.generateTexture('player', 32, 40).clear();
    g.fillStyle(0x2b3448).fillRect(0, 0, 64, 16).fillStyle(0x3d4a66).fillRect(0, 0, 64, 4);
    g.generateTexture('ground', 64, 16).clear();
    g.fillStyle(0xffd27a);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 14, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      pts.push(new Phaser.Math.Vector2(14 + Math.cos(a) * r, 14 + Math.sin(a) * r));
    }
    g.fillPoints(pts, true).generateTexture('star', 28, 28).clear();
    g.fillStyle(0xffffff).fillCircle(4, 4, 4).generateTexture('spark', 8, 8).destroy();
  }

  create() {
    this.makeTextures();
    const { width, height } = this.scale;

    this.platforms = this.physics.add.staticGroup();
    for (let x = 0; x < width + 64; x += 64) this.platforms.create(x + 32, height - 8, 'ground');
    for (const [px, py, n] of [[0.2, 0.7, 3], [0.55, 0.52, 4], [0.82, 0.32, 3], [0.3, 0.3, 2]]) {
      for (let i = 0; i < n; i++) this.platforms.create(width * px + i * 64, height * py, 'ground');
    }

    this.player = this.physics.add.sprite(80, height - 80, 'player');
    this.player.setBounce(0.1).setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.platforms);

    this.stars = this.physics.add.group();
    this.spawnStars();
    this.physics.add.collider(this.stars, this.platforms);
    this.physics.add.overlap(this.player, this.stars, (_p, star) => this.collect(star as Phaser.Physics.Arcade.Sprite));

    this.burst = this.add.particles(0, 0, 'spark', {
      speed: { min: 80, max: 260 },
      lifespan: 600,
      scale: { start: 1.2, end: 0 },
      tint: [0xffd27a, 0xff7ab6, 0x8ab4ff],
      blendMode: 'ADD',
      emitting: false,
    });

    this.scoreText = this.add.text(16, 12, 'score 0', { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '20px', color: '#7dffb0' });
    this.keys = this.input.keyboard!.createCursorKeys();
    this.input.on('pointerdown', () => { this.jumpQueued = true; });
  }

  private spawnStars() {
    const { width } = this.scale;
    for (let i = 0; i < 8; i++) {
      const star = this.stars.create(60 + (i * (width - 120)) / 7, 20, 'star') as Phaser.Physics.Arcade.Sprite;
      star.setBounceY(Phaser.Math.FloatBetween(0.3, 0.6));
      // A looping tween on top of physics: the star pulses while it falls and rests.
      this.tweens.add({ targets: star, scale: 1.25, duration: 500 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private collect(star: Phaser.Physics.Arcade.Sprite) {
    this.burst.explode(18, star.x, star.y);
    this.tweens.killTweensOf(star);
    star.disableBody(true, true);
    this.score += 10;
    this.scoreText.setText(`score ${this.score}`);
    this.tweens.add({ targets: this.scoreText, scale: { from: 1.4, to: 1 }, duration: 300, ease: 'Back.easeOut' });
    if (this.stars.countActive(true) === 0) {
      this.cameras.main.flash(250, 138, 180, 255);
      this.stars.clear(true, true);
      this.spawnStars();
    }
  }

  update() {
    const body = this.player.body;
    const speed = 260;
    if (this.keys.left.isDown) { this.player.setVelocityX(-speed); this.player.setFlipX(true); }
    else if (this.keys.right.isDown) { this.player.setVelocityX(speed); this.player.setFlipX(false); }
    else this.player.setVelocityX(body.velocity.x * 0.85);

    const wantsJump = this.jumpQueued || Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.space);
    this.jumpQueued = false;
    if (wantsJump && body.blocked.down) {
      this.player.setVelocityY(-520);
      // Squash and stretch: a tiny tween sells the jump.
      this.tweens.add({ targets: this.player, scaleX: 0.8, scaleY: 1.2, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
    }
  }
}

try {
  const parent = $('#game');
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#0a0c12',
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 900 } } },
    scene: [MainScene],
    banner: false,
  });
  // Pause the game loop while the canvas is off screen.
  new IntersectionObserver(([e]) => { if (e.isIntersecting) game.loop.wake(); else game.loop.sleep(); }).observe(parent);
} catch (err) {
  fail('.controls', err);
}
