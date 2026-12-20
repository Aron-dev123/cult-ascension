// Kartengenerator: Gelände als Funktion des Seeds, dazu Kraftorte und Siedlungsplätze.
import { WORLD, SETTLEMENT_SIZES } from './config.js';
import { hash2, rand, range, int } from './rng.js';

const smooth = (t) => t * t * (3 - 2 * t);

function valueNoise(seed, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash2(seed, xi, yi), b = hash2(seed, xi + 1, yi);
  const c = hash2(seed, xi, yi + 1), d = hash2(seed, xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

function fbm(seed, x, y, octaves = 4) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(seed + i * 101, x * freq, y * freq) * amp;
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm;
}

// Höhe 0..1; zum Rand hin fällt sie ab, damit die Welt von Wasser gerahmt ist.
export function elevation(seed, x, y) {
  const s = WORLD.size;
  const e = fbm(seed, x / 700, y / 700);
  const dx = Math.min(x, s - x) / s, dy = Math.min(y, s - y) / s;
  const edge = Math.min(dx, dy);
  const fall = edge < 0.12 ? (0.12 - edge) * 3.2 : 0;
  return e + 0.08 - fall;
}

export const moisture = (seed, x, y) => fbm(seed + 777, x / 520, y / 520, 3);

export const T = { WATER: 0, SAND: 1, GRASS: 2, FOREST: 3, HILL: 4 };
export const WATER_LEVEL = 0.42;
export const HILL_LEVEL = 0.66;

export function terrainAt(seed, x, y) {
  const e = elevation(seed, x, y);
  if (e < WATER_LEVEL) return T.WATER;
  if (e < WATER_LEVEL + 0.018) return T.SAND;
  if (e > HILL_LEVEL) return T.HILL;
  return moisture(seed, x, y) > 0.56 ? T.FOREST : T.GRASS;
}

export const isLand = (seed, x, y) => terrainAt(seed, x, y) !== T.WATER;

function pickSize(st) {
  let r = rand(st);
  for (let i = 0; i < SETTLEMENT_SIZES.length; i++) {
    r -= SETTLEMENT_SIZES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

// Liefert Kraftorte und Siedlungsplätze. Verbraucht Zufall aus st (Seed-Zustand).
export function generateWorld(st, seed) {
  const s = WORLD.size, m = WORLD.edgeMargin;
  const landPoint = (tries, ok) => {
    for (let i = 0; i < tries; i++) {
      const x = range(st, m, s - m), y = range(st, m, s - m);
      const t = terrainAt(seed, x, y);
      if (t !== T.WATER && t !== T.SAND && ok(x, y, t)) return { x, y, t };
    }
    return null;
  };

  const settlements = [];
  for (let minD = WORLD.settlementMinDist; settlements.length < WORLD.settlements && minD > 120; minD -= 30) {
    for (let k = 0; k < 400 && settlements.length < WORLD.settlements; k++) {
      const p = landPoint(20, (x, y) => settlements.every((o) => Math.hypot(o.x - x, o.y - y) >= minD));
      if (!p) continue;
      const size = pickSize(st);
      const sz = SETTLEMENT_SIZES[size];
      const pop = int(st, sz.min, sz.max);
      settlements.push({ x: p.x, y: p.y, size, pop, cap: Math.round(pop * range(st, 1.25, 1.5)) });
    }
  }

  const kraftorte = [];
  for (let k = 0; k < 300 && kraftorte.length < WORLD.kraftorte; k++) {
    const p = landPoint(30, (x, y, t) =>
      (t === T.HILL || rand(st) < 0.35) &&
      kraftorte.every((o) => Math.hypot(o.x - x, o.y - y) > 500) &&
      settlements.every((o) => Math.hypot(o.x - x, o.y - y) > 110));
    if (p) kraftorte.push({ x: p.x, y: p.y });
  }
  return { settlements, kraftorte };
}
