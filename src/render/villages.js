// Orte: Papierplatz mit eigener Schnittkante, Wege, Häuser, Wahrzeichen (landmarks.js), Mitte, Vorstadt,
// Felder, Vorräte und Kleinkram (Zeichnungen in props.js).
// Den Anteilsring legt territory.js darum. Erweiterbar: PLANS (Grundrisse), HOUSES, CENTERS (Mitte), YARD (Kleinkram, props.js).
import { TOWN_RADIUS } from '../core/config.js';
import { hash2 } from '../core/rng.js';
import { elevation, roadPoint, terrainAt, T, WATER_LEVEL } from '../core/world.js';
import { placeIncome } from '../core/economy.js';
import { isLit } from '../core/epochrules.js';
import { landmarkOf } from '../core/data/stories.js';
import { PALETTES, CRAFT, cultLight, tone, rgba } from './palette.js';
import { TAU, piece, P, poly, shadow, noShadow, texture } from './paper.js';
import { hole, patternOf, HOLE_KIND } from './patterns.js';
import { sectorAt } from './territory.js';
import { kit, arch, oval, rect, sheetPath, FOOTPRINT } from './works.js';
import { MARKS, markBox } from './landmarks.js';
import { fixedRoads, hasBounty, heartCults, isFeast, isRiot } from './view.js';
import { YARD, field, stock, drape, rags, pot, shutters, table, confetti, barricade, wreck, torch, mast, hatch, poster, tally, manor, wreathLamp } from './props.js';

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
// Ein Haus zeichnen; h = { x, y, r, v, k }; L = Licht des Kults oder null; dark = gläubig, aber die Fenster sind schon aus (nur Glut).
// Nachts liegt Mondlicht auf Dach und Wand, bei Gläubigen etwas mehr
const houseOf = (ep) => (ctx, S, pal, h, L, night, dark = false) => {
  const r = h.r, list = HOUSES[ep], kind = (h.kind ?? Math.floor(h.v * 7.3 + h.k * 2.6)) % list.length; ctx.save(); ctx.translate(h.x, h.y + r * 0.55);
  const K = kit(ctx, S, ep, L ?? cultLight('#ffcf4a'), { night, lit: !!L, dim: L ? 0.3 : 0.46, moon: 0.3, warm: L ? 0.06 : 0 });
  if (L && dark) K.win = (path) => { ctx.save(); ctx.translate(-0.45, -0.6); ctx.fillStyle = L.cut; ctx.fill(path); ctx.restore(); ctx.fillStyle = tone(pal.night, L.deep, 0.66); ctx.fill(path); };
  if (L && !dark) { const g = ctx.createRadialGradient(0, r * 0.2, 1, 0, r * 0.2, r * 1.05); g.addColorStop(0, rgba(L.paper, night ? 0.8 : 0.5)); g.addColorStop(1, rgba(L.paper, 0)); ctx.fillStyle = g; ctx.save(); ctx.scale(1, 0.55); ctx.beginPath(); ctx.arc(0, r * 0.4, r * 1.2, 0, TAU); ctx.fill(); ctx.restore(); }
  list[kind](K, r, h.k % 2 === 0, CARD[h.k % 5]); ctx.restore();
};
export const HOUSE = { stamm: houseOf('stamm'), mittel: houseOf('mittel'), neu: houseOf('neu') };

// ---------- Lage: Straßen, Ufer und Hang bestimmen den Grundriss ----------
// Einmal je Ort aus der Karte gelesen und gemerkt (sites). layoutOf(s) kommt danach ohne Spielstand aus.
const RIM = 19.6, EDGE = 6, REACH = 104, MIDDLE = [0, 0];   // Außen- und Innenkante des Anteilsrings über dem Radius, größter Halbmesser des Stempels
// Der Anteilsring bleibt frei: Ein Ding mit halber Breite w und Höhe u steht ganz darin (inside) oder ganz davor (rimSpot: Stelle auf dem Strahl a)
const inside = (R, x, y, w, u) => Math.hypot(Math.abs(x) + w, y) < R + EDGE && Math.hypot(Math.abs(x) + w * 0.6, y - u) < R + EDGE;
const pulled = (R, x, y, w, u, least = 0.4) => { let k = 1; while (k > least && !inside(R, x * k, y * k, w, u)) k -= 0.02; return [x * k, y * k]; };
export const rimSpot = (R, a, w, u, d = 5) => { const c = Math.cos(a), s = Math.sin(a), gap = (r) => Math.hypot(Math.max(0, Math.abs(c * r) - w), Math.max(0, s * r - u, -s * r - d)); let r = R + 26; while (gap(r) < R + RIM + 2 && r < R + 90) r += 1; return { x: c * r, y: s * r }; };
export const RIMMED = { w: 13, u: 26 };                    // Platz für ein Nachtfeuer oder einen vollen Korb
const ROOM = [6, 10, 17], OUTSKIRTS = [4, 5, 7], GRAND = [1, 1.1, 1.22];   // je Größe: Häuser im Ort, in der Vorstadt, Maßstab des Wahrzeichens
const sites = new Map(), layouts = new Map();
const compass = (n, f) => Array.from({ length: n }, (_, k) => f(Math.cos((k / n) * TAU), Math.sin((k / n) * TAU)));
const gapOf = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
export function siteOf(state, s) {
  const key = `${state.epoch}|${state.seed}|${s.x}|${s.y}|${s.size}|${s.plan ?? ''}|${s.landmark ?? ''}`, old = sites.get(s.id); if (old?.key === key) return old;
  const R = TOWN_RADIUS[s.size], high = (x, y) => elevation(state.seed, s.x + x, s.y + y), ways = [];
  // Wege: Punkte vom Ortsplatz nach draußen, in Ortskoordinaten
  for (const r of fixedRoads(state) ?? []) {
    if (r.a !== s.id && r.b !== s.id) continue; const n = Math.max(4, Math.ceil(r.len / 4)), pts = [];
    for (let k = 0; k <= n; k++) { const p = roadPoint(r, r.a === s.id ? k / n : 1 - k / n), x = p.x - s.x, y = p.y - s.y; pts.push([x, y]); if (Math.hypot(x, y) > REACH) break; }
    const g = pts.find(([x, y]) => Math.hypot(x, y) >= R + 3) ?? pts.at(-1); ways.push({ pts, gate: g, a: Math.atan2(g[1], g[0]) });
  }
  ways.sort((a, b) => a.a - b.a);
  // Ufer: Richtung und Abstand des nächsten Wassers
  const shore = compass(24, (c, q) => { for (let d = 10; d <= R + 44; d += 4) if (high(c * d, q * d) < WATER_LEVEL + 0.003) return [c, q, d]; return null; }).filter(Boolean), port = shore.filter((q) => q[2] <= R + 22);
  let wet = null; if (shore.length) { const l = port.length ? port : shore, near = l.reduce((a, b) => (b[2] < a[2] ? b : a)); let x = 0, y = 0; for (const q of l) { x += q[0]; y += q[1]; } if (Math.hypot(x, y) < 0.8) [x, y] = near; const m = Math.hypot(x, y); wet = { x: x / m, y: y / m, d: near[2], port: port.length > 1 }; }
  // Hang: Richtung bergauf und Höhenunterschied quer über den Ort
  let ux = 0, uy = 0, mid = 0; compass(12, (c, q) => { const e = high(c * R, q * R); ux += (c * e) / 6; uy += (q * e) / 6; mid += e / 12; }); const rise = Math.hypot(ux, uy) * 2 || 1e-6;
  const open = ways.length > 1 ? Math.min(...ways.map((w, i) => gapOf(w.a, ways[(i + 1) % ways.length].a))) : 0;
  let pair = null, best = 2.2; ways.forEach((a, i) => ways.forEach((b, j) => { const g = gapOf(a.a, b.a); if (j > i && g > best) { best = g; pair = [a, b]; } }));
  const plan = PLANS[s.plan] ? s.plan : wet?.port ? 'hafen' : ways.length > 3 || (ways.length === 3 && s.size && open > 0.9) ? 'kreuzung' : rise > 0.082 || (mid > 0.62 && rise > 0.05) ? 'hang' : pair ? 'strasse' : 'ring';
  const far = [...state.kraftorte.map((k) => [k.x - s.x, k.y - s.y, 62]), ...state.settlements.filter((o) => o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 300).map((o) => [o.x - s.x, o.y - s.y, TOWN_RADIUS[o.size] + 34])];
  const site = { key, id: s.id, x: s.x, y: s.y, R, size: s.size, ways, wet, pair, plan, up: { x: ux / rise * 2, y: uy / rise * 2 }, mark: s.landmark ?? landmarkOf(state, s.id).id, dry: (x, y) => high(x, y) > WATER_LEVEL + 0.012 && far.every((f) => Math.hypot(f[0] - x, f[1] - y) > f[2]), soil: (x, y) => ({ [T.FOREST]: 16, [T.HILL]: 9, [T.SAND]: 7 })[terrainAt(state.seed, s.x + x, s.y + y)] ?? 0 };
  sites.set(s.id, site); return site;
}
// Ohne Karte (Musterbogen, erster Aufruf vor dem Zeichnen): Ring ohne Wege
const bare = (s) => ({ key: '-', id: s.id, R: TOWN_RADIUS[s.size], size: s.size, ways: [], wet: null, pair: null, plan: PLANS[s.plan] ? s.plan : 'ring', up: { x: 0, y: -1 }, mark: s.landmark ?? null, dry: () => true, soil: () => 0 });

