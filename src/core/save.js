// Spielstand speichern und laden. Gelände wird aus dem Seed neu berechnet.
export const SAVE_VERSION = 1;
const KEY = 'cult-ascension-save';

export function serialize(state) {
  return JSON.stringify(state, (k, v) => (k === 'fx' ? undefined : v));
}

export function deserialize(text) {
  const s = JSON.parse(text);
  if (!s || s.version !== SAVE_VERSION || !Array.isArray(s.settlements)) return null;
  s.fx = [];
  return s;
}

// Speicherzugriffe können fehlschlagen (privater Modus, voller Speicher)
export function saveGame(state, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, serialize(state)); return true; } catch { return false; }
}

export function loadGame(storage = globalThis.localStorage) {
  try {
    const text = storage.getItem(KEY);
    return text ? deserialize(text) : null;
  } catch { return null; }
}

export function clearSave(storage = globalThis.localStorage) {
  try { storage.removeItem(KEY); } catch { /* nichts zu tun */ }
}
