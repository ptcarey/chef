export type ItemId = string;
export type Doneness = 'raw' | 'cooked' | 'burnt';
export type Heat = 'low' | 'medium' | 'high';
export type Mood = 'love' | 'happy' | 'meh' | 'sad' | 'gross' | 'spicy' | 'cold' | 'burnt' | 'weird';

/** A drawn placeholder shape, used where an emoji cannot show cooking or squashing. */
export type Shape = 'bun' | 'patty' | 'meatball';

export interface ItemDef {
  id: ItemId;
  label: string;
  kind: 'ingredient' | 'wrong' | 'tool';
  /**
   * Image key in src/assets/art. Cookable items add the doneness, so
   * art 'patty' uses patty-raw, patty-cooked and patty-burnt.
   */
  art?: string;
  /** Little companion image that hovers around the item (the poo's fly). */
  buddy?: string;
  /** Picture used when the item is built into the food, if different (the sauce bottle becomes a splat of sauce). */
  stackArt?: string;
  /** Placeholder used when there is no image yet. */
  emoji?: string;
  shape?: Shape;
  /** Required ingredient this item counts as. Defaults to its own id. */
  satisfies?: ItemId;
  /** Points taken off for each one that ends up in the food. */
  penalty?: number;
  /** Any one of these in the food drops the score straight to 1. */
  autoOne?: boolean;
  /** How the mouth reacts when this is the worst thing it tastes. */
  reaction?: Mood;
  /** Can be cooked by a grill or oven. */
  cookable?: boolean;
  /** Visual squash for flattened items (1 = normal height). */
  squashY?: number;
}

export interface WrongPick {
  id: ItemId;
  weight: number;
  maxPerRound?: number;
}

export interface LevelDef {
  id: number;
  name: string;
  /** Emoji badge on the level button. */
  badge: string;
  /** Seconds between each beat (row of things) appearing at the top. */
  spawnEvery: number;
  /** Belt speed in game pixels per second (game is 720 x 1280). */
  beltSpeed: number;
  /** What the meat arrives as on this level. */
  meat: { id: ItemId; doneness: Doneness; count: number };
  tools: { id: ItemId; count: number }[];
  /** Grill station position as a fraction of the round (0 to 1). */
  grillAt?: number;
  /** Wrong items that come down on their own beat. */
  wrongCount: number;
  /** Wrong items that come down beside a good ingredient, so the player has to pick a lane. */
  pairCount: number;
  /** Extra good ingredients on top of the two of each that always come. */
  spareCount: number;
}

export interface Recipe {
  id: string;
  name: string;
  /** Ingredients the mouth expects, in build order (bottom to top). */
  required: ItemId[];
  items: Record<ItemId, ItemDef>;
  /** What the hammer turns each item into. Items not listed are not affected. */
  hammer: Record<ItemId, ItemId>;
  wrongPool: WrongPick[];
  cookPenalty: { raw: number; burnt: number };
  levels: LevelDef[];
}

/** Something in the trolley. */
export interface Caught {
  id: ItemId;
  doneness?: Doneness;
}