// ---------- Grundrisse ----------
// (Lage) -> { platz, marks: [mögliche Stellen des Wahrzeichens], houses: [Bauplätze, wichtigste zuerst], streets: [Linien], paved: [x, y, rx, ry], … }
const spread = (n) => Array.from({ length: n * 2 + 1 }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2));   // 0, 1, -1, 2, -2 …
const alongWay = (pts, from, to, offs) => { const out = []; let run = 0; for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [x, y] = pts[k], l = Math.hypot(x - a, y - b) || 1, d = Math.hypot(x, y); run += l; if (d < from || d > to) continue; for (const o of offs) for (const e of [-1, 1]) out.push([x - ((y - b) / l) * o * e, y + ((x - a) / l) * o * e, run + o * 0.8]); } return out; };
const ray = (a, r) => Array.from({ length: 15 }, (_, k) => [(Math.cos(a) * r * k) / 14, (Math.sin(a) * r * k) / 14]);
export const PLANS = {
  // Häuser im Kreis um einen runden Platz, das Wahrzeichen in der Mitte
  ring(q) {
    const houses = []; for (let r = 28; r <= q.R - 3; r += 15) { const n = Math.floor((TAU * r) / 21.5), a0 = hash2(q.id, r | 0, 1) * TAU; for (let k = 0; k < n; k++) { const a = a0 + (((k * 5) % n + (n % 5 ? 0 : Math.floor(k / (n / 5)))) / n) * TAU; houses.push([Math.cos(a) * r, Math.sin(a) * r]); } }
    return { platz: [0, 11], marks: [[0, -2], [0, -5]], houses, streets: q.ways.map((w) => w.pts), paved: [0, 1, 19.5, 17.5] };
  },
  // Eine lange Straße quer durch, Häuser zu beiden Seiten
  strasse(q) {
    const [a, b] = q.pair ?? [q.ways[0], null], end = b?.pts ?? ray((a?.a ?? 0) + Math.PI, q.R), main = [a?.pts ?? ray(0, q.R), end];
    const houses = main.flatMap((p) => [...alongWay(p, 6, q.R, [14, 17, 20]), ...alongWay(p, 6, q.R, [33, 37, 48]).map((h) => [h[0], h[1], h[2] + 60])]).sort((x, y) => x[2] - y[2]), dir = Math.atan2(end.at(-1)[1], end.at(-1)[0]), n = [-Math.sin(dir), Math.cos(dir)], up = n[1] > 0 ? -1 : 1;
    return { platz: [0, 0], marks: [13, 18, 24, 30].flatMap((d) => [0, 10, -10, 20, -20].flatMap((t) => [up, -up].map((e) => [n[0] * d * e + Math.cos(dir) * t, n[1] * d * e + Math.sin(dir) * t]))), houses, streets: [...q.ways.map((w) => w.pts), end], paved: [0, 0, 12.5, 9.4] };
  },
  // Alle Wege treffen sich auf dem Markt, dazwischen Häuserzeilen
  kreuzung(q) {
    const houses = q.ways.flatMap((w) => [...alongWay(w.pts, 14, q.R, [14, 17, 20]), ...alongWay(w.pts, 24, q.R, [32, 36]).map((h) => [h[0], h[1], h[2] + 50])]).sort((a, b) => a[2] - b[2]);
    return { platz: [0, 0], marks: [16, 21, 26, 32].flatMap((d) => compass(16, (c, s) => [c * d, s * d + 6]).sort((a, b) => a[1] - b[1])), houses, streets: q.ways.map((w) => w.pts), paved: [0, 0, 16, 12.4] };
  },
  // Terrassen quer zum Hang, das Wahrzeichen oben
  hang(q) {
    const { R, up } = q, v = [-up.y, up.x], n = q.size ? 3 : 2, edges = Array.from({ length: n }, (_, k) => R * (((k + 1) / (n + 1)) * 1.72 - 0.9)), rows = [...edges.map((e, k) => (e + (edges[k + 1] ?? R * 0.98)) / 2), (edges[0] - R) / 2], at = (d, t) => [up.x * d + v[0] * t, up.y * d + v[1] * t, Math.abs(t) + Math.abs(d) * 0.5];
    const houses = rows.flatMap((d) => [0, 5, -5].flatMap((j, i) => spread(6).map((t) => { const p = at(d + j, t * 10.4 + 4); p[2] += i * 40; return p; }))).sort((a, b) => a[2] - b[2]);
    return { platz: [0, 1], marks: [0.62, 0.5, 0.36, 0.2].flatMap((d) => [0, 12, -12, 22, -22].map((t) => at(d * R, t))), houses, streets: q.ways.map((w) => w.pts), paved: [0, 1, 12.4, 9.2], terraces: { up, v, edges } };
  },
  // Hafenbecken im Platz, Häuserzeilen am Kai
  hafen(q) {
    const { R } = q, w = q.wet ?? { x: 0, y: 1, d: R * 0.6 }, v = [-w.y, w.x], small = !q.size, c = small ? R * 0.6 : Math.max(R * 0.42, Math.min(R * 0.56, w.d)), at = (d, t) => [w.x * d + v[0] * t, w.y * d + v[1] * t, 0], houses = [];
    for (const [i, d] of (small ? [9, 15, 24, 34, 44] : [18, 34, 50, 66, 82]).entries()) for (const j of [0, 4]) for (const t of spread(7)) { const p = at(c - d - j, t * 10.4 + (i % 2) * 5); p[2] = Math.abs(t) * 10 + i * 26 + j * 12; houses.push(p); } houses.sort((a, b) => a[2] - b[2]);
    const quay = Array.from({ length: 15 }, (_, k) => at(c - 5, (k / 7 - 1) * R)), platz = at(c - (small ? 12 : 14), 0);
    return { platz, marks: (small ? [20, 28, 36] : [12, 18, 24]).flatMap((d) => [0.52, -0.52, 0.36, -0.36, 0.66, -0.66, 0].map((t) => at(c - d, t * R))), houses, streets: [...q.ways.map((o) => o.pts), ...(small ? [] : [quay]), [MIDDLE, platz]], paved: [platz[0], platz[1], small ? 10 : 11.5, small ? 8 : 9], bay: { x: w.x, y: w.y, v, c } };
  },
};

