// Cannonballs, splashes, smoke, fire and spray. All particles are plain
// objects in arrays; nothing here allocates during the render pass.
export function makeShots() {
  return { balls: [], parts: [] };
}

export function fireBall(shots, x, y, angle, speed, fromPlayer) {
  shots.balls.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1.6, fromPlayer });
}

export function burst(shots, x, y, kind, n, spread = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (kind === 'smoke' ? 12 : 40) * (0.4 + Math.random() * spread);
    shots.parts.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: kind === 'smoke' ? 1.4 : kind === 'fire' ? 0.5 : 0.8,
      max: kind === 'smoke' ? 1.4 : kind === 'fire' ? 0.5 : 0.8,
      size: kind === 'smoke' ? 9 + Math.random() * 10 : 3 + Math.random() * 5,
      kind,
    });
  }
}

export function updateShots(shots, dt) {
  for (let i = shots.balls.length - 1; i >= 0; i--) {
    const b = shots.balls[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0) {
      burst(shots, b.x, b.y, 'splash', 6, 0.7);
      shots.balls.splice(i, 1);
    }
  }
  for (let i = shots.parts.length - 1; i >= 0; i--) {
    const p = shots.parts[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) shots.parts.splice(i, 1);
  }
  if (shots.parts.length > 420) shots.parts.splice(0, shots.parts.length - 420);
}

export function drawShots(ctx, shots, cam) {
  // Splashes and foam first (under ships), then smoke and fire over the water.
  for (const p of shots.parts) {
    if (p.kind === 'splash') {
      const t = p.life / p.max;
      ctx.strokeStyle = `rgba(220,238,242,${0.75 * t})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const b of shots.balls) {
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(b.x - cam.x, b.y - cam.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(b.x - cam.x - 1.5, b.y - cam.y - 1.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of shots.parts) {
    if (p.kind === 'smoke') {
      const t = p.life / p.max;
      ctx.fillStyle = `rgba(235,228,210,${0.4 * t})`;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size * (1.5 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'fire') {
      const t = p.life / p.max;
      ctx.fillStyle = `rgba(240,${Math.floor(120 + 80 * t)},30,${0.9 * t})`;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size * t + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
