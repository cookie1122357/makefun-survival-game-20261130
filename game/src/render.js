// Emberwood — everything the eye sees: the clearing, the pines and rocks,
// the player and the wolves, the night falling and the firelight pushing it
// back, and the HUD in the same wood-and-ember art. Reads state, draws it.

import { CAMPFIRE, COLORS, VIEW, WORLD } from './config.js';
import { BUILD_MENU, INVENTORY_SLOTS, darknessAt } from './content.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { currentDarkness } from './systems.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightCtx = lightCanvas.getContext('2d');
  return { ctx, lightCanvas, lightCtx };
}

/** Paint one frame. `time` is the game's clock, for flicker and sway. */
export function drawGame(renderer, state) {
  const { ctx } = renderer;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === SCREEN_TITLE) {
    drawTitleScreen(renderer, state);
    return;
  }
  const camera = state.camera;
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, state);
  drawWorldObjects(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  ctx.restore();
  drawNightLight(renderer, state);
  drawWolfEyes(renderer, state);
  drawHud(ctx, state);
  if (state.buildOpen) drawBuildMenu(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOverScreen(ctx, state);
}

/** Grass with mown patches, a worn dirt clearing where the camp sits. */
export function drawGround(ctx, state) {
  ctx.fillStyle = COLORS.grassLight;
  ctx.fillRect(state.camera.x - 4, state.camera.y - 4, VIEW.width + 8, VIEW.height + 8);
  const patchSize = 120;
  const startX = Math.floor(state.camera.x / patchSize) * patchSize;
  const startY = Math.floor(state.camera.y / patchSize) * patchSize;
  for (let x = startX; x < state.camera.x + VIEW.width + patchSize; x += patchSize) {
    for (let y = startY; y < state.camera.y + VIEW.height + patchSize; y += patchSize) {
      const checker = (Math.floor(x / patchSize) + Math.floor(y / patchSize)) % 2 === 0;
      ctx.fillStyle = checker ? COLORS.grassLight : COLORS.grassDark;
      ctx.fillRect(x, y, patchSize, patchSize);
    }
  }
  // The camp clearing, worn to dirt in the middle of the world.
  ctx.fillStyle = COLORS.dirt;
  ctx.beginPath();
  ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 180, 130, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.grassDry;
  ctx.beginPath();
  ctx.ellipse(WORLD.width / 2, WORLD.height / 2, 200, 148, 0, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Resources, buildings, wolves and the player, sorted by height so near
 *  things overlap far things the way a clearing should. */
export function drawWorldObjects(ctx, state) {
  const drawables = [];
  for (const resource of state.resources) {
    if (resource.hitsLeft > 0) drawables.push({ y: resource.y, draw: () => drawResource(ctx, resource, state) });
  }
  for (const building of state.buildings) {
    drawables.push({ y: building.y, draw: () => drawBuilding(ctx, building, state) });
  }
  for (const wolf of state.wolves) {
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, state) });
  }
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
}