// ---------- Bebauung ----------
const hits = (pts, x0, y0, x1, y1) => pts.reduce((n, [x, y]) => n + (x > x0 && x < x1 && y > y0 && y < y1 ? 1 : 0), 0);
const touch = (pts, x0, y0, x1, y1) => { for (const [x, y] of pts) if (x > x0 && x < x1 && y > y0 && y < y1) return true; return false; };
const clash = (a, b, m = 1.1) => ((a.x - b.x) / ((a.r + b.r) * m)) ** 2 + ((a.y - b.y) / ((a.r + b.r) * m * 0.76)) ** 2 < 1;
// Alle Bauplätze eines Orts in fester Reihenfolge: Wächst der Ort, kommen hinten welche dazu, keiner zieht um
function plot(q) {
  const { R, id } = q, d = PLANS[q.plan](q), box = markBox(q.mark), M = { w: box.w * GRAND[q.size], up: box.up * GRAND[q.size], dn: box.dn * GRAND[q.size] }, bay = d.bay, lines = d.streets.flat(), over = (x, y) => (bay ? x * bay.x + y * bay.y - bay.c : -99);
  // Wahrzeichen: die Stelle mit den wenigsten Überschneidungen
  let mark = null, least = 1e9; if (M.w) d.marks.forEach(([x, y], i) => {
    const w = M.w - 1, top = y - M.up, bad = hits(lines, x - w - 2, y - Math.min(M.up, 14), x + w + 2, y + M.dn + 2) * (q.plan === 'ring' ? 0 : 3) + Math.max(0, Math.hypot(Math.abs(x) + w, y + M.dn * 0.6) - R - 1) * 1.4 + Math.max(0, Math.hypot(Math.abs(x) + w, y) - R - 1) * 1.4 + Math.max(0, -top - R - 7) * 2 + Math.max(0, over(x - w, y) + 4, over(x + w, y) + 4) * 2 + (q.plan === 'ring' ? 0 : Math.max(0, 1 - Math.hypot((x - d.platz[0]) / (w + 9), (y + M.dn * 0.5 - d.platz[1]) / (y < d.platz[1] ? M.dn + 9 : M.up * 0.7 + 6))) * 34) + i * 0.12;
    if (bad < least) { least = bad; mark = { id: q.mark, x, y }; }
  }); if (mark) [mark.x, mark.y] = pulled(R, mark.x, mark.y, M.w * 0.7, M.up, 0.76);
  const platz = { x: d.platz[0], y: q.plan === 'ring' && mark ? Math.max(9, mark.y + M.dn + 7.4) : d.platz[1] };
  const free = (h) => {
    const { x, y, r } = h;
    if (Math.hypot(Math.abs(x) + r * 0.95, y + r * 0.5) > R + 4.4 || Math.hypot(x, y - r * 1.35) > R + 7) return false;
    if (over(x - r, y + r * 0.6) > -3 || over(x + r, y + r * 0.6) > -3 || over(x, y - r * 0.6) > -3) return false;
    if (Math.abs(x - platz.x) < r + 7.6 && y - platz.y > -r * 0.55 - 5.4 && y - platz.y < r * 1.3 + 4.4) return false;
    if (mark && Math.abs(x - mark.x) < M.w + r * 0.94 && y + r * 0.55 > mark.y - M.up * 0.66 && y - r * 1.4 < mark.y + M.dn - 2) return false;
    if (q.plan === 'ring' && Math.hypot(x, (y - 1) * 1.04) < 18.4 + r * 0.7) return false;
    return !hits(lines, x - r - 2.6, y - r * 0.8 - 1.4, x + r + 2.6, y + r * 0.55 + 3.6);
  };
  const slots = [], put = (list, room, ok, m, base) => { for (const [x, y] of list) { if (slots.length >= room) return; const k = slots.length, h = { x: x + (hash2(id, k, 7) - 0.5) * 1.6, y: y + (hash2(id, k, 8) - 0.5) * 1.6, r: base + hash2(id, k, 3) * 1.6, rot: 0, v: hash2(id, k, 5), k }; if (ok(h) && !slots.some((o) => clash(o, h, m))) slots.push(h); } };
  put(d.houses, ROOM[q.size], free, 1.04, q.size ? 8.5 : 7.9);
  // Lücken füllen: vom Platz nach außen
  put(Array.from({ length: 220 }, (_, k) => { const r = 14 + (R - 16) * Math.sqrt((k + 1) / 220), a = k * 2.39996 + id; return [Math.cos(a) * r, Math.sin(a) * r]; }), ROOM[q.size], free, 1, q.size ? 8.1 : 7.5);
  const inner = slots.length;
  // Vorstadt: einzelne Häuser am Weg, außerhalb des Anteilsrings, auf eigenem kleinem Bogen; nie im Wasser oder hinter dem Ortsschild
  const beyond = ({ x, y, r }) => { const w = r * 1.3, t = r * 1.5, b = r * 1.05, nx = Math.max(0, Math.abs(x) - w), ny = y > 0 ? Math.max(0, y - t) : Math.max(0, -y - b); return Math.hypot(nx, ny) >= R + RIM && Math.abs(x) + w < REACH - 2 && y - r * 1.9 > 2 - REACH && y + b < REACH - 3 && !(y < -R - 10 && Math.abs(x) < 46) && q.dry(x - w, y + b) && q.dry(x + w, y + b) && q.dry(x, y - r * 0.4) && !hits(lines, x - w - 4.4, y - r * 0.7 - 3, x + w + 4.4, y + b + 4.4); };
  const stage = bay && [24, 30, 36].every((k) => !q.dry(bay.x * (k + R), bay.y * (k + R))) && !hits(lines, bay.x * (R + 28) - 15, bay.y * (R + 28) - 15, bay.x * (R + 28) + 15, bay.y * (R + 28) + 15) ? { x: bay.x, y: bay.y } : null; if (stage) for (let k = 0; k < 6; k++) lines.push([stage.x * (R + 18 + k * 4), stage.y * (R + 18 + k * 4)]);
  put(q.ways.flatMap((w, i) => alongWay(w.pts, R + 20, REACH, [16, 19, 23, 28]).map((h, k) => [h[0], h[1], h[2] + (i % 2) * 6 + (k % 2) * 9])).sort((a, b) => a[2] - b[2]), inner + OUTSKIRTS[q.size], beyond, 1.4, 7.4); slots.forEach((h, k) => { h.sub = k >= inner; });
  const base = { ...d, mark, box: M, platz, slots, inner, lines, over, stage };
  base.fields = acres(q, base); return { ...base, ...yard(q, base) };
}
// Ist draußen Platz für ein Ding mit halber Breite w, Höhe u und Tiefe d? Nie auf dem Anteilsring, auf Wegen, im Wasser,
// an Vorstadthäusern oder hinter dem Ortsschild
const outside = (q, t, x, y, w, u, d) => Math.hypot(Math.max(0, Math.abs(x) - w), y > 0 ? Math.max(0, y - u) : Math.max(0, -y - d)) >= q.R + RIM && Math.abs(x) + w < REACH && Math.abs(y) + Math.max(u, d) < REACH && (y > -q.R * 0.7 || Math.abs(x) - w > 40) && !touch(t.lines, x - w - 6, y - u - 5, x + w + 6, y + d + 6) && !t.slots.slice(t.inner).some((o) => Math.abs(o.x - x) < w + o.r * 1.4 && y - u < o.y + o.r * 1.1 + 1 && y + d > o.y - o.r * 1.6 - 1) && [[-w, -u * 0.6], [w, -u * 0.6], [-w, d], [w, d], [0, 0]].every(([a, b]) => q.dry(x + a, y + b));
function acres(q, t) {
  const { R, id } = q, found = [], w = R > 60 ? 12 : 13.4, h = 7.4, ok = (x, y) => outside(q, t, x, y, w + 3, h + 5, h + 3);
  const list = compass(40, (c, s) => { for (let d = R + 26; d < R + 48; d += 2) if (ok(c * d, s * d)) return { x: c * d, y: s * d, v: (d - R) * 0.4 + q.soil(c * d, s * d) - s * 5 + hash2(id, c * 90 | 0, s * 90 | 0) * 9 }; return null; }).filter(Boolean);
  // Das zweite Feld gern neben dem ersten
  while (found.length < (q.size ? 3 : 2) && list.length) { list.sort((a, b) => a.v - b.v); const f = list.shift(); found.push({ x: f.x, y: f.y, w: w - hash2(id, found.length, 91) * 2.4, h, k: found.length }); for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (Math.abs(o.x - f.x) < w * 2 + 7 && Math.abs(o.y - f.y) < h * 2 + 10) list.splice(i, 1); else if (Math.hypot(o.x - f.x, o.y - f.y) < 48) o.v -= 7; } }
  return found;
}
// Vorratsstapel und Kleinkram: zwischen den Häusern, wo weder Tür noch Weg, Platz oder ein künftiges Haus im Weg ist
const CLUTTER = [['holz', 'bank', 'huehner', 'leine'], ['brunnen', 'karren', 'leine', 'huehner', 'bank', 'zaun'], ['brunnen', 'karren', 'holz', 'leine', 'huehner', 'bank', 'gefaess', 'zaun', 'bank']];
function yard(q, t) {
  const { R, id } = q, M = t.box, m = t.mark, homes = t.slots.slice(0, t.inner), put = [], lanes = t.lines.filter(([x, y]) => Math.hypot(x, y) < R + 8), spiral = Array.from({ length: 320 }, (_, k) => { const r = 11 + (R - 9) * Math.sqrt((k + 1) / 320), a = k * 2.39996 + id * 1.3; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const ok = (x, y, { w, u, d }) => {
    if (Math.hypot(Math.abs(x) + w, y + d) > R + 3 || !inside(R, x, y, w - 1, u) || t.over(x - w, y + d) > -7 || t.over(x + w, y + d) > -7 || t.over(x, y - 4) > -7) return false;
    if (Math.abs(x - t.platz.x) < w + 9 && y + d > t.platz.y - 8 && y - u * 0.5 < t.platz.y + 15) return false;
    if (m && Math.abs(x - m.x) < w + M.w && y + d > m.y - M.up * 0.7 && y - u * 0.5 < m.y + M.dn) return false;
    for (const o of homes) { const dx = Math.abs(x - o.x); if (dx < w + o.r * 0.94 && y + d > o.y - o.r * 1.05 && y - u * 0.45 < o.y + o.r * 0.55) return false; if (dx < w + 2.6 && y > o.y && y - u < o.y + o.r * 0.55 + 6) return false; }
    if (put.some((o) => Math.abs(o.x - x) < w + o.w + 2.5 && y + d > o.y - o.u * 0.6 - 2 && y - u * 0.6 < o.y + o.d + 2)) return false;
    return !touch(lanes, x - w - 3.4, y - Math.min(u, 6) - 1, x + w + 3.4, y + d + 3);
  };
  const place = (kind, size, near) => { let best = null, low = 1e9; for (const [x, y] of spiral) { if (!ok(x, y, size)) continue; let v = hash2(id, x * 9 | 0, y * 9 | 0) * 5; if (near) v += Math.hypot(x - near.x, y - near.y - 10) * 0.6; else { let l = 40; for (const o of homes) l = Math.min(l, Math.hypot(x - o.x, y - o.y) - o.r); v += l; } if (v < low) { low = v; best = { kind, x, y, ...size, v: hash2(id, put.length, 71) }; } } if (best) put.push(best); return best; };
  // Der Stapel zuerst, möglichst am Platz; ist es eng, etwas kleiner
  const store = place('vorrat', { w: 13, u: 13, d: 4, k: 1 }, t.platz) ?? place('vorrat', { w: 10, u: 10, d: 3, k: 0.78 }, t.platz) ?? place('vorrat', { w: 8, u: 8, d: 2.4, k: 0.62 }, t.platz);
  // Kein Platz im Ort: draußen, am liebsten beim ersten Feld
  const beside = (kind, size) => { const f = t.fields[0]; if (!f) return null; let best = null, low = 1e9; for (let k = 0; k < 72; k++) for (let e = R + 22; e < R + 46; e += 3) { const x = Math.cos(k * 0.0873) * e, y = Math.sin(k * 0.0873) * e, v = Math.hypot(x - f.x, (y - f.y) * 1.2); if (v < low && v < 74 && [...t.fields, ...put].every((o) => Math.abs(o.x - x) > size.w + o.w + 5 || (y > o.y ? y - size.u > o.y + (o.h ?? o.d) + 3 : y + size.d < o.y - (o.h ?? o.u) - 5)) && outside(q, t, x, y, size.w + 1, size.u, size.d + 2)) { low = v; best = { kind, x, y, ...size, out: true, v: hash2(id, put.length, 71) }; } } if (best) put.push(best); return best; };
  const shed = store ?? beside('vorrat', { w: 11, u: 11, d: 4, k: 0.84 });
  for (const kind of CLUTTER[q.size]) { if (kind === 'brunnen' && q.mark === 'ziehbrunnen') continue; const { w, u, d, big } = YARD.mittel[kind]; place(kind, { w, u, d, big: !!big }) ?? (big && !put.some((o) => o.out && o.big) ? beside(kind, { w, u, d, big: true }) : null); }
  return { store: shed, props: put.filter((p) => p !== shed) };
}
export function layoutOf(s) {
  const known = sites.get(s.id), q = known && known.x === s.x && known.y === s.y && known.size === s.size ? known : bare(s), n = Math.round(2.2 + Math.round(s.pop / 8) * 0.72), key = `${s.id}|${s.size}|${q.key}|${n}|${s.plan ?? ''}`; let l = layouts.get(s.id); if (l?.key === key) return l;
  const { R } = q, p = l?.site === q || (l && q.key === '-' && l.site.key === '-' && l.site.R === R && l.site.plan === q.plan) ? l.town : plot(q), houses = p.slots.slice(0, Math.max(3, n)).sort((a, b) => a.y - b.y), spots = [], M = p.box, m = p.mark, things = p.store ? [p.store, ...p.props] : p.props;
  // Freie Stellen für Menschen: Platz und Straßen ohne Häuser, dazu ein Streifen vor dem Ort
  for (let k = 0; k < 420 && spots.length < 60; k++) {
    const a = k * 2.39996 + s.id, d = 8 + (R + 30) * Math.sqrt((k % 140) / 140), x = Math.cos(a) * d, y = Math.sin(a) * d; if (d > R + 1 ? y < R * 0.3 || Math.hypot(Math.abs(x) - 6, Math.max(0, y - 17)) < R + RIM || !q.dry(x, y + 4) : !inside(R, x, y, 5, 17)) continue;
    if (p.over(x, y + 3) > -4 && d < R + 8) continue; if (Math.abs(x - p.platz.x) < 10 && y - p.platz.y > -9 && y - p.platz.y < 9.4) continue; if (m && Math.abs(x - m.x) < M.w + 2.4 && y > m.y - M.up * 0.8 && y < m.y + M.dn + 5) continue;
    if (things.some((o) => Math.abs(x - o.x) < o.w + 3 && y > o.y - 5 && y < o.y + o.d + 5) || p.fields.some((f) => Math.abs(x - f.x) < f.w + 6 && Math.abs(y - f.y) < f.h + 7)) continue;
    if (houses.some((h) => Math.abs(x - h.x) < h.r * 1.08 + 3 && y - h.y > -h.r * 1.25 && y - h.y < h.r * 0.62 + 5) || spots.some((o) => Math.hypot(o.x - x, o.y - y) < 7.5)) continue; spots.push({ x, y, a: Math.atan2(y, x) });
  }
  // Orte im Ort: Platz, Tore an den Wegen (a = Richtung nach draußen), eine Stelle am Wasser, Felder (Mitte und halbe Maße)
  const { bay } = p, w = q.wet, shore = bay ? { x: bay.x * (bay.c - 6), y: bay.y * (bay.c - 6) } : w && w.d > R + 27 ? { x: w.x * (w.d - 7), y: w.y * (w.d - 7) } : null;
  const places = { platz: { x: p.platz.x, y: p.platz.y + 10 }, tore: q.ways.map((o) => ({ x: o.gate[0], y: o.gate[1], a: o.a })), wasser: shore, felder: p.fields };
  const reach = Math.min(REACH, Math.max(R + 26, p.stage ? R + 42 : 0, ...houses.map((h) => Math.max(Math.abs(h.x) + h.r * 1.4 + 4, Math.abs(h.y) + h.r * 1.9 + 3)), ...p.fields.map((f) => Math.max(Math.abs(f.x) + f.w + 5, Math.abs(f.y) + f.h + 6)), ...things.filter((o) => o.out).map((o) => Math.max(Math.abs(o.x) + o.w + 4, Math.abs(o.y) + o.u + 4))));
  // Freie Stellen rings um den Ort für Zeichen (Körbe, Nachtfeuer): nicht auf Feldern, Vorstadthäusern und Wegen
  const rim = [], open = (a) => { const { x, y } = rimSpot(R, a, RIMMED.w, RIMMED.u); return !p.fields.some((f) => Math.abs(f.x - x) < f.w + 15 && y - 17 < f.y + f.h && y + 12 > f.y - f.h - 3) && !houses.some((h) => h.sub && Math.abs(h.x - x) < h.r * 1.3 + 14 && y - 17 < h.y + h.r && y + 12 > h.y - h.r * 1.5) && !things.some((o) => o.out && Math.abs(o.x - x) < o.w + 14 && y - 17 < o.y + o.d && y + 12 > o.y - o.u) && !touch(p.lines, x - 12, y - 6, x + 12, y + 12); };
  for (let k = 0; k < 5; k++) { const want = -0.42 + (k / 4) * (Math.PI + 0.84); for (let e = 0; e < 14; e++) { const a = want + (e % 2 ? -1 : 1) * Math.ceil(e / 2) * 0.09; if (rim.every((o) => Math.abs(o - a) > 0.5) && open(a)) { rim.push(a); break; } } }
  // Tanzplatz: größter freier Kreis um die Mitte (für den Tanzkreis der Menschen)
  const c = p.platz, homes = houses.filter((h) => !h.sub), gap = (x0, y0, x1, y1) => Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), Math.max(y0 - c.y, 0, c.y - y1)), room = [...homes.map((h) => gap(h.x - h.r, h.y - h.r * 0.5, h.x + h.r, h.y + h.r * 0.6)), ...things.filter((o) => !o.out).map((o) => gap(o.x - o.w, o.y - 3, o.x + o.w, o.y + o.d)), m && q.plan !== 'ring' ? gap(m.x - M.w, m.y - 6, m.x + M.w, m.y + M.dn) : 99, p.bay ? p.bay.c - c.x * p.bay.x - c.y * p.bay.y : 99, R + 2 - Math.hypot(c.x, c.y)];
  places.tanz = { x: c.x, y: c.y, r: Math.max(11, Math.min(23, ...room)) };
  // Zwei Banner am Rand des Tanzplatzes, möglichst links und rechts und nicht vor Feuerschale oder Hühnern; dort steht dann niemand
  const masts = [], hidden = (o) => (o.y > c.y + 2 && Math.abs(o.x - c.x) < 15 ? 25 : 0) + (things.some((e) => e.kind === 'huehner' && Math.abs(e.x - o.x) < e.w + 6 && e.y < o.y && e.y > o.y - 29) ? 30 : 0) + (touch(p.lines, o.x - 6, o.y - 4, o.x + 6, o.y + 4) ? 14 : 0);
  for (const e of [-1, 1]) { let best = null, low = 1e9; for (const o of spots) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < places.tanz.r + 3 || !inside(R, o.x, o.y, 5, 26) || masts.some((m) => Math.abs(m.x - o.x) < 12)) continue; const v = d + Math.abs(o.y - c.y) * 0.5 + ((o.x - c.x) * e < 6 ? 40 : 0) + hidden(o); if (v < low) { low = v; best = o; } } if (best) masts.push(best); }
  for (const o of masts) for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - o.x, spots[i].y - o.y) < 6) spots.splice(i, 1);
  // Kreide im Streit: zwei freie Stellen am Boden nahe der Mitte
  const chalk = []; for (const o of [...spots].sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))) if (chalk.length < 2 && Math.hypot(o.x, o.y) < R && Math.hypot(o.x - c.x, (o.y - c.y) * 1.2) > 15 && chalk.every((v) => Math.hypot(v.x - o.x, v.y - o.y) > 18)) chalk.push(o);
  // Beim Fest hängt nur ein Banner, und zwar das, vor dem keine Girlande durchläuft
  const ropes = garlands(R, c, places.tanz.r, s.id), free = (o) => Math.min(...ropes.map(([a]) => Math.abs(o.y - 24 - a[1]))), solo = [...masts].sort((a, b) => free(b) - free(a)).slice(0, 1);
  // Herrensitz: das nördlichste der ersten sieben Häuser, das unter dem Ring Platz hat; die übrigen springen ein, wenn ein Heiligtum es verdeckt
  const rank = (h) => (inside(R, h.x + h.r * 0.5, h.y, h.r, h.r * 3) ? 0 : 2) + (h.k < 7 ? 0 : 1), seats = [...homes].sort((a, b) => rank(a) - rank(b) || a.y - b.y).map((h) => h.k);
  l = { key, site: q, town: p, plan: q.plan, mark: m, masts, solo, chalk, seats, houses, spots, places, reach, rim, ropes, riot: uproar(q, p, spots, things, masts) }; places.aufruhr = l.riot.sperren[0] ?? places.platz; layouts.set(s.id, l); return l;
}
// Girlanden: zwei Leinen quer durch den Ort, eine hinter und eine vor dem Tanzplatz, in Bögen von Pfosten zu Pfosten.
// Jeder Bogen läuft von links nach rechts, damit die Wimpel immer frei nach unten hängen
const POLE = 17;
function garlands(R, c, r, id) {
  const wide = (y) => Math.sqrt(Math.max(0, (R + EDGE - 1) ** 2 - Math.max(Math.abs(y), Math.abs(y - POLE - 1)) ** 2)) - 2;
  return [c.y - r * 0.8 - 8, c.y + r + 14].flatMap((want, i) => {
    let y = want; while (wide(y) < R * 0.6 && Math.abs(y - 8) > 1) y += y > 8 ? -1 : 1;
    const w = wide(y), n = Math.max(2, Math.round(w / 13)), top = Array.from({ length: n + 1 }, (_, k) => [-w + (2 * w * k) / n, y - POLE + (k % n ? (hash2(id, k, 61 + i) - 0.5) * 4 : 1)]); return top.slice(1).map((b, k) => [top[k], b]);
  });
}
// Aufstand: Sperren auf den Wegen, umgestürzter Karren, Fackeln, ein Fächer aus drei Tafeln neben den Bannern. Räuchertöpfe der Seuche stehen auf freien Stellen
function uproar(q, p, spots, things, masts) {
  const { R } = q, c = p.platz, sperren = [], vorn = [...q.ways].sort((a, b) => b.gate[1] - a.gate[1]);   // vordere Wege zuerst: dort verdeckt nichts die Sperre
  for (const w of vorn) { if (sperren.length > (q.size > 1 ? 1 : 0)) break; const a = w.pts.find(([x, y]) => Math.hypot(x, y) > R * (q.size ? 0.62 : 0.7)); if (a && Math.hypot(a[0] - c.x, a[1] - c.y) > 17 && sperren.every((o) => Math.hypot(o.x - a[0], o.y - a[1]) > 30)) sperren.push({ x: a[0], y: a[1] + 2, k: R > 40 ? 0.95 : 0.8 }); }
  const far = (o, l, d) => l.every((s) => Math.hypot(s.x - o.x, s.y - o.y) > d), old = things.find((o) => o.kind === 'karren' && !o.out), near = [...spots].filter((o) => inside(R, o.x, o.y, 4, 25)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)), karren = old ?? near.find((o) => Math.hypot(o.x - c.x, o.y - c.y) > 16 && far(o, sperren, 19)) ?? null, fackeln = [], toepfe = [];
  for (const o of sperren) for (const e of [-1, 1]) fackeln.push({ x: o.x + e * 12 * o.k, y: o.y + 1.5 }); for (const o of near) if (fackeln.length < 2 + q.size && Math.hypot(o.x - c.x, o.y - c.y) > 13 && far(o, fackeln, 20) && far(o, sperren, 14) && (!karren || Math.hypot(o.x - karren.x, o.y - karren.y) > 13)) fackeln.push(o);
  for (const o of near) if (toepfe.length < 2 + q.size && far(o, toepfe, 24) && Math.hypot(o.x - c.x, o.y - c.y) > 13) toepfe.push(o);
  // Der Fächer steht bei der Menge, möglichst nicht vor einer Fackel; gezeigt wird das Banner, das er nicht verdeckt
  const crowd = sperren[0] ?? c, over = (o, e, w, u) => Math.abs(o.x - e.x) < 20 + w && o.y - 30 < e.y - 6 && o.y - 8 > e.y - u, cost = (o) => Math.hypot(o.x - c.x, o.y - c.y) + Math.hypot(o.x - crowd.x, o.y - crowd.y) * 0.5 + (masts.some((e) => !over(o, e, 6, 27)) ? 0 : 90) + fackeln.filter((e) => over(o, e, 4, 25)).length * 70;
  const tafeln = spots.filter((o) => inside(R, o.x, o.y, 19, 29)).reduce((a, b) => (cost(b) < cost(a) ? b : a), { x: c.x, y: c.y + 9 });
  return { sperren, karren, fackeln, toepfe, tafeln, banner: masts.filter((e) => !over(tafeln, e, 6, 27)).slice(0, 1) };
}
export const clearLayouts = () => { layouts.clear(); sites.clear(); };
// Lage lesen und Bebauung liefern: vor dem Zeichnen aufrufen. halfOf = halbe Kante des Ortsstempels
export const settle = (state, s) => { siteOf(state, s); return layoutOf(s); };
export const halfOf = (state, s) => settle(state, s).reach;
// Vorstadthäuser und Felder aller Orte in Weltkoordinaten [{ x, y, r }], damit dort keine Bäume stehen (für terrain.avoid)
export const outskirts = (state) => state.settlements.flatMap((s) => { const l = settle(state, s); return [...l.houses.filter((h) => h.sub).map((h) => ({ x: s.x + h.x, y: s.y + h.y, r: h.r * 1.3 + 5 })), ...l.town.fields.flatMap((f) => [-0.62, 0, 0.62].map((u) => ({ x: s.x + f.x + f.w * u, y: s.y + f.y + 3, r: f.h + 7 }))), ...[l.town.store, ...l.town.props].filter((o) => o?.out).map((o) => ({ x: s.x + o.x, y: s.y + o.y, r: o.w + 8 }))]; });
// Was einem Heiligtum im Weg steht, wird nicht gezeichnet: Nummern der Häuser und Felder
export function covered(state, s) {
  const near = state.buildings.filter((b) => Math.hypot(b.x - s.x, b.y - s.y) < 170); if (!near.length) return { houses: [], fields: [] };
  const l = settle(state, s), under = (x, y, r) => near.some((b) => Math.hypot(b.x - s.x - x, (b.y - s.y - y) * 1.2) < (FOOTPRINT[b.type] ?? 30) * 0.86 + r); return { houses: l.houses.filter((h) => under(h.x, h.y, h.r)).map((h) => h.k), fields: l.town.fields.filter((f) => under(f.x, f.y, 9)).map((f) => f.k) };
}

