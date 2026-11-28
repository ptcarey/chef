import Phaser from 'phaser';
import { burger } from '../data/burger';
import type { Caught, Heat, ItemId, LevelDef, Recipe } from '../data/types';
import { applyGrill, applyHammer, isRoundComplete, satisfied } from '../logic/kitchen';
import { buildSchedule, type Slot } from '../logic/schedule';
import { drawItem, drawTrolley, emojiText, fitImage, iconButton, label, popup, reduceMotion, TROLLEY_W } from '../game/art';
import { isMuted, sfx, toggleMute } from '../game/sfx';
import { setSafePoint } from '../game/updater';
import { BELT_LEFT, BELT_RIGHT, BELT_W, C, H, LANE_W, W, laneOf, laneX } from '../game/theme';

const TROLLEY_Y = 960; // middle of the basket opening
// Half the basket width that counts as a catch. Smaller than half a lane, so the
// trolley can sit between lanes and dodge.
const CATCH_HALF = 86;
const ITEM_SIZE = 104;
const HEAT_LOOK: Record<Heat, { face: string; flames: string }> = {
  low: { face: '🥶', flames: '🔥' },
  medium: { face: '😋', flames: '🔥🔥' },
  high: { face: '🥵', flames: '🔥🔥🔥' },
};

interface Moving {
  obj: Phaser.GameObjects.Container;
  slot: Slot;
  done: boolean;
}

export class PlayScene extends Phaser.Scene {
  private recipe: Recipe = burger;
  private level!: LevelDef;
  private schedule: Slot[] = [];
  private caught: Caught[] = [];
  private moving: Moving[] = [];
  private t = 0;
  private nextSlot = 0;
  private running = false;
  private finished = false;
  private grillDone = false;
  private speed = 0;
  private trolley!: Phaser.GameObjects.Container;
  private contents!: Phaser.GameObjects.Container;
  private targetX = W / 2;
  private belt!: Phaser.GameObjects.TileSprite;
  private ticks = new Map<ItemId, Phaser.GameObjects.Container>();
  private progress!: Phaser.GameObjects.Graphics;
  private hint?: Phaser.GameObjects.Container;

  constructor() {
    super('Play');
  }

