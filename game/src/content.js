// Emberwood — the static tables: what the world grows, what each recipe
// needs, and how the night's wolves behave. Nothing here changes during play.

import { RECIPES } from './config.js';

/** What each resource gives when gathered, and how long it takes to grow back. */
export const RESOURCE_TYPES = {
  pine: {
    label: 'Pine',
    gives: { item: 'wood', count: 3 },
    regrowSeconds: 45,
    hits: 3,
    color: '#2e6b34',
  },
  rock: {
    label: 'Boulder',
    gives: { item: 'stone', count: 2 },
    regrowSeconds: 60,
    hits: 3,
    color: '#8d8d94',
  },
  bush: {
    label: 'Berry bush',
    gives: { item: 'berries', count: 3 },
    regrowSeconds: 30,
    hits: 2,
    color: '#3f7a3a',
  },
};

/** Hotbar slots, in order. The axe is a tool, the rest are counted items. */
export const INVENTORY_SLOTS = [
  { item: 'wood', label: 'Wood', key: '1' },
  { item: 'stone', label: 'Stone', key: '2' },
  { item: 'berries', label: 'Berries', key: '3', edible: true },
  { item: 'axe', label: 'Stone axe', key: '4', tool: true },
];

/** Build menu entries, in the order they appear. */
export const BUILD_MENU = [
  { id: 'campfire', ...RECIPES.campfire, key: '1' },
  { id: 'wall', ...RECIPES.wall, key: '2' },
  { id: 'axe', ...RECIPES.axe, key: '3' },
];

/** How many wolves the night brings, by day number. */
export function wolvesForNight(day) {
  return Math.min(2 + day, 7);
}

/** The four parts of a day, as fractions of DAY_LENGTH. */
export const DAY_PHASES = [
  { name: 'dawn', from: 0.0, to: 0.12, sky: 0.25 },
  { name: 'day', from: 0.12, to: 0.55, sky: 0.0 },
  { name: 'dusk', from: 0.55, to: 0.68, sky: 0.35 },
  { name: 'night', from: 0.68, to: 1.0, sky: 0.85 },
];

/** Darkness (0 = bright noon, 1 = pitch night) at a point in the day. */
export function darknessAt(dayFraction) {
  for (const phase of DAY_PHASES) {
    if (dayFraction >= phase.from && dayFraction < phase.to) {
      const span = phase.to - phase.from;
      const at = (dayFraction - phase.from) / span;
      const next = DAY_PHASES[(DAY_PHASES.indexOf(phase) + 1) % DAY_PHASES.length];
      return phase.sky + (next.sky - phase.sky) * at;
    }
  }
  return DAY_PHASES[DAY_PHASES.length - 1].sky;
}

/** True while the sun is down. */
export function isNight(dayFraction) {
  return dayFraction >= DAY_PHASES[2].to;
}
