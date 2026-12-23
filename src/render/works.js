// Bausatz und Bauwerke: acht Gebäude und der Thron in drei Epochen, als Papierarchitektur schräg von vorn.
// Neutrales Papier, von innen in Kultfarbe beleuchtet. Jede Zeichnung meldet ihre beweglichen Teile zurück:
// { wheel: [x, y, r, Stauchung] (+ double: zweite, gegenläufige Scheibe), flame: [x, y, k], head: [x, y], sweep: [x, y, r], page: [x, y, w, h], flags: [[x, y, k, Seite]] }
import { PALETTES, tone, rgba } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, piece, P, poly, shadow, noShadow, texture } from './paper.js';
import { hole } from './patterns.js';
import { nightTone } from './figures.js';

// Unbeleuchtete Baustoffe je Epoche
export const STUFF = {
  stamm: { sheet: '#f8f0e2', sheet2: '#dccfbc', wall: '#d3c1a8', wall2: '#b29d86', roof: '#9a856d', roof2: '#c4ae8c', wood: '#6a5446', stone: '#b9afa6', dark: '#4b3d3c', leaf: '#8a9a7c', leaf2: '#a6b094', gold: '#dba63a', tex: 'faser' },
  mittel: { sheet: '#fcf8ee', sheet2: '#d9d3c7', wall: '#f0e8d8', wall2: '#cbc2b6', roof: '#777586', roof2: '#a08c84', wood: '#6c584b', stone: '#c5c0bd', dark: '#413c4e', leaf: '#7c9682', leaf2: '#9db09a', gold: '#d6a43a', tex: 'buetten' },
  neu: { sheet: '#f3f1ea', sheet2: '#bfc0c3', wall: '#e9e4d8', wall2: '#b4b6bb', roof: '#878b93', roof2: '#c3a078', wood: '#8b7359', stone: '#a4a7ae', dark: '#383c48', leaf: '#82998b', leaf2: '#a3b3a3', gold: '#deb04a', tex: 'zeitung' },
};
// Halbmesser der Standfläche und Höhe über dem Fußpunkt (für Auswahlring und Bildgröße)
export const FOOTPRINT = { altar: 18, tempel: 42, statue: 21, herberge: 36, heilhaus: 30, warte: 21, speicher: 27, schule: 36, thron: 50 };
export const HEIGHT = { altar: 60, tempel: 66, statue: 88, herberge: 56, heilhaus: 58, warte: 88, speicher: 60, schule: 52, thron: 90 };

// ---------- Bausatz ----------
export const oval = (x, y, rx, ry = rx) => P((p) => p.ellipse(x, y, rx, ry, 0, 0, TAU));
export const rect = (x, y, w, h) => P((p) => p.rect(x, y, w, h));
export const arch = (p, x, y, w, h) => { const r = w / 2; p.moveTo(x - r, y); p.lineTo(x - r, y - h + r); p.arc(x, y - h + r, r, Math.PI, 0); p.lineTo(x + r, y); p.closePath(); };
const many = (draw) => P(draw);

// Grundbogen je Epoche: gerissen, mit der Wellenschere, mit 45°-Ecken
export function sheetPath(ep, x, y, rx, ry, seed = 1) {
  if (ep === 'neu') { const c = 0.4; return P((p) => poly(p, [[-1, -c], [-c, -1], [c, -1], [1, -c], [1, c], [c, 1], [-c, 1], [-1, c]].map(([u, v]) => [x + u * rx * 0.98, y + v * ry * 0.98]))); }
  const n = ep === 'stamm' ? 24 : 72, q = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, d = ep === 'stamm' ? 0.955 + hash2(seed, k, 77) * 0.075 : 1 - 0.022 * Math.abs(Math.sin(a * 9)); return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]; });
  if (ep !== 'stamm') return P((p) => poly(p, q));
  return P((p) => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...m(q[n - 1], q[0])); q.forEach((a, k) => p.quadraticCurveTo(...a, ...m(a, q[(k + 1) % n]))); p.closePath(); });
}

