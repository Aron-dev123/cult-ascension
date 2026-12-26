// Orte: Papierplatz mit eigener Schnittkante, gestanzter Anteilsring, Häuser, Mitte und Kleinteile.
// Erweiterbar: PLANS (Grundrisse), LANDMARKS (Wahrzeichen), PROPS (Kleinteile) sind offene Listen.
import { hash2 } from '../core/rng.js';
import { PALETTES, cultLight, tone, rgba } from './palette.js';
import { TAU, piece, P, poly } from './paper.js';
import { hole } from './patterns.js';
import { sectorAt } from './territory.js';
import { nightTone } from './figures.js';
import { kit, arch, oval, rect, sheetPath } from './works.js';

export const SETTLEMENT_RADIUS = [34, 46, 62];
const GROUND = { stamm: '#efe4d1', mittel: '#f3ecdc', neu: '#dedfde' };
const many = (d) => P(d);

// ---------- Häuser: Fußpunkt (0, 0), r = halbe Breite. Farbe v wechselt je Haus ----------
const sticks = (K, r, y) => { for (const d of [-1, 1, 0.2]) K.line([[-d * r * 0.1, y + r * 0.2], [d * r * 0.22, y - r * 0.26]], 0.9, K.M.wood); };
export const HOUSES = {
  stamm: [
    (K, r, v) => { K.cast(-r * 0.7, r * 0.8, 0, r * 1.5); K.cyl(0, 0, r * 0.82, r * 0.62, v ? K.M.wall : K.M.wall2, { top: null }); K.win(P((p) => arch(p, r * 0.05, r * 0.2, r * 0.4, r * 0.62)), 0.9); K.cone(0, -r * 0.5, r * 1.14, r * 0.92, v ? K.M.roof : K.M.roof2); K.cone(0, -r * 0.94, r * 0.68, r * 0.62, tone(v ? K.M.roof : K.M.roof2, '#fffdf0', 0.24), { n: 5 }); sticks(K, r, -r * 1.56); },
    (K, r, v) => { K.saddle(0, r * 0.1, r * 2.1, r * 0.62, r * 0.86, { wall: K.M.wall2, roof: v ? K.M.roof2 : K.M.roof, hip: 0.7 }); K.win(P((p) => arch(p, -r * 0.1, r * 0.1, r * 0.38, r * 0.5)), 0.9); K.win(many((p) => { for (const u of [-0.72, 0.58]) p.rect(u * r, -r * 0.3, r * 0.22, r * 0.2); })); },
    (K, r, v) => { K.cast(-r * 0.8, r * 0.8, 0, r * 1.2); K.dome(0, 0, r, r * 1.22, v ? K.M.wall : K.M.roof2, { ribs: 4 }); K.win(P((p) => { p.moveTo(-r * 0.26, r * 0.28); p.quadraticCurveTo(-r * 0.24, -r * 0.42, 0, -r * 0.5); p.quadraticCurveTo(r * 0.24, -r * 0.42, r * 0.26, r * 0.28); p.closePath(); }), 0.9); K.pc(oval(0, -r * 1.18, r * 0.28, r * 0.11), K.M.wood, { lift: 0.6 }); },
    (K, r, v) => { K.cast(-r * 0.6, r * 0.6, 1, r * 1.6); for (const d of [-0.7, 0.7]) K.line([[d * r, r * 0.12], [d * r * 0.8, -r * 0.6]], 1.4, K.M.wood); for (const d of [-0.3, 0.3]) K.line([[d * r * 0.7, r * 0.26], [d * r * 0.5, -r * 0.56]], 0.8, K.M.roof2); K.pc(rect(-r * 0.86, -r * 0.66, r * 1.72, r * 0.16), K.M.wood, { lift: 1 }); K.wall(0, -r * 0.62, r * 1.3, r * 0.56, v ? K.M.wall : K.M.wall2); K.win(rect(-r * 0.2, -r * 1.08, r * 0.4, r * 0.42), 0.8); K.cone(0, -r * 1.06, r * 1.04, r * 0.84, K.M.roof, { n: 6 }); },
    (K, r, v) => { const one = (x, y, s) => { K.cyl(x, y, r * 0.52 * s, r * 0.46, K.M.wall, { top: null }); K.win(P((p) => arch(p, x, y + r * 0.13, r * 0.26, r * 0.42)), 0.7); K.cone(x, y - r * 0.38, r * 0.76 * s, r * 0.8 * s, v ? K.M.roof2 : K.M.roof, { n: 5 }); }; K.cast(-r * 0.8, r * 0.9, 0, r); one(-r * 0.46, -r * 0.16, 1); one(r * 0.48, r * 0.08, 0.9); },
    (K, r) => { K.cast(-r * 0.7, r, 0, r); for (const [x, h] of [[-0.8, 0.62], [0.84, 0.92]]) K.line([[x * r, r * 0.1], [x * r, -h * r]], 1.2, K.M.wood); K.wall(r * 0.1, 0, r * 1.3, r * 0.5, K.M.wall2); K.win(rect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.3), 0.7); K.pc(P((p) => poly(p, [[-r * 1.16, -r * 0.36], [r * 1.12, -r * 0.66], [r * 0.92, -r * 1.22], [-r * 0.9, -r * 0.94]])), K.M.roof2, { lift: 2, tex: K.tex() }); K.rock(-r * 0.66, r * 0.3, r * 0.4, r * 0.36, 7, K.M.wall); },
  ],
  mittel: [
    (K, r, v) => { K.saddle(0, 0, r * 1.96, r * 0.74, r * 0.86, { roof: v ? K.M.roof : K.M.roof2 }); K.win(P((p) => { arch(p, 0, 0, r * 0.34, r * 0.54); for (const u of [-0.6, 0.6]) arch(p, u * r, -r * 0.16, r * 0.24, r * 0.36); }), 0.7); K.pc(rect(r * 0.36, -r * 1.86, r * 0.24, r * 0.5), K.M.wall2, { lift: 0.9 }); },
    (K, r, v) => { K.gab(-r * 0.16, r * 0.06, r * 1.26, r * 0.86, r * 0.74, r * 0.9, { roof: v ? K.M.roof2 : K.M.roof }); K.win(P((p) => { arch(p, -r * 0.16, 0, r * 0.34, r * 0.56); arch(p, -r * 0.16, -r * 0.8, r * 0.24, r * 0.32); }), 0.7); },
    (K, r, v) => { K.saddle(r * 0.3, 0, r * 1.3, r * 0.62, r * 0.62, { roof: v ? K.M.roof : K.M.roof2 }); K.cyl(-r * 0.5, r * 0.06, r * 0.42, r * 1.16, K.M.wall, { top: null }); K.cone(-r * 0.5, -r * 1.02, r * 0.62, r * 0.92, v ? K.M.roof2 : K.M.roof, { n: 4 }); K.win(P((p) => { arch(p, r * 0.36, 0, r * 0.3, r * 0.46); arch(p, -r * 0.5, -r * 0.6, r * 0.2, r * 0.34); arch(p, -r * 0.5, r * 0.02, r * 0.24, r * 0.38); }), 0.7); },
    (K, r, v) => { K.saddle(r * 0.12, -r * 0.18, r * 1.8, r * 0.64, r * 0.72, { roof: v ? K.M.roof2 : K.M.roof }); K.gab(-r * 0.4, r * 0.18, r * 0.86, r * 0.7, r * 0.56, r * 0.42, { roof: v ? K.M.roof2 : K.M.roof, cast: false }); K.win(P((p) => { arch(p, -r * 0.4, r * 0.16, r * 0.3, r * 0.5); arch(p, r * 0.46, -r * 0.28, r * 0.22, r * 0.32); }), 0.7); },
    (K, r, v) => { const w = r * 1.12; K.gab(-r * 0.1, r * 0.08, w, r * 1.24, r * 0.66, r * 0.7, { roof: v ? K.M.roof : K.M.roof2 }); for (const y of [-0.5, -1.12]) K.line([[-r * 0.1 - w / 2 + 0.6, y * r], [-r * 0.1 + w / 2 - 0.6, y * r]], 0.8, K.M.wood); for (const [a, b] of [[-0.62, -0.3], [0.42, 0.1]]) K.line([[a * r, -r * 0.54], [b * r, -r * 1.08]], 0.7, K.M.wood); K.win(P((p) => { arch(p, -r * 0.1, r * 0.04, r * 0.3, r * 0.48); p.rect(-r * 0.22, -r * 0.98, r * 0.24, r * 0.32); }), 0.7); },
    (K, r) => { K.saddle(0, -r * 0.1, r * 1.76, r * 0.7, r * 0.6, { roof: K.M.roof2 }); K.win(rect(-r * 0.5, -r * 0.56, r, r * 0.38), 0.8); K.pc(P((p) => poly(p, [[-r * 0.86, -r * 0.16], [-r * 0.6, -r * 0.6], [r * 0.6, -r * 0.6], [r * 0.86, -r * 0.16]])), K.M.sheet2, { lift: 1.8, light: K.gold }); for (const d of [-1, 1]) K.line([[d * r * 0.78, r * 0.24], [d * r * 0.78, -r * 0.16]], 0.9, K.M.wood); },
  ],
  neu: [
    (K, r, v, c) => { const h = r * 1.02, b = K.box(-r * 0.2, r * 0.2, r * 1.5, h, r * 0.9, { front: c, top: tone(c, '#ffffff', 0.4), tex: v ? 'zeitung' : 'wellpappe' }); panes(K, -r * 0.2, r * 0.2, r * 1.5, h, 4, 2); K.box(r * 0.2, b.top - r * 0.1, r * 0.46, r * 0.24, r * 0.24, { front: K.M.stone, cast: false }); },
    (K, r, v, c) => { const h = r * 1.9; K.box(-r * 0.14, r * 0.24, r * 1.04, h, r * 0.7, { front: c, top: tone(c, '#ffffff', 0.4), tex: v ? 'raster' : 'zeitung' }); panes(K, -r * 0.14, r * 0.24, r * 1.04, h, 3, 4); },
    (K, r, v, c) => { const h = r * 0.7; K.box(-r * 0.16, r * 0.2, r * 1.8, h, r * 0.8, { front: c, top: K.M.roof, tex: 'wellpappe' }); for (let k = 0; k < 3; k++) { const x = -r * 1.06 + k * r * 0.6; K.pc(P((p) => poly(p, [[x, r * 0.2 - h], [x + r * 0.6, r * 0.2 - h], [x + r * 0.96, -r * 0.18 - h], [x + r * 0.36, -r * 0.86 - h + r * 0.4], [x, r * 0.2 - h - r * 0.42]])), k % 2 ? K.M.wall2 : K.M.sheet2, { lift: 0.8 }); K.win(P((p) => poly(p, [[x + 1, r * 0.1 - h], [x + r * 0.4, r * 0.1 - h], [x + 1, r * 0.2 - h - r * 0.32]]))); } K.win(rect(-r * 0.5, -r * 0.24, r * 0.7, r * 0.44), 0.8); },
    (K, r, v) => { for (let k = 0; k < 3; k++) { const x = (k - 1) * r * 0.62 - r * 0.12, c = [K.M.wall, K.M.wall2, K.M.roof2][(k + (v ? 1 : 0)) % 3]; K.gab(x, r * 0.16, r * 0.6, r * 0.86, r * 0.42, r * 0.7, { wall: c, roof: K.M.roof, over: 0.6, cast: k === 1 }); K.win(P((p) => { p.rect(x - r * 0.12, -r * 0.24, r * 0.24, r * 0.4); p.rect(x - r * 0.12, -r * 0.62, r * 0.24, r * 0.22); }), 0.5); } },
    (K, r, v, c) => { K.box(r * 0.26, 0, r, r * 1.46, r * 0.7, { front: c, top: tone(c, '#ffffff', 0.4), tex: 'zeitung' }); panes(K, r * 0.26, 0, r, r * 1.46, 3, 3); K.box(-r * 0.5, r * 0.28, r * 0.96, r * 0.72, r * 0.7, { front: K.M.roof2, top: K.M.sheet, tex: 'wellpappe', cast: false }); K.win(rect(-r * 0.86, -r * 0.14, r * 0.66, r * 0.42), 0.8); K.pc(rect(-r * 1.02, -r * 0.28, r * 1.02, r * 0.14), K.M.dark, { lift: 1 }); },
    (K, r, v, c) => { const h = r * 1.2, b = K.box(-r * 0.16, r * 0.2, r * 1.3, h, r * 0.9, { front: c, top: tone(c, '#ffffff', 0.4), tex: 'raster' }); panes(K, -r * 0.16, r * 0.2, r * 1.3, h, 3, 2); for (const d of [-0.1, 0.36]) K.line([[d * r, b.top - r * 0.06], [d * r, b.top - r * 0.3]], 0.7, K.M.stone); K.cyl(r * 0.14, b.top - r * 0.26, r * 0.34, r * 0.46, K.M.wall2, { top: K.M.sheet }); K.line([[-r * 0.6, b.top - r * 0.1], [-r * 0.6, b.top - r * 0.76]], 0.7, K.M.dark); },
  ],
};
function panes(K, x, y, w, h, n, rows) { K.win(many((p) => { for (let q = 0; q < rows; q++) for (let k = 0; k < n; k++) p.rect(x - w / 2 + (w * (k + 0.24)) / n, y - h + (h * (q + 0.24)) / rows, (w / n) * 0.52, (h / rows) * 0.44); })); }

