// Every pixel of BLACKWAKE: the charted sea, the ships, the cannon arcs,
// the crew-and-cargo panel, and the title / game-over screens.
// World drawing happens in world coordinates (translated by the camera);
// HUD drawing happens in screen coordinates.
import { CONFIG, COLORS, rankFor } from './config.js';
import { clamp, lerp } from './random.js';
import { drawShots } from './shots.js';

let seaPattern = null;

function makeSeaPattern() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,255,255,0.05)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    const y = 20 + i * 34;
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i * 1.7) * 5);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 24; i++) {
    g.beginPath();
    g.arc((i * 67) % 256, (i * 113) % 256, 1.5, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function blobPoints(seed, r) {
  const pts = [];
  const n = 11;
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.82 + (s % 100) / 100 * 0.36);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}

function drawIsland(ctx, isl) {
  const x = isl.x;
  const y = isl.y;
  if (!isl.poly) isl.poly = blobPoints(Math.floor(isl.x + isl.y), isl.r);
  // Sand rim, then green heart.
  ctx.beginPath();
  isl.poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(x + px, y + py) : ctx.lineTo(x + px, y + py)));
  ctx.closePath();
  ctx.fillStyle = '#d9c08a';
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  isl.poly.forEach(([px, py], i) => {
    const sx = x + px * 0.72;
    const sy = y + py * 0.72;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.fillStyle = isl.port ? '#7d9b52' : '#6d8f4a';
  ctx.fill();
  // Palm trees: a dot trunk and a star of fronds.
  const palms = isl.port ? 3 : 5;
  for (let i = 0; i < palms; i++) {
    const a = (i / palms) * Math.PI * 2 + isl.r;
    const px = x + Math.cos(a) * isl.r * 0.45;
    const py = y + Math.sin(a) * isl.r * 0.45;
    ctx.strokeStyle = '#3d6b2f';
    ctx.lineWidth = 2;
    for (let f = 0; f < 5; f++) {
      const fa = (f / 5) * Math.PI * 2 + a;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(fa) * 8, py + Math.sin(fa) * 8);
      ctx.stroke();
    }
  }
  if (isl.port) {
    // Little harbour town: red roofs and a pier.
    ctx.fillStyle = '#b0492f';
    for (let i = 0; i < 4; i++) {
      const hx = x - 34 + i * 20;
      const hy = y - 6 + (i % 2) * 16;
      ctx.fillRect(hx, hy, 14, 11);
      ctx.fillStyle = '#e8d5a8';
      ctx.fillRect(hx + 2, hy + 4, 10, 7);
      ctx.fillStyle = '#b0492f';
    }
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + isl.r * 0.75, y + isl.r * 0.3);
    ctx.lineTo(x + isl.r * 1.25, y + isl.r * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#2b1d0e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PORT HAVEN', x, y + isl.r + 24);
  }
}