// ---------- Ortsleben: was Felder und Vorräte gerade zeigen ----------
// feld 0 frisch gehackt … 3 reif, 4 abgeerntet: wächst über den Tag, volle Kassen des führenden Kults (gaben 0–2) helfen nach.
// Im Morgengrauen (ab 0,985) zählt schon der neue Tag. duerr 1 = angekündigt, 2 = da; voll = Wunder „Fülle"; vorrat 0–5 = Opfergaben, die der Ort je Sekunde bringt
const STEPS = [0.05, 0.14, 0.28, 0.48, 0.75], CALM = { statue: 0 };
export function lifeOf(state, s) {
  let top = null; for (const c in s.f) if (s.f[c] >= 1 && state.cults[c] && (top === null || s.f[c] > s.f[top])) top = c;
  const kasse = top === null ? 90 : state.cults[top].offerings, gaben = kasse < 60 ? 0 : kasse < 240 ? 1 : 2, voll = hasBounty(state, s), day = ((state.phase ?? 0.25) + hash2(s.id, 5, 81) * 0.05) % 1, duerr = state.drought?.until > state.time ? 2 : state.forecast?.kind === 'duerre' ? 1 : 0;
  const feld = voll ? 3 : day > 0.62 && day < 0.985 ? 4 : Math.max(0, Math.min(gaben ? 3 : 2, Math.floor((day < 0.985 ? day : day - 1) * 5.4 + gaben * 0.7))), plain = voll ? { ...s, bounty: 0 } : s; let off = 0; for (const c in s.f) if (s.f[c] > 0.5 && state.cults[c]) off += placeIncome(state, plain, +c, CALM).off;
  return { feld, gaben, duerr, voll, vorrat: STEPS.filter((v) => off >= v).length, seuche: s.plague > 0, fenster: panesAt(state, s, top), hell: isLit(state, s, top === null ? -1 : +top), herz: heartCults(state, s.id), fest: isFeast(state, s), aufruhr: isRiot(state, s) };
}
// Fenster bei Nacht: 1 bis 3 gehen am Abend nacheinander an, 4 = es wird geschlafen, nur wenige sind wach. Vier Bilder je Nacht,
// jeder Ort um einige Sekunden versetzt. In hellen Orten (Nachtfeuer, Feuerstelle) und bei Finsternis brennen alle
const PANES = [0, 0.38, 0.72, 1, 0.24];
function panesAt(state, s, top) { const p = (state.phase ?? 0.25) + hash2(s.id, 6, 82) * 0.035; if (p < 0.51 || p > 0.985 || isLit(state, s, top === null ? -1 : +top)) return 3; return p < 0.585 ? 1 : p < 0.63 ? 2 : p < 0.75 ? 3 : 4; }
// Kurzzeichen: Ändert es sich, muss der Ort neu gemalt werden (Stempel hier, Standbild in renderer.watch).
// night = false lässt Fenster und Nachtfeuer weg: Der Tagstempel bleibt abends, wie er ist. lod 0 = Fernsicht: nur, was drawVillage dort zeigt
export const lifeSig = (state, s, night = true, lod = 1) => { const l = lifeOf(state, s); return `~${lod ? `${l.feld}${l.gaben}${l.duerr}${l.voll ? 1 : 0}${l.vorrat}${l.seuche ? 's' : ''}${night ? `n${l.fenster}` : ''}` : ''}${l.fest ? 'f' : ''}${l.aufruhr ? 'a' : ''}${night && l.hell ? '!' : ''}h${l.herz.map((c) => c.id)}${s.lord ? `L${s.lord.charter}` : ''}`; };

