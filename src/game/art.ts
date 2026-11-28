import Phaser from 'phaser';
import type { Doneness, ItemDef } from '../data/types';
import { C, EMOJI_FONT, FONT } from './theme';

/**
 * Placeholder art. Emoji for most foods, simple drawn shapes where we need to
 * show cooking (patty, meatball) or build a burger (bun). Real art replaces
 * this file later.
 */
const MEAT: Record<Doneness, { fill: number; edge: number }> = {
  raw: { fill: 0xf2a0a0, edge: 0xc96b6b },
  cooked: { fill: 0x8a5230, edge: 0x5c3218 },
  burnt: { fill: 0x2a211d, edge: 0x111111 },
};

export function emojiText(scene: Phaser.Scene, x: number, y: number, emoji: string, size: number) {
  return scene.add
    .text(x, y, emoji, { fontFamily: EMOJI_FONT, fontSize: `${size}px`, padding: { x: 6, y: 6 } })
    .setOrigin(0.5);
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = '#2B2F38') {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle: '800',
      color,
      align: 'center',
      padding: { x: 4, y: 4 },
    })
    .setOrigin(0.5);
}

/**
 * Image for an item, including doneness for cookable items. Null if not loaded.
 * A burnt item with no burnt picture uses the cooked one, darkened.
 */
export function artKey(scene: Phaser.Scene, def: ItemDef, doneness?: Doneness): { key: string; tint?: number } | null {
  if (!def.art) return null;
  if (!def.cookable) return scene.textures.exists(def.art) ? { key: def.art } : null;
  const key = `${def.art}-${doneness ?? 'cooked'}`;
  if (scene.textures.exists(key)) return { key };
  if (doneness === 'burnt' && scene.textures.exists(`${def.art}-cooked`)) return { key: `${def.art}-cooked`, tint: 0x4a4a4a };
  return null;
}

/** An image scaled to fit inside a size x size box. */
export function fitImage(scene: Phaser.Scene, x: number, y: number, key: string, size: number) {
  const img = scene.add.image(x, y, key);
  img.setScale(size / Math.max(img.width, img.height));
  return img;
}

export function drawItem(
  scene: Phaser.Scene,
  x: number,
  y: number,
  def: ItemDef,
  size: number,
  doneness?: Doneness,
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const art = artKey(scene, def, doneness);
  if (art) {
    const img = fitImage(scene, 0, 0, art.key, size);
    if (art.tint) img.setTint(art.tint);
    c.add(img);
    if (def.buddy && scene.textures.exists(def.buddy)) addBuddy(scene, c, def.buddy, size);
  } else if (def.shape === 'bun') {
    c.add(drawBun(scene, size, 'whole'));
  } else if (def.shape === 'patty') {
    c.add(drawPatty(scene, size, doneness ?? 'cooked'));
  } else if (def.shape === 'meatball') {
    c.add(drawMeatball(scene, size, doneness ?? 'raw'));
  } else if (def.emoji) {
    const t = emojiText(scene, 0, 0, def.emoji, size * 0.8);
    if (def.squashY) t.setScale(1.25, def.squashY);
    c.add(t);
  }
  return c;
}

