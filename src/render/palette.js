// Farbwelten je Epoche, siehe STYLE.md: je 8 Grundfarben, Zwischentöne nur
// über tone() in Stufen 25/50/75 %. Dazu Licht- und Nachtfarben.

const BASE = {
  stamm: { ink: '#1f1a15', paper: '#ecdcb0', soil: '#c79b4b', grass: '#7c8a3b', trees: '#4d6b2e', water: '#2f5f5e', accent: '#b4532a', stone: '#8f8878' },
  mittel: { ink: '#231d19', paper: '#f1e6c8', soil: '#d4bb7a', grass: '#93a067', trees: '#56703f', water: '#4f6a78', accent: '#a33a2c', stone: '#b9b2a0' },
  neu: { ink: '#16161c', paper: '#e9e4d8', soil: '#a9a69c', grass: '#6d8560', trees: '#3d5545', water: '#3f5f7a', accent: '#d6452f', stone: '#c9ccd1' },
};

// Licht hat nie eine Kontur
export const LIGHT = { core: '#fff3c8', flame: '#f6d36b', ember: '#e8742c', lamp: '#ffe08a' };
export const NIGHT = { stamm: '#3d3a66', mittel: '#3b4566', neu: '#262c4d' };

const toneCache = new Map();
// Mischton zweier Grundfarben (t = 0.25, 0.5 oder 0.75)
export function tone(a, b, t) {
  const key = a + b + t;
  let c = toneCache.get(key);
  if (!c) {
    const m = mix(hexToRgb(a), hexToRgb(b), t);
    c = '#' + m.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    toneCache.set(key, c);
  }
  return c;
}

export const PALETTES = BASE;

export function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
