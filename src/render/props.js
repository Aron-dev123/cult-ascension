// Requisiten: einmal gebackene Papierteile für Zeichen am Ort (marks.js), Fundorte und Effekte (particles.js).
// Alle Farben aus palette.js; night wählt die abgedunkelte Fassung. Ursprung ist der Fußpunkt, wenn nichts anderes steht.
import { PALETTES, LIGHT, WEAR, CRAFT, FIELD, PLIGHT, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, piece, P, poly, shadow, noShadow } from './paper.js';
import { kit, oval, rect, arch, sheetPath } from './works.js';
import { Store } from './figures.js';
import { hole, patternOf, HOLE_KIND } from './patterns.js';
import { hash2 } from '../core/rng.js';

export const GOLD = '#ffcf4a';
const store = new Store(1.6e6);
export const clearProps = () => store.clear();
const once = (key, make) => store.get(key) ?? store.set(key, make());
// Teil in Baustoffen der Epoche, das Licht in der angegebenen Farbe
const part = (id, ep, night, hw, hh, draw, color = GOLD, scale = 4) => once(`${id}|${ep}|${night ? 1 : 0}|${color}`, () => bake(hw, hh, scale, (g, S) => draw(kit(g, S, ep, cultLight(color), { night, lit: true, dim: 0.42, warm: 0.12 }), g, S)));
const disk = (g, S, L, x, y, r, n = 9) => { piece(g, S, oval(x, y, r), L.paper, { lift: 1, shade: L.cut, light: '#fff6d8', edge: 0.5 }); const q = new Path2D(); for (let k = 0; k < n; k++) hole(q, 'punkt', x + Math.cos((k / n) * TAU) * r * 0.66, y + Math.sin((k / n) * TAU) * r * 0.66, r * 0.12, 0); hole(q, 'punkt', x, y, r * 0.24, 0); g.fillStyle = L.cut; g.save(); g.translate(-0.25, -0.35); g.fill(q); g.restore(); g.fillStyle = L.core; g.fill(q); };

// ---------- Fundort: aufgeschnittener Boden, darin die Beute ----------
export const treasure = (ep, kind, night) => part(`fund-${kind}`, ep, night, 34, 40, (K, g, S) => {
  const { M, L } = K, y = 14;
  K.pc(sheetPath(ep, 0, y, 30, 16, 5), M.sheet2, { lift: 2.4 }); K.pc(sheetPath(ep, 0, y, 25, 12.6, 8), M.sheet, { lift: 1 });
  const pit = sheetPath(ep, 0, y, 19, 9, 3); g.fillStyle = K.N(M.dark); g.fill(pit); g.save(); g.clip(pit); shadow(g, S, 0, 0, 7, LIGHT.lamp, 1); g.fillStyle = LIGHT.lamp; g.fill(oval(0, y + 4, 13, 5)); noShadow(g); g.restore();
  if (kind === 'einfluss') { // gelochte Sonnenscheibe, halb aus dem Boden gezogen
    const rays = new Path2D(); for (let k = 0; k < 11; k++) { const a = Math.PI + (k / 10) * Math.PI; hole(rays, 'keil', Math.cos(a) * 22, -3 + Math.sin(a) * 22, k % 2 ? 1.8 : 2.8, a); } g.save(); g.translate(-0.5, -0.7); g.fillStyle = L.cut; g.fill(rays); g.restore(); shadow(g, S, 0, 0, 3, L.core, 0.9); g.fillStyle = L.core; g.fill(rays); noShadow(g);
    g.save(); g.beginPath(); g.rect(-40, -60, 80, 60 + y + 3); g.clip(); disk(g, S, L, 0, -1, 16, 12); g.lineWidth = 1.2; g.strokeStyle = K.gold; g.stroke(oval(0, -1, 16)); g.restore();
  } else {
    if (ep === 'stamm') { K.cyl(0, y, 14, 14, M.wall2); for (const q of [4, 9]) K.line([[-13.6, y - q + 2], [-6, y - q + 5], [6, y - q + 5], [13.6, y - q + 2]], 1, M.roof2); } else if (ep === 'mittel') { K.box(-2, y + 3, 26, 13, 12, { front: M.roof2, top: M.dark, tex: 'faser' }); K.pc(rect(-15, y - 6, 26, 2), M.gold, { lift: 0 }); K.pc(rect(-4.4, y - 7, 5, 6), M.gold, { lift: 0.8 }); } else { K.box(-2, y + 3, 26, 14, 12, { front: M.roof2, top: M.dark, tex: 'wellpappe' }); K.pc(rect(-4.4, y - 11, 5, 14), M.sheet, { lift: 0.4 }); }
    // Gaben: Früchte, Blätter und Scheiben quellen heraus
    for (const [x, u, r, c] of [[-7.6, -2, 4.6, '#c98a5a'], [6.8, -2.4, 4.8, '#b7705c'], [-1, -5.4, 5.2, M.gold], [-4.4, 0.6, 3.6, M.gold], [3.2, 0.4, 3.8, '#d8b06a'], [9.8, 1.2, 3, M.gold]]) K.pc(oval(x, u, r), c, { lift: 1.2 });
    K.leaf(-5, -7, 9, -2.1, M.leaf); K.leaf(3, -8, 9, -1.1, M.leaf2);
  }
});
// Goldener Wimpel über dem Fundort, hängt an der Stange bei (0, 0) und weht nach rechts
export const pennant = (kind) => once(`wimpel${kind}`, () => bake(17, 11, 4, (g, S) => { const L = cultLight(GOLD); piece(g, S, P((p) => poly(p, [[-15, -8], [15, -4.6], [9.4, 0], [15, 4.6], [-15, 8]])), L.paper, { lift: 1.4, shade: L.cut, light: '#fff6d8', edge: 0.6 }); const q = new Path2D(); if (kind === 'gaben') { q.moveTo(-11, -1.6); q.lineTo(1, -1.6); q.quadraticCurveTo(-0.6, 4.6, -5, 4.6); q.quadraticCurveTo(-9.4, 4.6, -11, -1.6); hole(q, 'blatt', -5, -4.2, 1.3, -Math.PI / 2); } else { for (let k = 0; k < 8; k++) hole(q, 'punkt', -5 + Math.cos((k / 8) * TAU) * 4.4, Math.sin((k / 8) * TAU) * 4.4, 1, 0); hole(q, 'punkt', -5, 0, 2, 0); } g.save(); g.translate(-0.4, -0.5); g.fillStyle = L.cut; g.fill(q); g.restore(); g.fillStyle = L.core; g.fill(q); }));

