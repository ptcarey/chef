import Phaser from 'phaser';
import { burger } from '../data/burger';
import type { Caught, LevelDef, Mood, Recipe } from '../data/types';
import { scoreFood, type ScoreLine, type ScoreResult } from '../logic/scoring';
import { drawBun, drawItem, drawKitchen, emojiText, fitImage, iconButton, label, popup, reduceMotion } from '../game/art';
import { Mouth } from '../game/mouth';
import { sfx } from '../game/sfx';
import { update } from '../game/storage';
import { applyUpdateIfPending, setSafePoint } from '../game/updater';
import { C, H, W } from '../game/theme';

const REACTION: Record<Mood, { text: string; emoji: string[]; sound: () => void }> = {
  love: { text: 'AMAZING!', emoji: ['😍', '❤️', '✨'], sound: sfx.yay },
  happy: { text: 'Yum!', emoji: ['😋', '👍'], sound: sfx.yay },
  meh: { text: 'Hmm, okay.', emoji: ['😐'], sound: sfx.hmm },
  sad: { text: 'Not great!', emoji: ['😕'], sound: sfx.hmm },
  weird: { text: 'Huh? Weird!', emoji: ['🤨', '❓'], sound: sfx.hmm },
  spicy: { text: 'HOT HOT HOT!', emoji: ['🥵', '🔥', '💨'], sound: sfx.bleh },
  cold: { text: 'BRRR! NOT COOKED!', emoji: ['🥶', '❄️', '🧊'], sound: sfx.shiver },
  burnt: { text: 'TOO BURNT!', emoji: ['😖', '💨', '😵'], sound: sfx.bleh },
  gross: { text: 'BLEURGH!', emoji: ['🤢', '🤮', '💩'], sound: sfx.bleh },
};

const BASE_Y = 700;
const LAYER_SIZE = 150;

export class ResultScene extends Phaser.Scene {
  private recipe: Recipe = burger;
  private level!: LevelDef;
  private caught: Caught[] = [];
  private result!: ScoreResult;
  private mouth?: Mouth;

  constructor() {
    super('Result');
  }

  init(data: { levelId: number; caught: Caught[] }) {
    this.level = this.recipe.levels.find((l) => l.id === data.levelId) ?? this.recipe.levels[0];
    this.caught = data.caught ?? [];
    this.result = scoreFood(this.recipe, this.caught);
    const key = `${this.recipe.id}-${this.level.id}`;
    const score = this.result.score;
    // Finishing a round always unlocks the next level. Nobody gets stuck.
    update((s) => {
      s.best[key] = Math.max(s.best[key] ?? 0, score);
      s.unlocked = Math.max(s.unlocked, Math.min(this.level.id + 1, this.recipe.levels.length));
    });
  }

  create() {
    setSafePoint(false); // let the mouth finish its reaction
    drawKitchen(this);
    const counter = this.add.graphics();
    counter.fillStyle(0xd9a066, 1).fillRect(0, 820, W, 40);
    counter.fillStyle(0xb57f45, 1).fillRect(0, 860, W, 12);

    const food = this.buildFood();
    const mouth = new Mouth(this, W / 2, H + 260, 500).setDepth(5);
    this.mouth = mouth;

    const steps = food.list.length;
    this.time.delayedCall(Math.min(2000, steps * 200) + 600, () => this.eat(food, mouth));
  }