export function kit(g, S, ep, L, { night = false, lit = true, dim = 0.55 } = {}) {
  const pal = PALETTES[ep], M = STUFF[ep], N = night ? (c, k = dim) => nightTone(pal, c, k) : (c) => c, sh = pal.shade, gold = N(M.gold, 0.32);
  const K = { g, S, ep, pal, M, L, N, lit, night, gold };
  K.tex = (u = 0.22, kind = M.tex) => texture(g, kind, u);
  // Papierteil; gilt = goldene Schnittkante
  K.pc = (path, col, o = {}) => {
    piece(g, S, path, o.raw ? col : N(col), { lift: 1.5, shade: sh, a: 0.5, edge: 0.42, ...o, light: o.gilt ? tone(gold, '#fff6d8', 0.45) : o.light, dark: o.gilt ? tone(gold, sh, 0.45) : o.dark });
    if (o.gilt) { g.lineJoin = 'round'; g.lineWidth = 1.15; g.strokeStyle = gold; g.stroke(path); }
  };
  K.tint = (path, x0, y0, x1, y1, stops) => { g.save(); g.clip(path); const q = g.createLinearGradient(x0, y0, x1, y1); for (const [t, c, a] of stops) q.addColorStop(t, rgba(c, a)); g.fillStyle = q; g.fillRect(-140, -140, 280, 280); g.restore(); };
  K.line = (pts, w, col, raw = false) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = tone(N(col), sh, 0.55); g.lineWidth = w + 0.7; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 0.25, y + 0.3) : g.moveTo(x + 0.25, y + 0.3))); g.stroke(); g.strokeStyle = raw ? col : N(col); g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  // Schlagschatten eines aufgestellten Teils: nach rechts unten
  K.cast = (x0, x1, y, h, a = 0.3) => { const e = Math.min(h, 32) * 0.5; shadow(g, S, 0, 0, 2.4, sh, a); g.fillStyle = rgba(sh, a); g.beginPath(); g.moveTo(x0, y - 1); g.lineTo(x1, y - 5); g.lineTo(x1 + e, y - 5 + e * 0.52); g.lineTo(x0 + e * 1.05, y + e * 0.56); g.closePath(); g.fill(); noShadow(g); };
  // Leuchtende Öffnung: dunkle Schnittkante oben links, dahinter Kultlicht
  K.win = (path, big = 0) => {
    g.save(); g.translate(-0.45, -0.6); g.fillStyle = tone(N(M.dark), L.cut, lit ? 0.5 : 0); g.fill(path); g.restore();
    if (!lit) { g.fillStyle = N(M.dark); g.fill(path); return; }
    shadow(g, S, 0, 0, big ? 4 + big : night ? 3.4 : 1.4, night ? L.warm : L.paper, 0.95); g.fillStyle = night || big ? L.core : tone(L.paper, L.core, 0.42); g.fill(path); noShadow(g);
    if (big) { g.save(); g.clip(path); g.lineWidth = big; g.strokeStyle = rgba(L.paper, 0.8); g.stroke(path); g.lineWidth = big * 2.4; g.strokeStyle = rgba(L.warm, 0.4); g.stroke(path); g.restore(); }
  };
  K.dots = (path) => { g.fillStyle = lit ? (night ? L.core : L.paper) : N(M.dark); g.fill(path); };
  K.wall = (x, y, w, h, col = M.wall, o = {}) => { const p = rect(x - w / 2, y - h, w, h); K.pc(p, col, { lift: 0.9, tex: K.tex(), ...o }); K.tint(p, x - w / 2, 0, x + w / 2, 0, [[0, '#fffdf4', 0.3], [0.45, '#fffdf4', 0], [1, sh, 0.22]]); K.tint(p, 0, y - h, 0, y, [[0, sh, 0.3], [0.22, sh, 0.02], [0.85, sh, 0], [1, sh, 0.16]]); };
  // Schachtel mit rechter Seite und Deckel; d = Tiefe
  K.box = (x, y, w, h, d, { front = M.wall, top = M.sheet, side = null, gilt = false, tex = M.tex, cast = true } = {}) => {
    const l = x - w / 2, r = x + w / 2, ox = d * 0.5, oy = -d * 0.46;
    if (cast) K.cast(l, r + ox, y, h);
    K.pc(P((p) => poly(p, [[r - 0.4, y], [r + ox, y + oy], [r + ox, y - h + oy], [r - 0.4, y - h]])), side ?? tone(front, sh, 0.4), { lift: 0, edge: 0.2 });
    K.wall(x, y, w, h, front, { lift: 0, tex: K.tex(0.24, tex) });
    const t = P((p) => poly(p, [[l, y - h], [l + ox, y - h + oy], [r + ox, y - h + oy], [r, y - h]])); K.pc(t, top, { lift: 0, gilt }); return { l, r, ox, oy, top: y - h };
  };
  // Haus mit Traufseite nach vorn
  K.saddle = (x, y, w, h, rh, { wall = M.wall, roof = M.roof, over = 2.6, gilt = false, cast = true, hip = 0.86, skirt = 1.6 } = {}) => {
    if (cast) K.cast(x - w / 2, x + w / 2 + 2, y, h + rh * 0.6);
    K.wall(x, y, w, h, wall); const a = w / 2 + over, b = (w / 2) * hip, y1 = y - h + skirt, y0 = y - h - rh, n = Math.max(5, Math.round(w / 5));
    const p = P((q) => { q.moveTo(x - b, y0); q.lineTo(x + b, y0); q.lineTo(x + a, y1); if (ep === 'neu') q.lineTo(x - a, y1); else for (let k = 0; k < n; k++) q.quadraticCurveTo(x + a - ((k + 0.5) * 2 * a) / n, y1 + (ep === 'stamm' ? 2.6 : 1.8), x + a - ((k + 1) * 2 * a) / n, y1); q.closePath(); });
    K.pc(p, roof, { lift: 1.9, tex: K.tex(), gilt }); K.tint(p, 0, y0, 0, y1, [[0, '#fffdf0', 0.38], [0.6, '#fffdf0', 0.02], [1, sh, 0.24]]);
    g.save(); g.clip(p); g.lineWidth = 0.6; const rows = Math.max(2, Math.round(rh / 4)); for (let k = 1; k < rows; k++) { const yy = y0 + ((y1 - y0) * k) / rows; g.strokeStyle = rgba(sh, 0.32); g.beginPath(); for (let u = 0; u <= n * 2; u++) g.lineTo(x - a + (u * a) / n, yy + (u % 2 ? 0.9 : -0.2)); g.stroke(); } g.restore();
    K.line([[x - b - 0.6, y0], [x + b + 0.6, y0]], 1.1, gilt || ep === 'mittel' ? M.gold : tone(roof, '#fffdf0', 0.45)); return { ridge: y0, eave: y1 };
  };
  // Haus mit Giebel nach vorn, Dach fluchtet nach rechts hinten
  K.gab = (x, y, w, h, rh, d, { wall = M.wall, roof = M.roof, gilt = false, cast = true, over = 2 } = {}) => {
    const l = x - w / 2, r = x + w / 2, ox = d * 0.55, oy = -d * 0.5, ay = y - h - rh;
    if (cast) K.cast(l, r + ox, y, h + rh * 0.7);
    K.pc(P((p) => poly(p, [[r - 0.4, y], [r + ox, y + oy], [r + ox, y - h + oy], [r - 0.4, y - h]])), tone(wall, sh, 0.4), { lift: 0, edge: 0.2 });
    const back = P((p) => poly(p, [[x, ay - 1], [x + ox, ay - 1 + oy], [r + ox + over, y - h + oy + over * 0.8], [r + over, y - h + over * 0.8]]));
    const f = P((p) => poly(p, [[l, y], [l, y - h], [x, ay], [r, y - h], [r, y]])); K.pc(f, wall, { lift: 0.8, tex: K.tex() }); K.tint(f, l, 0, r, 0, [[0, '#fffdf4', 0.3], [0.5, '#fffdf4', 0], [1, sh, 0.2]]); K.tint(f, 0, y - 3, 0, y, [[0, sh, 0], [1, sh, 0.18]]);
    K.pc(back, tone(roof, sh, 0.1), { lift: 0.8, tex: K.tex() }); K.tint(back, x, ay, r + ox, y - h, [[0, '#fffdf0', 0.24], [1, sh, 0.24]]);
    for (const [s, c] of [[-1, tone(roof, '#fffdf0', 0.3)], [1, roof]]) K.pc(P((p) => poly(p, [[x, ay - 2.4], [x + s * (w / 2 + over), y - h + over * 0.75], [x + s * (w / 2 + over) - s * 0.4, y - h + over * 0.75 + 1.9], [x, ay + 0.9]])), c, { lift: 0.9, gilt });
    return { apex: ay };
  };
  // Kegeldach aus gefalteten Streifen
  K.cone = (x, y, rx, h, col, { n = 7, ry = rx * 0.3, fringe = ep === 'stamm' ? 0.09 : 0, gilt = false, lift = 1.9 } = {}) => {
    const m = n * 2, rim = Array.from({ length: m + 1 }, (_, k) => { const u = 1 - (2 * k) / m; return [x + rx * u, y + ry * Math.sqrt(Math.max(0, 1 - u * u)) + (k % 2 ? fringe * rx : 0)]; });
    const p = P((q) => { q.moveTo(x, y - h); rim.forEach((v) => q.lineTo(...v)); q.closePath(); }); K.pc(p, col, { lift, gilt, tex: K.tex() });
    g.save(); g.clip(p); for (let k = 0; k < m; k++) { const u = 1 - (2 * k + 1) / m, l = 0.5 - u * 0.62 + (k % 2 ? 0.13 : -0.1); g.fillStyle = l > 0.5 ? rgba('#fffdf2', (l - 0.5) * 0.85) : rgba(sh, (0.5 - l) * 0.8); g.beginPath(); g.moveTo(x, y - h); g.lineTo(...rim[k]); g.lineTo(...rim[k + 1]); g.fill(); } g.restore();
  };
  K.dome = (x, y, rx, h, col, { ribs = 3, ry = rx * 0.28, gilt = false, lift = 2, bulge = 1 } = {}) => {
    const p = P((q) => { q.moveTo(x - rx, y); q.bezierCurveTo(x - rx * 1.04 * bulge, y - h * 0.62, x - rx * 0.5, y - h, x, y - h); q.bezierCurveTo(x + rx * 0.5, y - h, x + rx * 1.04 * bulge, y - h * 0.62, x + rx, y); q.quadraticCurveTo(x + rx * 0.6, y + ry * 1.15, x, y + ry * 1.15); q.quadraticCurveTo(x - rx * 0.6, y + ry * 1.15, x - rx, y); q.closePath(); });
    K.pc(p, col, { lift, tex: K.tex(), gilt }); g.save(); g.clip(p);
    for (let k = -ribs; k < ribs; k++) { const u0 = k / ribs, u1 = (k + 1) / ribs, yy = (u) => y + ry * Math.sqrt(Math.max(0, 1 - u * u)), l = 0.5 - (u0 + 0.5 / ribs) * 0.62 + (k & 1 ? 0.08 : -0.06); g.fillStyle = l > 0.5 ? rgba('#fffdf2', (l - 0.5) * 0.9) : rgba(sh, (0.5 - l) * 0.75); g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + rx * u0 * 1.12, y - h * 0.86, x + rx * u0, yy(u0)); g.lineTo(x + rx * u1, yy(u1)); g.quadraticCurveTo(x + rx * u1 * 1.12, y - h * 0.86, x, y - h); g.fill(); if (gilt && k > -ribs) { g.strokeStyle = gold; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + rx * u0 * 1.12, y - h * 0.86, x + rx * u0, yy(u0)); g.stroke(); } }
    g.restore();
  };
  K.cyl = (x, y, rx, h, col, { ry = rx * 0.3, top = M.sheet, gilt = false, lift = 1.6 } = {}) => {
    const p = P((q) => { q.moveTo(x - rx, y - h); q.lineTo(x - rx, y); q.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); q.lineTo(x + rx, y - h); q.ellipse(x, y - h, rx, ry, 0, 0, Math.PI, true); q.closePath(); });
    K.pc(p, col, { lift, tex: K.tex() }); K.tint(p, x - rx, 0, x + rx, 0, [[0, '#fffdf4', 0.34], [0.4, '#fffdf4', 0.02], [1, sh, 0.36]]);
    if (top) K.pc(oval(x, y - h, rx, ry), top, { lift: 0, gilt });
  };
  K.rock = (x, y, w, h, k = 0, col = M.stone, gilt = false) => {
    const a = w * (0.42 + hash2(k, 1, 3) * 0.1), t = (hash2(k, 2, 3) - 0.5) * w * 0.3, p = P((q) => poly(q, [[x - w / 2, y], [x - a, y - h * 0.72], [x + t, y - h], [x + a, y - h * 0.8], [x + w / 2, y], [x, y + w * 0.12]]));
    K.pc(p, col, { lift: 1.3, tex: K.tex(), gilt }); g.save(); g.clip(p); g.fillStyle = rgba('#fffdf2', 0.34); g.fill(P((q) => poly(q, [[x - w / 2, y], [x - a, y - h * 0.72], [x + t, y - h], [x + t * 0.4, y - h * 0.5], [x - w * 0.1, y + 1]]))); g.fillStyle = rgba(sh, 0.2); g.fill(P((q) => poly(q, [[x + t, y - h], [x + a, y - h * 0.8], [x + w / 2, y], [x + w * 0.12, y + 1], [x + t * 0.6, y - h * 0.5]]))); g.restore();
  };
  // Blatt mit Mittelfalz
  K.leaf = (x, y, l, a, col = M.leaf, w = 0.3) => { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v], half = (d) => P((p) => { p.moveTo(x, y); p.quadraticCurveTo(...at(l * 0.45, d * l * w * 1.5), ...at(l, 0)); p.closePath(); }); const full = P((p) => { p.moveTo(x, y); p.quadraticCurveTo(...at(l * 0.45, -l * w * 1.5), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.45, l * w * 1.5), x, y); }); K.pc(full, col, { lift: 1.3 }); g.fillStyle = rgba(sh, 0.22); g.fill(half(c > 0 ? 1 : -1)); g.fillStyle = rgba('#fffdf0', 0.2); g.fill(half(c > 0 ? -1 : 1)); };
  // Wimpel an der Stange, Banner an der Wand: hier darf Kultfarbe leuchten
  K.flag = (x, y, h, dir = 1, w = 9) => { K.line([[x, y], [x, y - h]], 1, M.wood); if (!lit) return; const at = (o) => P((p) => poly(p, [[x + dir * (0.4 - o * 0.3), y - h - 0.6 - o], [x + dir * (w + 2.4 + o * 1.8), y - h + 2.9], [x + dir * (0.4 - o * 0.3), y - h + 6.4 + o]])); K.pc(at(0.75), '#fffaf0', { lift: 1.2, raw: true, edge: 0.3, dark: L.cut }); K.pc(at(0), L.deep, { lift: 0, raw: true, light: L.paper, dark: L.dark, edge: 0.3 }); };
  K.banner = (x, y, w, h) => { if (!lit) return; const p = P((q) => poly(q, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x, y + h - w * 0.4], [x - w / 2, y + h]])); K.pc(p, L.deep, { lift: 1, raw: true, light: L.warm }); g.fillStyle = L.core; g.fill(oval(x, y + h * 0.42, w * 0.2)); };
  // Standfläche: je Ausbaustufe ein Bogen mehr, Stufe 3 mit Goldkante und Lochkranz
  K.ground = (r, lv, ry = 0.72) => {
    for (let q = lv; q >= 0; q--) K.pc(sheetPath(ep, 0, 3, r + q * 3.6, r * ry + q * 3.2, q * 5 + r), q % 2 ? M.sheet2 : M.sheet, { lift: q === lv ? 3 : 1.4, tex: ep === 'neu' ? K.tex(0.3, 'raster') : K.tex(0.3), gilt: lv === 2 && q === 2, edge: 0.55 });
    if (lv) K.dots(many((p) => { const n = Math.round(r * 0.9), R = r + 1.8 + (lv - 1) * 3.6, c = ep === 'neu' ? 0.94 : 1; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (ep === 'neu' && Math.abs(Math.cos(a)) > 0.62 && Math.abs(Math.sin(a)) > 0.62) continue; hole(p, 'punkt', Math.cos(a) * R * c, 3 + Math.sin(a) * (r * ry + 1.6 + (lv - 1) * 3.2) * c, 0.75, 0); } }));
  };
  K.steps = (x, y, w, n = 3, col = M.sheet2) => { for (let q = n - 1; q >= 0; q--) K.pc(rect(x - w / 2 - q * 1.4, y - 0.4 + q * 1.8, w + q * 2.8, 2.2), q % 2 ? tone(col, sh, 0.1) : col, { lift: 0.7 }); };
  K.bench = (x, y, w) => { K.pc(rect(x - w / 2, y - 2.4, w, 1.6), M.wood, { lift: 0.8 }); K.pc(rect(x - w / 2 + 0.8, y - 1, 1, 1.8), M.wood, { lift: 0 }); K.pc(rect(x + w / 2 - 1.8, y - 1, 1, 1.8), M.wood, { lift: 0 }); };
  K.book = (x, y, w, h) => { for (const d of [-1, 1]) { const p = P((q) => { q.moveTo(x, y - h * 0.12); q.quadraticCurveTo(x + d * w * 0.26, y - h * 0.34, x + d * w * 0.5, y - h * 0.1); q.lineTo(x + d * w * 0.5, y - h); q.quadraticCurveTo(x + d * w * 0.26, y - h * 1.24, x, y - h); q.closePath(); }); K.pc(p, d < 0 ? '#fffdf6' : '#f3ecdf', { lift: 1.2 }); g.strokeStyle = rgba(sh, 0.36); g.lineWidth = 0.55; for (let k = 0; k < 4; k++) { const yy = y - h * (0.9 - k * 0.17); g.beginPath(); g.moveTo(x + d * w * 0.08, yy); g.quadraticCurveTo(x + d * w * 0.26, yy - h * 0.13, x + d * w * 0.43, yy + 0.4); g.stroke(); } } };
  // Räumliche Scheibe: Kante in Schichten, oben der helle Bogen
  K.slab = (x, y, rx, ry, h, col, { gilt = false, seed = 3 } = {}) => { const at = (d) => sheetPath(ep, x, y + d, rx, ry, seed); g.fillStyle = N(tone(col, sh, 0.42)); for (let d = h; d > 0; d -= 0.8) g.fill(at(d)); K.pc(at(0), col, { lift: 0, gilt, tex: K.tex(0.3), edge: 0.6 }); };
  return K;
}