// ---------- Mitte und Kleinteile ----------
export const CENTERS = {
  stamm: { mitte(K, L) { for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; if (Math.sin(a) < 0) K.rock(Math.cos(a) * 8.6, 1 + Math.sin(a) * 6.4, 4.4, 4, k); } bowl(K, L); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; if (Math.sin(a) >= 0) K.rock(Math.cos(a) * 8.6, 1 + Math.sin(a) * 6.4, 4.4, 4, k); } } },
  mittel: { mitte(K, L) { K.cyl(0, 3, 9, 3.4, K.M.stone, { ry: 6 }); bowl(K, L); } },
  neu: { mitte(K, L) { K.pc(sheetPath('neu', 0, 0, 10, 8.4), K.M.stone, { lift: 1.2 }); K.pc(sheetPath('neu', 0, -0.6, 8, 6.6), K.M.leaf2, { lift: 0.8 }); bowl(K, L); } },
};
const bowl = (K, L) => { K.pc(oval(0, -0.4, 6.4, 4.8), K.M.stone, { lift: 0.6 }); if (L) K.win(oval(0, -0.4, 5, 3.6), 1); else { K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(0, -0.4, 5, 3.6)); } };

// ---------- Boden: Wege, Terrassen, Hafenbecken ----------
const LANE = { stamm: 4, mittel: 4.2, neu: 4.8 };
const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
function streets(K, S, town, plan, R) {
  const { g, pal, ep, N } = K, w = LANE[ep] * 2, neu = ep === 'neu', col = neu ? pal.road : tone(pal.roadMark, pal.road, ep === 'stamm' ? 0.36 : 0.24), edge = tone(pal.road, pal.edge, neu ? 0.55 : 0.74), [px, py, rx, ry] = town.paved, near = (l) => l.filter(([x, y]) => Math.hypot(x, y) < R + 9), lines = town.streets.map(near).filter((l) => l.length > 1);
  g.save(); g.lineCap = 'butt'; g.lineJoin = 'round'; const square = sheetPath(ep, px, py, rx, ry, town.slots.length + 3);
  for (const [c, d] of [[edge, 1.7], [col, 0]]) { g.strokeStyle = g.fillStyle = N(c); g.lineWidth = w + d; for (const l of lines) { trace(g, l); g.stroke(); } g.lineWidth = d; if (d) g.stroke(square); g.fill(square); }
  if (S > 1) { g.strokeStyle = g.fillStyle = texture(g, neu ? 'zeitung' : K.M.tex, 0.4); g.lineWidth = w; for (const l of lines) { trace(g, l); g.stroke(); } g.fill(square);
    g.strokeStyle = N(neu ? pal.roadMark : tone(pal.roadMark, pal.edge, 0.55)); g.lineWidth = neu ? 0.9 : 0.8; g.setLineDash({ stamm: [2, 5], mittel: [3.4, 3], neu: [5, 4.4] }[ep]); for (const l of lines) { trace(g, l.filter(([x, y]) => ((x - px) / (rx + 1)) ** 2 + ((y - py) / (ry + 1)) ** 2 > 1)); g.stroke(); } g.setLineDash([]); }
  if (plan === 'kreuzung' || plan === 'ring') { g.strokeStyle = N(tone(col, neu ? '#ffffff' : pal.edge, 0.34)); g.lineWidth = 0.8; g.stroke(sheetPath(ep, px, py, rx - 2.6, ry - 2.6, 9)); }
  g.restore();
}
// Bodenrosette: Um die Mitte stanzt jeder Kult in seinem Sektor das eigene Loch in den Platz
function rosette(K, state, parts, c) {
  const { g } = K, n = 14, cut = new Map(); for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU - Math.PI / 2, p = sectorAt(parts, a) ?? parts[0], q = cut.get(p) ?? cut.set(p, new Path2D()).get(p), kind = HOLE_KIND[patternOf(state.cults[p.cid])]; hole(q, kind, c.x + Math.cos(a) * 12, c.y + Math.sin(a) * 9.6, { welle: 0.62, auge: 0.95, doppel: 0.8, punkt: 1.3, keil: 1.05, schlitz: 0.9 }[kind] ?? 1.05, a); }
  g.save(); g.lineWidth = 0.7; g.strokeStyle = rgba(K.pal.shade, 0.3); for (const [x, y] of [[9.4, 7.3], [14.6, 11.9]]) g.stroke(oval(c.x, c.y, x, y)); for (const [p, q] of cut) { const L = cultLight(state.cults[p.cid].color); g.save(); g.translate(-0.3, -0.45); g.fillStyle = L.cut; g.fill(q); g.restore(); g.fillStyle = K.night ? L.core : L.deep; g.fill(q); } g.restore();
}
// Terrassen: aufgelegte Bögen, bergauf immer einer mehr; zum Betrachter hin mit sichtbarer Stützmauer
function terraces(K, S, t, R, seed) {
  const { g, N, M, ep, pal } = K, { up, v, edges } = t, front = up.y < 0.3, stroke = (l, c, w) => { g.strokeStyle = N(c); g.lineWidth = w; trace(g, l); g.stroke(); };
  g.fillStyle = N(tone(GROUND[ep], M.sheet2, 0.62)); g.fillRect(-R - 9, -R - 9, R * 2 + 18, R * 2 + 18);
  edges.forEach((e, k) => {
    const line = Array.from({ length: 17 }, (_, i) => { const u = (i / 8 - 1) * (R + 12), d = e + (ep === 'neu' ? 0 : ((u / R) ** 2) * R * 0.1 + (hash2(seed + k, i, 31) - 0.5) * (ep === 'stamm' ? 3 : 1)); return [up.x * d + v[0] * u, up.y * d + v[1] * u]; }), far = R * 2.4, low = line.map(([x, y]) => [x, y + 2.6]);
    shadow(g, S, 2.2, 3.4, 5, pal.shade, 0.7); stroke(low, tone(M.stone, pal.shade, 0.42), 5.2); noShadow(g); if (front) { stroke(low, tone(M.stone, pal.shade, 0.12), 4); g.setLineDash([0.8, 4]); g.lineDashOffset = k * 2; stroke(low, tone(M.stone, pal.shade, 0.45), 4); g.setLineDash([]); }
    g.fillStyle = N(tone(GROUND[ep], '#ffffff', 0.12 + k * 0.24)); g.fill(P((c) => poly(c, [...line, [line[16][0] + up.x * far, line[16][1] + up.y * far], [line[0][0] + up.x * far, line[0][1] + up.y * far]]))); stroke(line, '#ffffff', 1.1);
  });
  g.fillStyle = K.tex(0.34, ep === 'neu' ? 'raster' : M.tex); g.fillRect(-R - 9, -R - 9, R * 2 + 18, R * 2 + 18);
}
// Stufen, wo ein Weg die Terrassenkante kreuzt
function stairs(K, t, lines, R) {
  const f = ([x, y]) => x * t.up.x + y * t.up.y; for (const l of lines) for (const e of t.edges) for (let k = 1; k < l.length; k++) { const a = l[k - 1], b = l[k]; if (Math.hypot(...b) > R || (f(a) - e) * (f(b) - e) > 0) continue; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = [(b[0] - a[0]) / m, (b[1] - a[1]) / m], w = LANE[K.ep] - 0.4; for (let q = -2; q < 3; q++) { const x = a[0] + c[0] * q * 1.9, y = a[1] + c[1] * q * 1.9 + (t.up.y < 0.3 ? 2 : 0); K.line([[x - c[1] * w, y + c[0] * w], [x + c[1] * w, y - c[0] * w]], 1, K.M.sheet); } break; }
}
const waterline = (bay, R, seed, d = 0) => Array.from({ length: 19 }, (_, i) => { const u = (i / 9 - 1) * (R + 10), k = bay.c + d + (hash2(seed, i, 41) - 0.5) * 2; return [bay.x * k + bay.v[0] * u, bay.y * k + bay.v[1] * u]; });
function harbour(K, S, bay, R, seed) {
  const { g, pal, N, M, ep } = K, far = R * 2, fill = (l) => P((p) => poly(p, [...l, [l[18][0] + bay.x * far, l[18][1] + bay.y * far], [l[0][0] + bay.x * far, l[0][1] + bay.y * far]])), quay = ep === 'neu' ? Array.from({ length: 2 }, (_, i) => { const u = (i * 2 - 1) * (R + 10); return [bay.x * bay.c + bay.v[0] * u, bay.y * bay.c + bay.v[1] * u]; }) : waterline(bay, R, seed), basin = ep === 'neu' ? P((p) => poly(p, [...quay, [quay[1][0] + bay.x * far, quay[1][1] + bay.y * far], [quay[0][0] + bay.x * far, quay[0][1] + bay.y * far]])) : fill(quay);
  g.fillStyle = N(pal.water2); g.fill(basin); g.save(); g.clip(basin); g.fillStyle = N(pal.water1); g.fill(fill(waterline(bay, R, seed + 3, (R - bay.c) * 0.52))); g.fillStyle = texture(g, ep === 'neu' ? 'blaupause' : M.tex, 0.5); g.fill(basin);
  // Wellen, dann der Schatten der Kaikante aufs Wasser
  g.strokeStyle = rgba('#ffffff', K.night ? 0.2 : 0.5); g.lineWidth = 0.8; for (let k = 0; k < 6 + R / 6; k++) { const d = bay.c + 6 + hash2(seed, k, 43) * (R - bay.c), u = (hash2(seed, k, 44) - 0.5) * R * 1.7, x = bay.x * d + bay.v[0] * u, y = bay.y * d + bay.v[1] * u; g.beginPath(); g.moveTo(x - 3.4, y); g.quadraticCurveTo(x - 1.7, y - 1.6, x, y); g.quadraticCurveTo(x + 1.7, y + 1.6, x + 3.4, y); g.stroke(); }
  shadow(g, S, 1.4, 2.4, 3, pal.shade, 0.75); g.strokeStyle = N(tone(M.stone, pal.shade, 0.3)); g.lineWidth = 5; trace(g, quay); g.stroke(); noShadow(g); g.restore();
  K.line(quay, 2.8, ep === 'stamm' ? M.wood : M.stone); if (ep !== 'stamm') { g.strokeStyle = N(M.sheet); g.lineWidth = 0.8; g.setLineDash([3, 2.4]); trace(g, quay); g.stroke(); g.setLineDash([]); }
}
// Steg von (x, y) in Richtung (c, s); Boot mit Bug nach links oder rechts
const jetty = (K, x, y, c, s, l) => { const w = 2.5, at = (u, d) => [x + c * u - s * d, y + s * u + c * d]; for (const u of [l * 0.45, l * 0.95]) for (const d of [-w, w]) { const [a, b] = at(u, d); K.line([[a, b + 3.2], [a, b - 1]], 1.2, K.M.wood); } K.pc(P((p) => poly(p, [at(-2, -w), at(l, -w), at(l, w), at(-2, w)])), K.ep === 'neu' ? K.M.stone : K.M.roof2, { lift: 1.6 }); K.g.strokeStyle = rgba(K.pal.shade, 0.4); K.g.lineWidth = 0.5; K.g.beginPath(); for (let u = 0; u < l; u += 2.2) { K.g.moveTo(...at(u, -w)); K.g.lineTo(...at(u, w)); } K.g.stroke(); };
const boat = (K, x, y, d, k) => {
  const { g, M, ep } = K; g.save(); g.translate(x, y); g.scale(d, 1); g.fillStyle = rgba('#ffffff', K.night ? 0.16 : 0.4); g.fill(oval(0, 1.6, 7.6, 1.8));
  if (ep === 'stamm') { K.pc(P((p) => { p.moveTo(-7.6, -2.6); p.quadraticCurveTo(0, 0.2, 7.6, -2.6); p.quadraticCurveTo(5.6, 2.4, 0, 2.4); p.quadraticCurveTo(-5.6, 2.4, -7.6, -2.6); p.closePath(); }), M.wood, { lift: 1.2 }); K.line([[-3, 2.6], [3.4, -5]], 0.8, M.roof2); }
  else { K.pc(P((p) => { p.moveTo(-7, -1.6); p.lineTo(7.4, -2.4); p.quadraticCurveTo(5.6, 2.4, 3.4, 2.4); p.lineTo(-5, 2.4); p.closePath(); }), ep === 'neu' ? M.sheet : M.wood, { lift: 1.2 }); if (ep === 'neu') { K.pc(rect(-4.4, -5, 5, 3.2), M.stone, { lift: 0.8 }); K.win(rect(-3.6, -4.2, 3.2, 1.3)); } else { K.line([[0, -1.6], [0, -13]], 0.9, M.wood); K.pc(P((p) => { p.moveTo(0.6, -12.6); p.quadraticCurveTo(7, -8, 6.2, -3.4); p.lineTo(0.6, -3); p.closePath(); }), k % 2 ? M.sheet2 : M.sheet, { lift: 1 }); } }
  g.restore();
};
// Torpfosten rechts und links des Wegs
const post = { stamm: (K, big) => { K.line([[0, 1.6], [0, big ? -11 : -8]], 1.7, K.M.wood); K.leaf(0, big ? -10 : -7, 5, -0.6, K.M.leaf2, 0.34); }, mittel: (K, big) => { K.wall(0, 1.6, 3.8, big ? 9.4 : 7, K.M.stone); K.cone(0, big ? -7.4 : -5, 2.9, 3.2, K.M.roof, { n: 2 }); }, neu: (K, big) => { K.line([[0, 1.6], [0, big ? -12 : -9]], 1.1, K.M.dark); K.pc(oval(0, big ? -13 : -10, 2.1, 1.7), K.M.sheet, { lift: 0.6 }); K.win(oval(0, big ? -12.6 : -9.6, 1.2, 0.9)); } };

