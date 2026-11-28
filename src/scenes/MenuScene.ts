import Phaser from 'phaser';
import { burger } from '../data/burger';
import { drawKitchen, emojiText, iconButton, label } from '../game/art';
import { Mouth } from '../game/mouth';
import { isMuted, sfx, toggleMute } from '../game/sfx';
import { load } from '../game/storage';
import { setSafePoint } from '../game/updater';
import { C, W } from '../game/theme';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    // The menu is a safe moment to reload if a new version is waiting.
    setSafePoint(true);
    drawKitchen(this);
    const save = load();
    // Testing shortcut: ?unlock=1 opens every level.
    const unlockAll = new URLSearchParams(location.search).has('unlock');

    label(this, W / 2, 150, 'Chef', 170, C.orangeCss).setStroke(C.inkCss, 14);
    const sub = this.add.container(W / 2, 280, [
      emojiText(this, -190, 0, '🍔', 60),
      label(this, 20, 0, 'Burger Bunch', 56),
    ]);
    this.tweens.add({ targets: sub, y: 288, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const mouth = new Mouth(this, W / 2, 470, 300).setFace('happy');
    this.tweens.add({
      targets: mouth,
      open: 0.7,
      duration: 260,
      yoyo: true,
      repeat: -1,
      repeatDelay: 900,
      ease: 'Sine.easeInOut',
    });

    burger.levels.forEach((lvl, i) => {
      const y = 680 + i * 175;
      const locked = !unlockAll && lvl.id > save.unlocked;
      const best = save.best[`${burger.id}-${lvl.id}`];
      const g = this.add.graphics();
      g.fillStyle(C.ink, 1).fillRoundedRect(-290, -66, 580, 144, 36);
      g.fillStyle(locked ? 0xe6e1d8 : C.white, 1).fillRoundedRect(-290, -72, 580, 144, 36);
      g.lineStyle(6, C.ink, 1).strokeRoundedRect(-290, -72, 580, 144, 36);
      g.fillStyle(locked ? 0xbdb6a8 : C.teal, 1).fillCircle(-210, 0, 50);
      const card = this.add.container(W / 2, y, [
        g,
        label(this, -210, 2, String(lvl.id), 64, '#FFFFFF'),
        emojiText(this, -90, 0, locked ? '🔒' : lvl.badge, 70),
        label(this, 70, -4, lvl.name, 44).setOrigin(0, 0.5).setX(-20),
        emojiText(this, 200, -22, best ? '⭐' : '', 34),
        label(this, 200, 26, best ? `${best}/10` : '', 32),
      ]);
      if (locked) card.setAlpha(0.7);
      const zone = this.add.zone(W / 2, y, 580, 150).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (locked) {
          sfx.catchBad();
          this.tweens.add({ targets: card, x: W / 2 + 12, duration: 50, yoyo: true, repeat: 3 });
          return;
        }
        sfx.tap();
        this.tweens.add({
          targets: card,
          scale: 0.95,
          duration: 80,
          yoyo: true,
          onComplete: () => this.scene.start('Play', { levelId: lvl.id }),
        });
      });
    });

    const mute = iconButton(this, W - 70, 70, isMuted() ? '🔇' : '🔊', () => {
      mute.text.setText(toggleMute() ? '🔇' : '🔊');
    }, 90);
  }
}
