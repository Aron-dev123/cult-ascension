// Farben im Leuchtkasten-Stil. Unbeleuchtetes Papier ist gedämpft und kühl,
// Farbe kommt nur durch Licht: jede Kultfarbe wird zu Lichtkern, Papier und Kante.

export function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const toHex = (m) => '#' + m.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };

const toneCache = new Map();
export function tone(a, b, t) {
  const key = a + b + t;
  let c = toneCache.get(key);
  if (!c) { c = toHex(mix(hexToRgb(a), hexToRgb(b), t)); toneCache.set(key, c); }
  return c;
}

// Bögen von unten nach oben. relief = dieselben Bögen als helles Transparent,
// durch das die Kultfarbe scheint (mehr Lagen = dunkler).
export const PALETTES = {
  stamm: {
    deep: '#3f7387', water1: '#5b94a2', water2: '#8dbdbd', sand: '#f1e8d9',
    land0: '#e0d5c4', land1: '#d6c9b6', land2: '#cabba7', land3: '#beae9a', land4: '#b1a08d', grass: '#bcc4a6', forest: '#8ea68f',
    hill0: '#a8917f', hill1: '#927a6d', hill2: '#7a645f', peak: '#f3ebdf',
    core: '#fffaf0', edge: '#75655a', shade: '#2a2342', road: '#f3e9d8', roadMark: '#b8a78f',
    trees: ['#6f8573', '#7f9076', '#5f7a70', '#8d9478'], rock: '#9a9089',
    house: '#d9cfc1', house2: '#c3b5a5', plaza: '#cfc4b5', ink: '#2c2430', paper: '#f6efe3',
    night: '#15132f', nightA: 0.84, fire: '#ff9a3c',
  },
  mittel: {
    deep: '#44628a', water1: '#5b7ea3', water2: '#83a4bb', sand: '#e6dfcf',
    land0: '#dde0cb', land1: '#d0d6bd', land2: '#c2cbaf', land3: '#b4c0a2', land4: '#a6b496', grass: '#a3bd97', forest: '#769d86',
    hill0: '#b9b4b8', hill1: '#a19da8', hill2: '#878497', peak: '#f7f4ee',
    core: '#fdfaf2', edge: '#7c7568', shade: '#262a45', road: '#efe8d8', roadMark: '#b9ac90',
    trees: ['#5f8574', '#4f7568', '#7a9672', '#6b8a80'], rock: '#aaa6a8',
    house: '#e9e1d2', house2: '#b8c0c6', plaza: '#dcd5c4', ink: '#262a3d', paper: '#fbf6ea',
    night: '#141b3c', nightA: 0.8, fire: '#ffc45e', gilt: '#d2a23c',
  },
  neu: {
    deep: '#2f5d86', water1: '#40739c', water2: '#6796b4', sand: '#c9c9c6',
    land0: '#d3b88f', land1: '#c9ac82', land2: '#bea075', land3: '#b29469', land4: '#a5885f', grass: '#b3bcae', forest: '#86a096',
    hill0: '#a3a6ab', hill1: '#8d9198', hill2: '#777b85', peak: '#dfe0df',
    core: '#e6d3b3', edge: '#6b5a45', shade: '#1b1f33', road: '#53565f', roadMark: '#e8e4d8',
    trees: ['#6d8f82', '#7f9c84', '#58807a', '#93a588'], rock: '#8f939b',
    house: '#d6bd98', house2: '#e4e1d8', plaza: '#8f929a', ink: '#1c2030', paper: '#f4f1e8',
    night: '#10142e', nightA: 0.82, fire: '#ffe08a',
  },
};

export const RELIEF = {
  stamm: { deep: '#aeb0ae', water1: '#c2c2ba', water2: '#d8d5c8', sand: '#fffaf0', land0: '#fbf1e2', land1: '#f3e6d4', land2: '#eadbc8', land3: '#e0cfbb', land4: '#d6c4af', grass: '#e4e6c8', forest: '#c3d0ae', hill0: '#cfb8a4', hill1: '#bba18f', hill2: '#a48a80', peak: '#fff6ea', core: '#ffffff', edge: '#8d6a58', shade: '#5a2a2a' },
  mittel: { deep: '#abaeb8', water1: '#c0c2c6', water2: '#d8d7d2', sand: '#ffffff', land0: '#fbf6e8', land1: '#f0eada', land2: '#e8e1d0', land3: '#ddd6c4', land4: '#d2cab8', grass: '#dcebcb', forest: '#a9cdb4', hill0: '#dcd2cc', hill1: '#c4b9bb', hill2: '#a9a0ac', peak: '#ffffff', core: '#ffffff', edge: '#86735c', shade: '#4a2a3a' },
  neu: { deep: '#a4a8b4', water1: '#b9bcc4', water2: '#d2d2d0', sand: '#f4f4f0', land0: '#fbe7c8', land1: '#f1dcbc', land2: '#e6cfae', land3: '#dbc2a0', land4: '#cfb592', grass: '#dfeadb', forest: '#b2d0c2', hill0: '#dcdfe4', hill1: '#c2c6ce', hill2: '#a6abb8', peak: '#ffffff', core: '#fff3da', edge: '#7a6244', shade: '#3a2a3a' },
};

// Licht eines Kults: Kern (Loch), Papier (durchleuchtet), tief (Rand), Kante (Schnitt)
const lightCache = new Map();
export function cultLight(color) {
  let l = lightCache.get(color);
  if (!l) {
    const c = hexToRgb(color), sq = c.map((v) => (v * v) / 255), w = [255, 252, 238];
    const deep = mix(c, sq, 0.6);
    l = {
      color,
      core: toHex(mix(c, w, 0.86)),
      warm: toHex(mix(c, w, 0.5)),
      paper: toHex(mix(c, deep, 0.45)),
      deep: toHex(deep),
      dark: toHex(mix(deep, [30, 14, 34], 0.45)),
      cut: toHex(mix(deep, [24, 10, 30], 0.68)),
      text: toHex(mix(deep, [20, 10, 26], 0.55)),
    };
    lightCache.set(color, l);
  }
  return l;
}

// Helles Lampenlicht ohne Kultfarbe (Kraftorte, freie Feuer)
export const LIGHT = { core: '#fffbea', flame: '#ffd88a', ember: '#ff8a3c', lamp: '#ffe9b0' };