const row = (n, w, f) => { for (let k = 0; k < n; k++) f(n === 1 ? 0 : (k / (n - 1) - 0.5) * w, k); };
const archRow = (K, n, w, y, aw, ah, big = 0) => K.win(many((p) => row(n, w, (x) => arch(p, x, y, aw, ah))), big);

// Sitzstufen im offenen Halbkreis, hinten höher
function amphi(K, n, col, col2, seat) {
  const { g } = K;
  for (let q = n - 1; q >= 0; q--) {
    const rx = 15 + q * 6.2, ry = 9 + q * 4.6, h = 3 + q * 3.4, p = (d, i) => P((c) => { c.ellipse(0, 4 - h + d, rx, ry, 0, Math.PI * 0.96, Math.PI * 2.04); c.ellipse(0, 4 - h + d, rx - i, ry - i * 0.72, 0, Math.PI * 2.04, Math.PI * 0.96, true); c.closePath(); });
    g.fillStyle = K.N(tone(col, K.pal.shade, 0.42)); for (let d = h; d > 0; d -= 0.8) g.fill(p(d, 6.4));
    K.pc(p(0, 6.4), q % 2 ? col2 : col, { lift: q === n - 1 ? 1.6 : 0.6, tex: K.tex(0.26) }); seat?.(rx - 3, ry - 2, 4 - h, q);
  }
}

