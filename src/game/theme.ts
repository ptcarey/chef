export const W = 720;
export const H = 1280;

export const FONT = '"Baloo 2 Variable", system-ui, sans-serif';
export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export const C = {
  bg: 0xffe8c2,
  bgCss: '#FFE8C2',
  wallTile: 0xffdca3,
  belt: 0x434a59,
  beltStripe: 0x59617a,
  beltEdge: 0x2b2f38,
  ink: 0x2b2f38,
  inkCss: '#2B2F38',
  white: 0xffffff,
  orange: 0xff6b35,
  orangeCss: '#FF6B35',
  teal: 0x1fa99b,
  tealCss: '#1FA99B',
  yellow: 0xffc93c,
  red: 0xe63946,
  green: 0x6aa84f,
  panel: 0xfff6e6,
};

/** Teal frame and hazard stripe sit outside the belt on each side. */
export const FRAME_W = 50;
export const BELT_LEFT = FRAME_W;
export const BELT_RIGHT = W - FRAME_W;
export const BELT_W = BELT_RIGHT - BELT_LEFT;
export const LANE_W = BELT_W / 3;
export const laneX = (lane: number) => BELT_LEFT + LANE_W * (lane + 0.5);
export const laneOf = (x: number) => Math.max(0, Math.min(2, Math.floor((x - BELT_LEFT) / LANE_W)));
