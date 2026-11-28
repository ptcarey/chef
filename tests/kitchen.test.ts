import { describe, expect, it } from 'vitest';
import { burger } from '../src/data/burger';
import { applyGrill, applyHammer, satisfied } from '../src/logic/kitchen';

describe('applyHammer', () => {
  it('flattens meatballs into patties and keeps how cooked they are', () => {
    const r = applyHammer(burger, [{ id: 'meatball', doneness: 'cooked' }, { id: 'cheese' }]);
    expect(r.caught).toEqual([{ id: 'patty', doneness: 'cooked' }, { id: 'cheese' }]);
    expect(r.changed).toEqual([{ from: 'meatball', to: 'patty' }]);
  });

  it('squishes tomatoes', () => {
    expect(applyHammer(burger, [{ id: 'tomato' }]).caught).toEqual([{ id: 'squishedTomato' }]);
  });

  it('leaves the original list untouched', () => {
    const before = [{ id: 'meatball' }];
    applyHammer(burger, before);
    expect(before).toEqual([{ id: 'meatball' }]);
  });
});

describe('applyGrill', () => {
  const tray = [{ id: 'patty', doneness: 'raw' as const }, { id: 'cheese' }];

  it('low heat leaves raw meat raw', () => {
    expect(applyGrill(burger, tray, 'low')[0].doneness).toBe('raw');
  });

  it('medium heat cooks raw meat', () => {
    expect(applyGrill(burger, tray, 'medium')[0].doneness).toBe('cooked');
  });

  it('high heat burns meat', () => {
    expect(applyGrill(burger, tray, 'high')[0].doneness).toBe('burnt');
  });

  it('only cooks cookable items', () => {
    expect(applyGrill(burger, tray, 'high')[1]).toEqual({ id: 'cheese' });
  });
});

describe('satisfied', () => {
  it('maps stand-ins to the ingredient they count as', () => {
    const s = satisfied(burger, [{ id: 'meatball' }, { id: 'squishedTomato' }, { id: 'poo' }]);
    expect([...s].sort()).toEqual(['patty', 'tomato']);
  });
});