// ---------- Zeichen am Ort ----------
// Volle Speicher: Körbe, Garben, Päckchen
export const plenty = (ep, night) => part('fuelle', ep, night, 17, 19, (K, g) => {
  const { M } = K, y = 11; K.pc(sheetPath(ep, 0, y, 14.4, 6.4, 4), M.sheet, { lift: 1.6 }); g.fillStyle = rgba(K.pal.shade, 0.3); g.beginPath(); g.ellipse(2, y + 1.4, 10, 3.2, 0, 0, TAU); g.fill();
  if (ep === 'stamm') { K.cyl(0, y, 8.6, 8, M.wall2); K.line([[-8.4, y - 4], [0, y - 1.6], [8.4, y - 4]], 0.9, M.roof2); for (const [x, u, r, c] of [[-4, y - 10, 3.6, '#c98a5a'], [3.6, y - 10.4, 3.8, '#b7705c'], [0, y - 13.4, 3.6, M.gold]]) K.pc(oval(x, u, r), c, { lift: 1 }); K.leaf(1, y - 15, 6, -1.1, M.leaf); }
  else if (ep === 'mittel') { for (const [x, s] of [[-4.6, -1], [4.6, 1], [0, 0]]) { for (let k = -2; k < 3; k++) { K.line([[x + k * 0.5, y], [x + k * 0.4, y - 8], [x + k * 2 + s * 1.4, y - 17 + Math.abs(k)]], 1.1, k % 2 ? '#d9ad55' : '#ecc877'); K.pc(oval(x + k * 2 + s * 1.5, y - 18 + Math.abs(k), 1.1, 2.4), '#e8bd62', { lift: 0.4 }); } K.line([[x - 2.4, y - 7.6], [x + 2.4, y - 7.6]], 1.6, '#9c5a4a'); } }
  else { K.box(-3, y, 13, 9, 7, { front: M.roof2, top: M.sheet, tex: 'wellpappe' }); K.pc(rect(-5, y - 9, 3, 9), M.gold, { lift: 0.3 }); K.box(-1, y - 9.6, 9, 6, 6, { front: M.wall, top: '#fffdf6', cast: false }); K.pc(oval(-1, y - 12.4, 2), M.gold, { lift: 0.4 }); }
});
// Aufstand: dunkle Tafel mit hellem Ausrufezeichen, auf jedem Grund lesbar
export const placard = (ep, k) => once(`tafel${ep}${k}`, () => bake(14, 26, 4, (g, S) => {
  const pal = PALETTES[ep], b = P((p) => poly(p, k % 2 ? [[-9.4, -21], [9, -23], [10, -8.6], [-8.6, -7]] : [[-9, -23], [9.6, -21.4], [8.8, -7], [-10, -8.4]]));
  g.lineCap = 'round'; for (const [c, w] of [[pal.shade, 3.4], ['#a88a6c', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 23); g.lineTo(0, -8); g.stroke(); }
  piece(g, S, b, '#43303f', { lift: 1.8, shade: pal.shade, a: 0.6, edge: 0 }); g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = '#fff6e2'; g.stroke(b);
  g.fillStyle = LIGHT.flame; g.fill(P((p) => { poly(p, [[-1.9, -19.6], [2.1, -19.6], [1.2, -12.6], [-1, -12.6]]); p.moveTo(1.8, -10.4); p.arc(0.1, -10.4, 1.7, 0, TAU); }));
}));

// Nachtfeuer und Fackel: Scheite (Mitte) und zwei Papierlagen ohne Umriss, hinten Glut in drei Zungen, vorn ein helles Blatt, beide einmal gefaltet; Fuß bei y = 12
export const logs = () => once('scheite', () => bake(14, 8, 4, (g) => { g.lineCap = 'round'; for (const [c, w] of [['#2a2342', 5.4], ['#8a6c50', 3.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-9, 3); g.lineTo(9, -1); g.moveTo(-9, -1); g.lineTo(9, 3); g.stroke(); } }));
export const blaze = (n) => once(`flamme${n}`, () => bake(15, 26, 4, (g) => {
  g.translate(0, 12); const cut = P((p) => poly(p, n ? [[-3.6, 0], [-5.6, -6.4], [-2.4, -12], [0.6, -20], [2.4, -12.4], [5, -7], [3.6, 0], [0, 1.4]] : [[-6, 0], [-10, -9], [-8, -20], [-4.4, -14.4], [-3.2, -22], [1.8, -33], [3.8, -21], [5.6, -16], [8.4, -23.6], [10.2, -9.6], [6, 0], [0, 2]])), c = n ? LIGHT.flame : WEAR.ember;
  piece(g, 4, cut, c, { lift: n ? 0.7 : 1.3, shade: '#2a2342', light: n ? LIGHT.core : LIGHT.flame, dark: tone(WEAR.ember, '#2a2342', n ? 0.1 : 0.3), edge: 0.5 });
  g.save(); g.clip(cut); g.fillStyle = rgba(n ? WEAR.ember : '#7a2f1a', 0.24); g.fill(P((p) => poly(p, n ? [[0.6, -20], [-0.4, 2], [9, 2], [9, -20]] : [[1.8, -33], [-0.8, 3], [14, 3], [14, -33]]))); g.restore();
}));

// ---------- Teile der Effekte ----------
// Gestanzter Bogen 30 × 30 um die Mitte: front = unbedruckte Rückseite
export const sheet = (color, kind = 'punkt', front = false) => once(`bogen${color}${kind}${front ? 1 : 0}`, () => bake(17, 17, 3, (g, S) => {
  const L = cultLight(color), p = P((q) => poly(q, [[-15, -14], [-14, -15], [14.4, -14.6], [15, 14], [14, 15], [-14.6, 14.4]])); piece(g, S, p, front ? '#f2ead9' : L.paper, { lift: 0, shade: L.cut, light: front ? '#ffffff' : L.core, dark: L.cut, edge: 0.9 }); g.strokeStyle = rgba(L.cut, 0.7); g.lineWidth = 0.9; g.stroke(p);
  if (front) { g.strokeStyle = rgba(L.cut, 0.25); g.lineWidth = 0.8; g.beginPath(); g.moveTo(-5, -14); g.lineTo(-5, 14); g.moveTo(5, -14); g.lineTo(5, 14); g.stroke(); return; }
  const h = new Path2D(); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) hole(h, kind, i * 8.4, j * 8.4, kind === 'welle' ? 1.3 : kind === 'keil' ? 1.9 : 2.3, 0); g.save(); g.translate(-0.7, -0.9); g.fillStyle = L.cut; g.fill(h); g.restore(); g.fillStyle = L.core; g.fill(h);
}));
// Großes Blatt für den Kranz der Fülle, Stiel bei (0, 0), Spitze nach rechts
export const frond = (color) => once(`blatt${color}`, () => bake(34, 15, 3, (g, S) => {
  g.translate(-32, 0); const half = (d) => P((p) => { p.moveTo(0, 0); p.bezierCurveTo(16, d * 15, 40, d * 14, 63, 0); p.closePath(); }), dark = tone(color, '#2a2342', 0.55);
  piece(g, S, P((p) => { p.moveTo(0, 0); p.bezierCurveTo(16, 15, 40, 14, 63, 0); p.bezierCurveTo(40, -14, 16, -15, 0, 0); p.closePath(); }), color, { lift: 0, shade: '#2a2342', light: '#fffdf0', dark, edge: 0.8 }); g.fillStyle = rgba('#fffdf0', 0.3); g.fill(half(-1)); g.strokeStyle = rgba(dark, 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(60, 0); for (let k = 0; k < 5; k++) { const x = 11 + k * 9; g.moveTo(x, 0); g.lineTo(x + 8, 6.4 - k * 0.5); g.moveTo(x, 0); g.lineTo(x + 8, -6.4 + k * 0.5); } g.stroke();
}));
// Regenwolke aus drei Bögen
export const raincloud = (ep) => once(`wolke${ep}`, () => bake(74, 36, 2.4, (g, S) => {
  const pal = PALETTES[ep], puff = (dx, dy, k) => P((p) => { for (const [x, y, r] of [[-44, 9, 17], [-22, -3, 22], [6, -8, 25], [32, 0, 20], [50, 11, 14], [4, 11, 19]]) { p.moveTo(x * k + dx + r * k, y * k + dy); p.arc(x * k + dx, y * k + dy, r * k, 0, TAU); } });
  shadow(g, S, 5, 9, 9, pal.shade, 0.5); g.fillStyle = '#5b6b86'; g.fill(puff(0, 0, 1)); noShadow(g); g.fillStyle = '#ffffff'; g.fill(puff(-1, -2.6, 0.965)); g.fillStyle = '#93a5bd'; g.fill(puff(-0.4, -1.2, 0.95)); g.fillStyle = '#e4ebf2'; g.fill(puff(-3, -6, 0.8)); g.fillStyle = '#c4d0de'; g.fill(puff(-1.6, -4, 0.78));
  const h = new Path2D(); for (let k = 0; k < 9; k++) hole(h, 'schlitz', -40 + k * 10.4, 15 + (k % 2) * 4, 1.5, Math.PI / 2); g.fillStyle = '#3f4d66'; g.fill(h);
}));
// Papierschirm, fängt Wunder ab; Griff bei (0, 0)
export const umbrella = (color) => once(`schirm${color}`, () => bake(46, 34, 3, (g, S) => {
  const L = cultLight(color); g.translate(0, 30); g.lineCap = 'round'; for (const [c, w] of [[L.cut, 3.6], ['#e9dcc4', 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -34); g.stroke(); }
  const n = 6, X = (u) => u * 42, rim = Array.from({ length: n + 1 }, (_, k) => X((k / n) * 2 - 1)), dome = P((p) => { p.moveTo(-42, -22); p.bezierCurveTo(-38, -46, -20, -57, 0, -58); p.bezierCurveTo(20, -57, 38, -46, 42, -22); for (let k = n; k > 0; k--) p.quadraticCurveTo((rim[k] + rim[k - 1]) / 2, -31, rim[k - 1], -22); p.closePath(); });
  piece(g, S, dome, L.paper, { lift: 3, shade: L.cut, light: L.core, dark: L.cut, edge: 0.9 }); g.save(); g.clip(dome); for (let k = 0; k < n; k++) { g.fillStyle = rgba(k % 2 ? L.cut : L.core, k % 2 ? 0.24 : 0.34); g.beginPath(); g.moveTo(0, -58); g.quadraticCurveTo(rim[k] * 0.95, -48, rim[k], -20); g.lineTo(rim[k + 1], -20); g.quadraticCurveTo(rim[k + 1] * 0.95, -48, 0, -58); g.fill(); } g.restore(); g.strokeStyle = L.cut; g.lineWidth = 1.6; g.stroke(dome);
}));
// Vertrag mit Siegel, 30 × 38 um die Mitte
export const treaty = (color) => once(`pakt${color}`, () => bake(18, 22, 4, (g, S) => {
  const L = cultLight(color), p = P((q) => poly(q, [[-15, -18], [14, -19], [15, 17], [-14, 19]])); piece(g, S, p, '#f8f0dd', { lift: 0, shade: '#2a2342', edge: 0.6 }); g.strokeStyle = 'rgba(42,35,66,0.75)'; g.lineWidth = 0.9; g.stroke(p); g.fillStyle = 'rgba(42,35,66,0.5)'; for (let k = 0; k < 6; k++) g.fillRect(-10, -13.4 + k * 3.8, k % 3 === 2 ? 13 : 19, 1.5);
  piece(g, S, oval(4, 11.4, 4.6), L.deep, { lift: 1, shade: L.cut, light: L.warm }); g.fillStyle = L.core; g.fill(oval(4, 11.4, 1.7));
}));
export const scrapColor = (k) => WEAR.scrap[Math.floor(hash2(k, 3, 1) * 4) & 3];

// ---------- Ortsleben (villages.js): Zeichnungen im Bausatz K um den Fußpunkt (0, 0) ----------
// Felder, Vorräte und Kleinkram werden in den Ortsstempel gebacken; nur Hühner und Tauben bewegen sich (marks.js)
const lines = (K, w, col, draw) => { const p = new Path2D(); draw(p); const { g } = K; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = K.N(tone(col, K.pal.shade, 0.5)); g.lineWidth = w + 0.7; g.save(); g.translate(0.25, 0.35); g.stroke(p); g.restore(); g.strokeStyle = K.N(col); g.lineWidth = w; g.stroke(p); };
const spots = (K, col, list, lift = 0.6) => K.pc(P((p) => { for (const [x, y, rx, ry = rx] of list) { p.moveTo(x + rx, y); p.ellipse(x, y, rx, ry, 0, 0, TAU); } }), col, { lift, edge: 0.3 });
const seg = (p, x0, y0, x1, y1) => { p.moveTo(x0, y0); p.lineTo(x1, y1); };
const gourd = (K, x, y, r) => { spots(K, CRAFT.gourd, [[x, y, r, r * 0.8]], 0.8); K.g.strokeStyle = K.N(tone(CRAFT.gourd, K.pal.shade, 0.36)); K.g.lineWidth = 0.5; K.g.beginPath(); K.g.ellipse(x, y, r * 0.42, r * 0.78, 0, 0, TAU); K.g.stroke(); K.g.fillStyle = K.N(K.M.leaf); K.g.fillRect(x - 0.4, y - r * 1.15, 0.9, r * 0.5); };
const sheaf = (K, x, y, k = 1) => { lines(K, 0.9, CRAFT.straw, (p) => { for (let q = -2; q < 3; q++) { p.moveTo(x + q * 0.7 * k, y); p.lineTo(x + q * 0.35 * k, y - 3.4 * k); p.lineTo(x + q * 1.35 * k, y - 7.4 * k + Math.abs(q) * 0.5); } }); K.line([[x - 1.2 * k, y - 3.4 * k], [x + 1.2 * k, y - 3.4 * k]], 1, CRAFT.rust); };

// Feld mit halber Breite w und Tiefe h. grow 0 frisch gehackt … 3 reif, 4 abgeerntet; rich 0–2 = Opfergaben des Kults;
// dry 0 gesund, 1 welk (Dürre angekündigt), 2 braun und eingerollt; full = Wunder „Fülle"
const FAR = { stamm: 4, mittel: 4, neu: 2 };
export function field(K, w, h, seed, { grow, rich, dry, full }) {
  const { g, ep, N, M } = K, C = FIELD[ep], pick = (c) => (dry ? tone(c, C.dry[2], dry > 1 ? 1 : 0.5) : c), rows = FAR[ep], y = (r) => -h + 3 + (r * (2 * h - 4.4)) / (rows - 1), r1 = (k, q) => hash2(seed, k, q);
  K.pc(sheetPath(ep, 0, 0, w + 2.6, h + 2.4, seed), M.sheet, { lift: 1.7 });
  // Jedes zweite Feld hat hinten einen Zaun
  if (seed % 2) lines(K, 0.9, M.wood, (p) => { for (let k = 0; k < 7; k++) { const x = -w + 1 + (k * (2 * w - 2)) / 6; seg(p, x, -h + 0.6, x, -h - 3.6 - (k % 2) * 0.6); } seg(p, -w + 1, -h - 2, w - 1, -h - 2); });
  if (ep === 'neu') { // Hochbeete aus Brettern, eines davon unter Folie
    for (let r = 0; r < 2; r++) { const Y = r ? h - 1.4 : -0.6, W = w - 1.6; K.pc(rect(-W, Y - 5, W * 2, 5.8), M.roof2, { lift: 1 }); g.fillStyle = N(dry > 1 ? C.dry[0] : C.soil); g.fillRect(-W + 0.9, Y - 4.3, W * 2 - 1.8, 3.2); const n = r ? 6 : 3; crop(K, n, (k) => -W + 2.4 + k * 3.7, Y - 2, r); }
    const X = w * 0.44, Y = -0.8; K.pc(P((p) => { p.moveTo(X - 5.4, Y); p.lineTo(X - 5.4, Y - 4); p.quadraticCurveTo(X, Y - 9.4, X + 5.4, Y - 4); p.lineTo(X + 5.4, Y); p.closePath(); }), tone(K.pal.water2, CRAFT.white, 0.74), { lift: 1 }); lines(K, 0.5, M.stone, (p) => { for (const d of [-2.7, 0, 2.7]) { p.moveTo(X + d, Y); p.lineTo(X + d, Y - 6 + Math.abs(d) * 0.4); } }); if (grow > 1 && !dry) spots(K, C.green, [[X - 2.6, Y - 1.4, 1.5], [X + 1.4, Y - 1.6, 1.7]], 0);
  } else {
    const soil = ep === 'stamm' ? sheetPath(ep, 0, 0, w, h, seed + 2) : P((p) => poly(p, [[-w, -h + 0.6], [w - 0.8, -h], [w, h - 0.6], [-w + 0.8, h]])); K.pc(soil, dry > 1 ? C.dry[0] : C.soil, { lift: 0, tex: K.tex(0.3) });
    lines(K, 0.7, dry > 1 ? C.dry[1] : C.groove, (p) => { if (dry > 1) for (let k = 0; k < 6; k++) { const x = -w + 3 + r1(k, 1) * (2 * w - 6), v = -h + 3 + r1(k, 2) * (2 * h - 5); p.moveTo(x - 2.4, v - 1); p.lineTo(x, v + 0.4); p.lineTo(x + 1, v - 0.8); p.lineTo(x + 3, v + 0.6); } else for (let r = 0; r < rows; r++) { const e = ep === 'stamm' ? Math.sqrt(Math.max(0, 1 - (y(r) / h) ** 2)) : 1; seg(p, (-w + 1.4) * e, y(r) + 0.8, (w - 1.4) * e, y(r) + 0.8); } });
    for (let r = 0; r < rows; r++) { const e = ep === 'stamm' ? Math.sqrt(Math.max(0, 1 - (y(r) / h) ** 2)) : 1, W = (w - (ep === 'stamm' ? 3 : 1.6)) * e, n = Math.max(2, Math.round((W * 2) / (ep === 'stamm' ? 5.2 : 2))); crop(K, n, (k) => -W + (k * 2 * W) / (n - 1) + (r % 2 ? 0.7 : 0), y(r), r); }
  }
  // Ernte: Garben, Kürbisse, Kisten am vorderen Rand; bei Fülle liegt auch der Weg davor voll
  const load = dry ? 0 : (grow > 3 ? 1 + rich : 0) + (full ? 2 : 0); for (let k = 0; k < load; k++) { const x = ((k + 0.5) / load - 0.5) * w * 1.5, v = h - 0.4 + (k % 2); if (ep === 'mittel') sheaf(K, x, v, 0.92); else if (ep === 'stamm') { gourd(K, x - 1.6, v - 0.8, 2.2); gourd(K, x + 1.8, v - 0.2, 1.8); } else { K.box(x, v + 0.6, 5, 2.8, 2.4, { front: M.roof2, cast: false }); spots(K, C.ripe, [[x - 1, v - 2.8, 1], [x + 0.9, v - 3, 1], [x + 0.2, v - 3.6, 0.9]], 0.4); } }
  function crop(k0, n, X, Y, r) {
    if (dry < 2 && grow === 0) { if (ep === 'stamm') spots(K, tone(C.soil, CRAFT.shine, 0.16), Array.from({ length: n }, (_, k) => [X(k), Y, 1.7, 1]), 0.4); else if (ep === 'neu') spots(K, CRAFT.white, [[X(0) - 0.6, Y - 1.6, 0.9, 1.2]], 0.3); return; }
    const s = dry > 1 ? 2 : grow > 3 ? 0 : grow, tall = (dry ? 0.8 : 1) * (full ? 1.2 : 1) * (0.92 + rich * 0.06);
    if (ep === 'mittel') {
      if (dry > 1) { lines(K, 0.8, C.dry[2], (p) => { for (let k = 0; k < n; k += 1.6) { const x = X(k), d = r1(k * 9 | 0, r) < 0.5 ? -1 : 1; p.moveTo(x, Y + 0.8); p.quadraticCurveTo(x, Y - 4, x + d * 2.4, Y - 2.6); p.quadraticCurveTo(x + d * 3.4, Y - 1.4, x + d * 2, Y - 1); } }); return; }
      if (grow > 3) { lines(K, 0.8, C.stub, (p) => { for (let k = 0; k < n; k++) seg(p, X(k), Y + 0.8, X(k) + 0.2, Y - 0.8); }); return; }
      const l = [0, 2, 3.8, 5.4][s] * tall, col = pick([C.sprout, C.sprout, C.green, C.ripe][s]); lines(K, 0.9, col, (p) => { for (let k = 0; k < n; k++) seg(p, X(k), Y + 0.8, X(k) + (dry ? 1.6 : 0.5) + (r1(k, r) - 0.5) * 0.8, Y - l); });
      if (s > 1) { g.fillStyle = N(tone(col, CRAFT.shine, s > 2 ? 0.34 : 0.12)); g.fill(P((p) => { for (let k = 0; k < n; k++) { const x = X(k) + (dry ? 1.8 : 0.6), v = Y - l - 0.8; p.moveTo(x + 0.8, v); p.ellipse(x, v, 0.8, s > 2 ? 1.7 : 1.1, 0.2, 0, TAU); } })); } return;
    }
    if (dry > 1) { lines(K, 0.9, C.dry[2], (p) => { for (let k = 0; k < n; k++) { const x = X(k), d = k % 2 ? 1 : -1; p.moveTo(x, Y + 0.8); p.quadraticCurveTo(x + d * 0.4, Y - 2.4, x + d * 2, Y - 2); p.arc(x + d * 1.6, Y - 1.1, 0.9, -1, d > 0 ? 2 : -4, d < 0); } }); return; }
    if (grow > 3) { spots(K, C.stub, Array.from({ length: n }, (_, k) => [X(k), Y, 1.6, 0.8]), 0.2); return; }
    if (ep === 'neu' && s > 1) lines(K, 0.5, M.wood, (p) => { for (let k = 0; k < n; k++) seg(p, X(k), Y + 0.8, X(k), Y - 5 * tall); });
    const l = [0, 1.5, 2.3, 2.6][s] * tall, col = pick(s === 1 ? C.sprout : C.green); K.pc(P((p) => { for (let k = 0; k < n; k++) for (const d of [-1, 1]) { const x = X(k), v = Y - (ep === 'neu' ? s : 0); p.moveTo(x, v + 0.8); p.quadraticCurveTo(x + d * l * 0.3, v - l * 1.1, x + d * l * 1.1, v - l * (dry ? 0.1 : 0.8)); p.quadraticCurveTo(x + d * l * 0.9, v + 0.3, x, v + 0.8); } }), col, { lift: 0.5, edge: 0.25 });
    if (s > 2) for (let k = r % 2; k < n; k += full || rich > 1 ? 1 : 2) { const x = X(k), v = Y; if (ep === 'stamm') gourd(K, x + 0.4, v + 0.2, 1.7); else spots(K, C.ripe, [[x - 0.9, v - 2.4, 0.9], [x + 0.9, v - 3.4, 0.9]], 0.2); }
  }
}

// Vorräte: Körbe und Krüge, Säcke und Fässer, Kartons und Kanister. level 0–5 = Einkommen des Orts, full = Fülle
const goods = {
  stamm: [(K, x, y) => { K.cyl(x, y, 3, 3.8, K.M.roof2, { top: K.M.dark, ry: 1 }); spots(K, CRAFT.gourd, [[x - 1.1, y - 4.1, 1.2], [x + 1.1, y - 4.2, 1.2]], 0.3); spots(K, K.M.leaf2, [[x, y - 4.9, 1.1]], 0.3); }, (K, x, y) => { K.pc(P((p) => { p.moveTo(x - 1.4, y - 5.6); p.quadraticCurveTo(x - 1.2, y - 4.6, x - 2.8, y - 3.2); p.quadraticCurveTo(x - 3.2, y, x - 1.4, y + 0.6); p.lineTo(x + 1.4, y + 0.6); p.quadraticCurveTo(x + 3.2, y, x + 2.8, y - 3.2); p.quadraticCurveTo(x + 1.2, y - 4.6, x + 1.4, y - 5.6); p.closePath(); }), CRAFT.clay, { lift: 1 }); K.line([[x - 2.4, y - 2.4], [x + 2.4, y - 2.4]], 0.5, CRAFT.bone); }],
  mittel: [(K, x, y) => { K.pc(P((p) => { p.moveTo(x - 1.4, y - 5.8); p.lineTo(x + 1.4, y - 5.8); p.lineTo(x + 0.9, y - 4.4); p.quadraticCurveTo(x + 3.8, y - 2.6, x + 3, y + 0.6); p.lineTo(x - 3, y + 0.6); p.quadraticCurveTo(x - 3.8, y - 2.6, x - 0.9, y - 4.4); p.closePath(); }), K.M.wall2, { lift: 1 }); K.line([[x - 1, y - 4.5], [x + 1, y - 4.5]], 0.7, CRAFT.rust); }, (K, x, y) => { K.cyl(x, y, 2.9, 5, tone(K.M.wood, K.M.roof2, 0.5), { top: K.M.roof2, ry: 1 }); for (const q of [1.2, 3.8]) K.line([[x - 2.8, y - q + 0.5], [x, y - q + 1.3], [x + 2.8, y - q + 0.5]], 0.5, K.M.dark); }],
  neu: [(K, x, y) => { K.box(x - 0.5, y + 0.5, 5.4, 4.6, 2.4, { front: K.M.roof2, tex: 'wellpappe', cast: false }); K.g.fillStyle = K.N(CRAFT.bone); K.g.fillRect(x - 1, y - 4.1, 1.1, 4.6); }, (K, x, y) => { K.cyl(x, y, 2.5, 4.8, K.M.wall2, { top: K.M.sheet, ry: 0.9 }); K.line([[x - 2.4, y - 1.8], [x, y - 1], [x + 2.4, y - 1.8]], 1.2, CRAFT.clay); }],
};
const PILE = [[-6, 0], [0.2, 0.4], [6.4, 0], [-3, -5], [3.4, -5], [0.2, -10], [-9.4, -3.4], [9.8, -3.4]], AMOUNT = [1, 2, 3, 5, 6, 8];
export function stock(K, level, full) {
  const { M, ep } = K, n = full ? 8 : AMOUNT[level]; K.pc(sheetPath(ep, 0, 0.4, 12.4, 4.4, 5), M.sheet, { lift: 1.2 }); if (ep !== 'stamm') K.pc(rect(-9.6, -0.6, 19.4, 2), M.wood, { lift: 0.6 });
  PILE.slice(0, n).map((q, k) => [...q, k]).sort((a, b) => (b[2] > 5 ? 1 : 0) - (a[2] > 5 ? 1 : 0) || b[1] - a[1] || a[0] - b[0]).forEach(([x, y, k]) => goods[ep][k % 3 === 1 ? 1 : 0](K, x, y));
  if (!full) return; // Fülle: Der Stapel quillt über, Früchte und Münzscheiben rollen davon
  spots(K, CRAFT.gourd, [[-2.4, -15.4, 1.8], [2.8, -15.6, 1.8], [-10.6, 2.8, 1.9], [4.4, 4, 1.7], [12.6, 2.4, 1.7]], 0.8); spots(K, CRAFT.brass, [[0.4, -17, 1.7], [-6.4, 4.2, 1.6], [9, 4.6, 1.4], [-13.4, 1, 1.3], [-0.6, 5, 1.3]], 0.8); K.leaf(0.4, -17.6, 4.6, -1, M.leaf, 0.4); K.leaf(-4, -14.6, 4.4, -2.3, M.leaf2, 0.4);
}

// Kleinkram je Epoche: { w: halbe Breite, u: Höhe, d: Tiefe davor, big: schon in der mittleren Stufe sichtbar, art(K, Zufall) }
const wheel = (K, x, y, r) => { const { g } = K; K.pc(P((p) => { p.arc(x, y, r, 0, TAU); p.moveTo(x + r - 1, y); p.arc(x, y, r - 1, 0, TAU, true); }), K.M.wood, { lift: 0.7, edge: 0.25 }); g.strokeStyle = K.N(K.M.wood); g.lineWidth = 0.7; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * 1.047 + 0.3; g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); };
const logs2 = (K, x, y, r, list) => { for (const [i, j] of list) { K.pc(oval(x + i * r * 2, y - j * r * 1.75, r), tone(K.M.wood, K.M.roof2, 0.5), { lift: 0.7, edge: 0.25 }); K.g.fillStyle = K.N(CRAFT.dough); K.g.fill(oval(x + i * r * 2, y - j * r * 1.75, r * 0.6)); } };
const wash = (K, x0, x1, y, list) => { const { g } = K; g.strokeStyle = K.N(K.M.dark); g.lineWidth = 0.45; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 1.6, x1, y); g.stroke(); let x = x0 + 1; for (const [w, h, c] of list) { const v = y + 0.5 + 1.1 * (1 - ((2 * (x + w / 2 - x0)) / (x1 - x0) - 1) ** 2); K.pc(P((p) => { p.moveTo(x, v); p.lineTo(x + w, v); p.lineTo(x + w + 0.3, v + h); p.quadraticCurveTo(x + w / 2, v + h - 0.8, x + 0.3, v + h + 0.2); p.closePath(); }), CRAFT.cloth[c], { lift: 0.8, edge: 0.25 }); x += w + 0.7; } };
const pole = (K, x, h, w = 1) => K.line([[x, 0.8], [x, -h]], w, K.ep === 'neu' ? K.M.stone : K.M.wood);
const HENS = { w: 7, u: 4, d: 3, art() {} };                // zeichnet marks.js, weil sie picken
export const YARD = {
  stamm: {
    brunnen: { w: 7.6, u: 6, d: 4, big: 1, art(K) { K.pc(oval(0, 0, 7.4, 3.8), K.M.wall2, { lift: 0.9 }); K.g.fillStyle = K.N(K.pal.water2); K.g.fill(oval(0, -0.2, 5, 2.3)); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.3; K.rock(Math.cos(a) * 6.4, 1 + Math.sin(a) * 3, 3.2, 2.8, k); } K.cyl(5.6, 3.4, 1.7, 2.8, K.M.wood, { top: K.pal.water2 }); } },
    holz: { w: 7.6, u: 9, d: 2, big: 1, art(K) { pole(K, -7.2, 8); logs2(K, -4.8, -1, 1.6, [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]]); pole(K, 7.4, 8); } },
    karren: { w: 9.6, u: 7, d: 2, big: 1, art(K) { lines(K, 1.1, K.M.wood, (p) => { seg(p, -9.6, 1.4, 7, -1.6); seg(p, -8, -1.6, 8.6, -4); for (const x of [-3, 1, 5]) seg(p, x - 2, 0.2, x - 0.6, -2.8); }); goods.stamm[0](K, 0.4, -2.4); K.pc(oval(4.4, -4.2, 3, 2), K.M.roof2, { lift: 0.9 }); K.line([[4.4, -6], [4.6, -2.4]], 0.6, K.M.wood); } },
    leine: { w: 8, u: 11, d: 1.4, art(K) { pole(K, -8, 10.4); pole(K, 8, 10.4); K.line([[-8.8, -9.8], [8.8, -9.8]], 0.9, K.M.wood); for (const [x, c, h] of [[-4.8, 2, 6], [0.2, 1, 7], [5, 2, 5.4]]) K.pc(P((p) => { p.moveTo(x - 1.8, -9.6); p.lineTo(x + 1.8, -9.6); p.lineTo(x + 2.4, -9 + h * 0.6); p.lineTo(x + 0.9, -9 + h * 0.8); p.lineTo(x, -9 + h); p.lineTo(x - 0.9, -9 + h * 0.8); p.lineTo(x - 2.4, -9 + h * 0.6); p.closePath(); }), CRAFT.cloth[c], { lift: 0.9 }); } },
    bank: { w: 5.6, u: 3, d: 1.6, art(K) { K.pc(P((p) => p.roundRect(-5.4, -2.8, 10.8, 2.6, 1.2)), K.M.wood, { lift: 0.9 }); spots(K, CRAFT.dough, [[-4.6, -1.5, 0.9, 1.1]], 0); } },
    zaun: { w: 8.4, u: 5, d: 1, art(K) { lines(K, 1, K.M.wood, (p) => { for (let k = 0; k < 6; k++) seg(p, -8 + k * 3.2, 0.8, -8 + k * 3.2, -4.4 - (k % 2)); }); lines(K, 0.9, K.M.roof2, (p) => { for (const y of [-1, -2.8]) { p.moveTo(-8.6, y); for (let k = 0; k < 6; k++) p.quadraticCurveTo(-8 + k * 3.2 - 1.2, y + (k % 2 ? 0.9 : -0.9), -8 + k * 3.2 + 0.6, y); } }); } },
    gefaess: { w: 5, u: 6, d: 1.6, art(K) { goods.stamm[1](K, -2.4, 0); goods.stamm[0](K, 2.6, 1.2); } }, huehner: HENS,
  },
  mittel: {
    brunnen: { w: 6.6, u: 14, d: 3, big: 1, art(K) { K.cyl(0, 1, 5.4, 4.4, K.M.stone, { top: K.M.sheet2 }); K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(0, -3.4, 4, 1.1)); for (const d of [-1, 1]) K.line([[d * 4.8, -3], [d * 4.8, -10]], 1, K.M.wood); K.line([[0, -9], [0, -5.6]], 0.5, K.M.dark); K.cyl(0, -3.8, 1.3, 2, K.M.wood, { top: null }); K.pc(P((p) => poly(p, [[-7, -9], [-4.6, -13.4], [4.6, -13.4], [7, -9]])), K.M.roof, { lift: 1.2, tex: K.tex() }); K.line([[-4.8, -13.4], [4.8, -13.4]], 0.8, K.M.gold); } },
    holz: { w: 8, u: 10, d: 2, big: 1, art(K) { pole(K, -7.4, 8.4); pole(K, 7.4, 8.4); logs2(K, -4.8, -1, 1.6, [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0.5, 2], [1.5, 2]]); K.pc(P((p) => poly(p, [[-9, -7.4], [-7.6, -10.4], [9, -10.4], [8.6, -7.4]])), K.M.roof2, { lift: 1.2, tex: K.tex() }); } },
    karren: { w: 9.6, u: 9, d: 2.4, big: 1, art(K) { K.line([[3, -4], [10, -1]], 1, K.M.wood); K.pc(P((p) => { p.moveTo(-7.4, -5.6); p.quadraticCurveTo(-6, -10, -1.6, -9.6); p.quadraticCurveTo(3.4, -9.8, 4.4, -5.6); p.closePath(); }), CRAFT.straw, { lift: 0.8 }); lines(K, 0.5, CRAFT.dough, (p) => { for (let k = 0; k < 6; k++) seg(p, -5.6 + k * 1.6, -6.4, -4.6 + k * 1.3, -8.6); }); K.pc(P((p) => poly(p, [[-8.4, -6], [5, -6], [4, -2.4], [-7.4, -2.4]])), tone(K.M.wood, K.M.roof2, 0.4), { lift: 1 }); wheel(K, -2, -1.2, 3.3); } },
    leine: { w: 8.6, u: 11, d: 1.4, art(K, h) { pole(K, -8.4, 10.6); pole(K, 8.4, 10.6); wash(K, -8.4, 8.4, -10, h < 0.5 ? [[4, 5.6, 0], [2.4, 3.6, 2], [2.4, 3.8, 1], [3.6, 5.2, 3]] : [[2.4, 3.8, 1], [4.4, 6, 3], [3.6, 5, 0], [2.2, 3.4, 2]]); } },
    bank: { w: 6.4, u: 4, d: 2, art(K) { K.bench(-0.8, 0, 9); K.cyl(5.2, 1, 1.4, 2, CRAFT.clay, { top: null }); spots(K, K.M.leaf, [[5.2, -2, 1.7, 1.4]], 0.4); } },
    zaun: { w: 8.4, u: 5, d: 1, art(K) { K.pc(P((p) => { for (let k = 0; k < 7; k++) { const x = -8.2 + k * 2.6; poly(p, [[x - 0.8, 0.8], [x - 0.8, -4], [x, -5.2], [x + 0.8, -4], [x + 0.8, 0.8]]); } p.rect(-8.8, -3.2, 17, 0.9); }), K.M.wall, { lift: 0.9, edge: 0.3 }); } },
    gefaess: { w: 5.4, u: 6, d: 1.6, art(K) { goods.mittel[1](K, -2.4, 0); goods.mittel[0](K, 2.8, 1); } }, huehner: HENS,
  },
  neu: {
    brunnen: { w: 5, u: 7, d: 3, big: 1, art(K) { K.g.fillStyle = K.N(tone(K.pal.water2, CRAFT.white, 0.3)); K.g.fill(oval(1.6, 1.6, 4.6, 1.6)); K.cyl(0, 0, 1.9, 5, CRAFT.rust, { top: null }); K.dome(0, -4.8, 2.2, 2.2, CRAFT.rust, { ribs: 2, lift: 0.7 }); K.pc(rect(-3.2, -3.8, 6.4, 1.7), tone(CRAFT.rust, CRAFT.shine, 0.3), { lift: 0.6 }); } },
    holz: { w: 7.4, u: 8, d: 2, big: 1, art(K) { for (let q = 0; q < 4; q++) { const x = q % 2 ? 0.6 : -0.2, y = 0.8 - q * 2.1; K.pc(rect(x - 6.6, y - 0.8, 13, 0.9), K.M.roof2, { lift: 0.7, edge: 0.25 }); K.g.fillStyle = K.N(K.M.wood); for (const d of [-5.8, -0.6, 4.6]) K.g.fillRect(x + d, y - 1.9, 1.5, 1.1); } K.pc(P((p) => poly(p, [[-6, -7.4], [-3.6, -9.2], [7.6, -9.2], [6, -7.4]])), tone(K.M.roof2, CRAFT.shine, 0.3), { lift: 0.5 }); } },
    karren: { w: 6.6, u: 9, d: 2, big: 1, art(K) { K.pc(P((p) => poly(p, [[-5.4, -7.4], [4.8, -8], [3.4, -3], [-3.8, -3]])), K.M.sheet2, { lift: 0.9 }); K.g.strokeStyle = K.N(K.M.stone); K.g.lineWidth = 0.45; K.g.beginPath(); for (let k = 0; k < 5; k++) { K.g.moveTo(-4.2 + k * 2, -7.4); K.g.lineTo(-3 + k * 1.5, -3); } K.g.moveTo(-4.8, -5.2); K.g.lineTo(4, -5.4); K.g.stroke(); spots(K, K.M.roof2, [[-1.8, -8, 1.7, 1.3], [1.4, -8.4, 1.6, 1.4]], 0.4); K.line([[4.8, -8], [6.6, -9]], 1, CRAFT.rust); K.line([[-3.4, -3], [-3, -0.6], [3.4, -0.6]], 0.7, K.M.stone); spots(K, K.M.dark, [[-2.6, 0.6, 1], [3, 0.6, 1]], 0.3); } },
    leine: { w: 8, u: 13, d: 1.6, art(K, h) { pole(K, 0, 12, 1.1); K.g.strokeStyle = K.N(K.M.stone); K.g.lineWidth = 0.7; K.g.beginPath(); for (const d of [-1, 1]) { K.g.moveTo(0, -6.4); K.g.lineTo(d * 8, -11.4); } K.g.stroke(); wash(K, -8, 8, -11.4, h < 0.5 ? [[3.6, 5.2, 0], [2.2, 3.4, 2], [2.4, 4, 3], [3.4, 5, 1]] : [[2.4, 4, 3], [4, 5.6, 1], [2.4, 3.6, 0], [3, 4.6, 2]]); } },
    bank: { w: 7, u: 5, d: 2, art(K) { K.bench(-1.4, 0, 9.4); K.line([[-5.8, -3.6], [3, -3.6]], 1, K.M.wood); K.cyl(5.6, 1, 1.5, 3.8, K.M.stone, { top: K.M.dark }); } },
    zaun: { w: 8.6, u: 7, d: 1.4, art(K) { for (const x of [-7.6, 0, 7.6]) K.pc(rect(x - 1.4, 0, 2.8, 1.6), K.M.stone, { lift: 0.6 }); lines(K, 0.7, K.M.stone, (p) => { for (const x of [-7.8, -0.5, 0.5, 7.8]) seg(p, x, 0, x, -6.6); for (const y of [-6.6, -0.8]) { seg(p, -7.8, y, -0.5, y); seg(p, 0.5, y, 7.8, y); } }); K.g.strokeStyle = K.N(K.M.stone); K.g.lineWidth = 0.3; K.g.beginPath(); for (let k = 1; k < 5; k++) for (const o of [-7.8, 0.5]) { K.g.moveTo(o + k * 1.5, -6.6); K.g.lineTo(o + k * 1.5, -0.8); } K.g.stroke(); K.pc(rect(2, -5.4, 4, 2.6), CRAFT.dough, { lift: 0.5 }); } },
    gefaess: { w: 4.6, u: 10, d: 2, art(K) { K.box(-0.6, 0.8, 6, 9.4, 3, { front: tone(CRAFT.clay, K.M.sheet, 0.3), top: K.M.sheet }); K.win(rect(-2.8, -7.4, 3, 4.4), 0.5); K.pc(rect(1, -6.8, 0.9, 1.6), K.M.dark, { lift: 0 }); K.pc(rect(-2.6, -1.6, 4, 1.1), K.M.dark, { lift: 0 }); } }, huehner: HENS,
  },
};
// Huhn oder Taube, Schritt 0 steht, 1 pickt, Blick nach rechts
export const bird = (ep, k, frame, night) => once(`vogel${ep === 'neu' ? 'n' : ''}${k}${frame}${night ? 1 : 0}`, () => bake(6, 6, 5, (g, S) => {
  const pal = PALETTES[ep], N = (c) => (night ? tone(c, pal.night, 0.55) : c), neu = ep === 'neu', c = (neu ? CRAFT.dove : CRAFT.hen)[k % 3], hx = frame ? 3 : 1.9, hy = frame ? 1.2 : -2.6; g.fillStyle = rgba(pal.shade, 0.3); g.beginPath(); g.ellipse(0.4, 2.8, 3, 0.9, 0, 0, TAU); g.fill();
  g.strokeStyle = N(CRAFT.dough); g.lineWidth = 0.5; g.beginPath(); g.moveTo(-0.5, 1.4); g.lineTo(-0.6, 2.8); g.moveTo(0.6, 1.4); g.lineTo(0.7, 2.8); g.stroke();
  piece(g, S, P((p) => { p.moveTo(-3.6, neu ? 0.4 : -2); p.quadraticCurveTo(-1.4, -1.2, 0.4, -1.4); p.quadraticCurveTo(hx - 0.6, hy - 0.4, hx, hy); p.lineTo(hx + 0.5, hy + 0.9); p.quadraticCurveTo(2.8, 1.9, 0, 1.9); p.quadraticCurveTo(-2.8, 1.9, -3.6, neu ? 0.4 : -2); p.closePath(); }), N(c), { lift: 0.6, shade: pal.shade, edge: 0.3 }); piece(g, S, oval(hx, hy, 1.1), N(c), { lift: 0, shade: pal.shade, edge: 0.25 });
  g.fillStyle = N(CRAFT.brass); g.beginPath(); g.moveTo(hx + 0.9, hy - 0.4); g.lineTo(hx + 2, hy + (frame ? 0.8 : 0.1)); g.lineTo(hx + 0.8, hy + 0.5); g.fill(); if (!neu) { g.fillStyle = N(CRAFT.tomato); g.fill(oval(hx - 0.1, hy - 1.2, 0.8, 0.6)); } g.fillStyle = N(pal.ink); g.fillRect(hx + 0.2, hy - 0.4, 0.5, 0.5);
}));

