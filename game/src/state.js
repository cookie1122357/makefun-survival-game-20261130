// Emberwood — all mutable state in one place: the player, the clearing, the
// clock, the wolves, what is built, and the backpack. Pure data plus the
// small helpers that grow the world; the rules live in systems.js.

import { DAY_LENGTH, WORLD } from './config.js';
import { createRandom, randomInt, randomRange } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const BEST_KEY = 'emberwood-best-day';

/** A fresh game. `seed` fixes the forest, the rocks and the wolf spawns. */
export function createGameState(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    random,
    screen: SCREEN_TITLE,
    day: 1,
    clock: 0.06 * DAY_LENGTH,
    time: 0,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      facing: 1,
      health: 100,
      hunger: 100,
      gatherTarget: null,
      gatherTime: 0,
      attackTime: 0,
      invulnerable: 0,
      moving: false,
      walkCycle: 0,
    },
    inventory: { wood: 0, stone: 0, berries: 2, axe: 0 },
    selected: 0,
    resources: [],
    wolves: [],
    buildings: [],
    particles: [],
    floaters: [],
    camera: { x: 0, y: 0 },
    buildOpen: false,
    buildGhost: null,
    message: '',
    messageTime: 0,
    nightSpawned: false,
    wolvesSlain: 0,
    gathered: 0,
    built: 0,
    bestDay: 0,
  };
  growForest(state);
  return state;
}

/** Scatter pines, boulders and berry bushes, clear of the camp clearing. */
export function growForest(state) {
  const { random } = state;
  const clearX = WORLD.width / 2;
  const clearY = WORLD.height / 2;
  const clearRadius = 170;
  let id = 0;
  const scatter = (type, count) => {
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 12; tries++) {
        x = randomRange(random, 70, WORLD.width - 70);
        y = randomRange(random, 70, WORLD.height - 70);
        const dx = x - clearX;
        const dy = y - clearY;
        if (dx * dx + dy * dy > clearRadius * clearRadius) break;
      }
      state.resources.push({
        id: id++,
        type,
        x,
        y,
        size: randomRange(random, 0.85, 1.25),
        hitsLeft: 0,
        regrowAt: 0,
        sway: random() * Math.PI * 2,
      });
    }
  };
  scatter('pine', 46);
  scatter('rock', 26);
  scatter('bush', 22);
  for (const resource of state.resources) {
    resource.hitsLeft = hitsFor(resource.type);
  }
}

/** How many swings a fresh resource takes. */
export function hitsFor(type) {
  return type === 'bush' ? 2 : 3;
}

/** Add items to the backpack and count the haul. */
export function addToBackpack(state, item, count) {
  state.inventory[item] = (state.inventory[item] ?? 0) + count;
  state.gathered += count;
}

/** True when the backpack holds every item in `cost`. */
export function canAfford(state, cost) {
  for (const [item, amount] of Object.entries(cost)) {
    if ((state.inventory[item] ?? 0) < amount) return false;
  }
  return true;
}

/** Spend a cost the backpack can afford. */
export function spendCost(state, cost) {
  for (const [item, amount] of Object.entries(cost)) {
    state.inventory[item] -= amount;
  }
}

/** A short-lived message line above the hotbar. */
export function say(state, text) {
  state.message = text;
  state.messageTime = 3;
}

/** A floating "+3 Wood" label over the world. */
export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#f2ead8', life: 1.1 });
}

/** A burst of sparks or leaves at a world position. */
export function addBurst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = state.random() * Math.PI * 2;
    const speed = randomRange(state.random, 40, 130);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: randomRange(state.random, 0.3, 0.7),
      maxLife: 0.7,
      color,
      size: randomInt(state.random, 2, 4),
    });
  }
}

/** The nearest living resource of any kind within reach of a point. */
export function nearestResource(state, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const resource of state.resources) {
    if (resource.hitsLeft <= 0) continue;
    const dx = resource.x - x;
    const dy = resource.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      best = resource;
      bestDistance = distance;
    }
  }
  return best;
}

/** The nearest wolf within reach of a point. */
export function nearestWolf(state, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const wolf of state.wolves) {
    const dx = wolf.x - x;
    const dy = wolf.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      best = wolf;
      bestDistance = distance;
    }
  }
  return best;
}