/** A small companion that buzzes around an item. Tweens stop when the item is destroyed. */
function addBuddy(scene: Phaser.Scene, c: Phaser.GameObjects.Container, key: string, size: number) {
  const bx = size * 0.42;
  const by = -size * 0.42;
  const fly = fitImage(scene, bx, by, key, size * 0.38);
  c.add(fly);
  const tweens = [
    scene.tweens.add({ targets: fly, x: bx - size * 0.18, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
    scene.tweens.add({ targets: fly, y: by + size * 0.12, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
  ];
  c.once(Phaser.GameObjects.Events.DESTROY, () => tweens.forEach((t) => t.remove()));
}

export function drawBun(scene: Phaser.Scene, size: number, part: 'whole' | 'top' | 'bottom') {
  const g = scene.add.graphics();
  const crust = 0xe0a24e;
  const edge = 0xa8691f;
  const rx = size * 0.6;
  if (part !== 'bottom') {
    const ry = part === 'top' ? size * 0.5 : size * 0.36;
    g.fillStyle(edge, 1).fillPoints(dome(0, rx + 4, ry + 4), true);
    g.fillStyle(crust, 1).fillPoints(dome(-2, rx, ry), true);
    g.fillStyle(0xfff3d6, 1);
    for (const [sx, sy] of [[-0.45, 0.35], [-0.1, 0.7], [0.3, 0.55], [0.05, 0.3], [0.5, 0.25], [-0.3, 0.65]]) {
      g.fillEllipse(sx * rx, -sy * ry, size * 0.09, size * 0.055);
    }
  }
  if (part !== 'top') {
    const y0 = part === 'whole' ? 6 : 0;
    const h = size * 0.24;
    g.fillStyle(edge, 1).fillRoundedRect(-rx - 4, y0 - 2, rx * 2 + 8, h + 8, 14);
    g.fillStyle(crust, 1).fillRoundedRect(-rx, y0, rx * 2, h, 12);
  }
  return g;
}

function dome(baseY: number, rx: number, ry: number): Phaser.Geom.Point[] {
  const pts: Phaser.Geom.Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24;
    pts.push(new Phaser.Geom.Point(Math.cos(a) * rx, baseY + Math.sin(a) * ry));
  }
  return pts;
}

export function drawPatty(scene: Phaser.Scene, size: number, d: Doneness) {
  const g = scene.add.graphics();
  const { fill, edge } = MEAT[d];
  const w = size * 1.1;
  const h = size * 0.42;
  g.fillStyle(edge, 1).fillEllipse(0, 4, w + 6, h + 6);
  g.fillStyle(fill, 1).fillEllipse(0, 0, w, h);
  if (d === 'cooked') {
    g.lineStyle(5, 0x4a2610, 0.8);
    for (const off of [-0.25, 0, 0.25]) {
      g.lineBetween(off * w - 12, -h * 0.25, off * w + 12, h * 0.25);
    }
  }
  if (d === 'raw') {
    g.fillStyle(0xffffff, 0.35);
    for (const [sx, sy] of [[-0.2, -0.1], [0.15, 0.1], [0.3, -0.12], [-0.35, 0.08]]) {
      g.fillCircle(sx * w, sy * h, size * 0.035);
    }
  }
  if (d === 'burnt') {
    g.fillStyle(0x555555, 0.6).fillCircle(-w * 0.2, -h * 0.1, size * 0.05).fillCircle(w * 0.25, h * 0.05, size * 0.04);
  }
  return g;
}

export function drawMeatball(scene: Phaser.Scene, size: number, d: Doneness) {
  const g = scene.add.graphics();
  const { fill, edge } = MEAT[d];
  const r = size * 0.36;
  g.fillStyle(0x111111, 1).fillCircle(0, 2, r + 5);
  g.fillStyle(edge, 1).fillCircle(0, 2, r);
  g.fillStyle(fill, 1).fillCircle(0, 0, r - 3);
  g.fillStyle(0xffffff, 0.25).fillCircle(-r * 0.35, -r * 0.35, r * 0.25);
  return g;
}

export const TROLLEY_W = 190;
/** Where the middle of the basket opening sits in the trolley image (0 = top). */
const TROLLEY_OPENING_Y = 0.26;

/** Shopping trolley. Origin is the middle of the basket's top edge. */
export function drawTrolley(scene: Phaser.Scene): Phaser.GameObjects.GameObject {
  if (scene.textures.exists('trolley')) {
    const img = scene.add.image(0, 0, 'trolley').setOrigin(0.5, TROLLEY_OPENING_Y);
    img.setScale(TROLLEY_W / img.width);
    return img;
  }
  const g = scene.add.graphics();
  const top = 220;
  const bottom = 170;
  const h = 120;
  // Handle
  g.lineStyle(12, C.ink, 1).lineBetween(top / 2 - 6, 0, top / 2 + 40, -40);
  g.fillStyle(C.orange, 1).fillRoundedRect(top / 2 + 22, -58, 50, 26, 12);
  // Basket
  g.fillStyle(0xdfe7ee, 1);
  g.fillPoints(
    [
      new Phaser.Geom.Point(-top / 2, 0),
      new Phaser.Geom.Point(top / 2, 0),
      new Phaser.Geom.Point(bottom / 2, h),
      new Phaser.Geom.Point(-bottom / 2, h),
    ],
    true,
  );
  g.lineStyle(4, 0x8a96a3, 1);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    g.lineBetween(-top / 2 + top * t, 0, -bottom / 2 + bottom * t, h);
  }
  for (let j = 1; j < 3; j++) {
    const y = (h * j) / 3;
    const half = top / 2 - ((top - bottom) / 2) * (y / h);
    g.lineBetween(-half, y, half, y);
  }
  g.lineStyle(8, C.ink, 1);
  g.strokePoints(
    [
      new Phaser.Geom.Point(-top / 2, 0),
      new Phaser.Geom.Point(top / 2, 0),
      new Phaser.Geom.Point(bottom / 2, h),
      new Phaser.Geom.Point(-bottom / 2, h),
    ],
    true,
  );
  // Frame and wheels
  g.lineBetween(-bottom / 2, h, -bottom / 2 + 10, h + 26).lineBetween(bottom / 2, h, bottom / 2 - 10, h + 26);
  g.lineBetween(-bottom / 2 + 10, h + 26, bottom / 2 - 10, h + 26);
  g.fillStyle(C.ink, 1).fillCircle(-bottom / 2 + 16, h + 40, 14).fillCircle(bottom / 2 - 16, h + 40, 14);
  g.fillStyle(0x9aa5b1, 1).fillCircle(-bottom / 2 + 16, h + 40, 5).fillCircle(bottom / 2 - 16, h + 40, 5);
  return g;
}

/** Big round icon button with a hit zone sized for small fingers. */
export function iconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  emoji: string,
  onTap: () => void,
  size = 110,
  fill: number = C.white,
) {
  const g = scene.add.graphics();
  g.fillStyle(C.ink, 1).fillCircle(0, 6, size / 2);
  g.fillStyle(fill, 1).fillCircle(0, 0, size / 2);
  g.lineStyle(5, C.ink, 1).strokeCircle(0, 0, size / 2);
  const t = emojiText(scene, 0, 0, emoji, size * 0.46);
  const c = scene.add.container(x, y, [g, t]);
  const zone = scene.add.zone(x, y, size + 20, size + 20).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => {
    scene.tweens.add({ targets: c, scale: 0.9, duration: 70, yoyo: true });
    onTap();
  });
  return { container: c, zone, text: t };
}

/** Warm kitchen wall with tiles. */
export function drawKitchen(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  g.fillStyle(C.bg, 1).fillRect(0, 0, 720, 1280);
  g.lineStyle(3, C.wallTile, 1);
  for (let y = 0; y <= 1280; y += 90) g.lineBetween(0, y, 720, y);
  for (let y = 0; y < 1280; y += 90) {
    const off = (y / 90) % 2 === 0 ? 0 : 45;
    for (let x = off; x <= 720; x += 90) g.lineBetween(x, y, x, y + 90);
  }
  return g;
}

/** Floating emoji that drifts up and fades. */
export function popup(scene: Phaser.Scene, x: number, y: number, emoji: string, size = 70, rise = 120) {
  const t = emojiText(scene, x, y, emoji, size).setDepth(50);
  scene.tweens.add({
    targets: t,
    y: y - rise,
    alpha: 0,
    scale: 1.3,
    duration: 900,
    ease: 'Cubic.easeOut',
    onComplete: () => t.destroy(),
  });
  return t;
}

export const reduceMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
