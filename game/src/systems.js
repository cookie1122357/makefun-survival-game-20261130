// Emberwood — the rules: movement, gathering, hunger, crafting, building,
// wolves, and the day rolling over. Mutates the state; draws nothing.

import { CAMPFIRE, DAY_LENGTH, PLAYER, RECIPES, VIEW, WOLF, WORLD } from './config.js';
import { darknessAt, isNight, wolvesForNight } from './content.js';
import {
  addBurst, addFloater, addToBackpack, canAfford, hitsFor, nearestResource,
  nearestWolf, say, spendCost, SCREEN_OVER, SCREEN_PLAY,
} from './state.js';

export const EVENT_NONE = 0;

/** One fixed step of the game, while the player is playing. */
export function updateGame(state, input, dt) {
  state.time += dt;
  advanceClock(state, dt);
  updatePlayer(state, input, dt);
  updateGathering(state, input, dt);
  updateAttack(state, input, dt);
  updateBuilding(state, input);
  updateHunger(state, dt);
  updateWolves(state, dt);
  updateResources(state, dt);
  updateParticles(state, dt);
  if (state.messageTime > 0) state.messageTime -= dt;
  if (state.player.health <= 0) {
    state.player.health = 0;
    state.screen = SCREEN_OVER;
    saveBestDay(state);
  }
  updateCamera(state);
}

/** The clock runs; midnight rolls the day over and the wolves leave at dawn. */
export function advanceClock(state, dt) {
  const wasNight = isNight(state.clock / DAY_LENGTH);
  state.clock += dt;
  if (state.clock >= DAY_LENGTH) {
    state.clock -= DAY_LENGTH;
    state.day += 1;
    state.nightSpawned = false;
    if (state.wolves.length > 0) {
      say(state, `Day ${state.day} — the wolves melt back into the trees.`);
      state.wolves = [];
    }
  }
  const nowNight = isNight(state.clock / DAY_LENGTH);
  if (nowNight && !wasNight && !state.nightSpawned) {
    state.nightSpawned = true;
    spawnNightWolves(state);
  }
}

/** WASD / arrows move the player; walls, the fire and the world's edge stop them. */
export function updatePlayer(state, input, dt) {
  const player = state.player;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(dx, dy);
  if (length > 0) {
    dx /= length;
    dy /= length;
    player.x += dx * PLAYER.speed * dt;
    player.y += dy * PLAYER.speed * dt;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    player.moving = true;
    player.walkCycle += dt * 10;
  } else {
    player.moving = false;
  }
  player.x = Math.max(PLAYER.radius, Math.min(WORLD.width - PLAYER.radius, player.x));
  player.y = Math.max(PLAYER.radius, Math.min(WORLD.height - PLAYER.radius, player.y));
  for (const building of state.buildings) {
    const radius = building.type === 'campfire' ? 22 : 26;
    const bx = building.x - player.x;
    const by = building.y - player.y;
    const distance = Math.hypot(bx, by);
    const minDistance = radius + PLAYER.radius - 4;
    if (distance > 0 && distance < minDistance) {
      player.x -= (bx / distance) * (minDistance - distance);
      player.y -= (by / distance) * (minDistance - distance);
    }
  }
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.attackTime > 0) player.attackTime -= dt;

  if (input.pressed.has('KeyF')) eatBerries(state);
  if (input.pressed.has('KeyB')) {
    state.buildOpen = !state.buildOpen;
    state.buildGhost = state.buildOpen ? 'campfire' : null;
  }
  if (state.buildOpen && input.pressed.has('Escape')) {
    state.buildOpen = false;
    state.buildGhost = null;
  }
  if (state.buildOpen) {
    if (input.pressed.has('Digit1')) state.buildGhost = 'campfire';
    if (input.pressed.has('Digit2')) state.buildGhost = 'wall';
    if (input.pressed.has('Digit3')) craftAxe(state);
  } else {
    if (input.pressed.has('Digit1')) state.selected = 0;
    if (input.pressed.has('Digit2')) state.selected = 1;
    if (input.pressed.has('Digit3')) state.selected = 2;
    if (input.pressed.has('Digit4')) state.selected = 3;
  }
}

/** Holding the mouse on a nearby pine, boulder or bush swings at it. */
export function updateGathering(state, input, dt) {
  const player = state.player;
  if (!input.mouse.down || state.buildOpen) {
    player.gatherTarget = null;
    player.gatherTime = 0;
    return;
  }
  const target = nearestResource(state, input.mouse.worldX, input.mouse.worldY, PLAYER.reach + 26);
  const nearPlayer = target && Math.hypot(target.x - player.x, target.y - player.y) < PLAYER.reach + 34;
  if (!target || !nearPlayer) {
    player.gatherTarget = null;
    player.gatherTime = 0;
    return;
  }
  if (player.gatherTarget !== target) {
    player.gatherTarget = target;
    player.gatherTime = 0;
  }
  const hasAxe = state.inventory.axe > 0;
  const swingTime = target.type === 'pine' && hasAxe ? PLAYER.gatherTime / 2 : PLAYER.gatherTime;
  player.gatherTime += dt;
  if (player.gatherTime >= swingTime) {
    player.gatherTime = 0;
    target.hitsLeft -= 1;
    addBurst(state, target.x, target.y - 10, target.type === 'pine' ? '#7fae5a' : '#c9c9c9', 5);
    if (target.hitsLeft <= 0) {
      const { item, count } = yieldOf(target.type);
      addToBackpack(state, item, count);
      addFloater(state, target.x, target.y - 34, `+${count} ${item}`, '#ffe9a8');
      target.regrowAt = state.time + regrowSeconds(target.type);
    }
  }
}