// Lichtkreis der Feuerschale: Je mehr und je fester geglaubt wird, desto weiter; ein heller Ort (Nachtfeuer, Feuerstelle) leuchtet bis zum Rand
function hearth(g, L, c, R, hell, k) {
  const pool = (r, a) => { const q = g.createRadialGradient(c.x, c.y, 2, c.x, c.y, r); q.addColorStop(0, rgba(L.deep, a)); q.addColorStop(0.5, rgba(L.deep, a * 0.45)); q.addColorStop(1, rgba(L.deep, 0)); g.fillStyle = q; g.fillRect(-R - 9, -R - 9, R * 2 + 18, R * 2 + 18); };
  g.globalCompositeOperation = 'lighter'; if (hell) pool(R * 2, 0.55); pool(15 + R * 0.8 * k, 0.3 + 0.35 * k); g.globalCompositeOperation = 'source-over';
}
// Schmuck nach Rang: Was eine Lage oder den Besitz zeigt, geht vor Zierde. Höchstens zwei Arten hängen zugleich.
// Girlanden und Tafeln zeichnet marks.js, sie stehen immer vorn
const adorn = (life, main, rival, holy) => new Set([...new Set([life.fest && 'girlanden', life.aufruhr && 'tafeln', rival && 'banner', (life.herz.length || holy) && 'laternen', main?.share >= 0.25 && 'banner'].filter(Boolean))].slice(0, 2));