  init(data: { levelId?: number }) {
    this.level = this.recipe.levels.find((l) => l.id === data.levelId) ?? this.recipe.levels[0];
    this.schedule = buildSchedule(this.recipe, this.level, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
    this.caught = [];
    this.moving = [];
    this.t = 0;
    this.nextSlot = 0;
    this.running = false;
    this.finished = false;
    this.grillDone = false;
    this.speed = this.level.beltSpeed;
    this.targetX = W / 2;
    this.ticks = new Map();
    this.hint = undefined;
  }

  create() {
    setSafePoint(false); // never reload mid-round
    this.drawBackground();

    // Food piles up in the basket opening, drawn in front so it is easy to see.
    this.contents = this.add.container(0, 0);
    this.trolley = this.add.container(W / 2, TROLLEY_Y, [drawTrolley(this), this.contents]).setDepth(20);

    this.drawHud();
    this.showHint();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.steer(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => p.isDown && this.steer(p));

    this.intro();
  }

  private steer(p: Phaser.Input.Pointer) {
    if (p.y < 190) return; // leave the top bar for buttons
    this.targetX = Phaser.Math.Clamp(p.x, BELT_LEFT + TROLLEY_W / 2 - 20, BELT_RIGHT - TROLLEY_W / 2 + 20);
    if (this.hint) {
      const h = this.hint;
      this.hint = undefined;
      this.tweens.add({ targets: h, alpha: 0, duration: 300, onComplete: () => h.destroy() });
    }
  }

  private drawBackground() {
    const g = this.add.graphics();
    g.fillStyle(C.bg, 1).fillRect(0, 0, W, H);

    // Moving belt surface: rubber seams plus chevrons on the lane lines.
    const TH = 240;
    const tex = this.add.graphics();
    tex.fillStyle(0x3d4250, 1).fillRect(0, 0, BELT_W, TH);
    for (const y of [0, TH / 2]) {
      tex.fillStyle(0x4b5163, 1).fillRect(0, y, BELT_W, 6);
      tex.fillStyle(0x2f333d, 1).fillRect(0, y + 6, BELT_W, 3);
    }
    tex.fillStyle(0xf3e3c3, 0.55);
    for (const x of [LANE_W, LANE_W * 2]) {
      for (const y0 of [TH / 2 - 16]) {
        tex.fillPoints(
          [
            new Phaser.Geom.Point(x - 20, y0),
            new Phaser.Geom.Point(x, y0 + 18),
            new Phaser.Geom.Point(x + 20, y0),
            new Phaser.Geom.Point(x + 20, y0 + 13),
            new Phaser.Geom.Point(x, y0 + 31),
            new Phaser.Geom.Point(x - 20, y0 + 13),
          ],
          true,
        );
      }
    }
    tex.generateTexture('belt', BELT_W, TH);
    tex.destroy();
    this.belt = this.add.tileSprite(BELT_LEFT + BELT_W / 2, H / 2, BELT_W, H, 'belt');

    // Fixed frame: hazard stripes, teal rails, bolts and orange brackets.
    const f = this.add.graphics().setDepth(5);
    const stripe = 16;
    for (const x0 of [BELT_LEFT - stripe, BELT_RIGHT]) {
      f.fillStyle(C.yellow, 1).fillRect(x0, 0, stripe, H);
      f.fillStyle(0x1d1f24, 1);
      for (let y = -stripe; y < H; y += 36) {
        f.fillPoints(
          [
            new Phaser.Geom.Point(x0, y + 16),
            new Phaser.Geom.Point(x0 + stripe, y),
            new Phaser.Geom.Point(x0 + stripe, y + 16),
            new Phaser.Geom.Point(x0, y + 32),
          ],
          true,
        );
      }
    }
    const railW = BELT_LEFT - stripe;
    for (const x0 of [0, BELT_RIGHT + stripe]) {
      f.fillStyle(0x0b4f49, 1).fillRect(x0, 0, railW, H);
      f.fillStyle(C.teal, 1).fillRect(x0 + 4, 0, railW - 8, H);
      f.fillStyle(0x6fd8cb, 1).fillRect(x0 + 8, 0, 5, H);
      for (let y = 60; y < H; y += 160) {
        f.fillStyle(0x1d1f24, 1).fillCircle(x0 + railW / 2, y, 8);
        f.fillStyle(C.yellow, 1).fillCircle(x0 + railW / 2, y, 5);
      }
      for (let y = 300; y < H; y += 420) {
        f.fillStyle(0x1d1f24, 1).fillRoundedRect(x0 - 2, y - 40, railW + 4, 80, 10);
        f.fillStyle(0xff7a1a, 1).fillRoundedRect(x0 + 2, y - 36, railW - 4, 72, 8);
        f.fillStyle(0x1d1f24, 1).fillCircle(x0 + railW / 2, y, 9);
        f.fillStyle(0xb8c0c8, 1).fillCircle(x0 + railW / 2, y, 6);
      }
    }
  }

  private drawHud() {
    const g = this.add.graphics().setDepth(30);
    g.fillStyle(C.ink, 1).fillRoundedRect(16, 22, W - 32, 150, 34);
    g.fillStyle(C.panel, 1).fillRoundedRect(16, 16, W - 32, 150, 34);
    g.lineStyle(5, C.ink, 1).strokeRoundedRect(16, 16, W - 32, 150, 34);

    const req = this.recipe.required;
    const span = 360;
    req.forEach((id, i) => {
      const x = W / 2 - span / 2 + (span / (req.length - 1)) * i;
      const def = this.recipe.items[id];
      drawItem(this, x, 76, def, 50, 'cooked').setDepth(31);
      const tick = this.add.container(x + 20, 100, [
        this.add.circle(0, 0, 17, C.teal).setStrokeStyle(3, C.ink),
        label(this, 0, 1, '✓', 26, '#FFFFFF'),
      ]);
      tick.setDepth(32).setScale(0);
      this.ticks.set(id, tick);
    });

    this.progress = this.add.graphics().setDepth(31);
    this.drawProgress(0);

    iconButton(this, 74, 90, '🏠', () => this.scene.start('Menu'), 84).container.setDepth(33);
    const mute = iconButton(this, W - 74, 90, isMuted() ? '🔇' : '🔊', () => {
      mute.text.setText(toggleMute() ? '🔇' : '🔊');
    }, 84);
    mute.container.setDepth(33);
  }

  private drawProgress(f: number) {
    const x = W / 2 - 210;
    this.progress.clear();
    this.progress.fillStyle(0xe8dcc4, 1).fillRoundedRect(x, 136, 420, 14, 7);
    this.progress.fillStyle(C.orange, 1).fillRoundedRect(x, 136, Math.max(14, 420 * f), 14, 7);
  }

  private showHint() {
    const hand = emojiText(this, 0, 0, '👆', 64);
    const l = label(this, -90, 0, '◀', 44, C.inkCss);
    const r = label(this, 90, 0, '▶', 44, C.inkCss);
    this.hint = this.add.container(W / 2, 1240, [l, r, hand]).setDepth(25);
    this.tweens.add({ targets: hand, x: 50, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private intro() {
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.45).setDepth(40);
    const g = this.add.graphics();
    g.fillStyle(C.ink, 1).fillRoundedRect(-300, -170, 600, 360, 40);
    g.fillStyle(C.white, 1).fillRoundedRect(-300, -180, 600, 360, 40);
    g.lineStyle(6, C.ink, 1).strokeRoundedRect(-300, -180, 600, 360, 40);
    const parts: Phaser.GameObjects.GameObject[] = [g, emojiText(this, 0, -110, '🍔', 80)];
    const req = this.recipe.required;
    req.forEach((id, i) => {
      const x = -225 + (450 / (req.length - 1)) * i;
      parts.push(drawItem(this, x, 20, this.recipe.items[id], 72, 'cooked'));
    });
    parts.push(label(this, 0, 120, this.level.name, 48, C.orangeCss));
    const card = this.add.container(W / 2, 560, parts).setDepth(41).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 350, ease: 'Back.easeOut' });

    const steps = ['3', '2', '1', 'Go!'];
    steps.forEach((s, i) => {
      this.time.delayedCall(2200 + i * 650, () => {
        if (i === 0) this.tweens.add({ targets: card, alpha: 0, scale: 0.8, duration: 250 });
        const n = label(this, W / 2, 600, s, s === 'Go!' ? 150 : 190, '#FFFFFF').setStroke(C.inkCss, 16).setDepth(42);
        (s === 'Go!' ? sfx.go : sfx.count)();
        this.tweens.add({
          targets: n,
          scale: { from: 0.4, to: 1.2 },
          alpha: { from: 1, to: 0 },
          duration: 620,
          ease: 'Cubic.easeOut',
          onComplete: () => n.destroy(),
        });
        if (s === 'Go!') {
          this.tweens.add({ targets: shade, alpha: 0, duration: 300, onComplete: () => shade.destroy() });
          card.destroy();
          this.running = true;
        }
      });
    });
  }

  update(_time: number, deltaMs: number) {
    const dt = Math.min(deltaMs, 50) / 1000;

    // Trolley follows the finger quickly but smoothly.
    const tx = this.trolley.x + (this.targetX - this.trolley.x) * Math.min(1, dt * 16);
    this.trolley.x = tx;

    if (!this.running) return;

    this.t += dt;
    const travel = this.speed * dt;
    this.belt.tilePositionY -= travel;

    while (
      !this.finished &&
      this.nextSlot < this.schedule.length &&
      this.t >= this.schedule[this.nextSlot].beat * this.level.spawnEvery
    ) {
      this.spawn(this.schedule[this.nextSlot]);
      this.nextSlot++;
    }
    const beats = (this.schedule[this.schedule.length - 1]?.beat ?? 0) + 1;
    if (!this.finished) this.drawProgress(Math.min(1, this.t / (beats * this.level.spawnEvery)));

    for (const m of this.moving) {
      m.obj.y += travel;
      if (m.done) continue;
      if (m.slot.type === 'grill') {
        if (m.obj.y >= TROLLEY_Y + 20) this.throughGrill(m, m.slot.heats);
        continue;
      }
      const dy = m.obj.y - TROLLEY_Y;
      if (dy > -30 && dy < 30 && Math.abs(m.obj.x - tx) <= CATCH_HALF) {
        this.catch(m);
      } else if (dy >= 30) {
        m.done = true;
        this.tweens.add({ targets: m.obj, alpha: 0.35, duration: 300 });
      }
    }

    this.moving = this.moving.filter((m) => {
      if (m.obj.active && m.obj.y < H + 160) return true;
      m.obj.destroy();
      return false;
    });

    if (!this.finished && this.nextSlot >= this.schedule.length && this.moving.every((m) => m.done)) {
      this.finish();
    }
  }

  private spawn(slot: Slot) {
    if (slot.type === 'grill') {
      this.moving.push({ obj: this.makeGrill(slot.heats), slot, done: false });
      return;
    }
    const def = this.recipe.items[slot.id];
    const obj = drawItem(this, laneX(slot.lane), -60, def, ITEM_SIZE, slot.doneness).setDepth(10);
    this.moving.push({ obj, slot, done: false });
  }

  private makeGrill(heats: Heat[]) {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const g = this.add.graphics();
    g.fillStyle(0x23262d, 1).fillRoundedRect(-BELT_W / 2 - 10, -110, BELT_W + 20, 220, 24);
    heats.forEach((heat, i) => {
      const cx = -BELT_W / 2 + LANE_W * (i + 0.5);
      const glow = heat === 'high' ? 0xff4d00 : heat === 'medium' ? 0xff9f1c : 0x5dade2;
      g.fillStyle(glow, 0.35).fillRoundedRect(cx - LANE_W / 2 + 10, -98, LANE_W - 20, 196, 18);
      g.lineStyle(6, 0x9aa5b1, 1);
      for (let k = -2; k <= 2; k++) g.lineBetween(cx - 70, k * 28 + 10, cx + 70, k * 28 + 10);
      parts.push(emojiText(this, cx, -58, HEAT_LOOK[heat].face, 56));
      parts.push(emojiText(this, cx, 60, HEAT_LOOK[heat].flames, heat === 'high' ? 40 : 44));
    });
    parts.unshift(g);
    return this.add.container(W / 2, -140, parts).setDepth(8);
  }

  private catch(m: Moving) {
    m.done = true;
    const slot = m.slot as Extract<Slot, { type: 'item' }>;
    const def = this.recipe.items[slot.id];
    this.tweens.add({
      targets: m.obj,
      x: this.trolley.x,
      y: TROLLEY_Y + 40,
      scale: 0.4,
      alpha: 0,
      duration: 160,
      onComplete: () => m.obj.destroy(),
    });

    if (def.kind === 'tool') {
      if (def.id === 'hammer') this.hammerTime();
      return;
    }

    this.caught.push({ id: def.id, doneness: slot.doneness });
    if (def.autoOne) {
      sfx.poo();
      popup(this, this.trolley.x, TROLLEY_Y - 60, '🤢', 90);
      this.wobbleTrolley();
    } else if (def.kind === 'wrong') {
      sfx.catchBad();
      popup(this, this.trolley.x, TROLLEY_Y - 60, '😬');
      this.wobbleTrolley();
    } else {
      sfx.catchGood();
      popup(this, this.trolley.x, TROLLEY_Y - 60, '✨', 60);
    }
    this.refresh();
    this.checkComplete();
  }

  private hammerTime() {
    // Big hammer swings down onto the trolley from the right.
    let hammer: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
    if (this.textures.exists('hammer')) {
      hammer = fitImage(this, this.trolley.x + 120, TROLLEY_Y - 10, 'hammer', 190).setFlipX(true).setOrigin(0.8, 0.88);
    } else {
      hammer = emojiText(this, this.trolley.x + 120, TROLLEY_Y - 10, '🔨', 130).setOrigin(0.8, 0.8);
    }
    hammer.setDepth(45).setAngle(45);
    this.tweens.add({
      targets: hammer,
      angle: -30,
      duration: 180,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        sfx.bonk();
        if (!reduceMotion()) this.cameras.main.shake(140, 0.006);
        const r = applyHammer(this.recipe, this.caught);
        this.caught = r.caught;
        for (const ch of r.changed) {
          const good = ch.to === 'patty';
          popup(this, this.trolley.x + Phaser.Math.Between(-50, 50), TROLLEY_Y - 60, good ? '🤩' : '😖');
        }
        if (r.changed.length === 0) popup(this, this.trolley.x, TROLLEY_Y - 60, '💥');
        this.refresh();
        this.checkComplete();
        this.tweens.add({ targets: hammer, alpha: 0, duration: 300, delay: 150, onComplete: () => hammer.destroy() });
      },
    });
  }

