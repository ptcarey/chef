import { describe, expect, it } from 'vitest';
import { burger } from '../src/data/burger';
import { buildSchedule, LANES, type Slot } from '../src/logic/schedule';

const seeds = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
type ItemSlot = Extract<Slot, { type: 'item' }>;
const items = (s: Slot[]) => s.filter((x): x is ItemSlot => x.type === 'item');
const wrong = (s: Slot[]) => items(s).filter((x) => burger.items[x.id].kind === 'wrong');

describe('buildSchedule', () => {
  for (const level of burger.levels) {
    describe(`level ${level.id}`, () => {
      it('is the same for the same seed', () => {
        expect(buildSchedule(burger, level, 42)).toEqual(buildSchedule(burger, level, 42));
      });

      it('sorts by beat and uses valid items and lanes', () => {
        for (const seed of seeds) {
          const s = buildSchedule(burger, level, seed);
          for (let i = 1; i < s.length; i++) expect(s[i].beat).toBeGreaterThanOrEqual(s[i - 1].beat);
          for (const slot of items(s)) {
            expect(burger.items[slot.id]).toBeDefined();
            expect(slot.lane).toBeGreaterThanOrEqual(0);
            expect(slot.lane).toBeLessThan(LANES);
          }
        }
      });

      it('never puts two things in the same lane on the same beat', () => {
        for (const seed of seeds) {
          const seen = new Set<string>();
          for (const slot of items(buildSchedule(burger, level, seed))) {
            const key = `${slot.beat}:${slot.lane}`;
            expect(seen.has(key), `seed ${seed} ${key}`).toBe(false);
            seen.add(key);
          }
        }
      });

      it('sends the set number of wrong items, including pairs beside good ingredients', () => {
        for (const seed of seeds) {
          const s = buildSchedule(burger, level, seed);
          expect(wrong(s)).toHaveLength(level.wrongCount + level.pairCount);
          const byBeat = new Map<number, ItemSlot[]>();
          for (const x of items(s)) byBeat.set(x.beat, [...(byBeat.get(x.beat) ?? []), x]);
          const pairs = [...byBeat.values()].filter((row) => row.length === 2);
          expect(pairs).toHaveLength(level.pairCount);
          for (const row of pairs) {
            expect(row.some((x) => burger.items[x.id].kind === 'ingredient')).toBe(true);
            expect(row.some((x) => burger.items[x.id].kind === 'wrong')).toBe(true);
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
          const grill = s.find((x) => x.type === 'grill')?.beat ?? -1;
          const meat = items(s).filter((x) => x.id === level.meat.id).map((x) => x.beat);
          if (level.grillAt !== undefined) {
            expect(grill).toBeGreaterThan(0);
            for (const m of meat) expect(m).toBeLessThan(grill);
            expect(s.filter((x) => x.beat === grill)).toHaveLength(1);
          } else {
            expect(grill).toBe(-1);
          }
          for (const tool of level.tools) {
            const at = items(s).filter((x) => x.id === tool.id).map((x) => x.beat);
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

      it('keeps the round to about a minute', () => {
        const s = buildSchedule(burger, level, 1);
        const seconds = (s[s.length - 1].beat + 1) * level.spawnEvery;
        expect(seconds).toBeGreaterThan(40);
        expect(seconds).toBeLessThan(75);
      });
    });
  }
});