// Zeichnet einen ganzen Ort um (0, 0). info = Anteile aus territory.look; detail 0 weit, 1 mittel, 2 nah
export function drawVillage(ctx, S, state, s, info, night, detail = 2) {
  const ep = state.epoch, pal = PALETTES[ep], R = TOWN_RADIUS[s.size], light = (p) => cultLight(state.cults[p.cid].color), main = info.parts[0], own = main ? light(main) : cultLight('#ffcf4a');
  const { town, plan, houses, mark, places, riot, masts, solo, chalk, seats, ropes } = settle(state, s), off = covered(state, s), life = lifeOf(state, s), seat = s.lord ? seats.find((k) => !off.houses.includes(k)) : null;
  // Nachts liegt der Boden dunkel und kühl (F), was darauf steht, hebt sich im Mondlicht ab (K). Warm ist nur echtes Licht
  const flat = (dim) => kit(ctx, S, ep, own, { night, lit: !!main, dim, warm: 0 }), F = flat(0.8), acre = flat(0.62), N = F.N, K = kit(ctx, S, ep, own, { night, lit: !!main, dim: 0.36, moon: 0.3, warm: main ? 0.04 : 0 });
  const holy = s.holy != null && state.cults[s.holy] ? cultLight(state.cults[s.holy].color) : null;
  // Platz: heller Bogen mit eigener Schnittkante; geweiht = Goldkante mit feinem Lochkranz
  const rim = sheetPath(ep, 0, 0, R + 7.6, R + 7.6, s.id + 1); piece(ctx, S, rim, N(ep === 'neu' ? '#f6f5f0' : '#fffaf0', 0.7), { lift: 2, shade: pal.shade, edge: 0.7, light: N('#ffffff', 0.5), dark: holy ? N('#8d6420', 0.4) : null });
  if (holy) { ctx.lineWidth = 1.8; ctx.strokeStyle = N('#dba63a', 0.25); ctx.stroke(sheetPath(ep, 0, 0, R + 6.8, R + 6.8, s.id + 1)); if (!life.herz.length) { const q = new Path2D(), n = Math.round(R * 1.5); for (let k = 0; k < n; k++) hole(q, 'punkt', Math.cos((k / n) * TAU) * (R + 4), Math.sin((k / n) * TAU) * (R + 4), 0.75, 0); ctx.fillStyle = night ? holy.core : holy.deep; ctx.fill(q); } }
  // Herzort: ein zweiter Bogen mit Kante in Kultfarbe liegt auf dem Rand
  const heart = life.herz.length ? cultLight(life.herz[0].color) : null; if (heart) { const p = sheetPath(ep, 0, 0, R + 4.4, R + 4.4, s.id + 3); piece(ctx, S, p, N('#ffffff', 0.5), { lift: 1.8, shade: pal.shade, edge: 0.5 }); ctx.lineWidth = 2.6; ctx.strokeStyle = heart.cut; ctx.stroke(p); ctx.lineWidth = 1.5; ctx.strokeStyle = night ? heart.warm : heart.deep; ctx.stroke(p); }
  const floor = sheetPath(ep, 0, 0, R + 1.6, R + 1.6, s.id + 5); piece(ctx, S, floor, N(GROUND[ep]), { lift: 1, shade: pal.shade, edge: 0.6, light: N('#ffffff', 0.6), tex: K.tex(0.34, ep === 'neu' ? 'raster' : K.M.tex) });
  ctx.save(); ctx.clip(floor); if (town.terraces) terraces(F, S, town.terraces, R, s.id); ctx.restore();
  // Wege laufen unter dem Ring hindurch bis über den hellen Rand; im Hafen liegt das Becken darüber
  ctx.save(); ctx.clip(rim); streets(F, S, town, plan, R); if (town.terraces) stairs(F, town.terraces, town.streets, R); ctx.restore();
  ctx.save(); ctx.clip(floor); if (town.bay) harbour(F, S, town.bay, R, s.id);
  if (night && main) hearth(ctx, own, town.platz, R, life.hell, Math.min(1, info.sum) * Math.round(main.faith / 25) * 0.25);
  if (main && detail) rosette(K, state, info.parts, town.platz);
  // Umkämpft: gerissene Fuge quer über den Platz
  if (info.parts.length > 1) for (const p of info.parts) { const c = Math.cos(p.a0), n = Math.sin(p.a0), side = (d) => Array.from({ length: 13 }, (_, k) => { const u = 9 + (k / 12) * (R - 6), z = d * (0.5 + hash2(s.id + p.cid, k, 21) * 1) + Math.sin(k * 1.9 + s.id) * 1.1; return [c * u - n * z, n * u + c * z]; }), t = P((q) => poly(q, [...side(-1), ...side(1).reverse()])); ctx.save(); ctx.translate(0.7, 0.9); ctx.fillStyle = N('#ffffff', 0.5); ctx.fill(t); ctx.restore(); ctx.fillStyle = N(tone(GROUND[ep], pal.shade, 0.55)); ctx.fill(t); }
  ctx.restore();
  if (life.fest && detail > 1) { const L = main ? own : cultLight('#ffcf4a'); ctx.save(); ctx.clip(floor); confetti(K, town.platz.x, town.platz.y, R * 0.72, s.id * 5, [L.deep, L.warm, CRAFT.cloth[0], CRAFT.glaze]); ctx.restore(); }
  // Anteil der Gläubigen = Anteil leuchtender Häuser. Wo der Glaube schwindet (unter 30), bleiben die meisten dunkel
  const at = (h) => (info.parts.length ? sectorAt(info.parts, Math.atan2(h.y, h.x)) : null), first = new Set(info.parts.map((p) => houses.find((h) => at(h) === p))), items = [], rival = info.parts[1]?.share >= 0.15 ? info.parts[1] : null, put = (x, y, go) => items.push({ y, go() { ctx.save(); ctx.translate(x, y); go(); ctx.restore(); } });
  const shown = adorn(life, main, rival, holy);
  for (const h of houses) { if (off.houses.includes(h.k) || (h.sub && !detail)) continue; const y = h.y + h.r * 0.55; if (h.k === seat) { put(h.x, y, () => { const c = s.lord.charter; manor(K, h.r * 1.16, c !== null && state.cults[c] ? cultLight(state.cults[c].color) : null); }); continue; } items.push({ y, go() { const p = at(h), weak = p?.grade === 0, on = p && (hash2(s.id, h.k, 12) < info.sum * (weak ? 0.3 : 1.05) || first.has(h)); if (h.sub) { const w = h.r * 1.3; F.pc(sheetPath(ep, h.x, h.y + h.r * 0.42, w + 1.4, h.r * 0.86 + 1.4, h.k), ep === 'neu' ? '#f6f5f0' : '#fffaf0', { lift: 1.8, light: N('#ffffff', 0.5) }); F.pc(sheetPath(ep, h.x, h.y + h.r * 0.42, w, h.r * 0.86, h.k + 3), GROUND[ep], { lift: 0, tex: K.tex(0.34) }); } HOUSE[ep](ctx, S, pal, h, on ? light(p) : null, night, night && detail > 0 && hash2(s.id, h.k, 16) >= PANES[life.fenster]); if (!detail) return; ctx.save(); ctx.translate(h.x, y); if (on && detail > 1 && h.k % 3 === 1) { ctx.save(); ctx.translate(0, -h.r * (ep === 'neu' ? 0.62 : 0.98)); hatch(K, state.cults[p.cid], light(p), h.r * 0.3); ctx.restore(); } if (rival && detail > 1 && h.k % 3 === 0) poster(K, light(info.parts[h.k % 2]), h.r, h.v); if (weak && hash2(s.id, h.k, 13) < 0.8) shutters(K, h.r, h.v); if (life.seuche && hash2(s.id, h.k, 14) < 0.72) drape(K, h.r, h.v); ctx.restore(); } }); }
  // Banner des herrschenden Kults, im Streit eines je Lager; dazu Strichlisten mit Kreide
  if (detail && shown.has('banner')) (rival ? masts : life.aufruhr ? riot.banner : life.fest ? solo : masts.slice(0, main.share >= 0.45 ? 2 : 1)).forEach((o, k) => { const c = rival && k ? info.parts[1] : main; put(o.x, o.y, () => mast(K, state.cults[c.cid], light(c), !!rival)); });
  if (detail > 1 && rival) chalk.forEach((o, k) => { const c = info.parts[k], n = Math.max(2, Math.min(10, Math.round(c.share * 12))); tally(K, light(c), o.x - (n > 5 ? 7 : 3), o.y + 2, n); });
  put(town.platz.x, town.platz.y, () => CENTERS[ep].mitte(K, main ? light(main) : null));
  if (mark) put(mark.x, mark.y, () => { const k = GRAND[s.size] * (detail ? 1 : 1.3); ctx.scale(k, k); MARKS[mark.id].art(K); });
  if (detail) {
    // Felder liegen flach unter allem, Vorrat und Kleinkram stehen zwischen den Häusern; Kleinstes nur nah
    for (const f of town.fields) if (!off.fields.includes(f.k)) { ctx.save(); ctx.translate(f.x, f.y); field(acre, f.w, f.h, s.id * 7 + f.k, { grow: life.feld, rich: life.gaben, dry: life.duerr, full: life.voll }); ctx.restore(); }
    if (town.store) put(town.store.x, town.store.y, () => { const { k } = town.store; ctx.scale(k, k); stock(K, life.vorrat, life.voll); });
    // Liegt etwas an, tritt der Kleinkram zurück: in der mittleren Stufe ganz, beim Fest auch die Wäsche
    const busy = life.fest || life.aufruhr || life.seuche;
    for (const p of town.props) if ((detail > 1 ? !(life.fest && p.kind === 'leine') : (p.big && !busy) || (life.fest && p.kind === 'bank')) && !(life.aufruhr && p === riot.karren)) put(p.x, p.y, () => { if (life.fest && !p.out && (p.kind === 'bank' || p.kind === 'karren')) { table(K); return; } if (p.out) F.pc(sheetPath(ep, 0, 0, p.w + 2, p.w * 0.5 + 1.4, 7), K.M.sheet, { lift: 1.2 }); YARD[ep][p.kind].art(K, p.v); });
    const gate = (t, d) => pulled(R, t.x - Math.sin(t.a) * d * (LANE[ep] + 3), t.y + Math.cos(t.a) * d * (LANE[ep] + 3), 2.5, s.size ? 14.5 : 11); for (const t of places.tore) for (const d of [-1, 1]) put(...gate(t, d), () => post[ep](K, s.size));
    if (life.fest) for (const [x, y] of new Set(ropes.flat())) put(x, y + POLE, () => { K.line([[0, 1], [0, -POLE]], 1.3, K.M.wood); K.pc(oval(0, -POLE - 0.6, 1.3), K.M.gold, { lift: 0.5 }); });
    // Lagen: Seuche sperrt die Tore und räuchert, beim Aufstand stehen Sperren auf den Wegen
    if (life.seuche) { for (const t of places.tore) { const [a, b] = [1, -1].map((d) => gate(t, d)); items.push({ y: Math.max(a[1], b[1]) + 1, go() { rags(K, [a[0], a[1] - 7], [b[0], b[1] - 7]); } }); } for (const o of riot.toepfe) put(o.x, o.y, () => pot(K)); }
    if (life.aufruhr) { for (const [k, o] of riot.sperren.entries()) put(o.x, o.y, () => { ctx.scale(o.k, o.k); barricade(K, hash2(s.id, k, 15)); }); if (riot.karren) put(riot.karren.x, riot.karren.y, () => wreck(K)); for (const o of riot.fackeln) put(o.x, o.y, () => torch(K)); }
    const { bay, stage } = town; if (bay) { const l = R - bay.c; for (const [k, t] of (s.size ? [-0.42, 0.4] : [0.12]).entries()) { const x = bay.x * bay.c + bay.v[0] * t * R, y = bay.y * bay.c + bay.v[1] * t * R, m = l * 0.7; items.push({ y: y + Math.max(0, bay.y * m) - 2, go() { jetty(K, x, y, bay.x, bay.y, m); } }); for (const e of s.size > 1 ? [-1, 1] : [k ? -1 : 1]) { const u = m * 0.7 + 1.5, z = e * 10.4; if (inside(R, x + bay.x * u + bay.v[0] * z, y + bay.y * u + bay.v[1] * z, 7, ep === 'mittel' ? 13 : 5)) put(x + bay.x * u + bay.v[0] * z, y + bay.y * u + bay.v[1] * z, () => boat(K, 0, 0, e, k + e)); } } }
    // Landungssteg jenseits des Rings im echten Wasser
    if (stage) { const d = R + (main ? 20 : 7), x = stage.x * d, y = stage.y * d, b = R + 33; items.push({ y, go() { jetty(K, x, y, stage.x, stage.y, R + 38 - d); boat(K, stage.x * b - stage.y * 9, stage.y * b + stage.x * 9, stage.x < 0 ? -1 : 1, s.id); } }); }
  }
  // Laternen: am Herzort ein Kranz, sonst vier am geweihten Ort; die Tore bleiben frei, keine ragt in den Anteilsring
  if (shown.has('laternen')) { const n = heart ? [5, 7, 9][s.size] : 4; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU - Math.PI / 2; if (heart && places.tore.some((t) => gapOf(t.a, a) < 0.2)) continue; put(...pulled(R, Math.cos(a) * (R + 2), Math.sin(a) * (R + 2), 3, 12.6), () => wreathLamp(K, heart ? cultLight(life.herz[k % life.herz.length].color) : holy)); } }
  items.sort((a, b) => a.y - b.y).forEach((i) => i.go());
}