// ---------- Bauwerke: WORK[typ][epoche](K, Stufe) ----------
export const WORK = {
  altar: {
    stamm(K, lv) {
      let y = 4; if (lv) for (const d of [-1, 1]) K.flag(d * 13, 0, 20 + lv * 5, d);
      if (lv > 1) { K.cyl(0, 7, 16.5, 5, K.M.wall2, { top: K.M.sheet2, gilt: true }); y = 2; }
      if (lv) { K.cyl(0, y + 1, 13.5, 6, K.M.stone, { top: K.M.sheet2, gilt: lv > 1 }); y -= 5; }
      const r = 11.5, st = (a) => K.rock(Math.cos(a) * r, y + 1.5 + Math.sin(a) * r * 0.52, 7, 7.4, Math.round(a * 9));
      for (let k = 0; k < 9; k++) { const a = Math.PI + ((k + 0.5) / 9) * Math.PI; if (k % 2 === 0) st(a); }
      K.win(oval(0, y + 0.5, 9, 4.8), 2.4);
      for (let k = 5; k >= 0; k--) st(((k + 0.5) / 6) * Math.PI);
      return { flame: [0, y + 2, [0.95, 1.2, 1.5][lv]], wheel: lv > 1 ? [0, y - 27, 6.5, 1] : null };
    },
    mittel(K, lv) {
      const w = [17, 18, 19][lv]; let y = 7;
      K.cyl(0, y, 13 + lv, 3 + lv * 1.4, K.M.stone, { gilt: lv > 1 }); y -= 3 + lv * 1.4;
      if (lv) for (const d of [-1, 1]) K.flag(d * 13.5, 3, 22 + lv * 7, d);
      const h = 13 + lv * 2; K.gab(0, y + 1.5, w, h, 9, 9, { roof: K.M.roof, gilt: lv > 1 }); K.win(P((p) => arch(p, 0, y + 1, 8.6, 11.5 + lv)), 2);
      const t = y - h - 7.5; if (lv) { K.gab(0.5, t, 9, 5 + lv, 7, 6, { cast: false, gilt: lv > 1 }); K.win(P((p) => arch(p, 0.5, t - 0.4, 3.6, 5))); }
      if (lv > 1) K.cone(1, t - 14, 4, 10, K.M.gold, { n: 4 });
      return { wheel: lv > 1 ? [0, y - h - 0.4, 5.6, 1] : null };
    },
    neu(K, lv) {
      const h = 13 + lv * 2.5, b = K.box(-1.5, 8, 25, h, 13, { front: K.M.roof2, top: K.M.sheet, tex: 'wellpappe', gilt: lv > 1 });
      K.win(rect(-11.5, 8 - h + 5.6, 20, 4.4 + lv), 1.6); K.pc(rect(-13, 8 - h + 10.6 + lv, 23, 1.8), K.M.sheet, { lift: 1 });
      const y = b.top - 0.6; if (lv) { K.box(-1, b.top - 1, 17, 7 + lv, 4, { front: K.M.wall, cast: false, gilt: lv > 1 }); K.dots(many((p) => { for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) p.rect(-7.6 + k * 2.3, b.top - 6.4 + q * 2.4, 1.5, 1.2); })); for (const d of [-1, 1]) K.flag(d * 11 - (d > 0 ? 0 : 1), b.top - 1, 11 + lv * 3, d, 7); }
      for (let k = 0; k < 6; k++) K.pc(P((p) => { const x = -15.6 + k * 4.7; p.moveTo(x, y); p.lineTo(x + 4.7, y); p.lineTo(x + 4.7, y + 5); p.arc(x + 2.35, y + 5, 2.35, 0, Math.PI); p.closePath(); }), k % 2 || !K.lit ? '#fbf6ea' : K.L.deep, { lift: 1, edge: 0.3, raw: !!(k % 2 === 0 && K.lit) });
      if (!lv) { K.line([[-1, b.top - 1], [-1, b.top - 5]], 1.4, K.M.stone); K.pc(oval(-1, b.top - 8, 5.4), K.M.wall, { lift: 1.2 }); K.win(oval(-1, b.top - 8, 3.4), 1); }
      if (lv > 1) K.line([[-1, b.top - 10], [-1, b.top - 16]], 1.6, K.M.stone);
      return { wheel: lv > 1 ? [-1, b.top - 22, 8, 1] : null };
    },
  },
  tempel: {
    stamm(K, lv) {
      const { g, M } = K, h = [13, 18, 24][lv], ang = [0, -0.72, 0.72, -1.4, 1.4, -2.2, 2.2].sort((a, b) => Math.abs(a) - Math.abs(b));
      K.pc(sheetPath('stamm', 0, 3, 24, 17, 9), M.sheet2, { lift: 1.4 }); K.win(oval(0, 3, 18.5, 13), 3);
      for (const a of ang) {
        const x = Math.sin(a) * 32, y = 5 - Math.cos(a) * 21, w = 5.5 + Math.abs(Math.cos(a)) * 7, pw = 3.6 + Math.abs(Math.cos(a)) * 0.8;
        K.cast(x - w * 0.7, x + w * 0.7, y, h, 0.24); if (K.lit) { g.fillStyle = K.night ? K.L.warm : K.L.paper; g.fillRect(x - w / 2 + 1, y - h + 2, w - 2, h - 2); g.fillStyle = rgba(K.L.core, 0.55); g.fillRect(x - w / 4, y - h * 0.6, w / 2, h * 0.6); }
        K.rock(x - w / 2, y, pw, h, Math.round(a * 10) + 40); K.rock(x + w / 2, y, pw, h - 0.6, Math.round(a * 10) + 60);
        K.pc(P((p) => poly(p, [[x - w * 0.5 - 3, y - h + 1.6], [x - w * 0.5 - 2.2, y - h - 2.8], [x + w * 0.5 + 2.4, y - h - 3.4], [x + w * 0.5 + 3, y - h + 1.2]])), tone(M.stone, '#fffdf2', 0.22), { lift: 1.6, gilt: lv > 1, tex: K.tex() });
        if (lv > 1 && Math.abs(a) < 1) K.rock(x, y - h - 2.6, 6, 6, Math.round(a * 10) + 80);
      }
      if (lv) for (const d of [-1, 1]) K.flag(d * 39, 17, 22 + lv * 4, d);
      return { wheel: [0, 3, 17.5, 0.7], double: lv > 1 };
    },
    mittel(K, lv) {
      const { M } = K, gilt = lv > 1, dh = 12 + lv * 4, R = 19 + lv;
      for (const d of [-1, 1]) { K.saddle(d * 25, 13, 21, 9 + lv, 7.5, { gilt }); K.win(many((p) => { for (const u of [-5.4, 0, 5.4]) arch(p, d * 25 + u, 12, 3.2, 6.4); })); }
      if (lv) for (const d of [-1, 1]) { K.cyl(d * 34, 13, 5, 17 + lv * 5, M.wall); K.win(P((p) => arch(p, d * 34, 6, 2.6, 6))); K.cone(d * 34, -3.4 - lv * 5, 6.8, 11, M.roof, { n: 4, gilt }); }
      K.cast(-R, R, 10, 40, 0.24); K.cyl(0, 10, R, dh + 2, M.wall, { top: M.sheet2 }); archRow(K, 5, R * 1.62, 7 - dh * 0.32, 3.4, dh * 0.56);
      const y = 8 - dh; K.cyl(0, y + 1, R + 1.6, 2, M.sheet, { gilt }); K.dome(0, y - 0.4, R - 1, 19 + lv * 2, M.roof, { gilt });
      const t = y - 18.6 - lv * 2; if (gilt) { K.cyl(0, t + 2, 6.6, 9, M.wall, { gilt }); archRow(K, 3, 8.4, t + 1.6, 2.2, 6); K.dome(0, t - 7, 6, 7.5, M.roof, { ribs: 2, gilt }); K.pc(oval(0, t - 16, 1.9), M.gold, { lift: 0.6 }); } else { K.cyl(0, t + 1.6, 3.4, 4, M.wall); K.win(rect(-1.6, t - 1.2, 3.2, 3)); K.cone(0, t - 2, 4.4, 6, M.roof, { n: 3 }); }
      K.gab(0, 19, 17, 11 + lv, 8, 9, { cast: false, gilt }); K.steps(0, 19, 14); K.win(P((p) => arch(p, 0, 18.6, 8, 11)), 1.8);
      if (!gilt) K.win(oval(0, 5.4 - lv, 1.8));
      return { wheel: gilt ? [0, 3.4, 5.4, 1] : null };
    },
    neu(K, lv) {
      const { M, g } = K, gilt = lv > 1, n = 4 + lv, W = 34 + lv * 2, H = 36 + lv * 7;
      if (lv) for (const d of [-1, 1]) { K.box(d * 31, 17, 13, 24 + lv * 5, 7, { front: M.wall2, top: M.sheet, gilt }); K.win(rect(d * 31 - 4.6, 1 - lv * 5, 9.2, 13 + lv * 3), 1.4); }
      K.cast(-W + 4, W - 6, 13, H, 0.26);
      for (let k = 0; k < n; k++) { const rx = W - 6 - k * 3.9, h = H - k * 4.6, p = P((q) => { q.moveTo(-rx, 13); q.lineTo(-rx, 13 - h + rx * 0.72); q.quadraticCurveTo(-rx, 13 - h, 0, 13 - h); q.quadraticCurveTo(rx, 13 - h, rx, 13 - h + rx * 0.72); q.lineTo(rx, 13); q.closePath(); }); K.pc(p, k % 2 ? M.wall2 : M.wall, { lift: 1.7, gilt: gilt && k === 0, tex: K.tex(0.26, k % 2 ? 'raster' : 'zeitung') }); K.tint(p, -rx, 0, rx, 0, [[0, '#fffdf4', 0.25], [0.5, '#fffdf4', 0], [1, K.pal.shade, 0.24]]); if (k === n - 1) { const i = P((q) => { const a = rx - 3, b = h - 3.6; q.moveTo(-a, 13); q.lineTo(-a, 13 - b + a * 0.72); q.quadraticCurveTo(-a, 13 - b, 0, 13 - b); q.quadraticCurveTo(a, 13 - b, a, 13 - b + a * 0.72); q.lineTo(a, 13); q.closePath(); }); K.win(i, 3); } }
      K.box(0, 20, W * 1.36, 6, 9, { front: M.roof2, top: M.sheet, cast: false, tex: 'wellpappe' }); K.steps(0, 21, 14, 2); K.dots(many((p) => row(9, W * 1.2, (x) => p.rect(x - 1, 16, 2, 1.8))));
      for (const d of [-1, 1]) K.pc(P((p) => poly(p, [[d * 6 - 2, 14], [d * 6 - 1.4, 8.5], [d * 6 + 1.4, 8.5], [d * 6 + 2, 14]])), M.dark, { lift: 0.8 });
      if (lv) for (const d of [-1, 1]) K.flag(d * 31, -7 - lv * 5 - (lv > 1 ? 2 : 0), 12, d, 9);
      return { wheel: [0, 13 - H * 0.42, gilt ? 10 : 7.4, 1], double: gilt };
    },
  },
  statue: {
    // Klangmast: schlanker Stab, Reifen mit Klangstäben, Papierfahnen
    stamm(K, lv) {
      const { M, g } = K, H = [44, 58, 71][lv], n = lv + 1, flags = [];
      K.cast(-1.5, 1.5, 3, H, 0.34); for (let k = 0; k < 5; k++) K.rock(Math.cos(k * 1.3 + 2.4) * 8, 5 + Math.sin(k * 1.3 + 2.4) * 4, 6.4, 5, k + 20);
      for (const d of [-1, 1]) K.line([[0, 3 - H * 0.62], [d * 13, 6]], 0.5, M.roof2);
      K.line([[0, 5], [0, 4 - H]], 2.3, M.wood); g.strokeStyle = K.N(M.roof2); g.lineWidth = 2.5; for (let y = 0; y > -H + 6; y -= 8) { g.beginPath(); g.moveTo(-1, y); g.lineTo(1, y - 0.8); g.stroke(); }
      for (let q = 0; q < n; q++) {
        const y = -H + 13 + q * 14, r = 8.5 + q * 2.4; g.lineWidth = 1.5; g.strokeStyle = K.N(tone(M.wood, K.pal.shade, 0.3)); g.stroke(oval(0, y, r, r * 0.3));
        for (let k = 0; k < 7; k++) { const u = (k / 6 - 0.5) * 2, x = u * r, yy = y + r * 0.3 * Math.sqrt(1 - u * u * 0.98), l = 5 + ((k * 3) % 4) * 1.3; g.lineWidth = 0.4; g.strokeStyle = K.N(M.dark); g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + 2); g.stroke(); K.pc(rect(x - 0.75, yy + 1.8, 1.5, l), k % 2 ? M.sheet : M.stone, { lift: 0.7, edge: 0.25 }); if (K.lit && k % 2 === 0) { g.fillStyle = K.night ? K.L.core : K.L.paper; g.fillRect(x - 0.4, yy + 2 + l * 0.6, 0.8, 1.6); } }
        g.lineWidth = 1.2; g.strokeStyle = lv > 1 ? K.gold : K.N(M.roof2); g.beginPath(); g.ellipse(0, y, r, r * 0.3, 0, 0, Math.PI); g.stroke(); flags.push([0.8, y - 5, 1.05 - q * 0.08, q % 2 ? -1 : 1]);
      }
      K.pc(oval(0, 4 - H, 2.6), lv > 1 ? M.gold : M.sheet, { lift: 0.8 }); K.win(oval(0, 4 - H, 1.3)); flags.unshift([0.6, 6 - H, 1.25, 1]);
      return { head: [0, 4 - H], flags, wheel: lv > 1 ? [0, -2 - H, 7.6, 1] : null };
    },
    // Standbild: Papierfigur auf Stufensockel hebt eine Laterne
    mittel(K, lv) {
      const { M, g } = K, ph = [8, 15, 21][lv], gilt = lv > 1; K.cast(-6, 6, 4, ph + 30, 0.32);
      K.cyl(0, 8, 14, 3, M.stone, { gilt }); if (lv) K.cyl(0, 5.4, 11.5, 3, M.stone, { gilt }); K.box(-0.8, 5, 15, ph, 7, { front: M.wall, top: M.sheet, cast: false, gilt }); if (lv) { K.banner(-0.8, 6.4 - ph, 6.4, ph - 3.6); } else K.win(rect(-4, 0, 6.4, 1.6));
      const y = 4 - ph, cloth = '#d9d5d3', s = 1 + lv * 0.06, q = (a) => a * s;
      const robe = (w, c, x0 = 0) => { const p = P((o) => { o.moveTo(x0 - q(w), y); o.quadraticCurveTo(x0 - q(w * 0.62), y - q(13), x0 - q(w * 0.52), y - q(22)); o.lineTo(x0 + q(w * 0.52), y - q(22)); o.quadraticCurveTo(x0 + q(w * 0.7), y - q(12), x0 + q(w), y); o.quadraticCurveTo(x0, y + 2.6, x0 - q(w), y); o.closePath(); }); K.pc(p, c, { lift: 1.4, tex: K.tex(), gilt: gilt && w > 7 }); K.tint(p, -8, 0, 8, 0, [[0, '#fffdf4', 0.4], [0.45, '#fffdf4', 0], [1, K.pal.shade, 0.34]]); };
      robe(8, tone(cloth, K.pal.shade, 0.24)); robe(5.6, cloth, -0.6); if (K.lit) K.win(P((p) => poly(p, [[-0.6, y - q(17)], [1, y - 1], [-2.2, y - 1]])));
      K.pc(P((p) => poly(p, [[3, y - q(21)], [10.6, y - q(31)], [12.8, y - q(29)], [5.4, y - q(16)]])), cloth, { lift: 1 }); K.pc(P((p) => poly(p, [[-3, y - q(21)], [-7.4, y - q(12)], [-5.4, y - q(10.6)], [-1.6, y - q(16)]])), tone(cloth, '#fffdf4', 0.3), { lift: 1 });
      K.pc(oval(0, y - q(26), 3.8, 4.2), '#e9e4df', { lift: 1 }); K.pc(P((p) => { p.moveTo(-4.4, y - q(27)); p.quadraticCurveTo(-3.6, y - q(33), 0.6, y - q(32.6)); p.quadraticCurveTo(4.4, y - q(31), 4.4, y - q(27)); p.quadraticCurveTo(0, y - q(29), -4.4, y - q(27)); p.closePath(); }), tone(cloth, K.pal.shade, 0.24), { lift: 0.6 }); g.fillStyle = K.N(M.dark); g.fillRect(-1.9, y - q(26), 0.9, 0.9); g.fillRect(1, y - q(26), 0.9, 0.9);
      const hx = 12.4, hy = y - q(36); K.pc(P((p) => poly(p, [[hx - 4, hy + 5], [hx - 5, hy - 2], [hx, hy - 8], [hx + 5, hy - 2], [hx + 4, hy + 5]])), M.wood, { lift: 1.2, gilt }); K.win(oval(hx, hy + 0.6, 2.8, 3.4), 1.4);
      if (lv) for (const d of [-1, 1]) K.flag(d * 13, 9, 17 + lv * 4, d, 7);
      return { head: [hx, hy], wheel: gilt ? [-1.2, 11.6 - ph, 5, 1] : null };
    },
    // Leuchtsäule: Litfaßrolle mit umlaufenden Lichtbändern
    neu(K, lv) {
      const { M, g } = K, H = [36, 50, 62][lv], gilt = lv > 1; K.box(-1.5, 9, 24, 5, 14, { front: M.stone, top: M.sheet2, gilt }); K.cast(-7, 7, 5, H, 0.32);
      K.cyl(0, 3, 9, H, M.wall, { top: M.sheet, gilt });
      for (let q = 0; q <= lv; q++) { const y = -4 - q * 14; const b = P((p) => { p.moveTo(-9, y - 8); p.ellipse(0, y - 8, 9, 2.7, 0, Math.PI, 0, true); p.lineTo(9, y); p.ellipse(0, y, 9, 2.7, 0, 0, Math.PI); p.closePath(); }); K.win(b, 1.6); if (K.lit) { g.save(); g.clip(b); g.fillStyle = K.L.deep; for (let k = -2; k <= 2; k++) { const f = Math.sqrt(1 - (k / 2.7) ** 2) * 2.7; g.fillRect(k * 3.4 - 1, y - 6 + f, 2, 1.1 + ((k + q + 6) % 3)); g.fillRect(k * 3.4 - 1, y - 2.4 + f, 2, 1.2); } g.restore(); K.tint(b, -9, 0, 9, 0, [[0, '#fffdf4', 0.2], [0.5, '#fffdf4', 0], [1, K.L.cut, 0.5]]); } }
      const y = 3 - H; K.cyl(0, y, 11.4, 2.6, M.roof, { top: M.sheet, gilt }); K.win(oval(0, y - 2.8, 6.4, 1.9), 1); if (lv) for (const d of [-1, 1]) K.flag(d * 10.6, y - 1, 11, d, 7);
      return { head: [0, y - 2], wheel: gilt ? [0, y - 11, 8, 1] : null };
    },
  },
  herberge: {
    stamm(K, lv) {
      const { M, g } = K, w = 58 + lv * 3, h = 9 + lv * 1.5, gilt = lv > 1; K.cast(-w / 2, w / 2, 13, 24, 0.26);
      if (lv) for (const d of [-1, 1]) K.flag(d * (w / 2 - 1), 11, 28 + lv * 5, d);
      K.wall(0, 13, w - 7, h, M.wall2); archRow(K, 9, w - 15, 9.6, 2.7, 4.6);
      const vault = (y, rw, rh, c, gi) => { const p = P((q) => { q.moveTo(-rw / 2, y); q.bezierCurveTo(-rw / 2 - 1, y - rh * 0.75, -rw * 0.4, y - rh, -rw * 0.3, y - rh); q.lineTo(rw * 0.3, y - rh); q.bezierCurveTo(rw * 0.4, y - rh, rw / 2 + 1, y - rh * 0.75, rw / 2, y); const n = 16; for (let k = 0; k < n; k++) q.lineTo(rw / 2 - ((k + 0.5) * rw) / n, y + 1.6), q.lineTo(rw / 2 - ((k + 1) * rw) / n, y); q.closePath(); }); K.pc(p, c, { lift: 2, tex: K.tex(), gilt: gi }); K.tint(p, 0, y - rh, 0, y, [[0, '#fffdf0', 0.42], [0.55, '#fffdf0', 0.02], [1, K.pal.shade, 0.28]]); g.save(); g.clip(p); g.strokeStyle = rgba(K.pal.shade, 0.26); g.lineWidth = 0.7; for (let k = -9; k <= 9; k++) { g.beginPath(); g.moveTo(k * rw * 0.034, y - rh); g.quadraticCurveTo(k * rw * 0.052, y - rh * 0.7, k * rw * 0.056, y + 2); g.stroke(); } g.restore(); };
      const y = 14.4 - h; vault(y, w, 15 + lv, M.roof, false); archRow(K, 6 + lv, w * 0.7, y - 4, 2.2, 3.6);
      if (lv) { vault(y - 10 - lv, w * 0.72, 9.5, M.roof2, gilt); archRow(K, 5, w * 0.46, y - 11.6 - lv, 2, 3); }
      if (gilt) { vault(y - 19, w * 0.4, 8, M.roof, true); archRow(K, 3, w * 0.2, y - 20.6, 2, 3); }
      K.line([[-7, 19], [-7, 9]], 1.3, M.wood); K.line([[7, 19], [7, 9]], 1.3, M.wood); K.win(P((p) => arch(p, 0, 13.4, 6.4, 8.4)), 1.4); K.pc(P((p) => poly(p, [[-10, 11.4], [-7, 5.6], [7, 5.6], [10, 11.4]])), M.roof2, { lift: 2, gilt });
      for (const x of [-20, 20]) K.bench(x, 18.6, 10); return { wheel: gilt ? [0, y - 31.4, 6.4, 1] : null };
    },
    mittel(K, lv) {
      const { M } = K, w = 60 + lv * 2, h = 10 + lv * 5, gilt = lv > 1; if (lv) for (const d of [-1, 1]) K.flag(d * (w / 2 + 3), 13, 26 + lv * 6, d);
      const r = K.saddle(0, 14, w, h, 14, { gilt }); for (let q = 0; q <= lv; q++) K.win(many((p) => row(10, w - 8, (x, k) => { if (q || Math.abs(x) > 6) p.rect(x - 1.3, 14 - 6.8 - q * 5.4, 2.6, 3.3); })));
      row(4 + (lv ? 1 : 0), w * 0.74, (x) => { if (gilt && Math.abs(x) < 4) return; K.gab(x, r.eave - 3.6, 6.4, 3.4, 4.2, 3.4, { cast: false, over: 1.2, roof: M.roof2, gilt }); K.win(rect(x - 1.3, r.eave - 6.8, 2.6, 2.8)); });
      K.win(P((p) => arch(p, 0, 14, 6, 7.6)), 1.4);
      if (gilt) { K.gab(0, 13.4, 16, h + 9, 11, 7, { cast: false, gilt }); K.win(P((p) => arch(p, 0, 13.6, 7, 9)), 1.4); archRow(K, 2, 7, 0, 2.6, 5); }
      K.pc(P((p) => poly(p, [[-11, 9.8], [-8.6, 4.8], [8.6, 4.8], [11, 9.8]])), M.roof2, { lift: 2, gilt }); K.line([[-9.4, 19], [-9.4, 10]], 1.1, M.wood); K.line([[9.4, 19], [9.4, 10]], 1.1, M.wood); for (const x of [-21, 21]) K.bench(x, 19.4, 11);
      K.pc(rect(-w * 0.36, r.ridge - 5, 3.6, 8), M.wall2, { lift: 1 }); return { wheel: gilt ? [0, 13.4 - h - 11.4, 5, 1] : null };
    },
    neu(K, lv) {
      const { M } = K, w = 56 + lv * 2, h = 16 + lv * 8, gilt = lv > 1, b = K.box(-3, 14, w, h, 14, { front: M.wall, top: M.sheet, gilt });
      for (let q = 0; q < 2 + lv; q++) { const y = 14 - 9.4 - q * 7.4; K.win(many((p) => row(11, w - 6, (x) => p.rect(x - 4.6, y, 3.2, 3.8)))); K.pc(rect(-3 - w / 2 - 0.6, y + 4.6, w + 1.2, 1.3), M.wall2, { lift: 0.8 }); }
      K.pc(rect(-12, 3.6, 18, 10.4), M.roof2, { lift: 0.6, tex: K.tex(0.24, 'wellpappe') }); K.win(rect(-9, 6.6, 12, 7.4), 1.4); K.pc(P((p) => poly(p, [[-17, 8], [-14, 3], [9, 3], [12, 8]])), M.sheet2, { lift: 2.2, gilt }); K.line([[-15, 19], [-15, 8]], 1, M.stone); K.line([[10, 19], [10, 8]], 1, M.stone); for (const x of [-24, 19]) K.bench(x, 19.4, 10);
      K.box(12, b.top - 2, 11, 4, 5, { front: M.wall2, cast: false }); if (lv) { K.box(-15, b.top - 1.4, 18, 7, 3, { front: M.dark, top: M.stone, cast: false, gilt }); K.win(many((p) => { for (let k = 0; k < 5; k++) p.rect(-22 + k * 3.1, b.top - 6.4, 2, 3.4); })); for (const x of [-w / 2 - 1, w / 2 + 1]) K.flag(x, b.top - 1, 11, x < 0 ? -1 : 1, 8); }
      return { wheel: gilt ? [3, b.top - 9, 6.6, 1] : null };
    },
  },
  heilhaus: {
    // Kräuterzelt: runde Haube unter großen Blättern
    stamm(K, lv) {
      const { M } = K, R = 18 + lv * 1.6, h = 17 + lv * 4, gilt = lv > 1; K.cast(-R, R, 9, 26, 0.26); if (lv) for (const d of [-1, 1]) K.flag(d * 24, 9, 24 + lv * 4, d, 8);
      const fan = (y, l, n, sp, c) => { for (let k = 0; k < n; k++) { const o = k % 2 ? -Math.ceil(k / 2) : Math.ceil(k / 2), a = -Math.PI / 2 + o * sp; K.leaf(Math.cos(a) * 3, y + 2, l - Math.abs(o) * 1.6, a, Math.abs(o) % 2 ? M.leaf2 : c); } };
      K.dome(0, 9, R, h, M.wall, { ribs: 4, gilt }); K.win(P((p) => { p.moveTo(-5.4, 13.6); p.quadraticCurveTo(-4, 2, 0, -1.6); p.quadraticCurveTo(4, 2, 5.4, 13.6); p.closePath(); }), 1.8); K.win(many((p) => { for (const u of [-11, 11]) hole(p, 'auge', u, 6, 1.5, 0); }));
      for (const d of [-1, 1]) for (let k = 0; k < 2 + (lv ? 1 : 0); k++) K.leaf(d * (R * 0.2 + k * 3), 9 - h * (0.98 - k * 0.14), 17 + lv * 1.5 - k * 2, Math.PI / 2 - d * (0.78 + k * 0.32), k % 2 ? M.leaf2 : M.leaf, 0.26);
      fan(9 - h, 13 + lv * 3, 5 + lv * 2, 0.42, M.leaf); for (const d of [-1, 1]) { K.line([[d * 22, 14], [d * 22, 4], [d * 29, 4], [d * 29, 14]], 1, M.wood); for (let k = 0; k < 3; k++) K.leaf(d * 22 + d * (1.4 + k * 2.2), 4.4, 5.4, Math.PI / 2, k % 2 ? M.leaf2 : M.leaf, 0.24); }
      return { wheel: gilt ? [0, 4 - h, 5.6, 1] : null };
    },
    // Spital: Haus mit Säulengang und Kräutergarten
    mittel(K, lv) {
      const { M } = K, gilt = lv > 1, h = 11 + lv * 4; if (lv) for (const d of [-1, 1]) K.flag(d * 28, 4, 24 + lv * 4, d, 8);
      K.saddle(2, 3, 46, h, 11, { gilt }); K.win(many((p) => row(7, 38, (x) => arch(p, x + 2, -2 - (lv ? 3 : 0), 2.8, 4.6))));
      K.gab(-15, 7, 17, h + 5 + lv * 2, 9, 8, { gilt, roof: M.roof2 }); K.win(P((p) => arch(p, -15, 6.8, 6.4, 8.6)), 1.4); if (!gilt) K.win(oval(-15, -h - 5, 2)); else archRow(K, 2, 7, -6, 2.4, 4.6);
      K.pc(sheetPath('mittel', 8, 14, 21, 8.4, 4), '#b9b59f', { lift: 1 }); for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) { const x = -7 + k * 6 + q * 2, y = 12.4 + q * 6; for (const a of [-2.2, -0.9, -1.57]) K.leaf(x, y + 1, 5.2 + lv * 0.6, a, (k + q) % 2 ? M.leaf : M.leaf2); }
      if (lv) { K.line([[11, 9], [11, -1], [27, -1], [27, 9]], 1.2, M.wood); for (let k = 0; k < 6; k++) K.leaf(11 + k * 3.1, -1.6, 6, 0.4 + (k % 2) * 1.6, k % 2 ? M.leaf : M.leaf2); }
      return { wheel: gilt ? [-15, -h - 9.6, 5, 1] : null };
    },
    // Klinik: heller Kasten mit leuchtendem Dachkreis
    neu(K, lv) {
      const { M, g } = K, gilt = lv > 1, h = 13 + lv * 7, b = K.box(-3, 12, 44, h, 22, { front: '#f3f0e8', top: M.sheet, gilt });
      for (let q = 0; q <= lv; q++) K.win(many((p) => row(8, 36, (x) => { if (q || Math.abs(x) > 6) p.rect(x - 4.6, 12 - 9 - q * 7.2, 3.6, 3.8); }))); K.win(rect(-7.4, 3.4, 9, 8.6), 1.4); K.pc(rect(-10.5, 1.2, 15, 2.4), M.sheet2, { lift: 1.6, gilt });
      const y = b.top - 5.2, ring = (r, k) => P((p) => { p.ellipse(2, y, r, r * 0.42, 0, 0, TAU); p.moveTo(2 + r * k, y); p.ellipse(2, y, r * k, r * 0.42 * k, 0, 0, TAU, true); }); K.pc(oval(2, y, 15.5, 6.2), M.wall2, { lift: 0.8 }); if (K.lit) { K.win(ring(13.2, 0.7), 1.2); } else K.pc(ring(13.2, 0.7), M.stone, { lift: 0 });
      for (const [x, yy, s] of [[-27, 15, 1], [20, 16, 1.1], [26, 13, 0.9]]) { K.box(x, yy, 6 * s, 3.4, 3, { front: M.wall2, cast: false }); for (const a of [-2.3, -0.8, -1.57, -1.95, -1.2]) K.leaf(x + 0.6, yy - 3.6, 8.4 * s + lv, a, a < -1.6 ? M.leaf2 : M.leaf); }
      if (lv) { for (const x of [-22, 17]) { for (const a of [-2.4, -0.7, -1.57]) K.leaf(x, b.top - 1, 7 + lv, a, M.leaf); } K.flag(-24.5, b.top, 16, -1, 8); K.flag(27, b.top - 8, 14, 1, 8); }
      return { wheel: gilt ? [2, y, 8.6, 0.42] : null };
    },
  },
  warte: {
    // Ausguck auf Stelzen
    stamm(K, lv) {
      const { M } = K, H = [28, 40, 52][lv], gilt = lv > 1; K.cast(-7, 7, 6, H + 12, 0.3);
      for (const [x, y, t] of [[-6, -1, -4], [6, -1, 4]]) K.line([[x * 1.6, y], [t, -H]], 1.7, tone(M.wood, K.pal.shade, 0.25)); for (const d of [-1, 1]) K.line([[d * 12, 8], [d * 7, -H]], 2.1, M.wood);
      for (let q = 0; q <= lv; q++) { const y = -H * (0.3 + q * 0.24), u = 12 - 5 * (0.3 + q * 0.24); K.line([[-u, y], [u, y - 1]], 1.1, M.roof2); }
      for (const x of [-2.2, 2.2]) K.line([[x, 10], [x * 0.8, -H]], 0.8, M.roof2); for (let y = 7; y > -H; y -= 4.4) K.line([[-2, y], [2, y]], 0.7, M.roof2);
      K.cyl(0, -H + 2, 12.5, 3, M.wall2, { top: M.sheet2, gilt }); K.cyl(0, -H, 9, 9, M.wall); K.win(many((p) => row(4, 11, (x) => p.rect(x - 1.2, -H - 4.6, 2.4, 4.6)))); K.cone(0, -H - 8, 14, 13, M.roof, { gilt }); K.cone(0, -H - 13.5, 8, 9, M.roof2, { n: 5 });
      if (lv) for (const d of [-1, 1]) K.flag(d * 12, -H, 13, d, 8); return { sweep: [0, -H - 2.4, 1], wheel: gilt ? [0, -H - 27, 6.4, 1] : null };
    },
    // Glockenturm mit offener Stube
    mittel(K, lv) {
      const { M, g } = K, H = [27, 38, 48][lv], gilt = lv > 1; K.cyl(0, 9, 15, 2.6, M.stone, { gilt }); K.box(-2, 7, 17, H, 11, { front: M.wall, top: M.sheet2 });
      K.win(P((p) => arch(p, -2, 7, 5.6, 8)), 1.2); for (let q = 0; q <= lv; q++) K.win(rect(-3.1, -8 - q * 9, 2.2, 5)); const y = 7 - H;
      K.box(-2, y + 0.6, 20, 2.4, 13, { front: M.sheet, cast: false, gilt }); K.box(-2, y - 1.8, 17, 12, 11, { front: M.wall, cast: false }); K.win(P((p) => arch(p, -2, y - 2, 10.4, 10.4)), 1.8); K.pc(P((p) => { p.moveTo(-5.4, y - 4); p.quadraticCurveTo(-4.2, y - 5, -4, y - 8.4); p.quadraticCurveTo(-2, y - 11, 0, y - 8.4); p.quadraticCurveTo(0.2, y - 5, 1.4, y - 4); p.closePath(); }), M.gold, { lift: 1 });
      K.cone(1, y - 13.6, 13, 17 + lv * 2, M.roof, { n: 4, gilt, ry: 3 }); K.pc(oval(1, y - 31.6 - lv * 2, 1.7), M.gold, { lift: 0.5 }); if (lv) for (const d of [-1, 1]) K.flag(d * 11.4, y, 14, d, 8);
      return { sweep: [-2, y - 7, 1], wheel: gilt ? [-2, 7 - H * 0.42, 5.6, 1] : null };
    },
    // Sendemast mit Schüsseln und Kanzel
    neu(K, lv) {
      const { M } = K, H = [44, 58, 70][lv], gilt = lv > 1; K.box(-1, 9, 24, 6, 13, { front: M.roof2, top: M.sheet2, tex: 'wellpappe', gilt }); K.win(many((p) => row(5, 16, (x) => p.rect(x - 2, 5, 2.2, 2.2)))); K.cast(-2, 2, 2, H, 0.32);
      const at = (t, d) => [d * (8 - 6.2 * t), 2 - H * t], n = 5 + lv; for (let k = 0; k < n; k++) for (const d of [-1, 1]) K.line([at(k / n, d), at((k + 1) / n, -d)], 0.75, M.stone); for (const d of [-1, 1]) K.line([at(0, d), at(1, d)], 1.5, M.wall2);
      const y = 2 - H * 0.62; K.box(-1, y + 2, 17, 6.6, 8, { front: M.wall, cast: false, gilt }); K.win(rect(-7.6, y - 2.6, 13, 2.8));
      const dish = (x, yy, r, d) => { K.pc(P((p) => p.ellipse(x, yy, r * 0.62, r, d * 0.5, 0, TAU)), M.sheet, { lift: 1.4 }); K.pc(P((p) => p.ellipse(x + d * 0.8, yy - 0.3, r * 0.42, r * 0.74, d * 0.5, 0, TAU)), M.wall2, { lift: 0 }); K.line([[x, yy], [x + d * r * 0.9, yy - r * 0.5]], 0.7, M.dark); };
      dish(-7, 2 - H * 0.36, 5, -1); dish(8.5, 2 - H * 0.46, 4.4, 1); if (lv) { dish(8, 2 - H * 0.8, 4.6, 1); dish(-6.4, 2 - H * 0.86, 3.8, -1); for (const d of [-1, 1]) K.flag(d * 11, 3, 14 + lv * 3, d, 7); }
      K.line([[0, 2 - H], [0, -6 - H]], 1.2, M.dark); if (!gilt) K.win(oval(0, -7 - H, 2), 0.8); return { sweep: [0, y - 1, 1], wheel: gilt ? [0, -9 - H, 6.6, 1] : null };
    },
  },
  speicher: {
    // Vorratskorb: runder Bauch, Klappdeckel, Licht im Inneren
    stamm(K, lv) {
      const { M, g } = K, gilt = lv > 1; if (lv) for (const d of [-1, 1]) K.flag(d * 21, 5, 24 + lv * 5, d, 8);
      const pot = (x, y, r, h, gi) => {
        K.cast(x - r * 0.8, x + r * 0.8, y, h, 0.28); const p = P((q) => { q.moveTo(x - r * 0.55, y); q.bezierCurveTo(x - r * 1.25, y - h * 0.3, x - r * 1.1, y - h * 0.85, x - r * 0.68, y - h); q.lineTo(x + r * 0.68, y - h); q.bezierCurveTo(x + r * 1.1, y - h * 0.85, x + r * 1.25, y - h * 0.3, x + r * 0.55, y); q.quadraticCurveTo(x, y + r * 0.3, x - r * 0.55, y); q.closePath(); });
        K.pc(p, M.wall, { lift: 2, tex: K.tex() }); g.save(); g.clip(p); for (let k = 0; k < 6; k++) { const yy = y - h * (0.08 + k * 0.17); g.strokeStyle = k === 2 || k === 4 ? (gi ? K.gold : K.N(M.roof)) : rgba(K.pal.shade, 0.24); g.lineWidth = k === 2 || k === 4 ? 2 : 0.8; g.beginPath(); g.moveTo(x - r * 1.3, yy); g.quadraticCurveTo(x, yy + r * 0.44, x + r * 1.3, yy); g.stroke(); } g.restore(); K.tint(p, x - r, 0, x + r, 0, [[0, '#fffdf4', 0.36], [0.45, '#fffdf4', 0], [1, K.pal.shade, 0.38]]);
        K.win(oval(x, y - h, r * 0.68, r * 0.24), 1); K.pc(P((q) => q.ellipse(x + r * 0.3, y - h - r * 0.42, r * 0.86, r * 0.3, -0.42, 0, TAU)), M.roof2, { lift: 1.6, gilt: gi, tex: K.tex() }); K.pc(oval(x + r * 0.22, y - h - r * 0.62, r * 0.13), M.wood, { lift: 0.5 });
      };
      if (lv) pot(-14, 7, 9 + lv, 15 + lv * 3, gilt); if (gilt) pot(15, 6, 10, 19, gilt); pot(1, 14, 15 + lv, 24 + lv * 4, gilt); K.win(many((p) => { for (const u of [-6, 0, 6]) hole(p, 'dreieck', 1 + u, 4 - lv, 1.5, -Math.PI / 2); })); for (const [x, y] of [[-17, 17], [18, 18]]) { K.rock(x, y, 7, 6, x + 30, M.wall2); }
      return { wheel: gilt ? [1, -31, 5.8, 1] : null };
    },
    // Zehntscheune: Mansarddach, großes Tor, Kranbalken
    mittel(K, lv) {
      const { M } = K, gilt = lv > 1, w = 36 + lv * 2, h = 13 + lv * 3, y = 13; if (lv) { for (const d of [-1, 1]) K.flag(d * 25, 9, 26 + lv * 5, d, 8); K.saddle(-22, 12, 15, 7 + lv, 6, { roof: M.roof2 }); K.win(rect(-24, 7, 4, 4)); }
      K.cast(-w / 2, w / 2 + 8, y, h + 14); const ap = y - h - 17, r = w / 2, sh = [[r + 2.6, y - h + 1.5], [r * 0.66, y - h - 10], [0, ap - 1]], ox = 9, oy = -8;
      K.pc(P((p) => poly(p, [[r, y], [r + ox, y + oy], [r + ox, y - h + oy], [r, y - h]])), tone(M.wall, K.pal.shade, 0.4), { lift: 0 }); for (let k = 0; k < 2; k++) { const q = P((p) => poly(p, [sh[k], [sh[k][0] + ox, sh[k][1] + oy], [sh[k + 1][0] + ox, sh[k + 1][1] + oy], sh[k + 1]])); K.pc(q, tone(M.roof2, k ? '#fffdf0' : K.pal.shade, k ? 0.16 : 0.12), { lift: 0.6, tex: K.tex(), gilt }); }
      const f = P((p) => poly(p, [[-r, y], [-r, y - h], [-r * 0.66, y - h - 9.6], [0, ap], [r * 0.66, y - h - 9.6], [r, y - h], [r, y]])); K.pc(f, M.wall, { lift: 0.8, tex: K.tex() }); K.tint(f, -r, 0, r, 0, [[0, '#fffdf4', 0.25], [0.5, '#fffdf4', 0], [1, K.pal.shade, 0.22]]);
      for (const d of [-1, 1]) { K.line([[d * (r + 2.4), y - h + 1.6], [d * r * 0.68, y - h - 9.8], [0, ap - 0.8]], 2.2, gilt ? M.gold : M.roof2); K.line([[d * r * 0.92, y], [d * r * 0.92, y - h]], 1, M.wood); } K.line([[-r, y - h], [r, y - h]], 1, M.wood);
      K.win(P((p) => arch(p, 0, y, 15, 14 + lv)), 2.4); for (const d of [-1, 1]) K.pc(P((p) => poly(p, [[d * 7.6, y], [d * 13.4, y + 2.6], [d * 13.4, y - 10.6 - lv], [d * 7.6, y - 13 - lv]])), M.wood, { lift: 1.4 });
      if (!gilt) K.win(P((p) => arch(p, 0, y - h - 5, 5, 6))); K.line([[0, ap + 3.6], [0, ap + 3.6]], 2.4, M.wood); for (const [x, yy] of [[-15, 18], [-10, 20], [17, 19]]) K.pc(P((p) => { p.moveTo(x - 3.4, yy); p.quadraticCurveTo(x - 4, yy - 6, x - 1, yy - 6.6); p.lineTo(x + 1, yy - 6.6); p.quadraticCurveTo(x + 4, yy - 6, x + 3.4, yy); p.closePath(); }), '#d6c5a2', { lift: 1.2 });
      return { wheel: gilt ? [0, y - h - 7, 5.8, 1] : null };
    },
    // Stiftung: Tresorschachtel mit runder Tür und Einwurfschlitz
    neu(K, lv) {
      const { M, g } = K, gilt = lv > 1, w = 36, h = 25 + lv * 5, y = 14; if (lv) { K.box(-19, 12, 16, 15 + lv * 3, 11, { front: M.roof2, top: M.sheet, tex: 'wellpappe' }); K.win(rect(-25, 1 - lv * 3, 10, 1.8)); K.flag(-24, -3 - lv * 3, 14, -1, 8); }
      const b = K.box(1, y, w, h, 16, { front: M.wall2, top: M.sheet, gilt }); g.strokeStyle = K.N(tone(M.wall2, '#ffffff', 0.5)); g.lineWidth = 1; g.strokeRect(1 - w / 2 + 2.4, y - h + 2.4, w - 4.8, h - 4.8); K.dots(many((p) => { for (const u of [-1, 1]) for (const v of [0, 1]) hole(p, 'punkt', 1 + u * (w / 2 - 4.6), y - 4.6 - v * (h - 9.2), 0.95, 0); }));
      const cy = y - h / 2, r = 9.4 + lv * 0.8; K.pc(oval(1, cy, r + 2.6), M.dark, { lift: 1.6 }); K.win(oval(1, cy, r + 0.8), 1.4); K.pc(oval(1, cy, r - 1.2), M.wall, { lift: 1.8, gilt }); if (!gilt) { for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU - 0.5; K.line([[1, cy], [1 + Math.cos(a) * 5.4, cy + Math.sin(a) * 5.4]], 1.7, M.dark); } K.pc(oval(1, cy, 2.4), M.stone, { lift: 0.6 }); }
      K.win(P((p) => poly(p, [[-6, b.top - 2.6], [-4.6, b.top - 4.4], [14, b.top - 4.4], [12.6, b.top - 2.6]]))); K.pc(P((p) => poly(p, [[0, b.top - 3.4], [1, b.top - 11], [9, b.top - 11.6], [8, b.top - 3.4]])), M.sheet, { lift: 1.2 }); if (lv) K.flag(20, b.top - 4, 14, 1, 8);
      return { wheel: gilt ? [1, cy, 8.4, 1] : null };
    },
  },
  schule: {
    // Geschichtenkreis: Stufen aus Baumstämmen vor der Erzählwand
    stamm(K, lv) {
      const { M, g } = K, n = 2 + lv, gilt = lv > 1, y = -8 - n * 5; for (const d of [-1, 1]) K.line([[d * 15, 0], [d * 14, y - 16]], 1.8, M.wood); K.pc(P((p) => { p.moveTo(-13, y - 14); p.quadraticCurveTo(0, y - 11.6, 13, y - 14); p.lineTo(12, y + 5); p.quadraticCurveTo(0, y + 7, -12, y + 5); p.closePath(); }), M.sheet, { lift: 2, gilt, tex: K.tex() }); if (!gilt) K.win(many((p) => { hole(p, 'punkt', -6, y - 5, 2.4, 0); hole(p, 'welle', 3, y - 2, 1.5, Math.PI / 2); hole(p, 'dreieck', 5, y - 7.4, 1.8, -Math.PI / 2); }));
      amphi(K, n, M.wall2, M.roof2, (rx, ry, yy, q) => { const m = 7 + q * 2; for (let k = 0; k <= m; k++) { const a = Math.PI + (k / m) * Math.PI; g.strokeStyle = rgba(K.pal.shade, 0.3); g.lineWidth = 0.7; g.beginPath(); g.moveTo(Math.cos(a) * (rx + 3), yy + Math.sin(a) * (ry + 2)); g.lineTo(Math.cos(a) * (rx - 3), yy + Math.sin(a) * (ry - 2.4)); g.stroke(); } });
      if (lv) for (const d of [-1, 1]) K.flag(d * (17 + n * 5), 5, 23 + lv * 4, d, 8); K.rock(0, 15, 15, 7, 3, M.stone); K.book(0, 12, 19, 10); return { page: [0, 12, 9.5, 10], wheel: gilt ? [0, y - 4, 7, 1] : null };
    },
    // Skriptorium: Säulengang im Halbrund, großes Buch auf dem Pult
    mittel(K, lv) {
      const { M } = K, n = 2 + (lv ? 1 : 0), gilt = lv > 1, R = 28, m = 7, top = -3 - n * 3.4, h = 12 + lv * 3; const pos = Array.from({ length: m }, (_, k) => { const a = Math.PI + (k / (m - 1)) * Math.PI; return [Math.cos(a) * R, top + 6 + Math.sin(a) * 13]; });
      K.win(P((p) => { p.moveTo(pos[0][0], pos[0][1]); pos.forEach((q) => p.lineTo(q[0], q[1] - h)); [...pos].reverse().forEach((q) => p.lineTo(...q)); p.closePath(); }), 2.6); for (const [x, y] of pos) { K.wall(x, y + 1, 3, h, M.wall); } const roof = P((p) => { pos.forEach(([x, y], i) => (i ? p.lineTo(x * 1.08, y - h + 1.4) : p.moveTo(x * 1.08, y - h + 1.4))); [...pos].reverse().forEach(([x, y]) => p.lineTo(x * 0.95, y - h - 6.4)); p.closePath(); }); K.pc(roof, M.roof, { lift: 2, tex: K.tex(), gilt }); K.tint(roof, -R, 0, R, 0, [[0, '#fffdf0', 0.36], [0.5, '#fffdf0', 0.04], [1, K.pal.shade, 0.24]]);
      if (lv) for (const d of [-1, 1]) { K.cyl(d * 31, 6, 5, 20 + lv * 5, M.wall); K.win(P((p) => arch(p, d * 31, -3, 2.6, 6))); K.cone(d * 31, -13.4 - lv * 5, 6.6, 10, M.roof2, { n: 4, gilt }); }
      amphi(K, n, M.stone, M.sheet2); K.pc(P((p) => poly(p, [[-5, 19], [-3.4, 9], [3.4, 9], [5, 19]])), M.wood, { lift: 1.6 }); K.book(0, 12, 21, 11); return { page: [0, 12, 10.5, 11], wheel: gilt ? [0, top - 6 - h - 8, 6.6, 1] : null };
    },
    // Akademie: Hörsaalstufen mit Leinwand
    neu(K, lv) {
      const { M, g } = K, n = 2 + lv, gilt = lv > 1, y = -8 - n * 4.6; K.box(-1, y + 8, 34, 25, 5, { front: M.dark, top: M.stone, cast: false, gilt }); K.win(rect(-14.6, y - 14, 27, 16), 2); if (K.lit && !gilt) { g.fillStyle = K.L.deep; for (const [x, w, q] of [[-11, 9, 0], [-11, 14, 1], [-11, 6, 2]]) g.fillRect(x, y - 10.6 + q * 3.8, w, 1.7); g.fill(oval(7.4, y - 5.4, 3)); }
      amphi(K, n, M.wall2, M.wall, (rx, ry, yy, q) => { const m = 6 + q * 2; for (let k = 0; k < m; k++) { const a = Math.PI + ((k + 0.5) / m) * Math.PI; K.pc(rect(Math.cos(a) * rx - 1.3, yy + Math.sin(a) * ry - 2.2, 2.6, 2.4), M.roof2, { lift: 0.6, edge: 0.25 }); } });
      if (lv) for (const d of [-1, 1]) K.flag(d * (17 + n * 5), 5, 23 + lv * 4, d, 8); K.box(-1, 17, 12, 6, 5, { front: M.roof2, tex: 'wellpappe', cast: false }); K.book(0, 11, 19, 10); return { page: [0, 11, 9.5, 10], wheel: gilt ? [-1, y - 6, 7, 1] : null };
    },
  },
};

