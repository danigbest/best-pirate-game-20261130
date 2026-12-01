// Seeded RNG (mulberry32) so scripted screenshots are identical every run,
// plus small helpers shared by world generation and gameplay.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Shortest signed angle difference, in (-PI, PI].
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

// How well the wind pushes a ship heading `heading` when the wind blows
// toward `windDir`: 1 running before it, ~0.55 on a beam reach, 0.12 close
// hauled, 0 dead into the wind (in irons).
export function windFactor(heading, windDir) {
  const d = Math.abs(angleDiff(heading, windDir));
  if (d < 0.5) return 1.0;
  if (d < 1.2) return 0.85;
  if (d < 1.9) return 0.55;
  if (d < 2.5) return 0.3;
  if (d < 2.9) return 0.12;
  return 0.0;
}