function yieldOf(type) {
  if (type === 'pine') return { item: 'wood', count: 3 };
  if (type === 'rock') return { item: 'stone', count: 2 };
  return { item: 'berries', count: 3 };
}

function regrowSeconds(type) {
  if (type === 'pine') return 45;
  if (type === 'rock') return 60;
  return 30;
}

/** Holding the mouse on a nearby wolf swings the axe (or fists) at it. */
export function updateAttack(state, input, dt) {
  const player = state.player;
  if (!input.mouse.down || state.buildOpen || player.attackTime > 0) return;
  const wolf = nearestWolf(state, input.mouse.worldX, input.mouse.worldY, PLAYER.attackRange + 30);
  const nearPlayer = wolf && Math.hypot(wolf.x - player.x, wolf.y - player.y) < PLAYER.attackRange + 26;
  if (!wolf || !nearPlayer) return;
  player.attackTime = PLAYER.attackTime;
  const damage = state.inventory.axe > 0 ? 55 : PLAYER.attackDamage;
  wolf.health -= damage;
  wolf.flash = 0.25;
  wolf.x += ((wolf.x - player.x) / Math.max(1, Math.hypot(wolf.x - player.x, wolf.y - player.y))) * 14;
  wolf.y += ((wolf.y - player.y) / Math.max(1, Math.hypot(wolf.x - player.x, wolf.y - player.y))) * 14;
  addBurst(state, wolf.x, wolf.y, '#ff5a3c', 6);
  if (wolf.health <= 0) {
    state.wolves = state.wolves.filter((other) => other !== wolf);
    state.wolvesSlain += 1;
    addToBackpack(state, 'berries', 2);
    addFloater(state, wolf.x, wolf.y - 24, 'Wolf driven off! +2 berries', '#ffb199');
    say(state, 'The wolf is driven off. It left berries behind.');
  }
}

/** The build menu: pick a recipe, click the ghost to place it. */
export function updateBuilding(state, input) {
  if (!state.buildOpen || !state.buildGhost) return;
  const ghost = state.buildGhost;
  if (ghost === 'axe') return;
  const player = state.player;
  const gx = input.mouse.worldX;
  const gy = input.mouse.worldY;
  const distance = Math.hypot(gx - player.x, gy - player.y);
  const cost = ghost === 'campfire' ? RECIPES.campfire.cost : RECIPES.wall.cost;
  const spotFree = state.buildings.every((b) => Math.hypot(b.x - gx, b.y - gy) > 52)
    && state.resources.every((r) => Math.hypot(r.x - gx, r.y - gy) > 44);
  state.buildValid = distance < PLAYER.reach * 2.4 && spotFree && canAfford(state, cost);
  if (input.clicked && state.buildValid) {
    spendCost(state, cost);
    state.buildings.push({
      type: ghost,
      x: gx,
      y: gy,
      health: ghost === 'campfire' ? 999 : 60,
      flicker: state.random() * Math.PI * 2,
    });
    state.built += 1;
    addBurst(state, gx, gy, '#ffd23f', 10);
    addFloater(state, gx, gy - 30, ghost === 'campfire' ? 'Campfire lit!' : 'Wall raised!', '#ffe9a8');
    if (ghost === 'campfire') say(state, 'The campfire pushes the dark back. Wolves will keep away.');
    input.clicked = false;
  }
}

/** Craft the stone axe straight into the backpack. */
export function craftAxe(state) {
  if (state.inventory.axe > 0) {
    say(state, 'You already carry a stone axe.');
    return;
  }
  if (!canAfford(state, RECIPES.axe.cost)) {
    say(state, 'Need 2 wood and 2 stone for the axe.');
    return;
  }
  spendCost(state, RECIPES.axe.cost);
  state.inventory.axe = 1;
  state.built += 1;
  say(state, 'Stone axe crafted — chopping is twice as fast.');
}

/** Eat one berry: +28 hunger. */
export function eatBerries(state) {
  if (state.inventory.berries <= 0) {
    say(state, 'No berries to eat — pick a berry bush.');
    return;
  }
  state.inventory.berries -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 28);
  addFloater(state, state.player.x, state.player.y - 30, '+28 hunger', '#ff9db1');
}