  /** Stack the food from what was caught, one layer at a time. */
  private buildFood() {
    const food = this.add.container(W / 2, 0).setDepth(10);
    const items = this.caught.filter((c) => this.recipe.items[c.id]?.kind !== 'tool');
    const bunAt = items.findIndex((c) => c.id === 'bun');
    const fillings = items.filter((_, i) => i !== bunAt);
    const step = Math.min(44, 360 / Math.max(1, fillings.length));
    let y = BASE_Y;
    let delay = 0;
    // Keep the build under about 2 seconds however much was caught.
    const gap = Math.min(200, 2000 / Math.max(1, items.length + 1));

    const bun = (part: 'top' | 'bottom') => {
      const key = part === 'top' ? 'bun-top' : 'bun-bottom';
      if (!this.textures.exists(key)) return drawBun(this, LAYER_SIZE, part);
      const img = fitImage(this, 0, 0, key, LAYER_SIZE * 1.25);
      if (part === 'bottom') img.setScale(img.scaleX, img.scaleY * 0.55);
      return img;
    };

    const drop = (obj: Phaser.GameObjects.Container | Phaser.GameObjects.Graphics | Phaser.GameObjects.Image, ty: number) => {
      obj.setAlpha(0).setY(ty - 260);
      food.add(obj);
      this.tweens.add({ targets: obj, y: ty, alpha: 1, duration: 260, delay, ease: 'Bounce.easeOut', onStart: () => sfx.plop() });
      delay += gap;
    };

    if (bunAt >= 0) {
      drop(bun('bottom'), y);
      y -= 18;
      for (const c of fillings) {
        const def = this.recipe.items[c.id];
        // Some things look different once they are in the food (sauce leaves its bottle).
        const look = def.stackArt ? { ...def, art: def.stackArt } : def;
        const layer = drawItem(this, Phaser.Math.Between(-8, 8), 0, look, look.art || !look.emoji ? LAYER_SIZE : 110, c.doneness);
        // Flatten top-down pictures a little so they read as layers in a stack.
        if (def.art) layer.setScale(1, 0.62);
        drop(layer, y);
        y -= step;
      }
      drop(bun('top'), y - 20);
    } else {
      // No bun: a messy pile.
      for (const c of fillings) {
        const def = this.recipe.items[c.id];
        const look = def.stackArt ? { ...def, art: def.stackArt } : def;
        const layer = drawItem(this, Phaser.Math.Between(-90, 90), 0, look, 130, c.doneness);
        layer.setAngle(Phaser.Math.Between(-30, 30));
        drop(layer, BASE_Y - Phaser.Math.Between(0, 120));
      }
      if (fillings.length === 0) {
        drop(this.add.container(0, 0, [emojiText(this, 0, 0, '🍽️', 120)]), BASE_Y - 20);
      }
    }
    return food;
  }

