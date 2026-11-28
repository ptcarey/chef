import type { Caught, Heat, ItemId, Recipe } from '../data/types';

export interface HammerResult {
  caught: Caught[];
  changed: { from: ItemId; to: ItemId }[];
}

/** The hammer hits everything in the trolley. Good for meatballs, bad for tomatoes. */
export function applyHammer(recipe: Recipe, caught: readonly Caught[]): HammerResult {
  const changed: { from: ItemId; to: ItemId }[] = [];
  const next = caught.map((c) => {
    const to = recipe.hammer[c.id];
    if (!to) return { ...c };
    changed.push({ from: c.id, to });
    return { ...c, id: to };
  });
  return { caught: next, changed };
}

/**
 * The trolley rolls through one grill.
 * Low: no change. Medium: raw becomes cooked. High: everything burns.
 */
export function applyGrill(recipe: Recipe, caught: readonly Caught[], heat: Heat): Caught[] {
  return caught.map((c) => {
    if (!recipe.items[c.id]?.cookable) return { ...c };
    if (heat === 'high') return { ...c, doneness: 'burnt' };
    if (heat === 'medium' && c.doneness === 'raw') return { ...c, doneness: 'cooked' };
    return { ...c };
  });
}

/** Which required ingredients are already in the trolley. */
export function satisfied(recipe: Recipe, caught: readonly Caught[]): Set<ItemId> {
  const out = new Set<ItemId>();
  for (const c of caught) {
    const def = recipe.items[c.id];
    if (def?.kind === 'ingredient') out.add(def.satisfies ?? def.id);
  }
  return out;
}

/**
 * The round can end early once the food is finished: every required
 * ingredient is in the trolley and, on a grill level, the trolley has been
 * through the grill.
 */
export function isRoundComplete(
  recipe: Recipe,
  caught: readonly Caught[],
  level: { grillAt?: number },
  grillDone: boolean,
): boolean {
  const have = satisfied(recipe, caught);
  if (!recipe.required.every((id) => have.has(id))) return false;
  return level.grillAt === undefined || grillDone;
}