/** Hunger always falls; starving hurts; a full belly and a warm fire heal. */
export function updateHunger(state, dt) {
  const player = state.player;
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamage * dt;
  } else if (player.hunger > 70) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.regenRate * dt);
  }
  const nearFire = state.buildings.some(
    (b) => b.type === 'campfire' && Math.hypot(b.x - player.x, b.y - player.y) < CAMPFIRE.lightRadius * 0.8,
  );
  if (nearFire) {
    player.health = Math.min(PLAYER.maxHealth, player.health + CAMPFIRE.healRate * dt);
  }
}

/** Wolves arrive at dusk, hunt the player, and fear the firelight. */
export function updateWolves(state, dt) {
  const player = state.player;
  const fires = state.buildings.filter((b) => b.type === 'campfire');
  for (const wolf of state.wolves) {
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const distance = Math.hypot(dx, dy) || 1;
    const playerNearFire = fires.some((f) => Math.hypot(f.x - player.x, f.y - player.y) < CAMPFIRE.lightRadius);
    let moveX = dx / distance;
    let moveY = dy / distance;
    let speed = isNight(state.clock / DAY_LENGTH) ? WOLF.speedNight : WOLF.speed;
    if (playerNearFire) {
      // Circle the fire's edge instead of stepping into the light.
      const fire = fires[0];
      const fx = wolf.x - fire.x;
      const fy = wolf.y - fire.y;
      const fireDistance = Math.hypot(fx, fy) || 1;
      const edge = CAMPFIRE.lightRadius + 12;
      if (fireDistance < edge) {
        moveX = fx / fireDistance;
        moveY = fy / fireDistance;
        speed = WOLF.speed;
      } else {
        moveX = (Math.cos(state.time * 0.6 + wolf.orbit) * 0.7 + dx / distance * 0.3);
        moveY = (Math.sin(state.time * 0.6 + wolf.orbit) * 0.7 + dy / distance * 0.3);
      }
    }
    wolf.x += moveX * speed * dt;
    wolf.y += moveY * speed * dt;
    wolf.x = Math.max(20, Math.min(WORLD.width - 20, wolf.x));
    wolf.y = Math.max(20, Math.min(WORLD.height - 20, wolf.y));
    wolf.facing = moveX >= 0 ? 1 : -1;
    wolf.walkCycle += dt * 9;
    if (distance < WOLF.attackRange && wolf.attackCooldown <= 0 && player.invulnerable <= 0) {
      wolf.attackCooldown = WOLF.attackTime;
      player.health -= WOLF.damage;
      player.invulnerable = PLAYER.invulnerable;
      addBurst(state, player.x, player.y, '#e2483d', 8);
      addFloater(state, player.x, player.y - 30, `-${WOLF.damage} HP`, '#ff7a6b');
    }
  }
  // Keep wolves from piling on one spot.
  for (let i = 0; i < state.wolves.length; i++) {
    for (let j = i + 1; j < state.wolves.length; j++) {
      const a = state.wolves[i];
      const b = state.wolves[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0 && distance < 34) {
        const push = (34 - distance) / 2;
        a.x -= (dx / distance) * push;
        a.y -= (dy / distance) * push;
        b.x += (dx / distance) * push;
        b.y += (dy / distance) * push;
      }
    }
  }
}

/** Night falls: wolves slip in from the treeline, away from the player. */
export function spawnNightWolves(state) {
  const count = wolvesForNight(state.day);
  for (let i = 0; i < count; i++) {
    const angle = state.random() * Math.PI * 2;
    const radius = 620;
    const x = Math.max(40, Math.min(WORLD.width - 40, state.player.x + Math.cos(angle) * radius));
    const y = Math.max(40, Math.min(WORLD.height - 40, state.player.y + Math.sin(angle) * radius));
    state.wolves.push({
      x,
      y,
      health: WOLF.maxHealth,
      facing: 1,
      walkCycle: state.random() * 6,
      orbit: state.random() * Math.PI * 2,
      attackCooldown: 0,
      flash: 0,
    });
  }
  say(state, `Night ${state.day} — ${count} wolves are out there. Stay by the fire.`);
}

/** Stripped resources grow back after their timer. */
export function updateResources(state, dt) {
  void dt;
  for (const resource of state.resources) {
    if (resource.hitsLeft <= 0 && state.time >= resource.regrowAt) {
      resource.hitsLeft = hitsFor(resource.type);
    }
  }
}

/** Sparks fade, labels float up. */
export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const floater of state.floaters) {
    floater.y -= 26 * dt;
    floater.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

/** The camera keeps the player centred, clamped to the clearing. */
export function updateCamera(state) {
  const player = state.player;
  state.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2));
  state.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2));
}

/** Best day survived, kept in the browser only. */
export function saveBestDay(state) {
  try {
    const previous = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    if (state.day > previous) window.localStorage.setItem(BEST_KEY, String(state.day));
    state.bestDay = Math.max(previous, state.day);
  } catch {
    state.bestDay = state.day;
  }
}

export function readBestDay() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** How dark the world is right now, 0 to 1. */
export function currentDarkness(state) {
  return darknessAt(state.clock / DAY_LENGTH);
}
