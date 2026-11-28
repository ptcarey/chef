import type { Caught, ItemId, Mood, Recipe } from '../data/types';
import { satisfied } from './kitchen';

export interface ScoreLine {
  /** Item shown next to the line. */
  id: ItemId;
  kind: 'missing' | 'wrong' | 'raw' | 'burnt' | 'poo';
  /** Points taken off. Not used for 'poo', which sets the score to 1. */
  minus: number;
}

export interface ScoreResult {
  score: number;
  mood: Mood;
  lines: ScoreLine[];
}

export const MAX_SCORE = 10;
export const MIN_SCORE = 1;

/**
 * Score out of 10.
 * Start at 10. Minus 1 per missing ingredient. Minus each wrong item's penalty
 * (per item caught). Minus the cook penalty once for raw and once for burnt.
 * Any poo means 1. Never below 1. Spare correct ingredients cost nothing.
 */
export function scoreFood(recipe: Recipe, caught: readonly Caught[]): ScoreResult {
  const lines: ScoreLine[] = [];
  const have = satisfied(recipe, caught);

  for (const id of recipe.required) {
    if (!have.has(id)) lines.push({ id, kind: 'missing', minus: 1 });
  }

  let poo: ItemId | null = null;
  for (const c of caught) {
    const def = recipe.items[c.id];
    if (!def) continue;
    if (def.autoOne) {
      poo = poo ?? def.id;
      continue;
    }
    if (def.penalty) lines.push({ id: def.id, kind: 'wrong', minus: def.penalty });
  }

  const cookable = caught.filter((c) => recipe.items[c.id]?.cookable);
  const raw = cookable.find((c) => c.doneness === 'raw');
  const burnt = cookable.find((c) => c.doneness === 'burnt');
  if (raw) lines.push({ id: raw.id, kind: 'raw', minus: recipe.cookPenalty.raw });
  if (burnt) lines.push({ id: burnt.id, kind: 'burnt', minus: recipe.cookPenalty.burnt });

  if (poo) lines.unshift({ id: poo, kind: 'poo', minus: 0 });

  const total = lines.reduce((s, l) => s + l.minus, 0);
  const score = poo ? MIN_SCORE : Math.max(MIN_SCORE, Math.min(MAX_SCORE, MAX_SCORE - total));

  return { score, mood: moodFor(recipe, caught, score, poo !== null), lines };
}

/** Worst thing first: poo, then chilli, then raw meat, then burnt meat, then the score. */
function moodFor(recipe: Recipe, caught: readonly Caught[], score: number, hasPoo: boolean): Mood {
  if (hasPoo) return 'gross';
  const reactions = new Set(caught.map((c) => recipe.items[c.id]?.reaction).filter(Boolean));
  if (reactions.has('spicy')) return 'spicy';
  const cookable = caught.filter((c) => recipe.items[c.id]?.cookable);
  if (cookable.some((c) => c.doneness === 'raw')) return 'cold';
  if (cookable.some((c) => c.doneness === 'burnt')) return 'burnt';
  if (score >= 9) return 'love';
  if (reactions.has('weird')) return 'weird';
  if (score >= 7) return 'happy';
  if (score >= 4) return 'meh';
  return 'sad';
}