// ---------- Thron: Treppe aus gestapelten Bögen, wächst in sechs Stufen (0 = eben errichtet) ----------
export const throneStep = (p) => (p == null ? 0 : Math.min(5, 1 + Math.floor(p / 20)));
export function throne(K, st) {
  const { M, ep, g } = K, n = 3 + st, H = 4.4, q0 = 0.6, rx = (q) => 48 - (q * 30) / (n - 1), y = (q) => 10 - q * H;
  for (let q = 0; q < n; q++) K.slab(0, y(q), rx(q), rx(q) * q0, H, q % 2 ? M.sheet2 : M.sheet, { gilt: q === n - 1 || (st > 2 && q === 0) || st > 4, seed: q + 5 });
  for (let q = 0; q < n - 1; q++) { // Mitteltreppe mit Lichtpunkten
    const a = y(q) + rx(q) * q0 * 0.98, b = y(q + 1) + rx(q + 1) * q0 * 0.98, w = 13 - q * 0.7; K.pc(P((p) => poly(p, [[-w / 2 - 0.8, a], [w / 2 + 0.8, a], [w / 2, b], [-w / 2, b]])), M.sheet, { lift: 0.8 }); g.fillStyle = rgba(K.pal.shade, 0.2); for (let k = 1; k < 4; k++) g.fillRect(-w / 2 - 0.4, a + ((b - a) * k) / 4, w + 0.8, 0.7);
    K.dots(many((p) => { for (const d of [-1, 1]) hole(p, 'punkt', d * (w / 2 + 3), (a + b) / 2, 1.2, 0); const m = 5 + (n - q) * 2; if (q < st) for (let k = 0; k < m; k++) { const t = ((k + 0.5) / m) * Math.PI, x = Math.cos(t) * rx(q) * 0.94; if (Math.abs(x) > 11) hole(p, 'punkt', x, y(q) + Math.sin(t) * rx(q) * q0 * 0.93, 0.8, 0); } }));
  }
  const b = y(n - 1) + 3, h = 17 + st * 4.4; let top = b - h;
  if (ep === 'stamm') { // Himmelsstein, zuletzt schwebend
    for (const d of [-1, 1]) if (st) { K.rock(d * 13, b + 2, 6, 9 + st * 2.4, d + 9, M.stone, st > 3); if (st > 2) K.rock(d * 8.6, b - 1, 5, 14 + st * 2, d + 19); }
    const f = st > 3 ? 5 : 0; if (f) K.win(oval(0, b, 9, 3.4), 1.6); K.rock(0, b - f, 15 + st, h, 5, '#c9c0ba', st > 1); K.win(P((p) => poly(p, [[-1, b - f - h * 0.9], [1.6, b - f - h * 0.62], [-0.2, b - f - h * 0.5], [2, b - f - h * 0.12], [-2.2, b - f - h * 0.46], [-0.6, b - f - h * 0.58]])), 0.8); top -= f;
  } else if (ep === 'mittel') { // Hoher Stuhl
    const w = 15 + st * 0.8; if (st > 1) for (const d of [-1, 1]) { K.cyl(d * 14, b + 2, 2.6, 13 + st * 3, M.wall, { gilt: true }); K.win(oval(d * 14, b - 13 - st * 3, 2.2, 2.8), 1); }
    K.pc(P((p) => { p.moveTo(-w / 2, b); p.lineTo(-w / 2, b - h * 0.6); p.quadraticCurveTo(-w / 2, b - h * 0.86, 0, b - h); p.quadraticCurveTo(w / 2, b - h * 0.86, w / 2, b - h * 0.6); p.lineTo(w / 2, b); p.closePath(); }), M.roof2, { lift: 2.4, gilt: true, tex: K.tex() }); K.win(many((p) => { arch(p, 0, b - 7, 5.4, h * 0.56); for (const d of [-1, 1]) for (let k = 0; k < 2 + st; k++) hole(p, 'punkt', d * (w / 2 - 2), b - 6 - k * 3.4, 0.8, 0); }), 1);
    K.box(-0.6, b + 3, w + 3, 7, 5, { front: M.wall, top: K.lit ? '#f7e9c9' : M.sheet, cast: false, gilt: st > 0 }); for (const d of [-1, 1]) K.pc(rect(d * (w / 2 + 0.4) - 1.6, b - 9, 3.2, 12), M.wood, { lift: 1.2 });
  } else { // Weltbühne: Traverse, Leinwand, Türme
    const w = 26 + st * 1.4; for (const d of [-1, 1]) { K.box(d * (w / 2 + 3), b + 3, 5, 8 + st * 3.4, 4, { front: M.dark, top: M.stone, cast: false }); K.win(many((p) => { for (let k = 0; k <= st; k++) p.arc(d * (w / 2 + 3), b - 0.6 - k * 3, 1.1, 0, TAU), p.closePath(); })); }
    K.box(-1, b + 2, w, h * 0.72, 5, { front: M.wall2, top: M.sheet, cast: false, gilt: st > 1 }); K.win(rect(-1 - w / 2 + 2.4, b + 4 - h * 0.72, w - 4.8, h * 0.72 - 4.6), 2); for (const d of [-1, 1]) K.pc(P((p) => poly(p, [[d * 4 - 1.4, b + 1.6], [d * 4 - 1, b - 2.6], [d * 4 + 1, b - 2.6], [d * 4 + 1.4, b + 1.6]])), M.dark, { lift: 0.6 });
    g.lineWidth = 2; g.strokeStyle = st > 1 ? K.gold : K.N(M.stone); g.beginPath(); g.ellipse(0, b + 2 - h * 0.72, w / 2 + 2, h * 0.3, 0, Math.PI, 0); g.stroke();
  }
  const r = 5 + st * 1.7; return { wheel: st > 1 ? [0, top - r - 1, r, 1] : null, double: st > 3, sheets: st > 3 ? [0, top + 8, 27, st] : null, head: [0, top] };
}
