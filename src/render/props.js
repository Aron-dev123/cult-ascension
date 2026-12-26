// Requisiten: einmal gebackene Papierteile für Zeichen am Ort (marks.js), Fundorte und Effekte (particles.js).
// Alle Farben aus palette.js; night wählt die abgedunkelte Fassung. Ursprung ist der Fußpunkt, wenn nichts anderes steht.
import { PALETTES, LIGHT, WEAR, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, piece, P, poly, shadow, noShadow } from './paper.js';
import { kit, oval, rect, sheetPath } from './works.js';
import { Store } from './figures.js';
import { hole } from './patterns.js';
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

// Nachtfeuer: Scheite (Mitte) und zwei Flammenbögen, Fuß bei y = 12
export const logs = () => once('scheite', () => bake(14, 8, 4, (g) => { g.lineCap = 'round'; for (const [c, w] of [['#2a2342', 5.4], ['#8a6c50', 3.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-9, 3); g.lineTo(9, -1); g.moveTo(-9, -1); g.lineTo(9, 3); g.stroke(); } }));
export const blaze = (n) => once(`flamme${n}`, () => bake(15, 26, 4, (g) => {
  g.translate(0, 12); const lick = (w, h, lean) => P((p) => { p.moveTo(0, 0); p.bezierCurveTo(-w * 1.4, -h * 0.04, -w * 1.05, -h * 0.5, -w * 0.36, -h * 0.62); p.quadraticCurveTo(-w * 0.24, -h * 0.44, 0, -h * 0.42); p.quadraticCurveTo(w * 0.1, -h * 0.76, w * lean, -h); p.bezierCurveTo(w * 0.7, -h * 0.6, w * 1.5, -h * 0.2, 0, 0); p.closePath(); });
  if (n) { piece(g, 4, lick(6.4, 19, 0.2), LIGHT.flame, { lift: 0, shade: WEAR.ember, edge: 0.3 }); g.fillStyle = LIGHT.core; g.fill(lick(3.6, 10, 0.3)); } else { const p = lick(9.4, 33, 0.5); g.lineJoin = 'round'; g.strokeStyle = '#6b2a1a'; g.lineWidth = 2; g.stroke(p); piece(g, 4, p, WEAR.ember, { lift: 0, shade: '#6b2a1a', light: '#ffc074', edge: 0.5 }); }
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
