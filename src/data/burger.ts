import type { Recipe } from './types';

/**
 * Burger recipe. All tuning lives here so new foods (donuts, pancakes) are
 * mostly a new recipe file plus art.
 */
export const burger: Recipe = {
  id: 'burger',
  name: 'Burger',
  required: ['bun', 'patty', 'cheese', 'tomato', 'lettuce', 'sauce'],
  items: {
    bun: { id: 'bun', label: 'Bun', kind: 'ingredient', art: 'bun', shape: 'bun' },
    patty: { id: 'patty', label: 'Patty', kind: 'ingredient', art: 'patty', shape: 'patty', cookable: true },
    meatball: {
      id: 'meatball',
      label: 'Meatball',
      kind: 'ingredient',
      art: 'meatball',
      shape: 'meatball',
      cookable: true,
      satisfies: 'patty',
      penalty: 2,
      reaction: 'weird',
    },
    cheese: { id: 'cheese', label: 'Cheese', kind: 'ingredient', art: 'cheese', emoji: '🧀' },
    tomato: { id: 'tomato', label: 'Tomato', kind: 'ingredient', art: 'tomato', emoji: '🍅' },
    squishedTomato: {
      id: 'squishedTomato',
      label: 'Squished tomato',
      kind: 'ingredient',
      art: 'squished-tomato',
      emoji: '🍅',
      squashY: 0.4,
      satisfies: 'tomato',
      penalty: 1,
    },
    lettuce: { id: 'lettuce', label: 'Lettuce', kind: 'ingredient', art: 'lettuce', emoji: '🥬' },
    sauce: { id: 'sauce', label: 'Tomato sauce', kind: 'ingredient', art: 'sauce', emoji: '🥫' },

    chilli: { id: 'chilli', label: 'Chilli', kind: 'wrong', art: 'chilli', emoji: '🌶️', penalty: 3, reaction: 'spicy' },
    pasta: { id: 'pasta', label: 'Pasta', kind: 'wrong', art: 'pasta', emoji: '🍝', penalty: 2, reaction: 'weird' },
    broccoli: { id: 'broccoli', label: 'Broccoli', kind: 'wrong', art: 'broccoli', emoji: '🥦', penalty: 2, reaction: 'weird' },
    donut: { id: 'donut', label: 'Donut', kind: 'wrong', art: 'donut', emoji: '🍩', penalty: 2, reaction: 'weird' },
    poo: { id: 'poo', label: 'Poo', kind: 'wrong', art: 'poo', buddy: 'fly', emoji: '💩', autoOne: true, reaction: 'gross' },

    hammer: { id: 'hammer', label: 'Hammer', kind: 'tool', art: 'hammer', emoji: '🔨' },
  },
  hammer: {
    meatball: 'patty',
    tomato: 'squishedTomato',
  },
  wrongPool: [
    { id: 'chilli', weight: 3 },
    { id: 'pasta', weight: 3 },
    { id: 'broccoli', weight: 2 },
    { id: 'donut', weight: 2 },
    { id: 'poo', weight: 2, maxPerRound: 2 },
  ],
  cookPenalty: { raw: 2, burnt: 2 },
  levels: [
    {
      id: 1,
      name: 'Catch it!',
      badge: '🛒',
      slots: 18,
      spawnEvery: 2.6,
      beltSpeed: 190,
      meat: { id: 'patty', doneness: 'cooked', count: 2 },
      tools: [],
      wrongShare: 0.7,
    },
    {
      id: 2,
      name: 'Grill it!',
      badge: '🔥',
      slots: 20,
      spawnEvery: 2.4,
      beltSpeed: 205,
      meat: { id: 'patty', doneness: 'raw', count: 2 },
      tools: [],
      grillAt: 0.5,
      wrongShare: 0.7,
    },
    {
      id: 3,
      name: 'Smash it!',
      badge: '🔨',
      slots: 22,
      spawnEvery: 2.3,
      beltSpeed: 220,
      meat: { id: 'meatball', doneness: 'raw', count: 2 },
      tools: [{ id: 'hammer', count: 2 }],
      grillAt: 0.6,
      wrongShare: 0.7,
    },
  ],
};
