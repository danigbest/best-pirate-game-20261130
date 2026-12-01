// BLACKWAKE — entry point. Owns the canvas, the game-state machine
// (title / playing / paused / over), the animation loop, and the deterministic
// screenshot shots (?shot=start|play|trade|end&seed=N) the dossier uses.
import { CONFIG } from './config.js';
import { bindInput, consumeClick, keys, mouse, pressed } from './input.js';
import { createWorld, mouseSide, playerFire, spawnEnemy, updateWorld } from './world.js';
import { drawGame } from './render.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { burst } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

let world = createWorld(seed);
let mode = 'title'; // 'title' | 'playing' | 'paused' | 'over'
let aimSide = 1;
let last = performance.now();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function viewSize() {
  return { w: window.innerWidth, h: window.innerHeight };
}

function readInput() {
  return {
    left: pressed('ArrowLeft', 'a', 'A'),
    right: pressed('ArrowRight', 'd', 'D'),
    sailUp: pressed('ArrowUp', 'w', 'W'),
    sailDown: pressed('ArrowDown', 's', 'S'),
  };
}

function fire() {
  ensureAudio();
  const v = viewSize();
  const p = world.player;
  const cam = {
    x: Math.max(0, Math.min(p.x - v.w / 2, CONFIG.worldW - v.w)),
    y: Math.max(0, Math.min(p.y - v.h / 2, CONFIG.worldH - v.h)),
  };
  aimSide = mouseSide(world, mouse.x, mouse.y, cam);
  playerFire(world, aimSide);
}

function startGame() {
  ensureAudio();
  world = createWorld((seed * 31 + Math.floor(Math.random() * 997)) % 2147483647);
  mode = 'playing';
  document.getElementById('status').textContent = 'Blackwake: sailing. Sink the captains, sell cargo at Port Haven.';
}

function onAction(key) {
  ensureAudio();
  if (key === 'm' || key === 'M') {
    const m = toggleMute();
    world.message = m ? 'Sound muted.' : 'Sound on.';
    world.messageT = 1.5;
    return;
  }
  if (mode === 'title') {
    if (key === 'Enter' || key === ' ' || key === 'click') startGame();
    return;
  }
  if (mode === 'over') {
    if (key === 'r' || key === 'R' || key === 'Enter' || key === 'click') startGame();
    return;
  }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    mode = mode === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (mode !== 'playing') return;
  if (key === ' ' || key === 'click') fire();
}

bindInput(canvas, onAction);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'playing' || mode === 'over') {
    if (mode === 'playing') {
      // Aim side follows the mouse so the gold arc sits on the right broadside.
      const v = viewSize();
      const p = world.player;
      const cam = {
        x: Math.max(0, Math.min(p.x - v.w / 2, CONFIG.worldW - v.w)),
        y: Math.max(0, Math.min(p.y - v.h / 2, CONFIG.worldH - v.h)),
      };
      aimSide = mouseSide(world, mouse.x, mouse.y, cam);
      if (pressed(' ')) fire();
    }
    updateWorld(world, readInput(), dt);
    if (mode === 'playing' && world.over) {
      mode = 'over';
      document.getElementById('status').textContent = `Ship lost. Score ${world.score}. Press R to sail again.`;
    }
  } else if (mode === 'title') {
    // Gentle idle drift so the title scene feels alive.
    world.time += dt;
    world.wind.dir += Math.sin(world.time * 0.05) * CONFIG.windVeer * dt;
  }
  consumeClick();
  const v = viewSize();
  ctx.clearRect(0, 0, v.w, v.h);
  drawGame(ctx, world, v, mode === 'title' ? 'title' : mode === 'over' ? 'over' : mode === 'paused' ? 'paused' : 'playing', aimSide);
  requestAnimationFrame(frame);
}

// ---- Deterministic screenshot shots ----
// Each shot builds a fixed scene with a seeded world, advances it a fixed
// number of steps, renders exactly one frame, and stops. The screenshots
// in screenshots/ are real renders of this code.
function stageShot(name) {
  world = createWorld(seed);
  const p = world.player;
  const input = { left: false, right: false, sailUp: false, sailDown: false };
  if (name === 'start') {
    // Title scene: our galleon under full sail, an enemy on the horizon,
    // cannon arc on the water, chart details everywhere.
    p.sail = 3;
    p.x = 1500; p.y = 1600; p.angle = -0.5;
    // Frame the ship off-centre so the title panel does not hide it.
    world.camOffset = { x: 420, y: -60 };
    spawnEnemy(world, false);
    world.enemies[0].x = p.x + 620;
    world.enemies[0].y = p.y - 180;
    world.enemies[0].angle = Math.PI - 0.4;
    aimSide = 1;
    mode = 'title';
  } else if (name === 'play') {
    // Mid-battle: broadside firing, balls in the air, one enemy sinking,
    // barrels and the crew panel full.
    p.sail = 3;
    p.x = 2100; p.y = 1500; p.angle = -0.35;
    p.balls = 45;
    world.score = 425; world.gold = 210; world.cargo = 3; world.crew = 21;
    spawnEnemy(world, false);
    const e1 = world.enemies[0];
    e1.x = p.x + 300; e1.y = p.y - 190; e1.angle = Math.PI + 0.3; e1.hp = 2;
    spawnEnemy(world, false);
    const e2 = world.enemies[1];
    e2.x = p.x - 380; e2.y = p.y + 140; e2.angle = 0.4; e2.hp = 1; e2.sinking = 1.0;
    mode = 'playing';
    // Advance a few fixed steps so balls, smoke and spray exist in frame.
    playerFire(world, 1);
    for (let i = 0; i < 14; i++) updateWorld(world, input, 1 / 30);
    aimSide = 1;
  } else if (name === 'trade') {
    // Alongside Port Haven: hull being repaired, cargo selling, calm water.
    p.sail = 1;
    p.x = 620 + 240; p.y = 2350 - 60; p.angle = 2.4;
    p.hull = 62;
    world.cargo = 6; world.gold = 340; world.score = 640; world.crew = 22;
    world.message = 'Port Haven: cargo sold! +90 gold';
    world.messageT = 5;
    mode = 'playing';
    for (let i = 0; i < 30; i++) updateWorld(world, input, 1 / 30);
  } else if (name === 'end') {
    // The ship is lost: game-over panel over the burning sea.
    p.sail = 0;
    p.hull = 0;
    world.score = 875; world.sunk = 6; world.gold = 480; world.time = 742;
    world.over = true;
    burst(world.shots, p.x, p.y, 'fire', 24, 1.6);
    burst(world.shots, p.x, p.y, 'smoke', 20, 1.6);
    mode = 'over';
  } else {
    mode = 'title';
  }
  const v = viewSize();
  ctx.clearRect(0, 0, v.w, v.h);
  drawGame(ctx, world, v, mode === 'title' ? 'title' : mode === 'over' ? 'over' : 'playing', aimSide);
  window.__shotReady = true;
  document.title = `BLACKWAKE shot:${name}`;
}

if (shotName) {
  stageShot(shotName);
} else {
  requestAnimationFrame(frame);
}
