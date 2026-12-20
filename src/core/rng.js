// Seed-Zufall (mulberry32). Der Zustand liegt als Zahl im Spielstand,
// damit Speichern/Laden denselben Verlauf fortsetzt.

export function rand(st) {
  st.rng = (st.rng + 0x6d2b79f5) | 0;
  let t = st.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const range = (st, a, b) => a + rand(st) * (b - a);
export const int = (st, a, b) => Math.floor(range(st, a, b + 1));
export const pick = (st, arr) => arr[Math.floor(rand(st) * arr.length)];
export const chance = (st, p) => rand(st) < p;

export function shuffle(st, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand(st) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Zustandsloser Hash für Gelände und Dekoration (gleiche Eingabe → gleicher Wert).
export function hash2(seed, x, y) {
  let h = (seed | 0) ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function seedFromString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