export function drawResource(ctx, resource, state) {
  const { x, y, size } = resource;
  const sway = Math.sin(state.time * 1.2 + resource.sway) * 2;
  if (resource.type === 'pine') {
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 4 * size, y - 6 * size, 8 * size, 16 * size);
    ctx.fillStyle = COLORS.pineDark;
    drawPineLayer(ctx, x + sway, y - 14 * size, 34 * size, 30 * size);
    ctx.fillStyle = COLORS.pine;
    drawPineLayer(ctx, x + sway, y - 34 * size, 26 * size, 26 * size);
    drawPineLayer(ctx, x + sway, y - 52 * size, 17 * size, 22 * size);
  } else if (resource.type === 'rock') {
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 26 * size, 14 * size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.ellipse(x - 3 * size, y - 6 * size, 22 * size, 18 * size, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.ellipse(x - 8 * size, y - 12 * size, 9 * size, 6 * size, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.bush;
    ctx.beginPath();
    ctx.arc(x - 12 * size, y - 4, 14 * size, 0, Math.PI * 2);
    ctx.arc(x + 10 * size, y - 6, 15 * size, 0, Math.PI * 2);
    ctx.arc(x, y - 14 * size, 13 * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.berry;
    for (const [bx, by] of [[-12, -8], [8, -14], [2, -2], [14, -4], [-4, -18]]) {
      ctx.beginPath();
      ctx.arc(x + bx * size, y + by * size, 3.4 * size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (resource.hitsLeft < 3 && resource.type !== 'bush') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 20 * size);
    ctx.lineTo(x + 8, y - 20 * size);
    ctx.stroke();
  }
}

function drawPineLayer(ctx, x, y, width, height) {
  ctx.beginPath();
  ctx.moveTo(x, y - height / 2);
  ctx.lineTo(x - width / 2, y + height / 2);
  ctx.lineTo(x + width / 2, y + height / 2);
  ctx.closePath();
  ctx.fill();
}

export function drawBuilding(ctx, building, state) {
  const { x, y } = building;
  if (building.type === 'campfire') {
    const flicker = 1 + Math.sin(state.time * 7 + building.flicker) * 0.12;
    ctx.fillStyle = COLORS.rockDark;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 24, y + Math.sin(angle) * 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = COLORS.trunk;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillRect(-14, -3, 28, 6);
    ctx.rotate(-1);
    ctx.fillRect(-14, -3, 28, 6);
    ctx.restore();
    ctx.fillStyle = COLORS.fireEdge;
    ctx.beginPath();
    ctx.ellipse(x, y - 12 * flicker, 13 * flicker, 18 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.ellipse(x, y - 10 * flicker, 8 * flicker, 12 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.fireCore;
    ctx.beginPath();
    ctx.ellipse(x, y - 7 * flicker, 4.5 * flicker, 7 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.wallDark;
    ctx.fillRect(x - 26, y - 26, 52, 30);
    ctx.fillStyle = COLORS.wall;
    for (let i = 0; i < 5; i++) {
      const logX = x - 22 + i * 11;
      ctx.fillRect(logX, y - 30, 9, 34);
      ctx.beginPath();
      ctx.moveTo(logX, y - 30);
      ctx.lineTo(logX + 4.5, y - 37);
      ctx.lineTo(logX + 9, y - 30);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawPlayer(ctx, state) {
  const player = state.player;
  const bob = player.moving ? Math.sin(player.walkCycle) * 2 : 0;
  const blink = player.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.translate(player.x, player.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(14, -8, 12, 12);
  ctx.lineTo(-12, 12);
  ctx.quadraticCurveTo(-14, -8, 0, -20);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = COLORS.playerHood;
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(player.facing * 3, -15, 6, 0, Math.PI * 2);
  ctx.fill();
  // Axe in hand when carrying one.
  if (state.inventory.axe > 0) {
    const swing = player.attackTime > 0 ? -0.9 : 0.3;
    ctx.save();
    ctx.translate(player.facing * 12, -4);
    ctx.rotate(swing);
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(-2, -12, 4, 18);
    ctx.fillStyle = COLORS.rock;
    ctx.fillRect(-7, -16, 14, 7);
    ctx.restore();
  }
  // Gather swing: a small arc while working a resource.
  if (player.gatherTarget) {
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 22, -0.6 + Math.sin(state.time * 14) * 0.5, 0.9 + Math.sin(state.time * 14) * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWolf(ctx, wolf, state) {
  const bob = Math.sin(wolf.walkCycle) * 2;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob * 0.3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.flash > 0 ? '#8a5a55' : COLORS.wolf;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout, tail.
  ctx.beginPath();
  ctx.arc(wolf.facing * 18, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.wolfDark;
  ctx.beginPath();
  ctx.moveTo(wolf.facing * 18 - 6, -13);
  ctx.lineTo(wolf.facing * 18 - 2, -20);
  ctx.lineTo(wolf.facing * 18 + 2, -13);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wolf.facing * 18 + 3, -13);
  ctx.lineTo(wolf.facing * 18 + 7, -20);
  ctx.lineTo(wolf.facing * 18 + 10, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.wolf;
  ctx.beginPath();
  ctx.ellipse(wolf.facing * 26, -4, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-wolf.facing * 18, -2);
  ctx.quadraticCurveTo(-wolf.facing * 30, -8, -wolf.facing * 28, 4);
  ctx.quadraticCurveTo(-wolf.facing * 20, 2, -wolf.facing * 18, 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = COLORS.wolfDark;
  ctx.lineWidth = 3;
  for (const leg of [-10, -3, 4, 11]) {
    ctx.beginPath();
    ctx.moveTo(leg, 6);
    ctx.lineTo(leg + Math.sin(wolf.walkCycle + leg) * 3, 12);
    ctx.stroke();
  }
  // Health bar when hurt.
  if (wolf.health < 60) {
    ctx.fillStyle = COLORS.barBack;
    ctx.fillRect(-16, -28, 32, 5);
    ctx.fillStyle = COLORS.barHealth;
    ctx.fillRect(-16, -28, 32 * (wolf.health / 60), 5);
  }
  ctx.restore();
}

export function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, state) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life);
    ctx.fillStyle = floater.color;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

/** The night: one dark sheet over the world, with warm holes cut where the
 *  fires burn and a small glow around the player. */
export function drawNightLight(renderer, state) {
  const darkness = currentDarkness(state);
  if (darkness <= 0.02) return;
  const { ctx, lightCanvas, lightCtx } = renderer;
  lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.globalCompositeOperation = 'source-over';
  lightCtx.fillStyle = `rgba(6, 8, 34, ${0.78 * darkness})`;
  lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
  lightCtx.globalCompositeOperation = 'destination-out';
  const camera = state.camera;
  const punchLight = (worldX, worldY, radius, strength) => {
    const x = worldX - camera.x;
    const y = worldY - camera.y;
    const gradient = lightCtx.createRadialGradient(x, y, radius * 0.15, x, y, radius);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
    gradient.addColorStop(0.7, `rgba(0, 0, 0, ${strength * 0.55})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lightCtx.fillStyle = gradient;
    lightCtx.beginPath();
    lightCtx.arc(x, y, radius, 0, Math.PI * 2);
    lightCtx.fill();
  };
  for (const building of state.buildings) {
    if (building.type !== 'campfire') continue;
    const flicker = 1 + Math.sin(state.time * 7 + building.flicker) * 0.08;
    punchLight(building.x, building.y - 8, CAMPFIRE.lightRadius * flicker, 0.95);
  }
  punchLight(state.player.x, state.player.y, 90, 0.5);
  ctx.drawImage(lightCanvas, 0, 0);
}

/** Wolf eyes glow through the dark, drawn after the night sheet. */
export function drawWolfEyes(renderer, state) {
  if (currentDarkness(state) < 0.25) return;
  const { ctx } = renderer;
  const camera = state.camera;
  for (const wolf of state.wolves) {
    const x = wolf.x - camera.x + wolf.facing * 20;
    const y = wolf.y - camera.y - 8;
    ctx.fillStyle = COLORS.wolfEye;
    ctx.beginPath();
    ctx.arc(x - 3, y, 2.4, 0, Math.PI * 2);
    ctx.arc(x + 3, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Health, hunger, day and clock, hotbar, messages — the survival HUD. */
export function drawHud(ctx, state) {
  const player = state.player;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Panel.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 14, 14, 300, 96, 10);
  ctx.fill();
  drawBar(ctx, 28, 30, 200, 16, player.health / 100, COLORS.barHealth, 'HP');
  drawBar(ctx, 28, 54, 200, 16, player.hunger / 100, COLORS.barHunger, 'Food');
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`Day ${state.day}`, 28, 96);
  drawDayDial(ctx, state, 268, 62);
  // Right side: the run's tally.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, VIEW.width - 214, 14, 200, 62, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Gathered: ${state.gathered}`, VIEW.width - 198, 38);
  ctx.fillText(`Wolves driven off: ${state.wolvesSlain}`, VIEW.width - 198, 60);
  // Message line.
  if (state.messageTime > 0 && state.message) {
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudPanel;
    const width = ctx.measureText(state.message).width + 28;
    roundRect(ctx, VIEW.width / 2 - width / 2, 118, width, 30, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(state.message, VIEW.width / 2, 139);
    ctx.textAlign = 'left';
  }
  drawHotbar(ctx, state);
  drawHint(ctx, state);
}

function drawBar(ctx, x, y, width, height, fraction, color, label) {
  ctx.fillStyle = COLORS.barBack;
  roundRect(ctx, x, y, width, height, 5);
  ctx.fill();
  ctx.fillStyle = color;
  if (fraction > 0) {
    roundRect(ctx, x, y, Math.max(8, width * fraction), height, 5);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText(label, x + 6, y + height - 4);
}

function drawDayDial(ctx, state, x, y) {
  const fraction = state.clock / 150;
  const angle = Math.PI * (0.15 + fraction * 0.7);
  ctx.strokeStyle = COLORS.hudDim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  const sunX = x + Math.cos(angle + Math.PI) * 22;
  const sunY = y - Math.sin(angle) * 22;
  const night = fraction >= 0.68;
  const phaseLabel = fraction < 0.12 ? 'Dawn' : fraction < 0.55 ? 'Day' : fraction < 0.68 ? 'Dusk' : 'Night';
  ctx.fillStyle = night ? '#e8e4d0' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 7, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = '#8a8a7a';
    ctx.beginPath();
    ctx.arc(sunX + 3, sunY - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(phaseLabel, x, y + 36);
  ctx.textAlign = 'left';
}

export function drawHotbar(ctx, state) {
  const slotSize = 58;
  const gap = 8;
  const total = INVENTORY_SLOTS.length * slotSize + (INVENTORY_SLOTS.length - 1) * gap;
  const startX = (VIEW.width - total) / 2;
  const y = VIEW.height - slotSize - 16;
  for (let i = 0; i < INVENTORY_SLOTS.length; i++) {
    const slot = INVENTORY_SLOTS[i];
    const x = startX + i * (slotSize + gap);
    const selected = state.selected === i;
    ctx.fillStyle = selected ? 'rgba(242, 169, 59, 0.9)' : COLORS.hudPanel;
    roundRect(ctx, x, y, slotSize, slotSize, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23f' : 'rgba(242, 234, 216, 0.35)';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y, slotSize, slotSize, 8);
    ctx.stroke();
    drawSlotIcon(ctx, slot.item, x + slotSize / 2, y + 22);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.label, x + slotSize / 2, y + 44);
    const count = state.inventory[slot.item] ?? 0;
    if (!slot.tool) {
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(String(count), x + slotSize - 10, y + 16);
    }
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '10px Georgia, serif';
    ctx.fillText(slot.key, x + 9, y + 14);
    ctx.textAlign = 'left';
  }
}

function drawSlotIcon(ctx, item, x, y) {
  if (item === 'wood') {
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 10, y - 4, 20, 8);
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(x - 10, y - 4, 20, 3);
  } else if (item === 'stone') {
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'berries') {
    ctx.fillStyle = COLORS.berry;
    for (const [bx, by] of [[-6, 2], [5, -2], [0, 5]]) {
      ctx.beginPath();
      ctx.arc(x + bx, y + by, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item === 'axe') {
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 2, y - 8, 4, 16);
    ctx.fillStyle = COLORS.rock;
    ctx.fillRect(x - 8, y - 12, 16, 7);
  }
}

function drawHint(ctx, state) {
  ctx.fillStyle = 'rgba(20, 24, 18, 0.6)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  const hint = state.buildOpen
    ? 'Click to place · 1/2/3 choose · B close'
    : 'WASD move · Hold mouse to gather / fight · F eat berries · B build';
  ctx.fillText(hint, VIEW.width - 16, VIEW.height - 8);
  ctx.textAlign = 'left';
}

/** The build menu: recipes, costs, and what each one is for. */
export function drawBuildMenu(ctx, state) {
  const width = 420;
  const height = 210;
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2 - 40;
  ctx.fillStyle = 'rgba(10, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#2c2417';
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = '#f2a93b';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 12);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Build & Craft  (B to close)', VIEW.width / 2, y + 30);
  ctx.textAlign = 'left';
  BUILD_MENU.forEach((entry, i) => {
    const rowY = y + 48 + i * 50;
    const recipe = entry.cost;
    const afford = Object.entries(recipe).every(([item, amount]) => (state.inventory[item] ?? 0) >= amount);
    const chosen = state.buildGhost === entry.id;
    ctx.fillStyle = chosen ? 'rgba(242, 169, 59, 0.25)' : 'rgba(255, 255, 255, 0.05)';
    roundRect(ctx, x + 14, rowY, width - 28, 42, 8);
    ctx.fill();
    ctx.fillStyle = afford ? COLORS.hudText : '#8a7f68';
    ctx.font = 'bold 15px Georgia, serif';
    const costText = Object.entries(recipe).map(([item, amount]) => `${amount} ${item}`).join(' + ');
    ctx.fillText(`${entry.key}. ${entry.label} — ${costText}`, x + 28, rowY + 18);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '12px Georgia, serif';
    ctx.fillText(entry.hint, x + 28, rowY + 34);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Campfire and wall: click the ground near you to place.', VIEW.width / 2, y + height - 12);
  ctx.textAlign = 'left';
}

/** The title screen: the game's name, the goal, and the controls. */
export function drawTitleScreen(renderer, state) {
  const { ctx } = renderer;
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#1d3a24');
  gradient.addColorStop(0.55, '#3d6b35');
  gradient.addColorStop(1, '#101d12');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A painted pine line along the bottom.
  ctx.fillStyle = COLORS.pineDark;
  for (let x = -20; x < VIEW.width + 40; x += 90) {
    const height = 120 + ((x * 37) % 60);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.lineTo(x + 45, VIEW.height - height);
    ctx.lineTo(x + 90, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Fire glow in the middle.
  const glow = ctx.createRadialGradient(VIEW.width / 2, 470, 10, VIEW.width / 2, 470, 260);
  glow.addColorStop(0, 'rgba(255, 140, 26, 0.55)');
  glow.addColorStop(1, 'rgba(255, 140, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERWOOD', VIEW.width / 2, 190);
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Gather by day. Build by dusk. Survive the night.', VIEW.width / 2, 238);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#d8cdb2';
  ctx.fillText('Chop pines, crack boulders, pick berries — then raise a campfire', VIEW.width / 2, 330);
  ctx.fillText('and a palisade before the wolves come out. Eat to stay alive.', VIEW.width / 2, 358);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px Georgia, serif';
  const pulse = 0.7 + Math.sin(state.time * 3) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('Click to begin', VIEW.width / 2, 470);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#c9bd9f';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('WASD move · Hold mouse to gather and fight · F eat berries · B build · R restart', VIEW.width / 2, 560);
  if (state.bestDay > 0) {
    ctx.fillText(`Best run: survived to day ${state.bestDay}`, VIEW.width / 2, 592);
  }
  ctx.textAlign = 'left';
}

/** The run is over: days survived, what was gathered, and how to go again. */
export function drawGameOverScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8, 8, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a6b';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('The wood went quiet.', VIEW.width / 2, 260);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`You survived to day ${state.day}.`, VIEW.width / 2, 320);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#d8cdb2';
  ctx.fillText(`Gathered ${state.gathered} things · built ${state.built} · drove off ${state.wolvesSlain} wolves`, VIEW.width / 2, 360);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R or click to try again', VIEW.width / 2, 440);
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
