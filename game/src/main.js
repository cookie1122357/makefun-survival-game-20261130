// Emberwood — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between three
// screens: title, play and game over.
//
// ?seed=N fixes the forest and the wolf spawns. ?shot=start|day|night|build|over
// (with &seed=N) stages that scene instead of running the loop, paints it
// once and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createInput } from './input.js';
import { createGameState, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { readBestDay, updateGame } from './systems.js';
import { createRenderer, drawGame } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261130;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const input = createInput(canvas);
const renderer = createRenderer(canvas);

let state = createGameState(seed);
state.bestDay = readBestDay();

// A read-only handle for play-testing and debugging in the browser console.
Object.defineProperty(window, '__emberwood', { get: () => state });

if (shot) {
  stageShot(state, shot);
  drawGame(renderer, state);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      tick(STEP);
      accumulator -= STEP;
      // Edge events (a key press, a click) live for exactly one fixed step:
      // clearing them here stops one press from firing in every catch-up step.
      input.endFrame();
    }
    input.mouse.worldX = input.mouse.x + state.camera.x;
    input.mouse.worldY = input.mouse.y + state.camera.y;
    drawGame(renderer, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** One fixed step: title and game-over clicks, the playing update, restart. */
function tick(dt) {
  if (state.screen === SCREEN_TITLE) {
    state.time += dt;
    if (input.clicked || input.pressed.has('Enter') || input.pressed.has('Space')) {
      state.screen = SCREEN_PLAY;
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (input.clicked || input.pressed.has('KeyR')) {
      restart();
    }
    return;
  }
  updateGame(state, input, dt);
  updateStatusLine();
}

/** A fresh clearing with a fresh seed, keeping the best day on the title. */
function restart() {
  const bestDay = state.bestDay;
  state = createGameState((seed + state.day * 7919 + 13) >>> 0);
  state.bestDay = bestDay;
  state.screen = SCREEN_PLAY;
}

/** Read aloud, never shown: the status line screen readers announce. */
function updateStatusLine() {
  const player = state.player;
  status.textContent = `Day ${state.day}. Health ${Math.round(player.health)}, hunger ${Math.round(player.hunger)}. `
    + `Wood ${state.inventory.wood}, stone ${state.inventory.stone}, berries ${state.inventory.berries}. `
    + `${state.wolves.length} wolves nearby.`;
}