// ---------- Lagen: Seuche, Fest, Aufstand, schwacher Glaube ----------
// Ruhendes für den Ortsstempel (villages.js); was sich bewegt, zeichnet marks.js darüber: Rauchfähnchen, Girlanden, Fackelflammen
// Tuch vor der Tür: hängt vom Dachrand, Falten und Flecken
export function drape(K, r, v) {
  const w = r * 0.72, x = (v - 0.6) * r * 0.24, y0 = -r * 0.66, y1 = r * 0.36, c = PLIGHT.cloth[v * 2.99 | 0]; K.line([[x - w * 0.72, y0], [x + w * 0.72, y0 + r * 0.05]], 0.9, K.M.wood);
  const p = P((q) => { q.moveTo(x - w * 0.6, y0 + 0.2); q.lineTo(x + w * 0.6, y0 + 0.5); q.quadraticCurveTo(x + w * 0.5, 0, x + w * 0.68, y1); q.quadraticCurveTo(x + w * 0.3, y1 - 1.4, x, y1 + 0.5); q.quadraticCurveTo(x - w * 0.34, y1 - 1.2, x - w * 0.62, y1 + 0.3); q.quadraticCurveTo(x - w * 0.48, 0, x - w * 0.6, y0 + 0.2); q.closePath(); }); K.pc(p, c, { lift: 1.4, tex: K.tex(0.24) });
  lines(K, 0.4, tone(c, K.pal.shade, 0.3), (q) => { for (const u of [-0.24, 0.2]) { q.moveTo(x + u * w, y0 + 1.6); q.quadraticCurveTo(x + u * w * 1.3, 0, x + u * w * 1.1, y1 - 1.6); } }); K.g.fillStyle = K.N(PLIGHT.stain); K.g.fill(P((q) => { for (const [a, b, s] of [[-0.14, 0.3, 0.12], [0.26, 0.62, 0.09], [0.02, 0.76, 0.07]]) { const X = x + a * w * 1.6, Y = y0 + (y1 - y0) * b; q.moveTo(X + s * r, Y); q.arc(X, Y, s * r, 0, TAU); } }));
}
// Absperrseil mit Lappen zwischen zwei Punkten
export function rags(K, [ax, ay], [bx, by]) { const mx = (ax + bx) / 2, my = (ay + by) / 2 + 2.4, at = (t) => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by]; K.line([0, 0.25, 0.5, 0.75, 1].map(at), 0.7, K.M.wood); [0.2, 0.5, 0.8].forEach((t, k) => { const [x, y] = at(t); K.pc(P((p) => poly(p, [[x - 1.3, y], [x + 1.3, y], [x + 1.5, y + 3.6], [x + 0.2, y + 2.9], [x - 1.2, y + 4]])), PLIGHT.cloth[k], { lift: 0.8, edge: 0.25 }); }); }
export const pot = (K) => { K.cyl(0, 0, 2.6, 2.6, CRAFT.clay, { top: K.M.dark, ry: 1 }); spots(K, PLIGHT.herb, [[-0.8, -3, 1, 0.7], [0.9, -3.2, 1, 0.7]], 0.3); };
// Läden, die schief hängen, und Papierstreifen über Löchern in der Wand
export function shutters(K, r, v) {
  const board = (x, y, w, h, a, c) => { const n = Math.cos(a), s = Math.sin(a), at = (u, q) => [x + n * u - s * q, y + s * u + n * q]; K.pc(P((p) => poly(p, [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)])), c, { lift: 0.9, edge: 0.25 }); K.g.strokeStyle = rgba(K.pal.shade, 0.4); K.g.lineWidth = 0.4; K.g.beginPath(); for (const q of [-0.2, 0.2]) { K.g.moveTo(...at(-w * 0.4, q * h)); K.g.lineTo(...at(w * 0.4, q * h)); } K.g.stroke(); }, wood = K.ep === 'neu' ? K.M.stone : tone(K.M.wood, K.M.roof2, 0.35);
  board(-r * 0.6, -r * 0.1, r * 0.32, r * 0.5, 0.3 + v * 0.2, wood); board(r * 0.56, -r * 0.16, r * 0.3, r * 0.48, -0.14 - v * 0.26, wood); { const { g } = K; g.save(); g.rotate(-0.44 - v * 0.2); for (const [x, y, l] of [[0, -r * 0.04, r * 0.8], [r * 0.3, r * 0.2, r * 0.5]]) K.pc(rect(x - l / 2, y - r * 0.09, l, r * 0.19), WEAR.tape, { lift: 0.5, edge: 0.2 }); g.restore(); }
}
// Festtafel, Papierschnipsel auf dem Boden
export const table = (K) => { for (const x of [-5.6, 5.6]) K.line([[x, 1], [x, -2.4]], 1, K.M.wood); K.pc(P((p) => { p.moveTo(-7.4, -4.4); p.lineTo(7.4, -4.4); p.lineTo(7.8, -1.4); for (let k = 0; k < 5; k++) p.quadraticCurveTo(7.8 - (k + 0.5) * 3.12, 0.4, 7.8 - (k + 1) * 3.12, -1.4); p.closePath(); }), CRAFT.cloth[0], { lift: 1.2 }); K.cyl(-4.6, -4.6, 1.1, 1.8, CRAFT.clay, { top: K.M.dark, ry: 0.5 }); spots(K, CRAFT.dough, [[-1.4, -5.4, 1.9, 1.2]], 0.5); spots(K, CRAFT.tomato, [[2.2, -5.2, 0.9], [3.6, -5.2, 0.9], [2.9, -6.2, 0.9]], 0.4); K.cyl(5.8, -4.6, 0.9, 2, CRAFT.brass, { top: null, ry: 0.4 }); };
export const confetti = (K, x, y, r, seed, cols) => cols.forEach((c, k) => { K.g.fillStyle = K.N(c); K.g.fill(P((p) => { for (let i = 0; i < 16; i++) { const a = hash2(seed + k, i, 1) * TAU, d = r * Math.sqrt(hash2(seed + k, i, 2)), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d * 0.8, b = hash2(seed + k, i, 3) * 3, q = Math.cos(b) * 1.25, s = Math.sin(b) * 1.25; poly(p, [[u - q, v - s], [u + s * 0.6, v - q * 0.6], [u + q, v + s], [u - s * 0.6, v + q * 0.6]]); } })); });
// Aufstand: Barrikade aus Brettern, Kisten und Fässern, umgestürzter Karren, Fackelstange (Flamme in marks.js)
export function barricade(K, v) {
  const plank = (x0, y0, x1, y1, c = K.M.wood) => K.line([[x0, y0], [x1, y1]], 1.9, c), soft = tone(K.M.wood, K.M.roof2, 0.5), d = v < 0.5 ? 1 : -1; K.cast(-10, 9, 1, 9); goods[K.ep][1](K, -6.6 * d, -0.4); goods[K.ep][0](K, 6.4 * d, -0.2); if (K.ep === 'neu') K.pc(P((p) => { p.arc(0, -2.2, 3.2, 0, TAU); p.moveTo(1.4, -2.2); p.arc(0, -2.2, 1.4, 0, TAU, true); }), K.M.dark, { lift: 1 }); else goods[K.ep][0](K, 0, -0.6);
  plank(-10.4, 1.6, 4, -8.6, soft); plank(10, 1.8, -3.4, -9.4); plank(-11, -2.4, 10.6, -4, soft); plank(-8, 2.4, 8.6, 1); for (const x of [-9, -3.4, 3, 8.8]) K.line([[x, 1.4], [x + (x < 0 ? -2 : 2), -7.6]], 1.1, K.M.wood); K.pc(P((p) => poly(p, [[-2.6, -7.4], [3.4, -8.2], [3.8, -4.4], [-2.2, -3.6]])), PLIGHT.poster, { lift: 0.9, edge: 0.3 }); K.g.fillStyle = K.N(PLIGHT.ink); K.g.fill(P((p) => { poly(p, [[0, -7.2], [1.2, -7.4], [1, -5.4], [0.4, -5.3]]); p.moveTo(1.3, -4.7); p.arc(0.8, -4.7, 0.5, 0, TAU); }));
}
export function wreck(K) {
  const { ep, M } = K, c = ep === 'neu' ? M.sheet2 : tone(M.wood, M.roof2, 0.4); K.cast(-8, 6, 1, 7); if (ep === 'stamm') { lines(K, 1.1, M.wood, (p) => { seg(p, -8.6, 0.8, 4, -9); seg(p, -5, 2, 7.6, -7.2); for (const t of [0.15, 0.45, 0.75]) seg(p, -8.6 + 12.6 * t, 0.8 - 9.8 * t, -5 + 12.6 * t, 2 - 9.2 * t); }); goods.stamm[0](K, 5.6, 1.8); spots(K, CRAFT.gourd, [[-1.4, 3, 1.3], [1.6, 3.4, 1.1], [8.8, 3, 1.2]], 0.6); return; }
  K.pc(P((p) => poly(p, [[-7.6, 1], [-6, -7], [3.4, -8.4], [4.8, -0.4]])), c, { lift: 1.4, tex: K.tex() }); lines(K, 0.5, M.dark, (p) => { for (const t of [0.3, 0.6]) seg(p, -7.6 + t * 1.6, 1 - t * 8, 4.8 - t * 1.4, -0.4 - t * 8); }); wheel(K, -4.4, -8.4, 3); wheel(K, 3, -9.6, 3); K.line([[4.6, -2], [10.4, 1.4]], 1, M.wood);
  if (ep === 'mittel') { spots(K, CRAFT.straw, [[-3, 2.8, 2.6, 1.1], [1.6, 3.2, 2.2, 0.9], [7, 3, 1.6, 0.7]], 0.4); } else spots(K, M.roof2, [[-3.4, 2.8, 1.7, 1.2], [1.4, 3.4, 1.5, 1.1]], 0.7);
}
export const torch = (K) => { K.line([[0, 1], [0, -9]], 1.2, K.M.wood); K.pc(P((p) => poly(p, [[-1.7, -11.6], [1.7, -11.6], [0.9, -8.4], [-0.9, -8.4]])), K.ep === 'neu' ? K.M.stone : K.M.wood, { lift: 0.7, edge: 0.25 }); };
// Lampion in Kultfarbe, hängt an (0, -3.4)
export const lampion = (L) => once(`lampion${L.color}`, () => bake(5, 6, 5, (g, S) => {
  piece(g, S, oval(0, 0, 2.9, 3.1), L.paper, { lift: 0, shade: L.cut, light: L.core, dark: L.cut, edge: 0.45 }); g.strokeStyle = rgba(L.cut, 0.55); g.lineWidth = 0.4; for (const y of [-1.3, 0, 1.3]) { g.beginPath(); g.ellipse(0, y - 0.4, 2.6 - Math.abs(y) * 0.5, 0.7, 0, 0, Math.PI); g.stroke(); }
  g.fillStyle = L.core; g.fill(oval(-0.5, -0.3, 1.1, 1.6)); g.fillStyle = L.cut; g.fillRect(-1.1, -3.7, 2.2, 0.9); g.fillRect(-0.9, 2.8, 1.8, 0.7); g.fillRect(-0.2, 3.4, 0.4, 1.6);
}));