function drawShip(ctx, x, y, angle, o) {
  // o: { enemy, sinking, sailFrac, kind, name, hp, maxHp }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (o.sinking > 0) {
    ctx.rotate(0.35 * (1 - o.sinking / 1.4));
    ctx.globalAlpha = clamp(o.sinking / 1.4, 0.15, 1);
  }
  const len = o.kind === 'brig' ? 96 : 80;
  const wid = o.kind === 'brig' ? 31 : 26;
  // Hull: pointed bow, rounded stern, wood with gold trim.
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.28, -wid / 2 - 2, -len * 0.32, -wid / 2);
  ctx.quadraticCurveTo(-len / 2 - 4, -wid / 3, -len / 2 - 4, 0);
  ctx.quadraticCurveTo(-len / 2 - 4, wid / 3, -len * 0.32, wid / 2);
  ctx.quadraticCurveTo(len * 0.28, wid / 2 + 2, len / 2, 0);
  ctx.closePath();
  ctx.fillStyle = o.enemy ? '#4a2c14' : COLORS.hull;
  ctx.fill();
  ctx.strokeStyle = o.enemy ? '#1c1006' : COLORS.hullDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(len * 0.42, -wid / 2 + 3);
  ctx.quadraticCurveTo(0, -wid / 2 - 1, -len * 0.4, -wid / 2 + 2);
  ctx.moveTo(len * 0.42, wid / 2 - 3);
  ctx.quadraticCurveTo(0, wid / 2 + 1, -len * 0.4, wid / 2 - 2);
  ctx.stroke();
  // Deck planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.38, i * 5);
    ctx.lineTo(len * 0.38, i * 5);
    ctx.stroke();
  }
  // Sails: two billowing trapezoids across the beam, fuller with more sail.
  const sailFrac = o.sailFrac == null ? 2 : o.sailFrac;
  const full = 0.35 + 0.65 * (sailFrac / 3);
  const sailCol = o.enemy ? COLORS.enemySail : COLORS.sail;
  const sailShade = o.enemy ? COLORS.enemySailShade : COLORS.sailShade;
  for (const [mx, sw] of [[len * 0.16, 34], [-len * 0.18, 29]]) {
    const w = sw * full;
    ctx.beginPath();
    ctx.moveTo(mx - 8, -w / 2);
    ctx.quadraticCurveTo(mx + 10, -w / 2 - 6, mx + 8, -w / 2 + 2);
    ctx.lineTo(mx + 8, w / 2 - 2);
    ctx.quadraticCurveTo(mx + 10, w / 2 + 6, mx - 8, w / 2);
    ctx.closePath();
    ctx.fillStyle = sailCol;
    ctx.fill();
    ctx.strokeStyle = sailShade;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, -w / 2 + 2);
    ctx.lineTo(mx, w / 2 - 2);
    ctx.stroke();
  }
  // Masts.
  ctx.fillStyle = '#2b1d0e';
  ctx.beginPath();
  ctx.arc(len * 0.16, 0, 2.5, 0, Math.PI * 2);
  ctx.arc(-len * 0.18, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Pennant at the stern: black for the player, skull for the enemy.
  ctx.beginPath();
  ctx.moveTo(-len / 2 - 4, 0);
  ctx.lineTo(-len / 2 - 16, -5);
  ctx.lineTo(-len / 2 - 16, 5);
  ctx.closePath();
  ctx.fillStyle = o.enemy ? '#111' : '#1c1410';
  ctx.fill();
  if (o.enemy) {
    ctx.fillStyle = '#f3e6c2';
    ctx.beginPath();
    ctx.arc(-len / 2 - 12, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Enemy name + health bar above the ship (screen space, unrotated).
  if (o.enemy && o.sinking <= 0) {
    ctx.fillStyle = 'rgba(20,12,6,0.75)';
    ctx.fillRect(x - 34, y - 52, 68, 16);
    ctx.fillStyle = '#e8d5a8';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(o.name, x, y - 40);
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x - 34, y - 36, 68, 5);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(x - 34, y - 36, 68 * clamp(o.hp / o.maxHp, 0, 1), 5);
  }
}

function drawCannonArc(ctx, p, aimSide, firing) {
  // Dotted fan on both broadsides; the aimed side burns gold, the other stays faint.
  for (const side of [-1, 1]) {
    const base = p.angle + (side * Math.PI) / 2;
    const aimed = side === aimSide;
    ctx.strokeStyle = aimed ? 'rgba(242,193,78,0.95)' : 'rgba(232,213,168,0.4)';
    ctx.lineWidth = aimed ? 2.5 : 1.5;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    for (const r of [CONFIG.cannonRange * 0.55, CONFIG.cannonRange * 0.8, CONFIG.cannonRange]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, base - CONFIG.cannonSpread / 2, base + CONFIG.cannonSpread / 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Fan edges.
    ctx.strokeStyle = aimed ? 'rgba(242,193,78,0.55)' : 'rgba(232,213,168,0.22)';
    ctx.lineWidth = 1;
    for (const edge of [-1, 1]) {
      const a = base + (edge * CONFIG.cannonSpread) / 2;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30);
      ctx.lineTo(p.x + Math.cos(a) * CONFIG.cannonRange, p.y + Math.sin(a) * CONFIG.cannonRange);
      ctx.stroke();
    }
    if (aimed && firing) {
      ctx.fillStyle = 'rgba(242,193,78,0.9)';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      const mx = p.x + Math.cos(base) * (CONFIG.cannonRange + 18);
      const my = p.y + Math.sin(base) * (CONFIG.cannonRange + 18);
      ctx.fillText('FIRE!', mx, my);
    }
  }
}

function drawCompassRose(ctx, x, y, r, windDir, showN = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(43,29,14,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? r : r * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  // Wind needle in gold, pointing where the wind blows TO.
  ctx.rotate(windDir);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(r + 5, 0);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (!showN) return;
  ctx.fillStyle = 'rgba(43,29,14,0.65)';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', x, y - r - 6);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(232,213,168,0.92)';
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, col) {
  ctx.fillStyle = 'rgba(43,29,14,0.25)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

export function drawGame(ctx, world, view, mode, aimSide) {
  const { w, h } = view;
  const p = world.player;
  const off = world.camOffset || { x: 0, y: 0 };
  const cam = {
    x: clamp(p.x - w / 2 + off.x, 0, Math.max(0, CONFIG.worldW - w)),
    y: clamp(p.y - h / 2 + off.y, 0, Math.max(0, CONFIG.worldH - h)),
  };
  const shX = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  const shY = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  // Sea.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, COLORS.seaShallow);
  grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  if (!seaPattern) seaPattern = ctx.createPattern(makeSeaPattern(), 'repeat');
  ctx.save();
  ctx.translate(-cam.x + shX, -cam.y + shY);
  ctx.fillStyle = seaPattern;
  ctx.fillRect(cam.x, cam.y, w, h);
  // Chart grid + rhumb lines.
  ctx.strokeStyle = 'rgba(232,213,168,0.07)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= CONFIG.worldW; gx += 400) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, CONFIG.worldH); ctx.stroke();
  }
  for (let gy = 0; gy <= CONFIG.worldH; gy += 400) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(CONFIG.worldW, gy); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,213,168,0.10)';
  const rosePts = [[700, 700], [3500, 2400], [2900, 900]];
  for (const [rx, ry] of rosePts) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(a) * 900, ry + Math.sin(a) * 900);
      ctx.stroke();
    }
  }
  // Depth soundings.
  ctx.fillStyle = 'rgba(220,238,242,0.5)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of world.soundings) {
    if (s.x < cam.x - 40 || s.x > cam.x + w + 40 || s.y < cam.y - 40 || s.y > cam.y + h + 40) continue;
    ctx.fillText(String(s.depth), s.x, s.y);
  }
  // Compass roses on the chart.
  for (const [rx, ry] of rosePts) drawCompassRose(ctx, rx, ry, 46, world.wind.dir);
  // World edge: the chart ends, dragons beyond.
  ctx.strokeStyle = 'rgba(232,213,168,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(4, 4, CONFIG.worldW - 8, CONFIG.worldH - 8);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(232,213,168,0.6)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('HERE BE DRAGONS', CONFIG.worldW / 2, 34);
  // Islands.
  for (const isl of world.islands) drawIsland(ctx, isl);
  // Treasure barrels bobbing on the swell.
  for (const b of world.barrels) {
    const bobY = Math.sin(b.bob) * 3;
    ctx.fillStyle = b.kind === 'gold' ? COLORS.goldBright : b.kind === 'salvage' ? '#7d9b52' : '#8e6f3e';
    ctx.beginPath();
    ctx.arc(b.x, b.y + bobY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#2b1d0e';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(b.kind === 'gold' ? '$' : b.kind === 'salvage' ? '+' : '•', b.x, b.y + bobY + 4);
  }
  // Wakes: fading foam behind every ship.
  for (const ship of [p, ...world.enemies]) {
    const wake = ship.wake || [];
    wake.forEach((pt, i) => {
      const t = i / wake.length;
      ctx.fillStyle = `rgba(220,238,242,${0.10 + 0.25 * t})`;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 10 * t + 2, 4 * t + 1, ship.angle, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // Cannon arcs on the water, then the ships, then the shot effects.
  // The title shot stages the arc too, so the cover shows it.
  if (mode === 'playing' || mode === 'title') drawCannonArc(ctx, { x: p.x, y: p.y, angle: p.angle }, aimSide, p.cooldown > 0.9);
  for (const e of world.enemies) {
    drawShip(ctx, e.x, e.y, e.angle, {
      enemy: true, sinking: e.sinking, kind: e.kind, name: e.name, hp: e.hp, maxHp: e.maxHp,
    });
  }
  drawShip(ctx, p.x, p.y, p.angle, {
    enemy: false, sinking: 0, sailFrac: Math.floor(p.sail + 0.001), kind: 'galleon',
  });
  drawShots(ctx, world.shots, { x: 0, y: 0 });
  ctx.restore();
  // ---- HUD (screen space) ----
  const pad = 10;
  // Top-left: wind compass.
  panel(ctx, pad, pad, 170, 64);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', pad + 10, pad + 17);
  drawCompassRose(ctx, pad + 30, pad + 41, 13, world.wind.dir, false);
  const windNames = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
  const wi = Math.round(((world.wind.dir % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8;
  ctx.fillStyle = COLORS.ink;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`to ${windNames[wi]}`, pad + 56, pad + 34);
  ctx.fillText(`sail ${Math.floor(p.sail + 0.001)}/3`, pad + 56, pad + 52);
  // Top-center: title, score, rank.
  panel(ctx, w / 2 - 150, pad, 300, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('BLACKWAKE', w / 2, pad + 24);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Score ${world.score}  •  ${rankFor(world.score)}  •  ${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}`, w / 2, pad + 46);
  // Top-right: gold.
  panel(ctx, w - 160, pad, 150, 64);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(`Gold  ${world.gold}`, w - 148, pad + 26);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Sunk  ${world.sunk}`, w - 148, pad + 48);
  // Right: crew & cargo panel.
  const px = w - 210;
  const py = pad + 76;
  panel(ctx, px, py, 200, 168);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CREW & CARGO', px + 12, py + 22);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Hull', px + 12, py + 46);
  bar(ctx, px + 58, py + 35, 130, 12, p.hull / CONFIG.playerHull, p.hull > 50 ? '#4a7a3a' : p.hull > 25 ? '#d9a441' : '#a33327');
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`Crew  ${world.crew} souls`, px + 12, py + 70);
  ctx.fillText(`Cannonballs  ${Math.max(0, Math.floor(p.balls))}`, px + 12, py + 92);
  ctx.fillText(`Cargo  ${world.cargo} crates`, px + 12, py + 114);
  ctx.fillText(`Gold  ${world.gold}`, px + 12, py + 136);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText('Sell cargo at Port Haven', px + 12, py + 158);
  // Message banner.
  if (world.messageT > 0) {
    ctx.globalAlpha = clamp(world.messageT, 0, 1);
    panel(ctx, w / 2 - 210, pad + 76, 420, 34);
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, w / 2, pad + 98);
    ctx.globalAlpha = 1;
  }
  // Bottom hints.
  ctx.fillStyle = 'rgba(232,213,168,0.85)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('W/S sails  •  A/D steer  •  SPACE or CLICK fires the broadside on the mouse side  •  P pause  •  M mute', w / 2, h - 12);
  // Vignette.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  if (mode === 'title') drawTitle(ctx, world, view);
  if (mode === 'over') drawGameOver(ctx, world, view);
  if (mode === 'paused') {
    ctx.fillStyle = 'rgba(10,20,30,0.45)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8d5a8';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BECALMED — PAUSED', w / 2, h / 2);
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Press P to catch the wind again', w / 2, h / 2 + 30);
  }
}

function drawTitle(ctx, world, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(8,18,28,0.45)';
  ctx.fillRect(0, 0, w, h);
  const pw = 620;
  const ph = 330;
  const px = w / 2 - pw / 2;
  const py = h / 2 - ph / 2 - 10;
  panel(ctx, px, py, pw, ph);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('BLACKWAKE', w / 2, py + 62);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText('Corsair of the Charted Sea', w / 2, py + 92);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('Sail by the wind. Mind the rocks. Sink the captains', w / 2, py + 128);
  ctx.fillText('who dare cross your wake — and sell their cargo at Port Haven.', w / 2, py + 150);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('W/S raise & lower sail    A/D steer    SPACE / CLICK fire broadside', w / 2, py + 190);
  ctx.fillText('Collect barrels. Mind your hull. Become a Legend of the Main.', w / 2, py + 214);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#8e2f26';
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) ctx.fillText('— CLICK OR PRESS ENTER TO SET SAIL —', w / 2, py + 258);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText('An original game. No network, no accounts, just wind and powder.', w / 2, py + 296);
}

function drawGameOver(ctx, world, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(8,18,28,0.55)';
  ctx.fillRect(0, 0, w, h);
  const pw = 560;
  const ph = 300;
  const px = w / 2 - pw / 2;
  const py = h / 2 - ph / 2;
  panel(ctx, px, py, pw, ph);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
  ctx.fillStyle = '#8e2f26';
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('THE SHIP IS LOST', w / 2, py + 58);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('The sea keeps her own ledger. Yours reads:', w / 2, py + 88);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Score  ${world.score}   •   Ships sunk  ${world.sunk}   •   Gold  ${world.gold}`, w / 2, py + 128);
  ctx.fillText(`Time at sea  ${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}   •   Final rank  ${rankFor(world.score)}`, w / 2, py + 156);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#8e2f26';
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) ctx.fillText('— PRESS R TO SAIL AGAIN —', w / 2, py + 205);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText('The captains you sank will tell this story in every tavern from here to Tortuga.', w / 2, py + 248);
}
