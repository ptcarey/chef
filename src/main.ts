import '@fontsource-variable/baloo-2';
import './style.css';
import Phaser from 'phaser';
import { C, H, W } from './game/theme';
import { unlockAudio } from './game/sfx';
import { startUpdateWatcher } from './game/updater';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { PlayScene } from './scenes/PlayScene';
import { ResultScene } from './scenes/ResultScene';

// Browsers only allow sound after the first touch.
window.addEventListener('pointerdown', unlockAudio, { passive: true });

async function start() {
  try {
    await Promise.race([
      document.fonts.load('800 48px "Baloo 2 Variable"'),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    // Fall back to the system font.
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: C.bgCss,
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: W,
      height: H,
    },
    input: { activePointers: 1 },
    // A gentle 30 fps is plenty for this game and saves battery and heat.
    fps: { target: 30, limit: 30 },
    render: { powerPreference: 'low-power', antialias: true },
    scene: [BootScene, MenuScene, PlayScene, ResultScene],
  });
  // Handy for local testing only. Not included in production builds.
  if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
}

void start();
// Always check the server for a newer version of the game.
startUpdateWatcher();