const CARD = ['#e9e4d8', '#b9bbc0', '#c7a47c', '#d8d3c8', '#a9abb1'];
// Ein Haus zeichnen; h = { x, y, r, v, k }; L = Licht des Kults oder null. Signatur wie früher (Titelbild, Menü)
const houseOf = (ep) => (ctx, S, pal, h, L, night) => {
  const r = h.r, list = HOUSES[ep], kind = (h.kind ?? Math.floor(h.v * 7.3 + h.k * 2.6)) % list.length; ctx.save(); ctx.translate(h.x, h.y + r * 0.55);
  const K = kit(ctx, S, ep, L ?? cultLight('#ffcf4a'), { night, lit: !!L, dim: 0.58 });
  if (L) { const g = ctx.createRadialGradient(0, r * 0.2, 1, 0, r * 0.2, r * 1.05); g.addColorStop(0, rgba(L.paper, night ? 0.75 : 0.5)); g.addColorStop(1, rgba(L.paper, 0)); ctx.fillStyle = g; ctx.save(); ctx.scale(1, 0.55); ctx.beginPath(); ctx.arc(0, r * 0.4, r * 1.2, 0, TAU); ctx.fill(); ctx.restore(); }
  if (L && h.k % 2 === 0) K.flag(r * 0.86, -r * 0.1, r * 1.42, 1, 5.4);
  list[kind](K, r, h.k % 2 === 0, CARD[h.k % 5]); ctx.restore();
};
export const HOUSE = { stamm: houseOf('stamm'), mittel: houseOf('mittel'), neu: houseOf('neu') };

