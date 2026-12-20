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

const LEGACY = {
  stamm: {
    deep: [22, 62, 74], shallow: [52, 120, 118], sand: [214, 180, 118],
    grassDry: [168, 150, 72], grassWet: [104, 140, 58], forest: [62, 98, 44], hill: [142, 116, 78], peak: [176, 156, 120],
    tree: '#2f5a26', treeHi: '#4d7d34', treeShadow: 'rgba(20,30,10,0.35)', rock: '#6e5a40', rockHi: '#a08a64',
    wave: 'rgba(200,240,230,0.25)', tuft: 'rgba(60,80,20,0.5)',
    hutRoof: '#b58a4a', hutRoofDark: '#7d5a2c', hutLine: '#5a3e1c', ground: 'rgba(120,90,50,0.35)',
    fire: '#ffb347', label: '#fff4dc', labelShadow: 'rgba(0,0,0,0.7)', neutral: '#d9c7a3',
    kraft: '#ffe9a8', kraftStone: '#5f5446', night: null,
  },
  mittel: {
    deep: [120, 150, 160], shallow: [168, 190, 186], sand: [226, 208, 170],
    grassDry: [214, 198, 150], grassWet: [190, 190, 140], forest: [150, 160, 112], hill: [196, 170, 128], peak: [214, 196, 160],
    tree: '#5c6a3e', treeHi: '#7d8a52', treeShadow: 'rgba(60,50,30,0.25)', rock: '#7d6a4c', rockHi: '#a89474',
    wave: 'rgba(70,90,100,0.35)', tuft: 'rgba(110,100,60,0.4)',
    hutRoof: '#a2452e', hutRoofDark: '#6e2c1c', hutLine: '#3c2a1a', ground: 'rgba(120,100,70,0.3)',
    fire: '#ffcf6a', label: '#2c2014', labelShadow: 'rgba(255,245,220,0.8)', neutral: '#7a6a52',
    kraft: '#fff1c4', kraftStone: '#6b5d48', night: null,
  },
  neu: {
    deep: [6, 10, 26], shallow: [12, 24, 48], sand: [40, 44, 58],
    grassDry: [26, 30, 44], grassWet: [22, 32, 40], forest: [16, 36, 34], hill: [38, 36, 56], peak: [52, 50, 72],
    tree: '#0f3b34', treeHi: '#1d6b5a', treeShadow: 'rgba(0,0,0,0.4)', rock: '#2a2a40', rockHi: '#4a4a6a',
    wave: 'rgba(60,200,255,0.18)', tuft: 'rgba(40,90,90,0.35)',
    hutRoof: '#2a2f48', hutRoofDark: '#171a2c', hutLine: '#3ef0ff', ground: 'rgba(40,50,80,0.4)',
    fire: '#3ef0ff', label: '#e8f4ff', labelShadow: 'rgba(0,0,0,0.85)', neutral: '#8aa2c0',
    kraft: '#c7a6ff', kraftStone: '#3a3358', night: true,
  },
};

export const PALETTES = Object.fromEntries(Object.keys(BASE).map((e) => [e, { ...LEGACY[e], ...BASE[e] }]));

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
