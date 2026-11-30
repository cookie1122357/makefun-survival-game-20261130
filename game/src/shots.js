// Emberwood — staged scenes for screenshots.
// ?shot=start|day|night|build (with &seed=N) sets the game to one exact,
// repeatable moment instead of running the loop, then paints it once and
// sets window.__shotReady so a screenshot can be taken of it.

import { DAY_LENGTH, WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, nearestResource } from './state.js';

/** Stage one named scene on a fresh state. Returns the screen to show. */
export function stageShot(state, name) {
  state.time = 1.0;
  if (name === 'start') {
    state.screen = SCREEN_TITLE;
    return state;
  }
  if (name === 'day') {
    stageDay(state);
    return state;
  }
  if (name === 'night') {
    stageNight(state);
    return state;
  }
  if (name === 'build') {
    stageBuild(state);
    return state;
  }
  if (name === 'over') {
    stageOver(state);
    return state;
  }
  state.screen = SCREEN_TITLE;
  return state;
}

/** Midday: the player mid-swing on a pine, a fire and a wall already built. */
function stageDay(state) {
  state.screen = SCREEN_PLAY;
  state.clock = 0.3 * DAY_LENGTH;
  state.day = 2;
  state.inventory = { wood: 6, stone: 4, berries: 5, axe: 1 };
  state.player.x = WORLD.width / 2;
  state.player.y = WORLD.height / 2;
  state.player.health = 92;
  state.player.hunger = 76;
  state.buildings = [
    { type: 'campfire', x: WORLD.width / 2 - 90, y: WORLD.height / 2 - 90, health: 999, flicker: 0.7 },
    { type: 'wall', x: WORLD.width / 2 - 150, y: WORLD.height / 2 - 90, health: 60, flicker: 0 },
    { type: 'wall', x: WORLD.width / 2 - 30, y: WORLD.height / 2 - 90, health: 60, flicker: 0 },
  ];
  const pine = nearestResource(state, state.player.x + 60, state.player.y - 40, 400);
  if (pine) {
    state.player.gatherTarget = pine;
    state.player.x = pine.x - 52;
    state.player.y = pine.y + 30;
    state.player.facing = 1;
  }
  state.gathered = 24;
  state.built = 3;
  state.message = 'Pine chopped — +3 wood';
  state.messageTime = 3;
  centreCamera(state);
}

/** Deep night: three wolves closing in on a lit campfire, eyes in the dark. */
function stageNight(state) {
  state.screen = SCREEN_PLAY;
  state.clock = 0.82 * DAY_LENGTH;
  state.day = 2;
  state.inventory = { wood: 3, stone: 1, berries: 2, axe: 1 };
  state.player.x = WORLD.width / 2;
  state.player.y = WORLD.height / 2;
  state.player.health = 68;
  state.player.hunger = 54;
  state.buildings = [
    { type: 'campfire', x: WORLD.width / 2, y: WORLD.height / 2 + 46, health: 999, flicker: 1.9 },
    { type: 'wall', x: WORLD.width / 2 - 120, y: WORLD.height / 2 + 46, health: 60, flicker: 0 },
    { type: 'wall', x: WORLD.width / 2 + 120, y: WORLD.height / 2 + 46, health: 60, flicker: 0 },
  ];
  state.player.y = WORLD.height / 2 - 10;
  state.wolves = [
    { x: WORLD.width / 2 - 260, y: WORLD.height / 2 - 120, health: 60, facing: 1, walkCycle: 1.2, orbit: 0.5, attackCooldown: 0, flash: 0 },
    { x: WORLD.width / 2 + 240, y: WORLD.height / 2 - 160, health: 42, facing: -1, walkCycle: 2.4, orbit: 2.1, attackCooldown: 0, flash: 0.25 },
    { x: WORLD.width / 2 + 60, y: WORLD.height / 2 - 300, health: 60, facing: -1, walkCycle: 0.4, orbit: 4.0, attackCooldown: 0, flash: 0 },
  ];
  state.nightSpawned = true;
  state.gathered = 41;
  state.built = 4;
  state.wolvesSlain = 1;
  state.message = 'Night 2 — 3 wolves are out there. Stay by the fire.';
  state.messageTime = 3;
  centreCamera(state);
}

/** Dusk: the build menu open, the player choosing what to raise. */
function stageBuild(state) {
  state.screen = SCREEN_PLAY;
  state.clock = 0.6 * DAY_LENGTH;
  state.day = 1;
  state.inventory = { wood: 9, stone: 6, berries: 4, axe: 0 };
  state.player.x = WORLD.width / 2;
  state.player.y = WORLD.height / 2;
  state.player.health = 100;
  state.player.hunger = 88;
  state.buildOpen = true;
  state.buildGhost = 'campfire';
  state.buildings = [
    { type: 'wall', x: WORLD.width / 2 - 140, y: WORLD.height / 2 + 70, health: 60, flicker: 0 },
  ];
  state.gathered = 19;
  state.built = 1;
  state.message = 'Dusk is coming — raise a campfire before dark.';
  state.messageTime = 3;
  centreCamera(state);
}

/** The run is over: the quiet-wood screen with the run's tally. */
function stageOver(state) {
  state.screen = SCREEN_OVER;
  state.clock = 0.75 * DAY_LENGTH;
  state.day = 3;
  state.inventory = { wood: 2, stone: 0, berries: 0, axe: 1 };
  state.player.health = 0;
  state.player.hunger = 0;
  state.gathered = 57;
  state.built = 5;
  state.wolvesSlain = 3;
  centreCamera(state);
}

function centreCamera(state) {
  state.camera.x = Math.max(0, Math.min(WORLD.width - 1280, state.player.x - 640));
  state.camera.y = Math.max(0, Math.min(WORLD.height - 720, state.player.y - 360));
}
