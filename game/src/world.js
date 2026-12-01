// The charted sea: islands, soundings, the player's ship, enemy captains,
// cargo, and every rule that moves them. Rendering lives in render.js.
import { CONFIG } from './config.js';
import { angleDiff, clamp, lerp, mulberry32, pick, range, windFactor } from './random.js';
import { burst, fireBall, makeShots, updateShots } from './shots.js';
import { sfx } from './audio.js';

const CAPTAINS = [
  'Black Moll', 'One-Eye Raka', 'Captain Sable', 'Bloody Bess', 'Iron Jago',
  'Madame Cutlass', 'Red Toomas', 'Silent Ansel', 'Grim Walrus', 'Peg-Leg Pim',
];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const islands = [];
  // Friendly port: Tortuga-style haven, bottom-left of the chart.
  islands.push({ x: 620, y: 2350, r: 190, port: true, name: 'Port Haven' });
  // Scatter the rest, keeping the middle lanes open for sailing.
  const spots = [
    [1250, 520, 150], [2350, 420, 200], [3450, 700, 170], [3850, 1650, 210],
    [3050, 2350, 160], [1850, 1500, 130], [900, 1300, 140], [2750, 1150, 110],
    [3600, 2600, 150], [1500, 2650, 120],
  ];
  for (const [x, y, r] of spots) {
    islands.push({ x: x + range(rng, -60, 60), y: y + range(rng, -60, 60), r: r * range(rng, 0.85, 1.15), port: false, name: '' });
  }
  // Depth soundings scattered on open water, like a real portolan chart.
  const soundings = [];
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 120, CONFIG.worldW - 120);
    const y = range(rng, 120, CONFIG.worldH - 120);
    if (islands.some((isl) => Math.hypot(x - isl.x, y - isl.y) < isl.r + 90)) continue;
    soundings.push({ x, y, depth: Math.floor(range(rng, 3, 28)) });
  }
  // Floating treasure and salvage barrels.
  const barrels = [];
  for (let i = 0; i < 14; i++) barrels.push(spawnBarrel(rng, islands));
  return {
    seed,
    rng,
    islands,
    soundings,
    barrels,
    enemies: [],
    shots: makeShots(),
    wind: { dir: range(rng, 0, Math.PI * 2), strength: 1 },
    player: {
      x: 1050, y: 2050, angle: -Math.PI / 2, speed: 0, sail: 2,
      hull: CONFIG.playerHull, balls: CONFIG.playerBalls, cooldown: 0,
      wake: [],
    },
    score: 0,
    gold: 40,
    cargo: 0,
    crew: 24,
    sunk: 0,
    time: 0,
    spawnTimer: 8,
    shake: 0,
    message: '',
    messageT: 0,
    portTimer: 0,
    over: false,
  };
}

function spawnBarrel(rng, islands) {
  for (let tries = 0; tries < 20; tries++) {
    const x = range(rng, 150, CONFIG.worldW - 150);
    const y = range(rng, 150, CONFIG.worldH - 150);
    if (islands.some((isl) => Math.hypot(x - isl.x, y - isl.y) < isl.r + 60)) continue;
    return { x, y, kind: pick(rng, ['gold', 'gold', 'salvage', 'balls']), bob: rng() * Math.PI * 2 };
  }
  return { x: 2000, y: 1500, kind: 'gold', bob: 0 };
}

export function spawnEnemy(world, far = true) {
  const rng = world.rng;
  const p = world.player;
  let x, y;
  for (let tries = 0; tries < 30; tries++) {
    const a = rng() * Math.PI * 2;
    const d = far ? range(rng, 850, 1100) : range(rng, 500, 700);
    x = clamp(p.x + Math.cos(a) * d, 120, CONFIG.worldW - 120);
    y = clamp(p.y + Math.sin(a) * d, 120, CONFIG.worldH - 120);
    if (Math.hypot(x - p.x, y - p.y) > 500) break;
  }
  const hp = CONFIG.enemyBaseHp + Math.floor(world.time / 120);
  world.enemies.push({
    x, y,
    angle: Math.atan2(p.y - y, p.x - x),
    speed: 0,
    hp, maxHp: hp,
    cooldown: range(rng, 1.5, 3),
    name: pick(rng, CAPTAINS),
    kind: rng() < 0.5 ? 'sloop' : 'brig',
    sinking: 0,
    wake: [],
  });
}

function fireBroadside(world, ship, side, fromPlayer) {
  // side: -1 port, +1 starboard. Balls fan out from the ship's side.
  const base = ship.angle + (side * Math.PI) / 2;
  const px = ship.x + Math.cos(base) * 16;
  const py = ship.y + Math.sin(base) * 16;
  for (let i = 0; i < CONFIG.cannonBalls; i++) {
    const a = base + (i - (CONFIG.cannonBalls - 1) / 2) * (CONFIG.cannonSpread / CONFIG.cannonBalls);
    fireBall(world.shots, px, py, a, CONFIG.ballSpeed, fromPlayer);
  }
  burst(world.shots, px, py, 'smoke', 6, 1.1);
  sfx.cannon();
  world.shake = Math.max(world.shake, fromPlayer ? 5 : 2);
}

