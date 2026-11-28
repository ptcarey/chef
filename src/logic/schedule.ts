import type { Doneness, Heat, ItemId, LevelDef, Recipe } from '../data/types';
import { makeRng, randInt, shuffle, type Rng } from './rng';

export const LANES = 3;

type SlotBody =
  | { type: 'item'; id: ItemId; lane: number; doneness?: Doneness }
  | { type: 'grill'; heats: Heat[] };

/** Something on the belt. Things with the same beat appear side by side. */
export type Slot = SlotBody & { beat: number };

/**
 * Builds the order things come down the belt for one round.
 *
 * Rules:
 * - Meat comes before the grill, so it can be cooked.
 * - Tools (the hammer) come after the first meat and before the grill.
 * - Every other required ingredient appears twice: once in each half, so a
 *   missed item gets a second chance.
 * - The level sets how many wrong items come on their own beat, how many come
 *   beside a good ingredient (a "pair", in a different lane), and how many
 *   spare ingredients there are.
 * - Results are sorted by beat.
 */
export function buildSchedule(recipe: Recipe, level: LevelDef, seed: number): Slot[] {
  const rng = makeRng(seed);
  const others = recipe.required.filter((id) => id !== 'patty');
  const toolCount = level.tools.reduce((s, t) => s + t.count, 0);
  const n =
    others.length * 2 + level.meat.count + toolCount + (level.grillAt !== undefined ? 1 : 0) + level.wrongCount + level.spareCount;
  const slots: (SlotBody | null)[] = new Array(n).fill(null);
  const lane = () => randInt(rng, 0, LANES - 1);

  let grillIdx = -1;
  if (level.grillAt !== undefined) {
    grillIdx = clamp(Math.round(n * level.grillAt), 4, n - 3);
    slots[grillIdx] = { type: 'grill', heats: shuffle<Heat>(rng, ['low', 'medium', 'high']) };
  }

  const meatEnd = grillIdx > 0 ? grillIdx - 1 : n - 1;
  const meatIdx: number[] = [];
  for (let i = 0; i < level.meat.count; i++) {
    const idx = pickFree(rng, slots, 0, Math.max(0, meatEnd - toolCount - 1));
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
  for (const id of others) {
    slots[pickFree(rng, slots, 0, half - 1)] = { type: 'item', id, lane: lane() };
    slots[pickFree(rng, slots, half, n - 1)] = { type: 'item', id, lane: lane() };
  }

  const wrongCounts: Record<ItemId, number> = {};
  const nextWrong = () => {
    const id = pickWrong(rng, recipe, wrongCounts);
    wrongCounts[id] = (wrongCounts[id] ?? 0) + 1;
    return id;
  };

  const fillers = shuffle(rng, [
    ...Array.from({ length: level.wrongCount }, () => 'wrong' as const),
    ...Array.from({ length: level.spareCount }, () => 'spare' as const),
  ]);
  for (let i = 0; i < n; i++) {
    if (slots[i]) continue;
    const kind = fillers.pop() ?? 'wrong';
    slots[i] =
      kind === 'wrong'
        ? { type: 'item', id: nextWrong(), lane: lane() }
        : { type: 'item', id: others[randInt(rng, 0, others.length - 1)], lane: lane() };
  }

  const out: Slot[] = (slots as SlotBody[]).map((s, beat) => ({ ...s, beat }));

  // Pairs: a wrong item beside a good ingredient, in another lane.
  const ingredientBeats = out
    .filter((s): s is Extract<Slot, { type: 'item' }> => s.type === 'item' && recipe.items[s.id]?.kind === 'ingredient')
    .map((s) => s);
  for (const host of shuffle(rng, ingredientBeats).slice(0, level.pairCount)) {
    const free = [0, 1, 2].filter((l) => l !== host.lane);
    out.push({ type: 'item', id: nextWrong(), lane: free[randInt(rng, 0, free.length - 1)], beat: host.beat });
  }

  return out.sort((a, b) => a.beat - b.beat);
}

function pickFree(rng: Rng, slots: (SlotBody | null)[], from: number, to: number): number {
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
  let pool = recipe.wrongPool.filter((w) => w.maxPerRound === undefined || (counts[w.id] ?? 0) < w.maxPerRound);
  if (pool.length === 0) pool = recipe.wrongPool.filter((w) => w.maxPerRound === undefined);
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