// ---------- Grundrisse: (Ort, Radius) -> [{ x, y, r, v, k }] ----------
export const PLANS = {
  ring(s, R) {
    const count = Math.max(4, Math.min([5, 8, 13][s.size], Math.round(s.pop / 8))), hs = [];
    for (let k = 0; k < count; k++) { const a = k * 2.399 + hash2(s.id, k, 1) * 0.6, r = R * (0.42 + 0.5 * Math.sqrt((k + 1) / count)); hs.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: 9.6 + hash2(s.id, k, 3) * 2.6, rot: 0, v: hash2(s.id, k, 5), k }); }
    for (let n = 0; n < 40; n++) for (const a of hs) {
      for (const b of hs) { if (a === b) continue; const dx = a.x - b.x, dy = (a.y - b.y) * 0.86, d = Math.hypot(dx, dy) || 1, m = (a.r + b.r) * 1.2; if (d < m) { a.x += (dx / d) * (m - d) * 0.3; a.y += (dy / d) * (m - d) * 0.3; } }
      const d = Math.hypot(a.x, a.y) || 1, lo = a.r + 12, hi = R - a.r * 0.45, f = d < lo ? lo / d : d > hi ? hi / d : 1; a.x *= f; a.y *= f;
    }
    return hs.sort((a, b) => a.y - b.y);
  },
};
const layouts = new Map();
export function layoutOf(s) {
  const key = `${s.id}|${s.size}|${s.plan ?? 'ring'}|${Math.max(4, Math.min([5, 8, 13][s.size], Math.round(s.pop / 8)))}`; let l = layouts.get(s.id); if (l?.key === key) return l;
  const R = SETTLEMENT_RADIUS[s.size], houses = (PLANS[s.plan] ?? PLANS.ring)(s, R), spots = [];
  // Freie Stellen für Menschen: Platz ohne Häuser, dazu ein Streifen vor dem Ort
  for (let n = 0; n < 260 && spots.length < 60; n++) { const a = n * 2.39996 + s.id, d = 12 + (R + 20) * Math.sqrt((n % 87) / 87), x = Math.cos(a) * d, y = Math.sin(a) * d; if (d > R + 1 && (d < R + 23 || y < R * 0.3)) continue; if (houses.some((h) => Math.abs(x - h.x) < h.r * 1.08 + 3 && y - h.y > -h.r * 1.25 && y - h.y < h.r * 0.62 + 5)) continue; if (spots.some((q) => Math.hypot(q.x - x, q.y - y) < 7.5)) continue; spots.push({ x, y, a: Math.atan2(y, x) }); }
  l = { key, houses, spots }; layouts.set(s.id, l); return l;
}
export const clearLayouts = () => layouts.clear();

