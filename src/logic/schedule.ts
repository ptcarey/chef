import type { Doneness, Heat, ItemId, LevelDef, Recipe } from '../data/types';
import { makeRng, randInt, shuffle, type Rng } from './rng';

export const LANES = 3;

export type Slot =
  | { type: 'item'; id: ItemId; lane: number; doneness?: Doneness }
  | { type: 'grill'; heats: Heat[] };

/**
 * Builds the order things come down the belt for one round.
 *
 * Rules:
 * - Meat comes before the grill, so it can be cooked.
 * - Tools (the hammer) come after the first meat and before the grill.
 * - Every other required ingredient appears twice: once in each half, so a
 *   missed item gets a second chance.
 * - Leftover slots are mostly wrong items, with a few spare ingredients.
 */
export function buildSchedule(recipe: Recipe, level: LevelDef, seed: number): Slot[] {
  const rng = makeRng(seed);
  const n = level.slots;
  const slots: (Slot | null)[] = new Array(n).fill(null);
  const lane = () => randInt(rng, 0, LANES - 1);

  let grillIdx = -1;
  if (level.grillAt !== undefined) {
    grillIdx = clamp(Math.round(n * level.grillAt), 4, n - 3);
    slots[grillIdx] = { type: 'grill', heats: shuffle<Heat>(rng, ['low', 'medium', 'high']) };
  }

  const meatEnd = grillIdx > 0 ? grillIdx - 1 : n - 1;
  const meatIdx: number[] = [];
  for (let i = 0; i < level.meat.count; i++) {
    const idx = pickFree(rng, slots, 0, Math.max(0, meatEnd - level.tools.length - 1));
    slots[idx] = { type: 'item', id: level.meat.id, lane: lane(), doneness: level.meat.doneness };
    meatIdx.push(idx);
  }

  const firstMeat = Math.min(...meatIdx);
  for (const tool of level.tools) {
    for (let i = 0; i < tool.count; i++) {
      const idx = pickFree(rng, slots, firstMeat + 1, meatEnd);
      slots[idx] = { type: 'item', id: tool.id, lane: lane() };
    }
  }

  const half = Math.floor(n / 2);
  const others = recipe.required.filter((id) => id !== 'patty');
  for (const id of others) {
    slots[pickFree(rng, slots, 0, half - 1)] = { type: 'item', id, lane: lane() };
    slots[pickFree(rng, slots, half, n - 1)] = { type: 'item', id, lane: lane() };
  }

  const wrongCounts: Record<ItemId, number> = {};
  for (let i = 0; i < n; i++) {
    if (slots[i]) continue;
    if (rng() < level.wrongShare) {
      const id = pickWrong(rng, recipe, wrongCounts);
      wrongCounts[id] = (wrongCounts[id] ?? 0) + 1;
      slots[i] = { type: 'item', id, lane: lane() };
    } else {
      slots[i] = { type: 'item', id: others[randInt(rng, 0, others.length - 1)], lane: lane() };
    }
  }

  return slots as Slot[];
}

function pickFree(rng: Rng, slots: (Slot | null)[], from: number, to: number): number {
  const lo = clamp(from, 0, slots.length - 1);
  const hi = clamp(to, lo, slots.length - 1);
  const free: number[] = [];
  for (let i = lo; i <= hi; i++) if (!slots[i]) free.push(i);
  if (free.length === 0) {
    for (let i = 0; i < slots.length; i++) if (!slots[i]) free.push(i);
  }
  if (free.length === 0) throw new Error('Level has too few slots for its recipe');
  return free[randInt(rng, 0, free.length - 1)];
}

function pickWrong(rng: Rng, recipe: Recipe, counts: Record<ItemId, number>): ItemId {
  const pool = recipe.wrongPool.filter((w) => w.maxPerRound === undefined || (counts[w.id] ?? 0) < w.maxPerRound);
  const total = pool.reduce((s, w) => s + w.weight, 0);
  let r = rng() * total;
  for (const w of pool) {
    r -= w.weight;
    if (r < 0) return w.id;
  }
  return pool[pool.length - 1].id;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
