import { describe, expect, it } from 'vitest';
import { burger } from '../src/data/burger';
import { buildSchedule, LANES, type Slot } from '../src/logic/schedule';

const seeds = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const items = (s: Slot[]) => s.filter((x): x is Extract<Slot, { type: 'item' }> => x.type === 'item');

describe('buildSchedule', () => {
  for (const level of burger.levels) {
    describe(`level ${level.id}`, () => {
      it('is the same for the same seed', () => {
        expect(buildSchedule(burger, level, 42)).toEqual(buildSchedule(burger, level, 42));
      });

      it('fills every slot with a valid item and lane', () => {
        for (const seed of seeds) {
          const s = buildSchedule(burger, level, seed);
          expect(s).toHaveLength(level.slots);
          for (const slot of items(s)) {
            expect(burger.items[slot.id]).toBeDefined();
            expect(slot.lane).toBeGreaterThanOrEqual(0);
            expect(slot.lane).toBeLessThan(LANES);
          }
        }
      });

      it('includes every required ingredient at least twice', () => {
        for (const seed of seeds) {
          const s = items(buildSchedule(burger, level, seed));
          for (const id of burger.required) {
            const count = s.filter((x) => (burger.items[x.id].satisfies ?? x.id) === id).length;
            expect(count, `${id} seed ${seed}`).toBeGreaterThanOrEqual(2);
          }
        }
      });

      it('sends meat and tools before the grill, with a tool after the first meat', () => {
        for (const seed of seeds) {
          const s = buildSchedule(burger, level, seed);
          const grill = s.findIndex((x) => x.type === 'grill');
          const meat = s.flatMap((x, i) => (x.type === 'item' && x.id === level.meat.id ? [i] : []));
          if (level.grillAt !== undefined) {
            expect(grill).toBeGreaterThan(0);
            for (const m of meat) expect(m).toBeLessThan(grill);
          } else {
            expect(grill).toBe(-1);
          }
          for (const tool of level.tools) {
            const at = s.flatMap((x, i) => (x.type === 'item' && x.id === tool.id ? [i] : []));
            expect(at).toHaveLength(tool.count);
            expect(Math.max(...at)).toBeGreaterThan(Math.min(...meat));
            if (grill > 0) for (const t of at) expect(t).toBeLessThan(grill);
          }
        }
      });

      it('never sends more than 2 poos', () => {
        for (const seed of seeds) {
          expect(items(buildSchedule(burger, level, seed)).filter((x) => x.id === 'poo').length).toBeLessThanOrEqual(2);
        }
      });
    });
  }
});
