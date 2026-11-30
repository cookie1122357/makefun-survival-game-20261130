// Emberwood — every tuning number and colour in one place.
// The world is a fixed 2400 x 1500 clearing; the renderer shows a 1280 x 720
// window of it through a camera that follows the player, so no rule below
// depends on the browser window size.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2400, height: 1500 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn + day + dusk + night) lasts this many seconds. */
export const DAY_LENGTH = 150;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger lost per second while awake. */
  hungerDrain: 0.55,
  /** Health lost per second while starving. */
  starveDamage: 2,
  /** Health slowly regained while well fed. */
  regenRate: 1.2,
  /** Seconds a gather swing takes (halved with the stone axe). */
  gatherTime: 0.55,
  /** How close the player must be to gather or build. */
  reach: 78,
  attackDamage: 34,
  attackTime: 0.4,
  attackRange: 64,
  invulnerable: 0.8,
};

export const WOLF = {
  radius: 15,
  speed: 150,
  speedNight: 185,
  maxHealth: 60,
  damage: 12,
  attackTime: 0.9,
  attackRange: 40,
  /** Wolves will not step inside a campfire's glow unless the player is cornered there. */
  fireFear: 150,
  /** How far away a wolf notices the player. */
  senseRange: 420,
};

/** Costs are in items: wood, stone, berries. `cost` holds only items. */
export const RECIPES = {
  campfire: { cost: { wood: 5, stone: 3 }, label: 'Campfire', hint: 'Warm light. Wolves keep their distance.' },
  wall: { cost: { wood: 4 }, label: 'Palisade wall', hint: 'Blocks wolves. Build a ring around your fire.' },
  axe: { cost: { wood: 2, stone: 2 }, label: 'Stone axe', hint: 'Chop trees twice as fast, hit wolves harder.' },
};

export const CAMPFIRE = { lightRadius: 190, healRate: 1.5 };

export const COLORS = {
  grassLight: '#7fae5a',
  grassDark: '#77a955',
  grassDry: '#a8a35c',
  dirt: '#8a6f4d',
  pine: '#2e6b34',
  pineDark: '#245628',
  trunk: '#6b4a2f',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f6d',
  bush: '#3f7a3a',
  playerCloak: '#d97b2f',
  playerHood: '#8a4b1d',
  wolf: '#4a4a55',
  wolfDark: '#33333c',
  wolfEye: '#ff5a3c',
  fireCore: '#ffd23f',
  fireMid: '#ff8c1a',
  fireEdge: '#e2481f',
  wall: '#9a7b4f',
  wallDark: '#7d6240',
  hudPanel: 'rgba(20, 24, 18, 0.78)',
  hudText: '#f2ead8',
  hudDim: '#c9bd9f',
  barHealth: '#e2483d',
  barHunger: '#f2a93b',
  barBack: 'rgba(0, 0, 0, 0.55)',
};
