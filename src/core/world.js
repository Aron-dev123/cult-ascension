// Kartengenerator: Gelände als Funktion des Seeds, dazu Kraftorte, Siedlungsplätze und Straßen.
import { WORLD, SETTLEMENT_SIZES, ROADS } from './config.js';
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
const HILL_LEVEL = 0.66;

export function terrainAt(seed, x, y) {
  const e = elevation(seed, x, y);
  if (e < WATER_LEVEL) return T.WATER;
  if (e < WATER_LEVEL + 0.018) return T.SAND;
  if (e > HILL_LEVEL) return T.HILL;
  return moisture(seed, x, y) > 0.56 ? T.FOREST : T.GRASS;
}

export const isWater = (seed, x, y) => elevation(seed, x, y) < WATER_LEVEL;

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

// ---------- Straßen ----------
// Reine Funktion von Seed und Orten, verbraucht keinen Spiel-Zufall.

// Punkt auf der quadratischen Kurve a–c–b
export function roadPoint(r, t) {
  const u = 1 - t;
  return { x: u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, y: u * u * r.ay + 2 * u * t * r.cy + t * t * r.by };
}

// salt, curve: eigene Krümmung für Wege, die erst im Spiel entstehen (surprises.js)
export function makeRoad(seed, a, b, salt = 21, curve = ROADS.bend) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const bend = (hash2(seed + salt, a.id, b.id) - 0.5) * curve * len;
  const r = {
    id: 0, a: a.id, b: b.id, ax: a.x, ay: a.y,
    cx: (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend, cy: (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend,
    bx: b.x, by: b.y, len, bridge: false, cut: 0,
  };
  let wet = 0;
  for (let t = 0.1; t < 0.95; t += 0.05) { const p = roadPoint(r, t); if (isWater(seed, p.x, p.y)) wet++; }
  r.bridge = wet > 0;
  return { r, wet };
}

// Jeder Ort bekommt Wege zu seinen zwei nächsten Nachbarn, wenn kaum Wasser dazwischen liegt.
// Danach verbinden die kürzesten fehlenden Strecken alle Inseln, notfalls mit einer Brücke.
export function makeRoads(seed, settlements) {
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const roads = [], seen = new Set();
  const root = settlements.map((_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i]; return i; };
  const add = (r) => { r.id = roads.length; roads.push(r); root[find(r.a)] = find(r.b); };

  for (const a of settlements) {
    const near = settlements.filter((b) => b !== a).sort((p, q) => dist(p, a) - dist(q, a)).slice(0, ROADS.neighbours);
    for (const b of near) {
      const key = Math.min(a.id, b.id) * 1000 + Math.max(a.id, b.id);
      if (seen.has(key) || dist(a, b) > ROADS.maxLen) continue;
      seen.add(key);
      const { r, wet } = makeRoad(seed, a, b);
      if (wet <= 1) add(r);
    }
  }

  const pairs = [];
  for (const a of settlements) for (const b of settlements) if (a.id < b.id) pairs.push([a, b, dist(a, b)]);
  pairs.sort((p, q) => p[2] - q[2] || p[0].id - q[0].id || p[1].id - q[1].id);
  for (const [a, b] of pairs) if (find(a.id) !== find(b.id)) add(makeRoad(seed, a, b).r);
  return roads;
}

// Kleinster Abstand eines Punkts zur Straße (genau genug für Ziele und Brücken)
export function roadDistance(r, x, y) {
  let best = Infinity;
  for (let i = 0; i <= 16; i++) { const p = roadPoint(r, i / 16); best = Math.min(best, Math.hypot(p.x - x, p.y - y)); }
  return best;
}
