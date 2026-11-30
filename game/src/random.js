// Emberwood — the only source of randomness in the game.
// A small mulberry32 generator, seeded per run (or per ?seed=), so a staged
// screenshot always grows the same forest and the same wolves.

export function createRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max]. */
export function randomInt(random, min, max) {
  return Math.floor(randomRange(random, min, max + 1));
}

/** One element of a non-empty array. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}