  private throughGrill(m: Moving, heats: Heat[]) {
    m.done = true;
    const lane = laneOf(this.trolley.x);
    const heat = heats[lane];
    const hadMeat = this.caught.some((c) => this.recipe.items[c.id]?.cookable);
    this.caught = applyGrill(this.recipe, this.caught, heat);
    this.grillDone = true;
    sfx.sizzle();
    for (let i = 0; i < 4; i++) {
      this.time.delayedCall(i * 120, () =>
        popup(this, this.trolley.x + Phaser.Math.Between(-80, 80), TROLLEY_Y - 20, '💨', 54, 200),
      );
    }
    if (hadMeat) {
      const result = this.caught.find((c) => this.recipe.items[c.id]?.cookable)?.doneness;
      const face = heat === 'high' ? '😱' : result === 'cooked' ? '😋' : '🥶';
      this.time.delayedCall(350, () => popup(this, this.trolley.x, TROLLEY_Y - 90, face, 90));
    }
    this.refresh();
    this.checkComplete();
  }

  private wobbleTrolley() {
    this.tweens.add({ targets: this.trolley, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => this.trolley.setAngle(0) });
  }

  /** Redraw what is poking out of the trolley and the ticks on the order. */
  private refresh() {
    this.contents.removeAll(true);
    const shown = this.caught.slice(-8);
    shown.forEach((c, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = -54 + col * 36 + (row % 2) * 12;
      const y = 22 - row * 24;
      this.contents.add(drawItem(this, x, y, this.recipe.items[c.id], 50, c.doneness));
    });

    const have = satisfied(this.recipe, this.caught);
    for (const [id, tick] of this.ticks) {
      const on = have.has(id);
      if (on && tick.scale === 0) this.tweens.add({ targets: tick, scale: 1, duration: 250, ease: 'Back.easeOut' });
      if (!on && tick.scale > 0) tick.setScale(0);
    }
  }