// Which side of the ship is the mouse on? Used to aim the broadside.
export function mouseSide(world, mx, my, cam) {
  const p = world.player;
  const wx = mx + cam.x;
  const wy = my + cam.y;
  const dx = wx - p.x;
  const dy = wy - p.y;
  // Cross product of heading and the mouse vector: >0 is starboard.
  const cross = Math.cos(p.angle) * dy - Math.sin(p.angle) * dx;
  return cross >= 0 ? 1 : -1;
}

export function playerFire(world, side) {
  const p = world.player;
  if (p.cooldown > 0 || p.balls < CONFIG.cannonBalls) return false;
  p.balls -= CONFIG.cannonBalls;
  p.cooldown = CONFIG.cannonCooldown;
  fireBroadside(world, p, side, true);
  return true;
}

function damagePlayer(world, amount) {
  const p = world.player;
  p.hull -= amount;
  world.shake = Math.max(world.shake, 7);
  if (world.crew > 6) world.crew -= 1;
  if (p.hull <= 0) {
    p.hull = 0;
    world.over = true;
  }
}

export function updateWorld(world, input, dt) {
  const p = world.player;
  world.time += dt;
  if (world.over) {
    updateShots(world.shots, dt);
    world.shake = Math.max(0, world.shake - dt * 14);
    return;
  }
  // Wind veers slowly, like weather.
  world.wind.dir += Math.sin(world.time * 0.05) * CONFIG.windVeer * dt;
  // Steering and sails.
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  p.angle += turn * CONFIG.turnRate * dt * (0.4 + 0.6 * Math.min(1, p.speed / 60));
  if (input.sailUp) p.sail = Math.min(3, p.sail + dt * 1.5);
  if (input.sailDown) p.sail = Math.max(0, p.sail - dt * 1.5);
  const sailFrac = Math.floor(p.sail + 0.001);
  const target = CONFIG.maxSpeed * windFactor(p.angle, world.wind.dir) * (sailFrac / 3);
  p.speed = lerp(p.speed, target, Math.min(1, dt * 0.9));
  p.speed *= Math.max(0, 1 - CONFIG.drag * dt * 0.12);
  p.x += Math.cos(p.angle) * p.speed * dt;
  p.y += Math.sin(p.angle) * p.speed * dt;
  p.x = clamp(p.x, 60, CONFIG.worldW - 60);
  p.y = clamp(p.y, 60, CONFIG.worldH - 60);
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.wake.push({ x: p.x, y: p.y });
  if (p.wake.length > 26) p.wake.shift();
  // Island collisions: scrape the hull, bounce off.
  for (const isl of world.islands) {
    const d = Math.hypot(p.x - isl.x, p.y - isl.y);
    const min = isl.r * 0.92 + 30;
    if (d < min && d > 0.01) {
      const push = (min - d);
      p.x += ((p.x - isl.x) / d) * push;
      p.y += ((p.y - isl.y) / d) * push;
      if (p.speed > 60) {
        damagePlayer(world, 6);
        burst(world.shots, p.x, p.y, 'splash', 8, 1);
        world.message = 'Rocks! Hull scraped!';
        world.messageT = 2;
      }
      p.speed *= 0.5;
    }
  }
  // Port Haven: repairs and buys cargo while alongside.
  const port = world.islands[0];
  const portD = Math.hypot(p.x - port.x, p.y - port.y);
  if (portD < port.r + 130) {
    world.portTimer += dt;
    if (p.hull < CONFIG.playerHull) p.hull = Math.min(CONFIG.playerHull, p.hull + 3 * dt);
    if (world.cargo > 0 && world.portTimer > 0.5) {
      const sold = Math.min(world.cargo, 2);
      world.cargo -= sold;
      world.gold += sold * 15;
      world.score += sold * 5;
      world.portTimer = 0;
      if (Math.random() < 0.3) sfx.repair();
    }
    if (p.hull >= CONFIG.playerHull && world.cargo === 0) {
      world.message = 'Port Haven: hull sound, hold empty.';
      world.messageT = 1.5;
    }
  }
  // Floating barrels.
  for (let i = world.barrels.length - 1; i >= 0; i--) {
    const b = world.barrels[i];
    b.bob += dt;
    if (Math.hypot(p.x - b.x, p.y - b.y) < 48) {
      if (b.kind === 'gold') { world.gold += CONFIG.barrelGold; world.score += CONFIG.barrelScore; world.cargo += 1; world.message = `Salvaged treasure! +${CONFIG.barrelGold} gold`; }
      else if (b.kind === 'salvage') { p.hull = Math.min(CONFIG.playerHull, p.hull + CONFIG.salvageHull); world.score += 10; world.message = `Salvage! Hull +${CONFIG.salvageHull}`; }
      else { p.balls += CONFIG.ballPickup; world.score += 10; world.message = `Powder keg! +${CONFIG.ballPickup} cannonballs`; }
      world.messageT = 2;
      sfx.coin();
      world.barrels.splice(i, 1);
      world.barrels.push(spawnBarrel(world.rng, world.islands));
    }
  }
  // Enemy captains.
  for (const e of world.enemies) {
    if (e.sinking > 0) {
      e.sinking -= dt;
      if (Math.random() < 0.3) burst(world.shots, e.x, e.y, 'splash', 2, 1);
      continue;
    }
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);
    const toPlayer = Math.atan2(dy, dx);
    let want;
    if (dist > 430) want = toPlayer;
    else if (dist < 210) want = toPlayer + Math.PI * 0.7;
    else want = toPlayer + Math.PI / 2; // hold a broadside bearing
    const turnE = clamp(angleDiff(e.angle, want), -1, 1);
    e.angle += turnE * 1.5 * dt;
    const eTarget = (e.kind === 'brig' ? 105 : 125) * windFactor(e.angle, world.wind.dir) + 25;
    e.speed = lerp(e.speed, Math.max(35, eTarget), Math.min(1, dt));
    e.x += Math.cos(e.angle) * e.speed * dt;
    e.y += Math.sin(e.angle) * e.speed * dt;
    e.x = clamp(e.x, 60, CONFIG.worldW - 60);
    e.y = clamp(e.y, 60, CONFIG.worldH - 60);
    e.wake.push({ x: e.x, y: e.y });
    if (e.wake.length > 20) e.wake.shift();
    e.cooldown -= dt;
    // Fire when the player is roughly abeam and inside range.
    const abeam = Math.abs(Math.abs(angleDiff(e.angle, toPlayer)) - Math.PI / 2);
    if (e.cooldown <= 0 && dist < CONFIG.cannonRange && abeam < 0.45) {
      const side = angleDiff(e.angle, toPlayer) > 0 ? 1 : -1;
      e.cooldown = range(world.rng, 2.2, 3.6);
      fireBroadside(world, e, side, false);
    }
  }
  // Cannonball hits.
  const balls = world.shots.balls;
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    let consumed = false;
    if (b.fromPlayer) {
      for (const e of world.enemies) {
        if (e.sinking > 0) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < 36) {
          e.hp -= CONFIG.ballDamage;
          burst(world.shots, b.x, b.y, 'fire', 8, 1);
          burst(world.shots, b.x, b.y, 'smoke', 5, 1);
          sfx.hit();
          if (e.hp <= 0) {
            e.sinking = 1.4;
            world.sunk += 1;
            world.score += CONFIG.sinkScore;
            world.gold += 50;
            world.message = `${e.name} sent to the deep! +${CONFIG.sinkScore}`;
            world.messageT = 2.5;
            sfx.sink();
            for (let k = 0; k < 2; k++) world.barrels.push(spawnBarrel(world.rng, world.islands));
          }
          balls.splice(i, 1);
          consumed = true;
          break;
        }
      }
    } else if (Math.hypot(b.x - p.x, b.y - p.y) < 36) {
      damagePlayer(world, 4);
      burst(world.shots, b.x, b.y, 'fire', 8, 1);
      sfx.hit();
      balls.splice(i, 1);
      consumed = true;
    }
    if (consumed) continue;
    // Balls that hit land make a splash ring.
    for (const isl of world.islands) {
      if (Math.hypot(b.x - isl.x, b.y - isl.y) < isl.r * 0.92) {
        burst(world.shots, b.x, b.y, 'splash', 5, 0.8);
        balls.splice(i, 1);
        break;
      }
    }
  }
  // Remove sunk enemies once the water closes over them (sinking < 0).
  // Alive ships keep sinking === 0, so they are never removed here.
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    if (world.enemies[i].sinking < 0) world.enemies.splice(i, 1);
  }
  // Spawn pressure rises with time.
  world.spawnTimer -= dt;
  const maxNow = Math.min(CONFIG.maxEnemies, 2 + Math.floor(world.time / 75));
  const interval = Math.max(CONFIG.spawnMin, CONFIG.spawnStart - world.time * 0.03);
  if (world.spawnTimer <= 0 && world.enemies.filter((e) => e.sinking <= 0).length < maxNow) {
    spawnEnemy(world, true);
    world.spawnTimer = interval;
    if (world.enemies.length > 0) {
      world.message = `Sail on the horizon! ${world.enemies[world.enemies.length - 1].name} approaches!`;
      world.messageT = 2.5;
    }
  }
  updateShots(world.shots, dt);
  world.shake = Math.max(0, world.shake - dt * 14);
  world.messageT = Math.max(0, world.messageT - dt);
}
