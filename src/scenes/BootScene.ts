import Phaser from 'phaser';
import { label } from '../game/art';
import { C, H, W } from '../game/theme';

// Every image in src/assets/art becomes a texture named after its file (patty-raw.webp -> 'patty-raw').
const art = import.meta.glob('../assets/art/*.{webp,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    label(this, W / 2, H / 2, 'Chef', 120, C.orangeCss).setStroke(C.inkCss, 10);
    const bar = this.add.rectangle(W / 2 - 200, H / 2 + 110, 0, 18, C.orange).setOrigin(0, 0.5);
    this.load.on('progress', (v: number) => (bar.width = 400 * v));
    for (const [path, url] of Object.entries(art)) {
      const key = path.split('/').pop()!.replace(/\.(webp|png)$/, '');
      this.load.image(key, url);
    }
  }

  create() {
    this.scene.start('Menu');
  }
}