// ---------- Mitte und Kleinteile ----------
export const LANDMARKS = {
  stamm: { mitte(K, L) { for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; if (Math.sin(a) < 0) K.rock(Math.cos(a) * 8.6, 1 + Math.sin(a) * 6.4, 4.4, 4, k); } bowl(K, L); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; if (Math.sin(a) >= 0) K.rock(Math.cos(a) * 8.6, 1 + Math.sin(a) * 6.4, 4.4, 4, k); } } },
  mittel: { mitte(K, L) { K.cyl(0, 3, 9, 3.4, K.M.stone, { ry: 6 }); bowl(K, L); } },
  neu: { mitte(K, L) { K.pc(sheetPath('neu', 0, 0, 10, 8.4), K.M.stone, { lift: 1.2 }); K.pc(sheetPath('neu', 0, -0.6, 8, 6.6), K.M.leaf2, { lift: 0.8 }); bowl(K, L); } },
};
const bowl = (K, L) => { K.pc(oval(0, -0.4, 6.4, 4.8), K.M.stone, { lift: 0.6 }); if (L) K.win(oval(0, -0.4, 5, 3.6), 1); else { K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(0, -0.4, 5, 3.6)); } };
export const PROPS = {
  stamm: [(K) => { K.rock(-2, 1, 4.6, 5, 3, K.M.wall); K.rock(2.6, 1.6, 3.6, 4, 5, K.M.wall2); }, (K) => { K.line([[-5, 2], [-5, -5]], 0.9, K.M.wood); K.line([[5, 2], [5, -5]], 0.9, K.M.wood); K.line([[-5, -5], [5, -5]], 0.7, K.M.wood); for (const x of [-3, 0, 3]) K.leaf(x, -4.8, 5, Math.PI / 2, K.M.leaf2, 0.24); }, (K) => { for (const [x, y] of [[-2.4, 1], [2.4, 1], [0, -1.6]]) K.pc(oval(x, y, 2.4, 1.6), K.M.wood, { lift: 0.8 }); }],
  mittel: [(K) => { K.cyl(0, 1, 2.8, 4.6, K.M.wood, { top: K.M.roof2 }); }, (K) => { for (let k = 0; k < 4; k++) K.leaf(-4.5 + k * 3, 1, 5, -1.57 + (k - 1.5) * 0.2, k % 2 ? K.M.leaf : K.M.leaf2); K.pc(rect(-6, 0, 12, 2.2), K.M.wood, { lift: 0.8 }); }, (K) => K.bench(0, 0, 9)],
  neu: [(K) => { K.box(-1, 1, 5, 3.4, 3, { front: K.M.roof2, tex: 'wellpappe', cast: false }); K.box(2.4, 3, 4, 2.8, 2.6, { front: K.M.wall, cast: false }); }, (K) => K.bench(0, 0, 9), (K) => { K.line([[0, 2], [0, -9]], 0.9, K.M.dark); K.pc(oval(0.6, -9.6, 2, 1.4), K.M.sheet, { lift: 0.6 }); }],
};

