// Spielstand speichern und laden. Gelände wird aus dem Seed neu berechnet.
import { EPOCHS } from './data/epochs.js';
import { STATE_VERSION } from './state.js';
import { relicsFor, saveMeta } from './meta.js';

export const SAVE_VERSION = STATE_VERSION;
const KEY = 'cult-ascension-save';

export function serialize(state) {
  return JSON.stringify(state, (k, v) => (k === 'fx' ? undefined : v));
}

const usable = (s) => s && EPOCHS[s.epoch] && Number.isFinite(s.seed) && Number.isFinite(s.time)
  && Array.isArray(s.settlements) && Array.isArray(s.buildings) && Array.isArray(s.cults) && s.cults[0]?.leader;

// Rückgabe: Zustand | null | { legacy: true, relics } für einen Stand der ersten Fassung.
export function deserialize(text) {
  const s = JSON.parse(text);
  if (!usable(s)) return null;
  if (s.version === 1) return { legacy: true, relics: legacyRelics(s) };
  if (s.version !== SAVE_VERSION || !Array.isArray(s.roads) || !Array.isArray(s.queue) || !Array.isArray(s.omens)) return null;
  s.fx = [];
  return s;
}

// Was die alte Partie wert war, abzüglich dessen, was schon gutgeschrieben wurde
function legacyRelics(s) {
  try {
    const n = relicsFor({ followers: 0, tier: 0, ...s.cults[0], stats: { gods: 0, ...s.cults[0].stats } }) - (s.relicsAwarded || 0);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  } catch { return 0; }
}

// Speicherzugriffe können fehlschlagen (privater Modus, voller Speicher)
export function saveGame(state, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, serialize(state)); return true; } catch { return false; }
}

export function loadGame(storage = globalThis.localStorage) {
  try {
    const text = storage.getItem(KEY);
    return text ? deserialize(text) : null;   // JSON-Fehler landen im catch
  } catch { return null; }
}

export function clearSave(storage = globalThis.localStorage) {
  try { storage.removeItem(KEY); } catch { /* nichts zu tun */ }
}

// Alten Stand in Reliquien umrechnen und löschen, genau einmal. Rückgabe: gutgeschriebene Reliquien.
export function claimLegacy(meta, storage = globalThis.localStorage) {
  const old = loadGame(storage);
  if (!old?.legacy) return 0;
  clearSave(storage);
  meta.relics += old.relics;
  saveMeta(meta, storage);
  return old.relics;
}