  private eat(food: Phaser.GameObjects.Container, mouth: Mouth) {
    this.tweens.chain({
      targets: mouth,
      tweens: [
        { y: 1000, duration: 600, ease: 'Back.easeOut' },
        { open: 1, duration: 280 },
      ],
      onComplete: () => {
        this.tweens.add({
          targets: food,
          y: 1000 - BASE_Y * 0.5,
          scale: 0.5,
          duration: 450,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            food.destroy();
            this.chomp(mouth);
          },
        });
      },
    });
  }

  private chomp(mouth: Mouth) {
    const times = 3;
    for (let i = 0; i < times; i++) sfx.chomp(i * 0.32);
    this.tweens.add({
      targets: mouth,
      open: { from: 0, to: 0.45 },
      duration: 160,
      yoyo: true,
      repeat: times - 1,
      onRepeat: () => this.crumbs(),
      onComplete: () => {
        mouth.open = 0;
        this.react(mouth);
      },
    });
  }

  private crumbs() {
    const g = this.add.graphics().setDepth(20);
    for (let i = 0; i < 8; i++) {
      g.fillStyle(0xc8873a, 1).fillCircle(W / 2 + Phaser.Math.Between(-200, 200), 1000 + Phaser.Math.Between(-60, 60), Phaser.Math.Between(4, 9));
    }
    this.tweens.add({ targets: g, y: 80, alpha: 0, duration: 500, onComplete: () => g.destroy() });
  }

  private react(mouth: Mouth) {
    const { mood, score, lines } = this.result;
    const r = REACTION[mood];
    mouth.setFace(mood);
    // Until there is a spicy picture, show the open mouth tinted red.
    if (mood === 'spicy' && !mouth.hasFace('spicy')) mouth.open = 0.35;
    r.sound();
    if (!reduceMotion() && mood === 'cold') {
      // Teeth chattering.
      this.tweens.add({ targets: mouth, x: { from: W / 2 - 6, to: W / 2 + 6 }, duration: 40, yoyo: true, repeat: 14, onComplete: () => mouth.setX(W / 2) });
    }
    if (!reduceMotion() && (mood === 'gross' || mood === 'spicy')) {
      this.tweens.add({ targets: mouth, x: { from: W / 2 - 14, to: W / 2 + 14 }, duration: 60, yoyo: true, repeat: 6, onComplete: () => mouth.setX(W / 2) });
    }

    const text = label(this, W / 2, 640, r.text, 92, '#FFFFFF').setStroke(C.inkCss, 14).setDepth(30);
    const fit = Math.min(1, 660 / text.width); // long reactions shrink to fit the screen
    text.setScale(0);
    this.tweens.add({ targets: text, scale: fit, duration: 380, ease: 'Back.easeOut' });
    r.emoji.forEach((e, i) => {
      this.time.delayedCall(150 + i * 220, () => popup(this, W / 2 + (i - (r.emoji.length - 1) / 2) * 150, 860, e, 100, 220));
    });
    const extra: Partial<Record<Mood, string>> = { gross: '🤢', spicy: '💨', cold: '❄️', burnt: '💨' };
    const puff = extra[mood];
    if (puff) {
      for (let i = 0; i < 5; i++) {
        this.time.delayedCall(500 + i * 180, () => popup(this, W / 2 + Phaser.Math.Between(-240, 240), 900, puff, 70, 260));
      }
    }

    this.time.delayedCall(900, () => this.showScore(score, lines));
  }

  private showScore(score: number, lines: ScoreLine[]) {
    const badge = this.add.container(W / 2, 200).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(C.ink, 1).fillCircle(0, 8, 118);
    g.fillStyle(score >= 7 ? C.teal : score >= 4 ? C.orange : C.red, 1).fillCircle(0, 0, 118);
    g.lineStyle(8, C.ink, 1).strokeCircle(0, 0, 118);
    const num = label(this, 0, 4, '1', 150, '#FFFFFF').setStroke(C.inkCss, 10);
    badge.add([g, num]);
    badge.setScale(0);
    this.tweens.add({ targets: badge, scale: 1, duration: 350, ease: 'Back.easeOut' });

    const counter = { v: 1 };
    this.tweens.add({
      targets: counter,
      v: score,
      duration: Math.max(200, score * 110),
      onUpdate: () => num.setText(String(Math.round(counter.v))),
      onComplete: () => num.setText(String(score)),
    });

    // Ten stars: easy to count, no reading needed.
    for (let i = 0; i < 10; i++) {
      const s = emojiText(this, W / 2 - 270 + i * 60, 360, '⭐', 46).setDepth(30).setAlpha(0);
      this.tweens.add({ targets: s, alpha: i < score ? 1 : 0.22, duration: 120, delay: 300 + i * 90, onStart: () => i < score && sfx.count() });
    }

    // Why: little chips so older kids and parents can see what cost points.
    const shown = lines.slice(0, 5);
    shown.forEach((line, i) => {
      const x = W / 2 + (i - (shown.length - 1) / 2) * 130;
      const chip = this.add.container(x, 470).setDepth(30).setAlpha(0);
      const bg = this.add.graphics();
      bg.fillStyle(C.white, 1).fillRoundedRect(-58, -48, 116, 96, 24);
      bg.lineStyle(4, C.ink, 1).strokeRoundedRect(-58, -48, 116, 96, 24);
      const def = this.recipe.items[line.id];
      const icon = drawItem(this, -18, -6, def, 50, line.kind === 'raw' ? 'raw' : line.kind === 'burnt' ? 'burnt' : 'cooked');
      const tag = line.kind === 'missing' ? '❌' : line.kind === 'raw' ? '🥶' : line.kind === 'burnt' ? '🔥' : '';
      const parts: Phaser.GameObjects.GameObject[] = [bg, icon];
      if (tag) parts.push(emojiText(this, 30, -18, tag, 30));
      parts.push(label(this, 26, 22, line.kind === 'poo' ? '= 1' : `−${line.minus}`, 30, line.kind === 'poo' ? '#E63946' : C.inkCss));
      chip.add(parts);
      this.tweens.add({ targets: chip, alpha: 1, y: 460, duration: 250, delay: 1300 + i * 120 });
    });

    this.time.delayedCall(1500, () => this.showButtons());
  }

  private showButtons() {
    // Make room for the buttons under the mouth.
    if (this.mouth) this.tweens.add({ targets: this.mouth, y: 930, scale: 0.85, duration: 300, ease: 'Sine.easeOut' });
    const next = this.recipe.levels.find((l) => l.id === this.level.id + 1);
    const buttons: [string, () => void, number][] = [
      ['🏠', () => this.scene.start('Menu'), C.white],
      ['🔁', () => this.scene.start('Play', { levelId: this.level.id }), C.yellow],
    ];
    if (next) buttons.push(['▶️', () => this.scene.start('Play', { levelId: next.id }), C.teal]);
    buttons.forEach(([emoji, fn, fill], i) => {
      const x = W / 2 + (i - (buttons.length - 1) / 2) * 170;
      const b = iconButton(this, x, 1210, emoji, () => {
        sfx.tap();
        // A new version is waiting: load it now (lands on the menu).
        if (applyUpdateIfPending()) return;
        fn();
      }, 120, fill);
      b.container.setDepth(40).setScale(0);
      this.tweens.add({ targets: b.container, scale: 1, duration: 300, delay: i * 120, ease: 'Back.easeOut' });
    });
  }
}
