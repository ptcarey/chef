import { describe, expect, it } from 'vitest';
import { burger } from '../src/data/burger';
import type { Caught } from '../src/data/types';
import { scoreFood } from '../src/logic/scoring';

const perfect: Caught[] = [
  { id: 'bun' },
  { id: 'patty', doneness: 'cooked' },
  { id: 'cheese' },
  { id: 'tomato' },
  { id: 'lettuce' },
  { id: 'sauce' },
];

describe('scoreFood', () => {
  it('gives 10 for a perfect burger', () => {
    const r = scoreFood(burger, perfect);
    expect(r.score).toBe(10);
    expect(r.mood).toBe('love');
    expect(r.lines).toEqual([]);
  });

  it('does not penalise spare correct ingredients', () => {
    expect(scoreFood(burger, [...perfect, { id: 'cheese' }, { id: 'patty', doneness: 'cooked' }]).score).toBe(10);
  });

  it('takes 1 off per missing ingredient', () => {
    const r = scoreFood(burger, perfect.filter((c) => c.id !== 'cheese' && c.id !== 'lettuce'));
    expect(r.score).toBe(8);
    expect(r.lines.filter((l) => l.kind === 'missing').map((l) => l.id)).toEqual(['cheese', 'lettuce']);
  });

  it('takes 3 off per chilli and the mouth reacts to the spice', () => {
    const r = scoreFood(burger, [...perfect, { id: 'chilli' }, { id: 'chilli' }]);
    expect(r.score).toBe(4);
    expect(r.mood).toBe('spicy');
  });

  it('drops straight to 1 with any poo', () => {
    const r = scoreFood(burger, [...perfect, { id: 'poo' }]);
    expect(r.score).toBe(1);
    expect(r.mood).toBe('gross');
    expect(r.lines[0].kind).toBe('poo');
  });

  it('never goes below 1', () => {
    expect(scoreFood(burger, []).score).toBe(4);
    const lots: Caught[] = Array.from({ length: 6 }, () => ({ id: 'chilli' }));
    expect(scoreFood(burger, lots).score).toBe(1);
  });

  it('takes 2 off once for raw and once for burnt meat', () => {
    const r = scoreFood(burger, [
      ...perfect.filter((c) => c.id !== 'patty'),
      { id: 'patty', doneness: 'raw' },
      { id: 'patty', doneness: 'raw' },
      { id: 'patty', doneness: 'burnt' },
    ]);
    expect(r.score).toBe(6);
  });

  it('counts an unflattened meatball as the patty but takes 2 off', () => {
    const r = scoreFood(burger, [...perfect.filter((c) => c.id !== 'patty'), { id: 'meatball', doneness: 'cooked' }]);
    expect(r.score).toBe(8);
    expect(r.lines.some((l) => l.kind === 'missing')).toBe(false);
  });

  it('counts a squished tomato as tomato but takes 1 off', () => {
    const r = scoreFood(burger, [...perfect.filter((c) => c.id !== 'tomato'), { id: 'squishedTomato' }]);
    expect(r.score).toBe(9);
  });

  it('reacts to raw meat as cold, not cooked', () => {
    const r = scoreFood(burger, [...perfect.filter((c) => c.id !== 'patty'), { id: 'patty', doneness: 'raw' }]);
    expect(r.score).toBe(8);
    expect(r.mood).toBe('cold');
  });

  it('reacts to burnt meat as burnt', () => {
    const r = scoreFood(burger, [...perfect.filter((c) => c.id !== 'patty'), { id: 'patty', doneness: 'burnt' }]);
    expect(r.mood).toBe('burnt');
  });

  it('only says spicy when there is a chilli', () => {
    const raw = [...perfect.filter((c) => c.id !== 'patty'), { id: 'patty', doneness: 'raw' as const }];
    expect(scoreFood(burger, raw).mood).not.toBe('spicy');
    expect(scoreFood(burger, [...raw, { id: 'chilli' }]).mood).toBe('spicy');
  });

  it('puts poo ahead of everything', () => {
    const r = scoreFood(burger, [{ id: 'patty', doneness: 'raw' }, { id: 'chilli' }, { id: 'poo' }]);
    expect(r.mood).toBe('gross');
  });
});