// ---------- Besitz: Banner, Rosette, Plakate, Kreide, Herrensitz, Laternenkranz ----------
// Leitloch eines Kults um (cx, cy), Halbmesser etwa 5 (Ortsschild, Banner, Dachluken)
export function emblem(cult, cx, cy) {
  const q = new Path2D(), kind = HOLE_KIND[patternOf(cult)];
  if (kind === 'keil') for (let k = 0; k < 7; k++) hole(q, 'keil', cx + Math.cos((k / 7) * TAU - 1.571) * 3.9, cy + Math.sin((k / 7) * TAU - 1.571) * 3.9, 1.1, (k / 7) * TAU - 1.571);
  else if (kind === 'punkt') for (let k = 0; k < 7; k++) hole(q, 'punkt', cx + Math.cos(k * 2.4) * k * 0.75, cy + Math.sin(k * 2.4) * k * 0.75, 1.15, 0);
  else hole(q, kind, cx - (kind === 'sichel' ? 1 : 0), cy, kind === 'welle' ? 1.7 : 2.9, kind === 'dreieck' ? -Math.PI / 2 : Math.PI / 2);
  return q;
}
const stamp = (K, cult, L, x, y, k) => { const { g } = K; g.save(); g.translate(x, y); g.scale(k, k); const e = emblem(cult, 0, 0); g.save(); g.translate(-0.8, -1.1); g.fillStyle = L.cut; g.fill(e); g.restore(); g.fillStyle = L.core; g.fill(e); g.restore(); };
// Banner am Mast mit gestanztem Zeichen; torn = im Streit unten abgerissen
export function mast(K, cult, L, torn) {
  const { M } = K; K.cast(-1, 1, 1, 20, 0.22); K.line([[0, 1.4], [0, -26]], 1.5, K.ep === 'neu' ? M.stone : M.wood); K.line([[-5, -24], [5, -24]], 1.2, K.ep === 'neu' ? M.stone : M.wood); K.pc(oval(0, -27, 1.5), M.gold, { lift: 0.6 });
  const low = torn ? [[4.4, -10], [2.6, -12.6], [1.2, -9.4], [-0.8, -13], [-2.4, -9.8], [-4.4, -12]] : K.ep === 'neu' ? [[4.4, -8], [-4.4, -8]] : [[4.4, -8.4], [0, -11], [-4.4, -8.4]];
  K.pc(P((p) => poly(p, [[-4.4, -23.6], [4.4, -23.6], ...low])), K.night ? L.paper : L.deep, { lift: 1.6, raw: true, light: L.warm, dark: L.cut, edge: 0.45 }); stamp(K, cult, L, 0, -17.6, 0.62);
}
// Runde Dachluke in Kultform
export const hatch = (K, cult, L, r) => { K.pc(oval(0, 0, r), K.M.sheet, { lift: 0.9, edge: 0.3 }); K.g.fillStyle = K.night ? L.paper : L.deep; K.g.fill(oval(0, 0, r * 0.8)); stamp(K, cult, L, 0, 0, r * 0.135); };
// Abgerissenes Plakat an der Hauswand
export const poster = (K, L, r, v) => { const w = r * 0.62, h = r * 0.66, x = (v - 0.5) * r * 0.7, y = -r * 0.34; K.pc(P((p) => poly(p, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2 + 0.4], [x + w / 2, y + h * 0.06], [x + w * 0.16, y - h * 0.04], [x + w * 0.02, y + h * 0.3], [x - w * 0.24, y + h * 0.16], [x - w / 2, y + h * 0.46]])), CRAFT.bone, { lift: 0.8, edge: 0.3 }); K.g.fillStyle = K.night ? L.paper : L.deep; K.g.fillRect(x - w * 0.36, y - h * 0.34, w * 0.72, h * 0.22); K.g.fillStyle = rgba(K.pal.shade, 0.5); K.g.fillRect(x - w * 0.36, y - h * 0.02, w * 0.4, 0.6); };
// Strichliste mit Kreide: n Striche, jeder fünfte quer
export const tally = (K, L, x, y, n) => { const { g } = K, p = new Path2D(); for (let k = 0; k < n; k++) { const b = Math.floor(k / 5), i = k % 5, u = x + b * 9; if (i < 4) { p.moveTo(u + i * 1.8, y); p.lineTo(u + i * 1.8 + 0.5, y - 5.2); } else { p.moveTo(u - 1.2, y - 1.2); p.lineTo(u + 7, y - 4.2); } } g.lineCap = 'round'; for (const [c, w] of [[rgba(L.cut, 0.4), 2], [K.night ? L.warm : L.deep, 1.15]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); } };
// Sitz der Herrin: Torbau mit zwei Türmen, hohe Fahne in der Farbe des Freibriefs (ohne Freibrief ungefärbt)
export function manor(K, r, L) {
  const { M } = K, tower = (x, y, w, h) => { K.cyl(x, y, w, h, M.wall, { top: null }); K.pc(P((p) => { for (let k = 0; k < 3; k++) p.rect(x - w + k * w * 0.76, y - h - r * 0.2, w * 0.48, r * 0.26); p.rect(x - w, y - h, w * 2, r * 0.12); }), M.sheet, { lift: 0.7, edge: 0.3 }); K.win(P((p) => arch(p, x, y - h * 0.5, w * 0.56, r * 0.4)), 0.5); };
  K.saddle(0, -r * 0.3, r * 1.7, r * 0.9, r * 0.66, { roof: M.roof, gilt: true }); K.line([[0, -r * 1.5], [0, -r * 2.75]], 1.1, M.wood); const c = L ? (K.night ? L.paper : L.deep) : K.N(M.sheet2); K.pc(P((p) => { p.moveTo(0.4, -r * 2.75); p.quadraticCurveTo(r * 0.5, -r * 2.95, r * 1.25, -r * 2.66); p.lineTo(r * 0.94, -r * 2.38); p.lineTo(r * 1.25, -r * 2.08); p.quadraticCurveTo(r * 0.5, -r * 2.3, 0.4, -r * 2.06); p.closePath(); }), c, { lift: 1.4, raw: true, light: L ? L.warm : null, dark: L ? L.cut : null, edge: 0.45 }); if (L) { K.g.fillStyle = L.core; K.g.fill(oval(r * 0.42, -r * 2.42, r * 0.13)); }
  tower(-r * 0.92, 0, r * 0.4, r * 1.34); tower(r * 0.92, 0, r * 0.4, r * 1.34); K.wall(0, r * 0.12, r * 1.16, r * 0.84, M.wall); K.win(P((p) => arch(p, 0, r * 0.12, r * 0.5, r * 0.62)), 1); K.pc(rect(-r * 0.66, -r * 0.84, r * 1.32, r * 0.14), M.gold, { lift: 0.5 });
}
// Laterne des Herzorts am Rand
export const wreathLamp = (K, L) => { K.line([[0, 1.6], [0, -5.4]], 1.1, K.ep === 'neu' ? K.M.stone : K.M.wood); K.pc(K.ep === 'neu' ? rect(-2.4, -11.6, 4.8, 6.4) : P((p) => poly(p, [[-2.2, -5.2], [-2.9, -9.2], [0, -12.4], [2.9, -9.2], [2.2, -5.2]])), L.paper, { lift: 1.1, raw: true, light: L.core, dark: L.cut, edge: 0.4 }); K.g.fillStyle = L.core; K.g.fill(oval(0, -8.2, 1.2, 1.9)); };
