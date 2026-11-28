import Phaser from 'phaser';
import type { Mood } from '../data/types';

export type Face = Mood | 'neutral';

const LIPS: Partial<Record<Face, number>> = { gross: 0x7cb342, spicy: 0xff3b1f };
const LIP = 0xe63946;
const INSIDE = 0x5a1020;
const TONGUE = 0xff8fa3;

const TINT: Partial<Record<Face, number>> = { gross: 0xa8e07a, spicy: 0xffa08a };

/**
 * Closed-mouth pictures for each face, best first. The first one that is
 * loaded wins, so dropping in a new picture (for example mouth-gross.png)
 * upgrades that face with no code change. A tint is only used when the
 * picture is a stand-in.
 */
const FACE_ART: Record<Face, { key: string; tint?: number }[]> = {
  neutral: [{ key: 'mouth-closed' }],
  happy: [{ key: 'mouth-smile' }],
  love: [{ key: 'mouth-lick' }, { key: 'mouth-smile' }],
  meh: [{ key: 'mouth-hmm' }, { key: 'mouth-closed' }],
  sad: [{ key: 'mouth-sad' }, { key: 'mouth-grimace' }, { key: 'mouth-closed' }],
  weird: [{ key: 'mouth-confused' }, { key: 'mouth-grimace' }],
  gross: [{ key: 'mouth-gross' }, { key: 'mouth-grimace' }],
  spicy: [{ key: 'mouth-spicy' }],
  cold: [{ key: 'mouth-grimace', tint: 0xb8dcff }],
  burnt: [{ key: 'mouth-confused', tint: 0xbbb0a8 }],
};

/** Pictures with extra bits above or below the lips (steam, a long tongue) sit off-centre. */
const ORIGIN_Y: Record<string, number> = { 'mouth-spicy': 0.65, 'mouth-gross': 0.33 };

/**
 * The giant mouth. Uses the 'mouth-open' image when it is open (squashed for
 * chomping) and drawn lips for closed expressions until the full expression
 * set arrives from Canvora.
 */
export class Mouth extends Phaser.GameObjects.Container {
  private g: Phaser.GameObjects.Graphics;
  private img: Phaser.GameObjects.Image | null = null;
  private faceImg: Phaser.GameObjects.Image | null = null;
  private imgScale = 1;
  private _open = 0;
  private _face: Face = 'neutral';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private mw = 520,
  ) {
    super(scene, x, y);
    this.g = scene.add.graphics();
    if (scene.textures.exists('mouth-open')) {
      this.img = scene.add.image(0, 0, 'mouth-open');
      this.imgScale = mw / this.img.width;
      this.add(this.img);
    }
    if (scene.textures.exists('mouth-closed')) {
      this.faceImg = scene.add.image(0, 0, 'mouth-closed');
      this.add(this.faceImg);
    }
    this.add(this.g);
    scene.add.existing(this);
    this.redraw();
  }

  get open() {
    return this._open;
  }
  set open(v: number) {
    this._open = Phaser.Math.Clamp(v, 0, 1);
    this.redraw();
  }

  /** True when this face has its own picture (not a stand-in). */
  hasFace(face: Face): boolean {
    const first = FACE_ART[face][0];
    return !first.tint && this.scene.textures.exists(first.key);
  }

  setFace(face: Face) {
    this._face = face;
    this.redraw();
    return this;
  }

  private redraw() {
    const g = this.g;
    const w = this.mw;
    const h = w * 0.55;
    const lip = LIPS[this._face] ?? LIP;
    const thick = w * 0.07;
    g.clear();
    this.img?.setVisible(false);
    this.faceImg?.setVisible(false);

    if (this._open < 0.12 && this.faceImg) {
      const art = FACE_ART[this._face].find((a) => this.scene.textures.exists(a.key));
      if (art) {
        this.faceImg.setTexture(art.key).setOrigin(0.5, ORIGIN_Y[art.key] ?? 0.5).setVisible(true);
        this.faceImg.setScale(w / this.faceImg.width);
        if (art.tint) this.faceImg.setTint(art.tint);
        else this.faceImg.clearTint();
        return;
      }
    }

    if (this._open < 0.12) {
      const curve = (cy: number, wobble = 0) => {
        const pts: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const x = -w / 2 + w * t;
          const y = cy * 4 * t * (1 - t) + Math.sin(t * Math.PI * 6) * wobble;
          pts.push(new Phaser.Math.Vector2(x, y));
        }
        return pts;
      };
      let pts: Phaser.Math.Vector2[];
      switch (this._face) {
        case 'sad':
          pts = curve(-h * 0.25);
          break;
        case 'meh':
          pts = curve(-h * 0.04);
          break;
        case 'gross':
        case 'weird':
          pts = curve(0, h * 0.06);
          break;
        default:
          pts = curve(h * 0.32);
      }
      if (this._face === 'gross') {
        g.fillStyle(0xc2185b, 1).fillEllipse(w * 0.08, h * 0.22, w * 0.26, h * 0.5);
        g.fillStyle(TONGUE, 1).fillEllipse(w * 0.08, h * 0.2, w * 0.22, h * 0.44);
        g.lineStyle(4, 0xc2185b, 1).lineBetween(w * 0.08, h * 0.05, w * 0.08, h * 0.32);
      }
      g.fillStyle(0x1d1f24, 1);
      for (const p of pts) g.fillCircle(p.x, p.y, thick / 2 + 5);
      g.fillStyle(lip, 1);
      for (const p of pts) g.fillCircle(p.x, p.y, thick / 2);
      g.fillStyle(0xffffff, 0.5);
      for (const p of pts.slice(8, 16)) g.fillCircle(p.x, p.y - thick * 0.18, thick / 7);
      return;
    }

    if (this.img) {
      const s = this.imgScale;
      this.img.setVisible(true).setScale(s, s * (0.22 + 0.78 * this._open));
      const tint = TINT[this._face];
      if (tint) this.img.setTint(tint);
      else this.img.clearTint();
      return;
    }

    const iw = w * 0.86;
    const ih = Math.max(12, h * this._open * 1.3);
    g.fillStyle(lip, 1).fillEllipse(0, 0, iw + thick * 1.6, ih + thick * 1.6);
    g.fillStyle(INSIDE, 1).fillEllipse(0, 0, iw, ih);
    if (this._open > 0.3) {
      g.fillStyle(TONGUE, 1).fillEllipse(0, ih * 0.28, iw * 0.55, ih * 0.38);
      g.fillStyle(0xffffff, 1);
      const teeth = 6;
      const tw = (iw * 0.62) / teeth;
      for (let i = 0; i < teeth; i++) {
        const x = -iw * 0.31 + tw * i + 2;
        g.fillRoundedRect(x, -ih / 2 + thick * 0.3, tw - 4, ih * 0.16, 6);
        g.fillRoundedRect(x, ih / 2 - thick * 0.3 - ih * 0.12, tw - 4, ih * 0.12, 6);
      }
    }
    if (this._face === 'gross') {
      g.fillStyle(TONGUE, 1).fillEllipse(0, ih / 2 + h * 0.12, w * 0.24, h * 0.42);
      g.lineStyle(4, 0xc2185b, 1).lineBetween(0, ih / 2, 0, ih / 2 + h * 0.25);
    }
  }
}
