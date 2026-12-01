// BLACKWAKE — Corsair of the Charted Sea
// Tuning constants for the whole game. One place, so balance tweaks stay small.
export const CONFIG = {
  worldW: 4200,
  worldH: 3000,
  // Ship handling
  turnRate: 1.9, // radians per second at full turn
  sailAccel: 26, // px/s^2 per sail step
  maxSpeed: 165, // px/s running before the wind
  drag: 0.55, // velocity damping per second
  // Wind
  windStrength: 1.0,
  windVeer: 0.02, // radians per second, slow drift
  // Cannon
  cannonRange: 300,
  cannonSpread: 0.62, // radians of the broadside fan
  cannonCooldown: 1.15, // seconds between broadsides
  cannonBalls: 5, // balls per broadside
  ballSpeed: 420,
  ballDamage: 1,
  // Enemies
  enemyBaseHp: 3,
  spawnStart: 13, // seconds between spawns at the start
  spawnMin: 5.5,
  maxEnemies: 5,
  // Economy
  barrelGold: 25,
  sinkScore: 100,
  barrelScore: 25,
  salvageHull: 12, // hull restored by a salvage barrel
  // Player
  playerHull: 100,
  playerBalls: 60,
  ballPickup: 12,
  // Ranks by score
  ranks: [
    { at: 0, name: 'Deckhand' },
    { at: 300, name: 'Sea Dog' },
    { at: 700, name: 'Corsair' },
    { at: 1200, name: 'Pirate Lord' },
    { at: 2000, name: 'Legend of the Main' },
  ],
};

export const COLORS = {
  seaDeep: '#0d3a52',
  seaShallow: '#16607f',
  parchment: '#e8d5a8',
  parchmentDark: '#c9ad72',
  ink: '#2b1d0e',
  inkSoft: '#4a3419',
  gold: '#d9a441',
  goldBright: '#f2c14e',
  hull: '#5a3a1e',
  hullDark: '#3e2712',
  sail: '#f3e6c2',
  sailShade: '#d9c493',
  enemySail: '#8e2f26',
  enemySailShade: '#6e211b',
  blood: '#a33327',
  foam: '#dceef2',
};

export function rankFor(score) {
  let rank = CONFIG.ranks[0].name;
  for (const r of CONFIG.ranks) if (score >= r.at) rank = r.name;
  return rank;
}