  /** Food is finished: clear the belt, celebrate, and go straight to the mouth. */
  private checkComplete() {
    if (this.finished || !isRoundComplete(this.recipe, this.caught, this.level, this.grillDone)) return;
    this.drawProgress(1);
    for (const m of this.moving) {
      if (m.done) continue;
      m.done = true;
      this.tweens.add({ targets: m.obj, alpha: 0, scale: 0.6, duration: 300, onComplete: () => m.obj.destroy() });
    }
    this.nextSlot = this.schedule.length;
    this.time.delayedCall(250, () => {
      sfx.yay();
      const done = this.add.container(W / 2, 560, [
        this.add.circle(0, 0, 110, C.teal).setStrokeStyle(10, C.ink),
        label(this, 0, 6, '✓', 150, '#FFFFFF'),
      ]);
      done.setDepth(60).setScale(0);
      this.tweens.add({ targets: done, scale: 1, duration: 350, ease: 'Back.easeOut' });
      this.tweens.add({ targets: done, alpha: 0, duration: 300, delay: 1100 });
      for (let i = 0; i < 6; i++) {
        this.time.delayedCall(i * 90, () => popup(this, W / 2 + Phaser.Math.Between(-220, 220), 640, ['✨', '⭐', '🎉'][i % 3], 70, 180));
      }
    });
    this.finish();
  }

  private finish() {
    this.finished = true;
    this.tweens.add({
      targets: this,
      speed: 0,
      duration: 700,
      onComplete: () => {
        this.running = false;
        sfx.ding();
        this.tweens.add({
          targets: this.trolley,
          y: H + 300,
          duration: 700,
          delay: 400,
          ease: 'Cubic.easeIn',
          onComplete: () => this.scene.start('Result', { levelId: this.level.id, caught: this.caught }),
        });
      },
    });
  }
}