// Zeichnet einen ganzen Ort um (0, 0). info = Anteile aus territory.look; seat = { holy, contested }
export function drawVillage(ctx, S, state, s, info, night, detail = 2) {
  const ep = state.epoch, pal = PALETTES[ep], R = SETTLEMENT_RADIUS[s.size], light = (p) => cultLight(state.cults[p.cid].color), main = info.parts[0], own = main ? light(main) : cultLight('#ffcf4a');
  // Nachts wärmt das Licht der Gläubigen den Platz, je mehr glauben, desto stärker
  const warm = main ? 0.12 + 0.24 * Math.min(1, info.sum) : 0, N = night ? (c, k = 0.68) => tone(nightTone(pal, c, k), own.paper, warm) : (c) => c, K = kit(ctx, S, ep, own, { night, lit: !!main, dim: 0.55, warm });
  const holy = s.holy != null && state.cults[s.holy] ? cultLight(state.cults[s.holy].color) : null;
  // Platz: heller Bogen mit eigener Schnittkante; geweiht = Goldkante mit feinem Lochkranz. Den Anteilsring legt territory.js darum
  const rim = sheetPath(ep, 0, 0, R + 7.6, R + 7.6, s.id + 1); piece(ctx, S, rim, N(ep === 'neu' ? '#f6f5f0' : '#fffaf0'), { lift: 2, shade: pal.shade, edge: 0.7, light: N('#ffffff', 0.5), dark: holy ? N('#8d6420', 0.4) : null, tex: K.tex(0.3, ep === 'neu' ? 'raster' : K.M.tex) });
  if (holy) { ctx.lineWidth = 1.8; ctx.strokeStyle = N('#dba63a', 0.25); ctx.stroke(sheetPath(ep, 0, 0, R + 6.8, R + 6.8, s.id + 1)); const q = new Path2D(), n = Math.round(R * 1.5); for (let k = 0; k < n; k++) hole(q, 'punkt', Math.cos((k / n) * TAU) * (R + 4), Math.sin((k / n) * TAU) * (R + 4), 0.75, 0); ctx.fillStyle = night ? holy.core : holy.deep; ctx.fill(q); }
  const floor = sheetPath(ep, 0, 0, R + 1.6, R + 1.6, s.id + 5); piece(ctx, S, floor, N(GROUND[ep]), { lift: 1, shade: pal.shade, edge: 0.6, light: N('#ffffff', 0.55), tex: K.tex(0.34, ep === 'neu' ? 'raster' : K.M.tex) });
  // Umkämpft: gerissene Fuge quer über den Platz
  if (info.parts.length > 1) { ctx.save(); ctx.clip(floor); for (const p of info.parts) { const c = Math.cos(p.a0), n = Math.sin(p.a0), side = (d) => Array.from({ length: 13 }, (_, k) => { const u = 9 + (k / 12) * (R - 6), z = d * (0.5 + hash2(s.id + p.cid, k, 21) * 1) + Math.sin(k * 1.9 + s.id) * 1.1; return [c * u - n * z, n * u + c * z]; }), t = P((q) => poly(q, [...side(-1), ...side(1).reverse()])); ctx.save(); ctx.translate(0.7, 0.9); ctx.fillStyle = N('#ffffff', 0.5); ctx.fill(t); ctx.restore(); ctx.fillStyle = N(tone(GROUND[ep], pal.shade, 0.55)); ctx.fill(t); } ctx.restore(); }
  const { houses, spots } = layoutOf(s), set = LANDMARKS[ep]; ctx.save(); (set[s.landmark] ?? set.mitte)(K, main ? light(main) : null); ctx.restore();
  // Anteil der Gläubigen = Anteil leuchtender Häuser
  const at = (h) => (info.parts.length ? sectorAt(info.parts, Math.atan2(h.y, h.x)) : null), first = new Set(info.parts.map((p) => houses.find((h) => at(h) === p)));
  const items = houses.map((h) => ({ y: h.y + h.r * 0.55, go() { const p = at(h), on = p && (hash2(s.id, h.k, 12) < info.sum * 1.05 || first.has(h)); HOUSE[ep](ctx, S, pal, h, on ? light(p) : null, night); } }));
  if (detail > 0) for (let k = 0; k < 2 + s.size; k++) { const q = spots[(k * 7 + s.id * 3 + 4) % Math.max(1, spots.length)]; if (q && Math.hypot(q.x, q.y) < R - 6 && Math.hypot(q.x, q.y) > 15) items.push({ y: q.y, go() { ctx.save(); ctx.translate(q.x, q.y); PROPS[ep][(k + s.id) % PROPS[ep].length](K); ctx.restore(); } }); }
  if (holy) for (const [dx, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) items.push({ y: dy * R * 0.76, go() { ctx.save(); ctx.translate(dx * (R + 4) * 0.71, dy * (R + 4) * 0.71); K.line([[0, 2], [0, -7]], 1, K.M.wood); K.pc(P((p) => poly(p, [[-2.8, -6], [-2.2, -11], [0, -13], [2.2, -11], [2.8, -6]])), K.M.sheet, { lift: 1, gilt: true }); K.win(oval(0, -8.6, 1.4, 1.8), 0.6); ctx.restore(); } });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.go());
}
