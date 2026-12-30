// Wahrzeichen der Orte: je Epoche zehn kleine Papierbauten, etwas größer als ein Haus, dazu dasselbe Bild als
// gestanztes Zeichen fürs Ortsschild. Namen und Zuteilung liegen in core/data/stories.js (landmarkOf).
// Neu dazu: MARKS[id] = { w: halbe Breite, up: Höhe, dn: Tiefe vor dem Fußpunkt, art(K) } und SIGNS[id] = (f, l) => …
import { tone, rgba, WEAR } from './palette.js';
import { TAU, P, poly, blobPath } from './paper.js';
import { oval, rect, arch, sheetPath } from './works.js';

// Bunte Papiere, gedämpft: Ton, Rost, Glasur, Teig, Messing, Fisch
const TON = '#c08f72', ROST = '#a8604c', GLASUR = '#d3978f', TEIG = '#c99a66', MESSING = '#c39a4e', FISCH = '#c3cbd0', FLOSSE = '#8f9ea8', BEIN = '#fbf4e4';
const dots = (list) => P((p) => { for (const [x, y, r] of list) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } });
const curve = (a, b, c, d, n = 12) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]); });
// Laubkrone in drei Lagen, nach oben links heller
const crown = (K, list, col = K.M.leaf) => { K.pc(dots(list), tone(col, K.pal.shade, 0.16), { lift: 1.8 }); K.pc(dots(list.map(([x, y, r]) => [x - r * 0.14, y - r * 0.2, r * 0.76])), col, { lift: 0.9 }); K.pc(dots(list.map(([x, y, r]) => [x - r * 0.28, y - r * 0.42, r * 0.42])), tone(K.M.leaf2, '#fffdf0', 0.15), { lift: 0.5 }); };
const water = (K, path, col = K.pal.water2) => { K.g.fillStyle = K.N(tone(col, '#ffffff', 0.12)); K.g.fill(path); };
// Fisch mit Kopf bei (x, y), Richtung a
const fish = (K, x, y, l, a, col = FISCH) => { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x - c * u - s * v, y - s * u + c * v]; K.pc(P((p) => { p.moveTo(x, y); p.quadraticCurveTo(...at(l * 0.32, -l * 0.34), ...at(l * 0.76, -l * 0.05)); p.lineTo(...at(l, -l * 0.2)); p.lineTo(...at(l, l * 0.2)); p.lineTo(...at(l * 0.76, l * 0.05)); p.quadraticCurveTo(...at(l * 0.32, l * 0.34), x, y); p.closePath(); }), col, { lift: 0.9, edge: 0.3 }); };
// Spitz zulaufende Stange entlang von Punkten
const taper = (pts, w0, w1) => P((p) => { const side = (d) => pts.map(([x, y], k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + ((w1 - w0) * k) / (pts.length - 1)) * 0.5 * d; return [x - ((b[1] - a[1]) / l) * w, y + ((b[0] - a[0]) / l) * w]; }); poly(p, [...side(1), ...side(-1).reverse()]); });
const wood = (K, pts, w = 1.6) => K.line(pts, w, K.M.wood);
const steam = (K, list) => { K.pc(dots(list), '#e3e2e0', { lift: 1.2 }); K.pc(dots(list.map(([x, y, r]) => [x - r * 0.18, y - r * 0.22, r * 0.72])), '#ffffff', { lift: 0 }); };

export const MARKS = {
  // ---------- Stammeszeit ----------
  riesenrippen: { w: 16, up: 31, dn: 5, art(K) {
    K.pc(oval(0, -3.4, 16, 6.8), K.M.wall, { lift: 0.8 });
    for (const [x, y, s] of [[8.6, -9.6, 0.6], [4.6, -7, 0.74], [0.2, -3.8, 0.88], [-4.4, 0.4, 1.02]]) for (const d of [1, -1]) K.pc(P((p) => { p.moveTo(x + d * 11.4 * s, y); p.bezierCurveTo(x + d * 15.4 * s, y - 14 * s, x + d * 11 * s, y - 27 * s, x + d * 0.8 * s, y - 29.6 * s); p.bezierCurveTo(x + d * 7 * s, y - 24 * s, x + d * 10.6 * s, y - 13 * s, x + d * 7.4 * s, y + 0.4); p.closePath(); }), d > 0 ? tone(BEIN, K.M.wall, 0.34) : BEIN, { lift: 1.5, edge: 0.5 });
  } },
  hohlbaum: { w: 14, up: 34, dn: 3, art(K) {
    K.pc(P((p) => { p.moveTo(-13, 2.4); p.quadraticCurveTo(-7.4, -1, -6.8, -9); p.lineTo(-9.6, -20); p.lineTo(-5.4, -21); p.lineTo(-2.4, -15); p.lineTo(1.4, -23); p.lineTo(4.6, -22); p.lineTo(6, -14); p.lineTo(11, -19); p.lineTo(12, -16.6); p.lineTo(7.4, -9); p.quadraticCurveTo(8, -1, 13.4, 2); p.quadraticCurveTo(7, 1.4, 5.4, 3.4); p.quadraticCurveTo(0, 1.4, -5, 3.6); p.quadraticCurveTo(-8, 1.6, -13, 2.4); p.closePath(); }), tone(K.M.wood, K.M.roof2, 0.25), { lift: 2, tex: K.tex() });
    for (const x of [-4.8, 5]) K.line([[x, -2], [x * 0.96, -13]], 0.6, K.M.dark);
    K.win(P((p) => { p.moveTo(-4, 1); p.quadraticCurveTo(-5, -10, 0.4, -12.4); p.quadraticCurveTo(5, -9, 4, 1); p.closePath(); }), 1.4);
    crown(K, [[-9.6, -21, 6.6], [9.8, -20, 6.4], [-4.6, -27, 7], [5.2, -27, 7], [0, -22, 5]]);
  } },
  wippstein: { w: 15, up: 30, dn: 3, art(K) {
    K.rock(8.4, 0.4, 7, 4.6, 4); K.rock(-1.4, 1.4, 15, 10.6, 2, K.M.wall2); const b = P((p) => p.ellipse(1.4, -18.4, 15.6, 10, -0.25, 0, TAU));
    K.cast(-9, 10, -6, 12, 0.24); K.pc(b, K.M.stone, { lift: 2.6, tex: K.tex() }); K.g.save(); K.g.clip(b); K.g.fillStyle = rgba('#fffdf2', 0.42); K.g.fill(P((p) => p.ellipse(-2.6, -23.6, 13, 6.2, -0.32, 0, TAU))); K.g.fillStyle = rgba(K.pal.shade, 0.22); K.g.fill(P((p) => p.ellipse(6.4, -10.4, 15, 5.4, -0.25, 0, TAU))); K.g.restore();
    K.line([[4.6, -27], [2.8, -22], [5.4, -18.4], [4, -14]], 0.7, K.M.dark); K.pc(dots([[-8.6, -21.4, 2.6], [-5.8, -23.4, 2.2]]), K.M.leaf2, { lift: 0.4 }); wood(K, [[15, 1.4], [11.4, -13.4]], 1.8);
  } },
  lehmofen: { w: 14, up: 33, dn: 4, art(K) {
    const c = tone(K.M.wall, TON, 0.55); K.cast(-11, 11, 0, 24); steam(K, [[0.6, -27.6, 2.4], [3, -30.4, 3], [6.8, -32, 2.2]]); K.cyl(0, -20, 3.8, 5, c, { top: K.M.dark }); K.dome(0, 0, 13, 22, c, { ribs: 3 });
    for (const y of [-7.4, -14]) K.line(curve([-12.6 + (y < -10 ? 2.6 : 0), y], [-6, y + 4.4], [6, y + 4.4], [12.6 - (y < -10 ? 2.6 : 0), y]), 0.6, ROST);
    K.pc(P((p) => { arch(p, 0, 3.6, 13.4, 14.4); }), tone(c, '#fffdf0', 0.35), { lift: 1.2 }); K.win(P((p) => arch(p, 0, 3.2, 9.4, 11.6)), 2.4); K.pc(P((p) => { p.moveTo(-3.4, 3); p.quadraticCurveTo(-3.6, -2, -0.6, -5.4); p.quadraticCurveTo(3.8, -1.6, 3.2, 3); p.closePath(); }), K.lit ? WEAR.ember : K.M.dark, { lift: 0, raw: K.lit });
    for (const [x, y] of [[11.8, 2.6], [15.4, 2.6], [13.6, -0.2]]) K.pc(oval(x, y, 1.9), K.M.roof2, { lift: 0.8 });
  } },
  einbaum: { w: 18, up: 23, dn: 3, art(K) {
    K.cast(-13, 14, 0, 12); for (const x of [-10, 10]) { wood(K, [[x - 2.6, 2], [x, -10]]); wood(K, [[x + 2.6, 1.4], [x, -10]]); } K.win(P((p) => { p.moveTo(-13.6, -8.4); p.quadraticCurveTo(0, -11.4, 13.6, -8.4); p.lineTo(11, -5); p.lineTo(-11, -5); p.closePath(); }), 0.9); K.bench(0, 1.4, 12);
    const c = tone(K.M.wood, K.M.roof2, 0.42), hull = P((p) => { p.moveTo(-19, -7.4); p.quadraticCurveTo(-15, -21, 0, -21.6); p.quadraticCurveTo(15, -21, 19, -7.4); p.quadraticCurveTo(9, -10.6, 0, -10.4); p.quadraticCurveTo(-9, -10.6, -19, -7.4); p.closePath(); }); K.pc(hull, c, { lift: 2.2, tex: K.tex() });
    K.tint(hull, 0, -21, 0, -8, [[0, '#fffdf0', 0.42], [0.55, '#fffdf0', 0], [1, K.pal.shade, 0.3]]); for (const v of [0.34, 0.68]) K.line(curve([-17 + v * 3, -9 - v * 5], [-9, -12 - v * 8], [9, -12 - v * 8], [17 - v * 3, -9 - v * 5]), 0.6, K.M.dark); K.line(curve([-13, -18.6], [-6, -23], [6, -23], [13, -18.6]), 1.6, tone(c, '#fffdf0', 0.5));
    wood(K, [[16.4, 2], [18.6, -12]], 1); K.pc(oval(18.9, -13.6, 1.7, 3.2), K.M.roof2, { lift: 0.8 });
  } },
  muschelberg: { w: 16, up: 28, dn: 3, art(K) {
    K.cast(-12, 12, 0, 14); K.pc(P((p) => { p.moveTo(-16, 2); p.quadraticCurveTo(-9, -13, 0, -14); p.quadraticCurveTo(9, -13, 16, 2); p.quadraticCurveTo(0, 6, -16, 2); p.closePath(); }), K.M.wall2, { lift: 1.6 });
    const shell = (x, y, r, c) => { const p = P((q) => { q.moveTo(x - r * 0.24, y); for (let k = 0; k <= 5; k++) { const a = Math.PI * (1.06 + k * 0.176), b = a - 0.27; if (k) q.quadraticCurveTo(x + Math.cos(b) * r * 1.2, y + Math.sin(b) * r * 1.2, x + Math.cos(a) * r, y + Math.sin(a) * r); else q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } q.lineTo(x + r * 0.24, y); q.closePath(); }); K.pc(p, c, { lift: 0.9, edge: 0.35 }); K.g.strokeStyle = rgba(K.pal.shade, 0.34); K.g.lineWidth = r > 6 ? 0.8 : 0.5; K.g.beginPath(); for (let k = 1; k < 5; k++) { const a = Math.PI * (1.06 + k * 0.176); K.g.moveTo(x, y); K.g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); } K.g.stroke(); };
    const c = [BEIN, '#e3c5b2', K.M.sheet2, BEIN, '#d9b3a4']; shell(0, -12, 13.6, '#f0d3c0');
    for (const [y, w, n] of [[-9, 13, 4], [-3.6, 22, 6], [2, 27, 7]]) for (let k = 0; k < n; k++) shell((k / (n - 1) - 0.5) * w, y - Math.abs(k / (n - 1) - 0.5) * -2.4, 3.7, c[(k * 2 + n) % 5]);
  } },
  geweihtor: { w: 17, up: 35, dn: 3, art(K) {
    for (const d of [1, -1]) { const main = curve([d * 11.4, 1], [d * 18.6, -10], [d * 14, -27], [d * 1.6, -29.6], 18), c = d < 0 ? BEIN : tone(BEIN, K.M.wall, 0.42), all = taper(main, 4.6, 2.2);
      for (const [k, x, y, w] of [[4, 19.4, -15, 2.6], [7, 21, -24, 2.8], [10, 15.4, -33, 2.8], [13, 8, -36, 2.4], [6, 7.6, -17, 2.2]]) all.addPath(taper(curve([main[k][0], main[k][1]], [main[k][0] + (d * x - main[k][0]) * 0.5, main[k][1] + (y - main[k][1]) * 0.16], [d * x, main[k][1] + (y - main[k][1]) * 0.6], [d * x, y], 8), w, 0.5));
      K.g.strokeStyle = K.N(tone(K.M.wood, K.M.roof2, 0.3)); K.g.lineWidth = 1.3; K.g.lineJoin = 'round'; K.g.stroke(all); K.pc(all, c, { lift: 1.6, edge: 0.4 }); K.rock(d * 11.4, 2.4, 8.4, 5.4, d + 4); }
    K.line([[0, -28.6], [0, -21]], 0.7, K.M.wood); K.pc(oval(0, -17.6, 3.2, 3.9), K.M.roof2, { lift: 1 }); K.win(oval(0, -17.6, 1.9, 2.6), 0.9);
  } },
  bienenkoerbe: { w: 15, up: 26, dn: 4, art(K) {
    const straw = tone(K.M.roof2, MESSING, 0.42), hive = (x, y, r, h) => { K.dome(x, y, r, h, straw, { ribs: 2, lift: 1.6 }); for (let k = 1; k < 5; k++) { const u = k / 5, w = r * Math.sqrt(1 - u * u * 0.92); K.line(curve([x - w, y - h * u], [x - w * 0.5, y - h * u + r * 0.34], [x + w * 0.5, y - h * u + r * 0.34], [x + w, y - h * u], 8), 0.7, tone(straw, K.M.dark, 0.4)); } K.win(P((p) => arch(p, x, y + r * 0.26, r * 0.56, r * 0.6)), 0.7); };
    K.cast(-14, 14, 0, 9); for (const x of [-12, -3, 4, 13]) wood(K, [[x, 2.6], [x, -3]], 1.5); K.pc(rect(-15.4, -4.8, 31, 2.6), K.M.wood, { lift: 1 }); hive(0, -9.6, 7.4, 15); K.pc(rect(-7, -7.6, 14, 2.4), K.M.wall2, { lift: 0.8 }); hive(-9.6, -5.4, 5.8, 11.4); hive(9.8, -5.4, 5.8, 11.4);
    for (const [x, y] of [[-13, -19], [6.6, -25], [14.6, -20], [-5.4, -27]]) { K.pc(oval(x, y, 1.5, 1.1), MESSING, { lift: 0.6, edge: 0.2 }); K.g.fillStyle = K.N(K.M.dark); K.g.fillRect(x - 0.1, y - 1, 0.7, 2); }
  } },
  dampfloch: { w: 14, up: 34, dn: 5, art(K) {
    K.cast(-10, 10, 0, 8); for (const [x, y, w, k] of [[-7, -5, 7, 1], [0, -6.4, 8, 2], [7, -5, 7, 3]]) K.rock(x, y, w, 5.4, k, K.M.wall2); K.pc(oval(0, -2.6, 11, 5.4), K.M.wall2, { lift: 0.8 }); K.win(oval(0, -3, 7.6, 3.4), 1.8);
    steam(K, [[0.4, -6.6, 3.4], [-1.6, -11.4, 4.4], [2.4, -16, 5], [-2.4, -20.6, 5.2], [2.8, -25.4, 6], [8.6, -28.4, 4.4], [-3.6, -28.6, 4.6]]); K.line(curve([-1, -8], [-5, -13], [5, -16], [0, -22]), 0.8, '#c9c8ca');
    for (const [x, y, w, k] of [[-10.6, 0.4, 7.4, 5], [-4, 3.4, 8, 6], [4, 3.4, 7.6, 7], [10.6, 0.6, 7.4, 8]]) K.rock(x, y, w, 5.6, k, K.M.stone);
  } },
  fischgestell: { w: 16, up: 29, dn: 3, art(K) {
    K.cast(-13, 13, 0, 14); for (const x of [-13, 13]) { wood(K, [[x - 4, 2.4], [x + 1.4, -28]], 1.9); wood(K, [[x + 4, 1.6], [x - 1.4, -28]], 1.9); } for (const y of [-25, -13]) wood(K, [[-16, y], [16, y]], 1.7);
    for (let k = 0; k < 5; k++) fish(K, -9.2 + k * 4.6, -14.6 + (k % 2) * 0.8, 10, Math.PI / 2, k % 2 ? FLOSSE : FISCH); for (let k = 0; k < 4; k++) fish(K, -7 + k * 4.8, -2 - (k % 2), 10, Math.PI / 2, k % 2 ? TON : FISCH);
  } },

  // ---------- Mittelalter ----------
  muehlrad: { w: 17, up: 27, dn: 4, art(K) {
    K.saddle(-7, -2, 17, 11, 9, { roof: K.M.roof2 }); K.win(P((p) => { arch(p, -11.4, -2, 4, 6.4); }), 0.8); K.pc(oval(6, 2.4, 13, 3.6), K.M.stone, { lift: 1 }); water(K, oval(6, 2.2, 11.4, 2.7));
    const x = 6, y = -10.4, r = 11, c = tone(K.M.wood, K.M.roof2, 0.34); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.13; K.line([[x + Math.cos(a) * (r - 2.6), y + Math.sin(a) * (r - 2.6)], [x + Math.cos(a) * (r + 2.6), y + Math.sin(a) * (r + 2.6)]], 2.3, c); }
    K.pc(P((p) => { p.arc(x, y, r, 0, TAU); p.moveTo(x + r - 2.6, y); p.arc(x, y, r - 2.6, 0, TAU, true); }), tone(c, '#fffdf0', 0.24), { lift: 1.6 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.4; K.line([[x, y], [x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)]], 1.5, c); } K.pc(oval(x, y, 2.6), K.M.gold, { lift: 1 });
    K.pc(oval(x - 4, 1.8, 3, 0.9), '#ffffff', { lift: 0 }); K.pc(oval(x + 5, 2.6, 2.4, 0.8), '#ffffff', { lift: 0 });
  } },
  schiefturm: { w: 14, up: 36, dn: 3, art(K) {
    K.cast(-7, 9, 0, 30); wood(K, [[16.4, 1.6], [8.4, -16.4]], 2); wood(K, [[13.6, 2], [16.8, 1.4]], 2.4); K.g.save(); K.g.translate(-2.6, 0); K.g.rotate(0.2);
    for (let q = 0; q < 4; q++) { const y = -q * 7.4, w = 8.2 - q * 0.7; K.cyl(0, y, w, 7.2, q % 2 ? K.M.wall : K.M.sheet, { top: null }); K.win(P((p) => { for (const u of [-0.56, 0, 0.56]) arch(p, u * w, y - 0.4 + (1 - Math.abs(u)) * 1.6, 2.7, 4.8); }), 0.6); K.pc(P((p) => { p.ellipse(0, y - 6.6, w + 1.1, (w + 1.1) * 0.3, 0, 0, Math.PI); p.ellipse(0, y - 8, w + 1.1, (w + 1.1) * 0.3, 0, Math.PI, 0, true); p.closePath(); }), K.M.wall2, { lift: 0.7 }); }
    K.cone(0, -29.6, 6.4, 6.4, K.M.roof, { n: 4 }); K.g.restore();
  } },
  ziehbrunnen: { w: 16, up: 33, dn: 4, art(K) {
    K.cast(-12, 6, 0, 8); K.cyl(-5.4, 1.2, 8.8, 7, K.M.stone, { top: K.M.sheet2 }); for (const [x, y] of [[-10, -1], [-4, 1], [1, -0.4], [-7.6, 3], [-0.6, 3.2]]) K.pc(rect(x - 1.7, y - 1.4, 3.4, 1.9), K.M.wall2, { lift: 0.2, edge: 0.2 }); K.win(oval(-5.4, -5.8, 6.6, 1.9), 1);
    wood(K, [[9, 2.6], [9, -19], [6.4, -23]], 2.4); wood(K, [[9, -19], [11.6, -23]], 2); K.line([[17.4, -12.6], [-6.4, -32]], 2, tone(K.M.wood, K.M.roof2, 0.3)); K.rock(16.4, -9.4, 6.4, 6.6, 3, K.M.wall2); K.line([[-5.6, -31.4], [-5.6, -15.4]], 0.7, K.M.dark); K.cyl(-5.6, -9.8, 3, 5.4, tone(K.M.wood, K.M.roof2, 0.4), { top: K.pal.water2 });
  } },
  marktlinde: { w: 17, up: 35, dn: 5, art(K) {
    K.cast(-8, 12, 0, 26, 0.24); const ring = (a0, a1, c) => K.pc(P((p) => { p.ellipse(0, -0.6, 12.6, 5.2, 0, a0, a1); p.ellipse(0, -0.6, 9.4, 3.4, 0, a1, a0, true); p.closePath(); }), c, { lift: 1.2 }); ring(Math.PI, TAU, K.M.roof2);
    K.pc(P((p) => { p.moveTo(-4.6, 0.6); p.quadraticCurveTo(-2.4, -5, -2.8, -17); p.lineTo(3, -17); p.quadraticCurveTo(2.6, -5, 5, 0.4); p.quadraticCurveTo(0, 2.4, -4.6, 0.6); p.closePath(); }), K.M.wood, { lift: 1.4 }); for (const a of [0.5, 1.571, 2.64]) K.pc(rect(Math.cos(a) * 11 - 0.8, -0.6 + Math.sin(a) * 4.3, 1.6, 4), K.M.wood, { lift: 0.4 }); ring(0, Math.PI, tone(K.M.roof2, '#fffdf0', 0.24));
    crown(K, [[-11, -16.6, 6.4], [11, -16.6, 6.4], [-8, -24.4, 7.4], [8.2, -24.4, 7.4], [0, -28, 7.6], [0, -18, 8.4]], tone(K.M.leaf, '#8fae74', 0.4)); for (const [x, y] of [[-9, -11.4], [1.4, -9.4], [10, -11.6]]) { K.line([[x, y - 3], [x, y]], 0.5, K.M.dark); K.win(oval(x, y + 1.4, 1.5, 1.9), 0.7); }
  } },
  windmuehle: { w: 16, up: 36, dn: 3, art(K) {
    K.cast(-7, 8, 0, 22); const t = P((p) => { p.moveTo(-8.4, 0); p.lineTo(-5.2, -19); p.lineTo(5.2, -19); p.lineTo(8.4, 0); p.quadraticCurveTo(0, 5, -8.4, 0); p.closePath(); }); K.pc(t, K.M.wall, { lift: 1.8, tex: K.tex() }); K.tint(t, -8, 0, 8, 0, [[0, '#fffdf4', 0.34], [0.45, '#fffdf4', 0], [1, K.pal.shade, 0.32]]); K.pc(P((p) => { p.ellipse(0, -8, 9, 2.8, 0, 0, Math.PI); p.ellipse(0, -9.6, 8.6, 2.6, 0, Math.PI, 0, true); p.closePath(); }), K.M.wood, { lift: 1 });
    K.win(P((p) => { arch(p, 0, 2, 4.4, 6.4); p.rect(-1.3, -15, 2.6, 3); }), 0.8); K.dome(0, -18.4, 6.4, 7.4, K.M.roof, { ribs: 3 });
    // Dem Gerücht nach fehlt ein halber Flügel
    const x = 0, y = -20.4; for (let k = 0; k < 4; k++) { const a = 0.52 + (k * TAU) / 4, c = Math.cos(a), s = Math.sin(a), l = k === 3 ? 8.4 : 16, at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; K.pc(P((p) => poly(p, k === 3 ? [at(3, 0), at(8.4, 0), at(6.6, 2.4), at(7.4, 4.6), at(3, 4.6)] : [at(3, 0), at(l, 0), at(l, 4.8), at(3, 4.8)])), BEIN, { lift: 1.2, edge: 0.35 }); K.g.strokeStyle = rgba(K.pal.shade, 0.5); K.g.lineWidth = 0.55; K.g.beginPath(); for (let u = 5.4; u < l - 0.6; u += 2.7) { K.g.moveTo(...at(u, 0)); K.g.lineTo(...at(u, 4.8)); } K.g.stroke(); K.line([[x, y], at(l, 0)], 1.3, K.M.wood); }
    K.pc(oval(x, y, 1.9), K.M.gold, { lift: 1 });
  } },
  taubenhaus: { w: 12, up: 36, dn: 3, art(K) {
    K.cast(-3, 5, 0, 24); wood(K, [[0, 2.4], [0, -8]], 3.2); for (const d of [-1, 1]) wood(K, [[d * 0.6, -3], [d * 6.4, -9.6]], 1.5);
    for (let q = 0; q < 2; q++) { const y = -9 - q * 8.4, w = 9 - q * 1.2; K.pc(oval(0, y, w + 2.2, 3.2), K.M.roof2, { lift: 1.2 }); K.cyl(0, y - 0.6, w, 7.4, q ? K.M.sheet : K.M.wall, { top: null }); K.win(P((p) => { for (const u of [-0.62, -0.02, 0.58]) arch(p, u * w, y + (1 - Math.abs(u)) * 1.5 - 0.6, 3, 4.6); }), 0.6); } K.cone(0, -24.4, 10, 9.6, K.M.roof, { n: 5 }); K.pc(oval(0, -34.4, 1.3), K.M.gold, { lift: 0.6 });
    for (const [x, y, d] of [[-13, -25, 1], [12.4, -30, -1], [10.6, -9.6, -1]]) K.pc(P((p) => { p.moveTo(x - d * 4, y + 1); p.quadraticCurveTo(x - d, y + 2.6, x + d * 2, y + 0.4); p.lineTo(x + d * 4, y - 0.4); p.lineTo(x + d * 2.2, y - 1.4); p.quadraticCurveTo(x + d * 0.6, y - 1, x, y - 0.4); p.lineTo(x - d * 1.8, y - 4); p.lineTo(x - d * 1.8, y); p.closePath(); }), '#ffffff', { lift: 0.9, edge: 0.3 });
  } },
  heckenlabyrinth: { w: 18, up: 22, dn: 9, art(K) {
    K.pc(rect(-18, -11.6, 36, 22.4), K.M.sheet, { lift: 1.4 }); const at = (u, v) => [u * 1.04, v * 0.62 - 0.6], c = tone(K.M.leaf, '#8fae74', 0.3), walls = [];
    // Hecken als Strecken im Grundriss, hinten zuerst; jede mit dunkler Seite und heller Oberkante
    for (const [r, gaps] of [[15.4, [[0, 15.4]]], [10, [[-10, -2]]], [4.8, [[4.8, 0]]]]) for (const [a, b] of [[[-r, -r], [r, -r]], [[-r, -r], [-r, r]], [[r, -r], [r, r]], [[-r, r], [r, r]]]) { const gap = gaps.find(([gx, gy]) => (a[0] === b[0] ? gx === a[0] && gy >= a[1] : a[1] === b[1] && gy === a[1] && Math.abs(gx) < r)); if (!gap) { walls.push([a, b]); continue; } const t = a[0] === b[0] ? 1 : 0, m = gap[t], lo = [...a], hi = [...b]; lo[t] = m - 2.4; hi[t] = m + 2.4; walls.push([a, lo], [hi, b]); }
    walls.push([[-15.4, 5], [-10, 5]], [[4.8, -10], [4.8, -4.8]]); walls.sort((p, q) => p[0][1] + p[1][1] - q[0][1] - q[1][1]);
    for (const [a, b] of walls) { const [x0, y0] = at(...a), [x1, y1] = at(...b); K.line([[x0, y0], [x1, y1]], 2.1, tone(c, K.pal.shade, 0.34)); K.line([[x0, y0 - 1.9], [x1, y1 - 1.9]], 1.9, c); K.g.strokeStyle = rgba('#fffdf0', 0.36); K.g.lineWidth = 0.6; K.g.beginPath(); K.g.moveTo(x0 - 0.2, y0 - 2.4); K.g.lineTo(x1 - 0.2, y1 - 2.4); K.g.stroke(); }
    wood(K, [[0, -1], [0, -20]], 1.2); K.pc(P((p) => poly(p, [[0.4, -20.6], [10, -17.4], [0.4, -14]])), TON, { lift: 1.2 });
  } },
  zollschranke: { w: 17, up: 25, dn: 3, art(K) {
    K.gab(9.6, 0, 10.4, 12, 8.4, 6, { roof: K.M.roof }); K.win(P((p) => { arch(p, 9.6, -0.2, 4.4, 8.2); p.rect(8.2, -13.6, 2.8, 2.6); }), 0.8); K.cast(-1, 3, 2, 8); K.pc(rect(-0.6, -7.4, 4, 10), K.M.wood, { lift: 1.4 }); K.pc(rect(-1.4, -9, 5.6, 2.2), K.M.wall2, { lift: 0.8 });
    const a = -2.62, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [1.4 + c * u - s * v, -5 + s * u + c * v], n = 7; for (let k = 0; k < n; k++) K.pc(P((p) => poly(p, [at(k * 3.1, -1.7), at((k + 1) * 3.1, -1.7), at((k + 1) * 3.1, 1.7), at(k * 3.1, 1.7)])), k % 2 ? BEIN : ROST, { lift: 1.2, edge: 0.3 }); K.pc(P((p) => { const [x, y] = at(-3.4, 0); p.arc(x, y, 3, 0, TAU); }), K.M.stone, { lift: 1.2 }); K.pc(oval(1.4, -5, 1.4), K.M.gold, { lift: 0.6 }); K.line([at(20.6, 1.6), [at(20.6, 0)[0], -9.6]], 0.6, K.M.dark); K.win(oval(at(20.6, 0)[0], -8, 1.5, 1.9), 0.7); K.rock(-14.6, 2.4, 6, 4, 6, K.M.stone);
  } },
  karpfenteich: { w: 17, up: 25, dn: 9, art(K) {
    K.pc(sheetPath(K.ep, 0, 0, 17.6, 9.4, 3), K.M.stone, { lift: 1.6 }); const pond = oval(0, -0.2, 14.8, 7); K.g.fillStyle = K.N(K.pal.water1); K.g.fill(pond); K.g.save(); K.g.clip(pond); water(K, oval(-1.6, 1.4, 14.4, 6.4)); K.g.strokeStyle = rgba('#ffffff', 0.7); K.g.lineWidth = 0.8; for (const r of [4.4, 7.4]) { K.g.beginPath(); K.g.ellipse(5.4, 1, r, r * 0.42, 0, 0, TAU); K.g.stroke(); } K.g.restore();
    for (const [x, y, r] of [[-10, 2, 2.6], [-6, 4, 2.2], [-9.4, -2.6, 2]]) K.pc(P((p) => { p.moveTo(x, y); p.ellipse(x, y, r, r * 0.6, 0, 0.3, TAU - 0.3); p.closePath(); }), K.M.leaf, { lift: 0.6 }); for (const [x, h, d] of [[13, 13, 1], [15, 10, 2], [11.4, 10, -1]]) { K.line([[x, 1], [x + d, -h]], 0.8, K.M.leaf); K.pc(oval(x + d, -h - 1.4, 1, 2.3), K.M.wood, { lift: 0.4 }); }
    // Der Karpfen springt: gebogener Leib, Schwanz noch über dem Ring im Wasser
    K.pc(P((p) => { p.moveTo(-10.6, -12.4); p.bezierCurveTo(-9.6, -22.4, 0.6, -26, 6, -18.6); p.bezierCurveTo(8.6, -15, 8.4, -9, 7.4, -5.6); p.lineTo(12, -1); p.lineTo(6.2, -2.4); p.lineTo(1, 0); p.lineTo(4, -5.8); p.bezierCurveTo(3, -9.4, 0.4, -10.4, -3, -9.4); p.quadraticCurveTo(-7.4, -8.4, -10.6, -12.4); p.closePath(); }), tone(TON, WEAR.ember, 0.3), { lift: 1.6, edge: 0.5 }); K.pc(P((p) => { p.moveTo(-1.6, -21.6); p.quadraticCurveTo(3, -25.4, 6.4, -20.6); p.lineTo(4.4, -18.6); p.quadraticCurveTo(1.6, -21, -1.6, -21.6); p.closePath(); }), ROST, { lift: 0.6 }); for (const [x, y, r] of [[-1.4, -16.6, 2.4], [4.4, -12, 1.9]]) K.pc(oval(x, y, r, r * 0.8), BEIN, { lift: 0 }); K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(-6.4, -15.4, 0.9));
  } },
  wetterhahn: { w: 15, up: 37, dn: 4, art(K) {
    K.cyl(0, 2, 8.4, 3.4, K.M.stone); K.cyl(0, -1.4, 5.4, 3.2, K.M.wall2); wood(K, [[0, -3.6], [0, -17]], 2.2); K.line([[-14, -10], [13, -10]], 1.4, K.M.roof); K.pc(P((p) => poly(p, [[-17.4, -10], [-12.4, -13], [-12.4, -7]])), K.M.roof, { lift: 1 }); K.pc(P((p) => poly(p, [[16.6, -13], [11, -13], [13.4, -10], [11, -7], [16.6, -7], [14.6, -10]])), K.M.roof, { lift: 1 });
    K.pc(P((p) => { p.moveTo(-10.6, -27); p.lineTo(-13.4, -25.4); p.lineTo(-10, -24.6); p.quadraticCurveTo(-8.6, -16.4, 0, -15.6); p.quadraticCurveTo(6, -16, 7.4, -21); p.quadraticCurveTo(10.6, -18.6, 14.6, -20.4); p.quadraticCurveTo(12.6, -22, 12.4, -24.4); p.quadraticCurveTo(14.6, -23.8, 16.6, -25.4); p.quadraticCurveTo(12.8, -27, 12.4, -30); p.quadraticCurveTo(14, -30.4, 14.6, -32.6); p.quadraticCurveTo(6.6, -35, 3.6, -26); p.quadraticCurveTo(-0.6, -23.4, -3.4, -27.4); p.quadraticCurveTo(-4.4, -31.6, -7.4, -31.8); p.quadraticCurveTo(-10.4, -31, -10.6, -27); p.closePath(); }), MESSING, { lift: 2.2, edge: 0.6, tex: K.tex() });
    K.pc(dots([[-9.4, -32.6, 1.7], [-7, -33.8, 1.9], [-4.8, -32.6, 1.7]]), ROST, { lift: 0.6 }); K.pc(oval(-10.6, -22.8, 1.3, 2.1), ROST, { lift: 0.5 }); K.pc(P((p) => { p.moveTo(-3.4, -22.6); p.quadraticCurveTo(2, -24, 5.4, -20.6); p.quadraticCurveTo(1, -17, -3.4, -22.6); p.closePath(); }), tone(MESSING, '#fffdf0', 0.42), { lift: 0.8 }); K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(-8.2, -28.4, 0.9));
  } },

  // ---------- Neuzeit ----------
  riesenrad: { w: 16, up: 37, dn: 3, art(K) {
    const x = 0, y = -20, r = 13.4, n = 10, c = K.M.sheet2; K.cast(-9, 11, 0, 14); K.pc(rect(-12, -1.6, 24, 4), K.M.wall2, { lift: 1.2 }); for (const d of [-1, 1]) K.line([[d * 5.4, 0], [d * 0.6 + 2, y]], 1.8, tone(K.M.dark, K.M.stone, 0.5)); K.g.save(); for (let k = 0; k < n; k++) { const a = (k / n) * TAU + 0.16; K.line([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 0.7, K.M.stone); } K.g.restore();
    for (const [q, w] of [[r, 1.9], [r - 3.6, 0.9]]) K.pc(P((p) => { p.arc(x, y, q, 0, TAU); p.moveTo(x + q - w, y); p.arc(x, y, q - w, 0, TAU, true); }), c, { lift: 1.2 }); for (const d of [-1, 1]) K.line([[d * 9, 1.4], [x, y]], 2.3, K.M.dark); K.pc(oval(x, y, 2.6), K.M.gold, { lift: 1 });
    const col = [K.M.wall, TON, K.M.sheet, K.M.leaf, K.M.roof2]; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + 0.16, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; K.pc(P((p) => { p.moveTo(u - 2.7, v - 0.6); p.lineTo(u + 2.7, v - 0.6); p.lineTo(u + 2, v + 3.8); p.lineTo(u - 2, v + 3.8); p.closePath(); }), col[k % 5], { lift: 0.9, edge: 0.3 }); K.win(rect(u - 1.3, v + 0.4, 2.6, 1.4)); }
  } },
  gasometer: { w: 16, up: 34, dn: 4, art(K) {
    K.cast(-13, 13, 0, 26); const post = (u, back) => K.line([[u * 15, -0.4 + Math.sqrt(1 - u * u) * (back ? -3.6 : 4)], [u * 15, -29 + Math.sqrt(1 - u * u) * (back ? -3.6 : 4)]], back ? 1 : 1.5, back ? K.M.stone : tone(K.M.dark, K.M.stone, 0.35)), hoop = (y, back) => K.line(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI + (back ? Math.PI : 0); return [Math.cos(a) * 15, y + Math.sin(a) * 4]; }), back ? 0.9 : 1.3, back ? K.M.stone : tone(K.M.dark, K.M.stone, 0.35));
    for (const u of [-0.7, 0, 0.7]) post(u, true); hoop(-29, true); K.cyl(0, 0, 13, 19, tone(K.M.roof2, TON, 0.3), { top: K.M.leaf2, ry: 3.6 }); for (const q of [5.4, 11.6]) K.line(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * Math.PI; return [Math.cos(a) * 13, -q + Math.sin(a) * 3.6]; }), 0.8, K.M.dark); K.win(P((p) => arch(p, 0, 3.4, 5.4, 6.4)), 0.8);
    K.pc(dots([[1.6, -21.4, 2.1], [4, -21.8, 2.2], [3, -23, 2]]), '#ffffff', { lift: 0.8 }); K.pc(oval(-0.8, -22.2, 1.3, 1.1), K.M.dark, { lift: 0.3 }); for (const u of [-1, -0.62, -0.2, 0.24, 0.66, 1]) post(u); hoop(-29); hoop(-15);
  } },
  freibad: { w: 18, up: 29, dn: 9, art(K) {
    K.pc(sheetPath('neu', 0, 0, 18.6, 10.4), K.M.sheet, { lift: 1.6, tex: K.tex(0.3, 'raster') }); const pool = P((p) => poly(p, [[-15.4, -3], [-12, -6.4], [9.6, -6.4], [12.4, -3], [12.4, 3.4], [9.4, 7], [-12, 7], [-15.4, 3.4]])); K.g.fillStyle = K.N(K.pal.water1); K.g.fill(pool); K.g.save(); K.g.clip(pool); K.g.translate(0.6, 1.8); water(K, pool); K.g.restore(); K.g.strokeStyle = rgba('#ffffff', 0.8); K.g.lineWidth = 0.9; for (const y of [-0.6, 3]) { K.g.beginPath(); for (let k = 0; k < 13; k++) K.g.lineTo(-13 + k * 1.8, y + (k % 2) * 1.2); K.g.stroke(); }
    for (const x of [10.4, 15]) K.line([[x, 0], [x, -24]], 1.2, K.M.stone); for (let k = 0; k < 7; k++) K.line([[10.4, -2.6 - k * 3], [15, -2.6 - k * 3]], 0.7, K.M.stone); K.pc(P((p) => poly(p, [[7.6, -25], [17, -25], [15.6, -23], [8.8, -23]])), K.M.sheet2, { lift: 1 });
    const chute = [...curve([10, -24], [-2, -25], [-13, -21], [-9, -15.4], 10), ...curve([-9, -15.4], [-5.6, -10.4], [5, -14], [3.4, -7.4], 8).slice(1), ...curve([3.4, -7.4], [2.4, -3.6], [-2, -3.4], [-5.4, -0.6], 6).slice(1)]; K.line([[-7.4, 0], [-7.4, -16]], 1, K.M.stone); K.line(chute, 5, TON); K.line(chute.map(([x, y]) => [x - 0.2, y - 0.7]), 2.4, tone(TON, '#fffdf0', 0.6)); K.pc(dots([[-6.6, 1, 1.8], [-3.4, 1.6, 1.5], [-9, 2, 1.3]]), '#ffffff', { lift: 0.4 }); K.pc(oval(5.4, 3.6, 2.4, 1.4), GLASUR, { lift: 0.6 }); K.g.fillStyle = K.N(K.pal.water2); K.g.fill(oval(5.4, 3.4, 1.1, 0.6));
  } },
  minigolf: { w: 18, up: 28, dn: 8, art(K) {
    const lane = (o) => P((p) => poly(p, [[-17 - o, -3 - o], [3 - o * 0.4, -3 - o], [5, -9 - o], [16 + o, -9 - o], [17 + o, 2 + o], [6, 7 + o], [-17 - o, 7 + o]])); K.pc(lane(1.4), K.M.wood, { lift: 1.8 }); K.pc(lane(-0.6), tone(K.M.leaf, '#8fbf86', 0.45), { lift: 0 }); K.g.strokeStyle = rgba('#ffffff', 0.5); K.g.lineWidth = 0.7; K.g.setLineDash([1.6, 1.8]); K.g.beginPath(); K.g.moveTo(-13, 2); K.g.lineTo(2, 2); K.g.quadraticCurveTo(8, 1, 10.6, -3); K.g.stroke(); K.g.setLineDash([]);
    // Looping, durch den die Bahn führt
    K.cast(-9, -1, 4, 12); K.line(Array.from({ length: 22 }, (_, k) => { const a = 1.9 + (k / 21) * TAU * 0.98; return [-5 + Math.cos(a) * 7 + k * 0.1, -5.4 + Math.sin(a) * 8]; }), 3.4, TON); K.line(Array.from({ length: 22 }, (_, k) => { const a = 1.9 + (k / 21) * TAU * 0.98; return [-5.2 + Math.cos(a) * 7 + k * 0.1, -5.9 + Math.sin(a) * 8]; }), 1.3, tone(TON, '#fffdf0', 0.55));
    K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(11, -3, 2.6, 1.4)); K.line([[11, -3], [11, -26]], 1.3, K.M.sheet); K.pc(P((p) => poly(p, [[11.4, -27], [0.6, -22.6], [11.4, -18]])), ROST, { lift: 1.3 }); K.pc(oval(-13.4, 2, 2), '#ffffff', { lift: 1.1 });
  } },
  kreisverkehr: { w: 18, up: 30, dn: 10, art(K) {
    K.pc(oval(0, 0, 18.4, 10.6), K.M.sheet, { lift: 1.6 }); K.pc(oval(0, 0, 17, 9.4), K.pal.road, { lift: 0 }); K.g.strokeStyle = K.N(K.pal.roadMark); K.g.lineWidth = 0.9; K.g.setLineDash([2.6, 2.4]); K.g.stroke(oval(0, 0, 13.4, 7.2)); K.g.setLineDash([]); K.pc(oval(0, -0.6, 9.4, 5), K.M.sheet, { lift: 1.2 }); K.pc(oval(0, -1, 8, 4), K.M.leaf2, { lift: 0 });
    // „Ohne Titel": Kegel, Würfel, Ring, sorgfältig aufeinandergestellt
    K.cast(-4, 5, 0, 20, 0.24); K.cone(0, -0.4, 5.4, 11, TON, { n: 4 }); K.g.save(); K.g.translate(0.4, -12); K.g.rotate(-0.24); K.pc(rect(-4, -4.6, 8, 7.4), K.M.sheet, { lift: 1.4 }); K.pc(rect(1.4, -4.6, 2.6, 7.4), K.M.sheet2, { lift: 0 }); K.g.restore(); K.pc(P((p) => { p.arc(1.6, -23, 7, 0, TAU); p.moveTo(5, -23); p.arc(1.6, -23, 3.4, 0, TAU, true); }), MESSING, { lift: 1.6 });
    const car = (x, y, c, d) => { K.pc(P((p) => { p.roundRect(x - 3.8, y - 2, 7.6, 3.4, 1); }), c, { lift: 1 }); K.pc(P((p) => { p.roundRect(x - 1.9 - d * 0.4, y - 4, 4, 2.4, 0.8); }), tone(c, '#ffffff', 0.5), { lift: 0 }); K.g.fillStyle = K.N(K.M.dark); K.g.fill(dots([[x - 2.2, y + 1.5, 0.9], [x + 2.2, y + 1.5, 0.9]])); }; car(-9.6, 5.6, tone(K.M.gold, K.M.sheet, 0.25), 1); car(13.4, -1.4, K.M.stone, -1);
  } },
  hafenkran: { w: 17, up: 37, dn: 3, art(K) {
    const c = tone(ROST, K.M.stone, 0.42), d = tone(c, K.pal.shade, 0.3); K.cast(-12, 5, 0, 20); for (const x of [-9, 2]) K.line([[x + 4, -2], [x + 3, -13]], 1.5, d); for (const x of [-12, 3]) K.line([[x, 2.4], [x + 2.4, -13]], 2.4, c); K.line([[-11.4, -4], [4, -11]], 1, d); K.line([[4, -4], [-10, -11]], 1, d); K.pc(rect(-13, -16, 19.4, 3.8), c, { lift: 1.4 });
    K.box(-6, -16, 9, 8, 6, { front: K.M.wall, top: K.M.roof, cast: false }); K.win(P((p) => { p.rect(-9.4, -22, 6.4, 3); }), 0.7); K.pc(rect(-15.4, -21, 4.6, 5.4), K.M.dark, { lift: 1 });
    const A = [-2, -16.6], B = [16, -36], C = [3.4, -16], n = 7, at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let k = 0; k < n; k++) { K.line([at(A, B, k / n), at(C, B, (k + 0.5) / n)], 0.8, d); K.line([at(C, B, (k + 0.5) / n), at(A, B, (k + 1) / n)], 0.8, d); } K.line([A, B], 1.8, c); K.line([C, B], 1.8, c); K.line([[-6, -26], [-6, -30], B], 0.7, K.M.dark); K.line([[-6, -24], [-6, -30]], 1.4, c);
    K.line([B, [16, -13]], 0.8, K.M.dark); K.line([[12.4, -9], [16, -13], [19.4, -9]], 0.7, K.M.dark); K.box(15.4, -2.4, 7.4, 6.4, 3.4, { front: K.M.roof2, tex: 'wellpappe', cast: false });
  } },
  dachgarten: { w: 15, up: 36, dn: 3, art(K) {
    const b = K.box(-2.4, 2, 20, 15, 10, { front: K.M.wall, top: K.M.leaf2 }); K.win(P((p) => { for (let q = 0; q < 2; q++) for (let k = 0; k < 4; k++) p.rect(-11 + k * 4.7, -10 + q * 6, 3, 3.6); }), 0.5); crown(K, [[8.6, -20.4, 4.6], [3.4, -21, 3.6]], K.M.leaf);
    // Gewächshaus, Baum, Hecke, Ranken über die Kante
    K.gab(-8.4, -14.4, 7.4, 4.6, 3.8, 6, { wall: K.M.sheet, roof: tone(K.pal.water2, '#ffffff', 0.5), cast: false, over: 0.6 }); K.win(rect(-10.6, -18.2, 4.4, 3.2), 0.6); wood(K, [[2, -15], [2, -24]], 1.6); crown(K, [[-1.4, -26, 4.4], [5.4, -26, 4.6], [2, -30.6, 5]], tone(K.M.leaf, '#8fae74', 0.4)); crown(K, [[-3.4, -14.6, 2.6], [0.6, -14, 2.8], [5, -14.4, 2.8], [8.6, -15.6, 2.4]], K.M.leaf);
    for (const [x, l] of [[-10.8, 7], [-6.2, 4], [0, 8], [3.4, 5], [7, 10]]) for (let q = 0; q < l; q += 2.6) K.leaf(x + (q % 5 > 2 ? 0.8 : -0.8), b.top + q - 0.8, 3.6, 1.571 + (q % 5 > 2 ? 0.6 : -0.6), q % 5 > 2 ? K.M.leaf : K.M.leaf2, 0.4);
  } },
  parkschnecke: { w: 16, up: 36, dn: 4, art(K) {
    K.cast(-12, 12, 0, 26); const r = 13.6, floor = (y, c) => { K.g.fillStyle = K.N(K.M.dark); K.g.fill(P((p) => { p.ellipse(0, y, r - 1.4, 4, 0, 0, Math.PI); p.ellipse(0, y - 4.4, r - 1.4, 4, 0, Math.PI, 0, true); p.closePath(); })); K.win(P((p) => { for (const u of [-0.7, -0.24, 0.26, 0.72]) p.rect(u * r - 1.1, y - 3.4 + Math.sqrt(1 - u * u) * 4, 2.2, 1.5); })); const band = P((p) => { p.moveTo(-r, y - 6.2); p.lineTo(-r, y - 3); p.bezierCurveTo(-r * 0.7, y + 2.6, r * 0.7, y + 4.4, r, y - 0.6); p.lineTo(r, y - 4); p.bezierCurveTo(r * 0.7, y + 1, -r * 0.7, y - 0.6, -r, y - 6.2); p.closePath(); }); K.pc(band, c, { lift: 1.4, tex: K.tex(0.24, 'raster') }); K.tint(band, -r, 0, r, 0, [[0, '#fffdf4', 0.4], [0.4, '#fffdf4', 0], [1, K.pal.shade, 0.34]]); };
    for (let q = 0; q < 4; q++) floor(-q * 6.4, q % 2 ? K.M.sheet : K.M.wall); K.pc(P((p) => { p.ellipse(0, -25.4, r, 4.2, 0.12, 0, TAU); }), K.M.sheet2, { lift: 0.6 }); K.g.strokeStyle = K.N(K.M.stone); K.g.lineWidth = 0.8; K.g.stroke(P((p) => p.ellipse(0, -25.4, r * 0.55, 2, 0.12, 0, TAU))); for (const [x, y, c] of [[-6.4, -26.4, TON], [2.4, -24.4, K.M.wall]]) { K.pc(P((p) => p.roundRect(x - 2.8, y - 1.6, 5.6, 2.8, 0.9)), c, { lift: 0.8 }); K.pc(P((p) => p.roundRect(x - 1.4, y - 3, 3, 1.8, 0.6)), tone(c, '#ffffff', 0.5), { lift: 0 }); }
    // Tafel mit gestanztem P
    K.line([[9.6, -25], [9.6, -30]], 1.2, K.M.dark); K.pc(P((p) => p.roundRect(5.2, -37.4, 8.8, 9.2, 1.6)), K.M.dark, { lift: 1.2 }); K.pc(P((p) => { p.rect(7.4, -35.8, 1.7, 6.2); p.moveTo(8.8, -35.8); p.arc(9.6, -33.7, 2.1, -Math.PI / 2, Math.PI / 2); p.lineTo(8.8, -31.6); p.closePath(); }), '#ffffff', { lift: 0, edge: 0 }); K.g.fillStyle = K.N(K.M.dark); K.g.fill(oval(9.7, -33.7, 0.8));
  } },
  sternwarte: { w: 14, up: 32, dn: 4, art(K) {
    K.cast(-11, 11, 0, 22); K.cyl(0, 1, 11, 12, K.M.wall, { top: null }); K.win(P((p) => { arch(p, 0, 4, 4.6, 7.4); for (const u of [-0.62, 0.62]) p.rect(u * 11 - 1.3, -5.4 + 1.8, 2.6, 3.8); }), 0.8); K.cyl(0, -10.4, 12.2, 2.6, K.M.roof, { top: null });
    // Fernrohr schaut aus dem offenen Spalt der Kuppel
    K.dome(0, -12.4, 11.6, 13.6, K.M.sheet, { ribs: 4, ry: 2.8 }); K.win(P((p) => { p.moveTo(1.2, -11.2); p.quadraticCurveTo(1.6, -21, 1, -25.8); p.quadraticCurveTo(6, -24.8, 8, -11.8); p.quadraticCurveTo(5, -10.8, 1.2, -11.2); p.closePath(); }), 1.2); const a = -0.86, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [3.2 + c * u - s * v, -15.6 + s * u + c * v]; K.pc(P((p) => poly(p, [at(0, -2), at(12, -2), at(12, 2), at(0, 2)])), K.M.stone, { lift: 1.4 }); K.pc(P((p) => poly(p, [at(11.4, -3), at(17, -3.4), at(17, 3.4), at(11.4, 3)])), K.M.dark, { lift: 1.2 }); K.pc(P((p) => { const [x, y] = at(17, 0); p.ellipse(x, y, 1.1, 3.2, a, 0, TAU); }), tone(K.pal.water2, '#ffffff', 0.6), { lift: 0 });
  } },
  riesendonut: { w: 14, up: 37, dn: 3, art(K) {
    K.box(-2, 1.6, 20, 11, 8, { front: K.M.wall, top: K.M.sheet }); K.win(P((p) => { p.rect(-10, -5, 9, 4.6); arch(p, 4, 1.4, 4.4, 7); }), 0.8); for (let k = 0; k < 6; k++) K.pc(P((p) => { const x = -12.4 + k * 3.5; p.moveTo(x, -9.2); p.lineTo(x + 3.5, -9.2); p.lineTo(x + 3.5, -5.6); p.arc(x + 1.75, -5.6, 1.75, 0, Math.PI); p.closePath(); }), k % 2 ? BEIN : ROST, { lift: 0.8 }); for (const x of [-5.4, 3.4]) K.line([[x + 1, -10], [x + 1, -15]], 1.4, K.M.dark);
    const x = 0, y = -23.6, R = 12.6, ring = (r, i, w = 0) => P((p) => { for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, q = r + Math.sin(a * 7 + 1) * w; k ? p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : p.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); p.moveTo(x + i, y); p.arc(x, y, i, 0, TAU, true); }); K.pc(ring(R, 3.8), TEIG, { lift: 2.4, edge: 0.6 }); K.pc(ring(R - 2.4, 4.6, 0.9), GLASUR, { lift: 0.9 });
    K.g.save(); K.g.beginPath(); K.g.arc(x, y, 7.8, 3.5, 5.2); K.g.lineWidth = 1.6; K.g.lineCap = 'round'; K.g.strokeStyle = rgba('#ffffff', 0.6); K.g.stroke(); K.g.restore(); const col = ['#ffffff', MESSING, K.M.leaf, '#ffffff', K.M.dark]; for (let k = 0; k < 15; k++) { const a = k * 2.4 + 0.6, q = 6.2 + (k % 3) * 1.4, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q; K.g.strokeStyle = K.N(col[k % 5]); K.g.lineWidth = 1.1; K.g.lineCap = 'round'; K.g.beginPath(); K.g.moveTo(u, v); K.g.lineTo(u + Math.cos(a * 3) * 1.6, v + Math.sin(a * 3) * 1.6); K.g.stroke(); }
  } },
};
export const markBox = (id) => MARKS[id] ?? { w: 0, up: 0, dn: 0 };

// ---------- Zeichen fürs Ortsschild: 12 × 12 um die Mitte ----------
// f = gefüllte Teile (Löcher darin durch gerade/ungerade Füllung), l = Striche
const ring = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); p.closePath(); };
const way = (p, ...pts) => pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
const SIGNS = {
  riesenrippen(f, l) { l.moveTo(-5.4, -3.2); l.quadraticCurveTo(0, -6.6, 5.4, -3.2); for (const [x, h] of [[-4.2, 3.4], [-1.4, 5], [1.6, 5], [4.4, 3.4]]) { l.moveTo(x, -4.2); l.quadraticCurveTo(x - 2, 0, x + 0.6, h); } },
  hohlbaum(f) { ring(f, 0, -3, 3.2); poly(f, [[-1.7, -0.8], [1.7, -0.8], [1.7, 0.2], [-1.7, 0.2]]); f.ellipse(-4, -1.6, 1.9, 2.1, 0, 0, TAU); f.closePath(); f.ellipse(4, -1.6, 1.9, 2.1, 0, 0, TAU); f.closePath(); f.moveTo(-4.2, 6); f.quadraticCurveTo(-2.4, 3.6, -2.4, 0.8); f.lineTo(2.4, 0.8); f.quadraticCurveTo(2.4, 3.6, 4.2, 6); f.closePath(); arch(f, 0, 6, 2.2, 3.8); },
  wippstein(f) { f.ellipse(0, -1.8, 6, 3.6, -0.3, 0, TAU); f.closePath(); poly(f, [[-3, 6], [3, 6], [0.4, 2.2], [-0.8, 2.2]]); },
  lehmofen(f, l) { f.moveTo(-5.6, 5.8); f.bezierCurveTo(-5.8, 0, -3, -2.6, 0, -2.6); f.bezierCurveTo(3, -2.6, 5.8, 0, 5.6, 5.8); f.closePath(); arch(f, 0, 5.9, 4, 4.6); l.moveTo(0, -4); l.quadraticCurveTo(2.2, -4.8, 1.2, -6); },
  einbaum(f, l) { f.moveTo(-6.4, 1.4); f.quadraticCurveTo(-4.4, -4, 0, -4); f.quadraticCurveTo(4.4, -4, 6.4, 1.4); f.quadraticCurveTo(0, -0.6, -6.4, 1.4); f.closePath(); way(l, [-3.4, 1.4], [-3.4, 5.6]); way(l, [3.4, 1.4], [3.4, 5.6]); },
  muschelberg(f, l) { for (let k = 0; k < 5; k++) { const a = Math.PI * (1.08 + k * 0.21); way(l, [0, 4.4], [Math.cos(a) * 5.4, 1.4 + Math.sin(a) * 6.2]); } l.moveTo(-5.6, 0.2); l.bezierCurveTo(-5.4, -7.4, 5.4, -7.4, 5.6, 0.2); f.rect(-2, 4, 4, 1.8); },
  geweihtor(f, l) { for (const d of [-1, 1]) { l.moveTo(d * 3.8, 6); l.bezierCurveTo(d * 6.6, 1, d * 4.6, -4.4, d * 0.9, -4.6); way(l, [d * 5.2, 1.4], [d * 2.4, -0.4]); way(l, [d * 4.7, -2], [d * 6.2, -4]); way(l, [d * 3, -4], [d * 3.6, -6]); } },
  bienenkoerbe(f) { for (const [y, w] of [[-6, 2], [-3.6, 3.8], [-1.2, 5]]) f.roundRect(-w, y, w * 2, 1.9, 0.9); for (const d of [-1, 1]) { f.roundRect(d < 0 ? -5.8 : 1.4, 1.2, 4.4, 1.9, 0.8); f.roundRect(d < 0 ? -5.8 : 1.4, 3.6, 4.4, 2.2, 0.8); } },
  dampfloch(f, l) { f.moveTo(-6, 6); f.lineTo(-3.4, 3); f.lineTo(3.4, 3); f.lineTo(6, 6); f.closePath(); for (const x of [-3, 0, 3]) { l.moveTo(x, 1.4); l.bezierCurveTo(x - 2, -0.6, x + 2, -2.6, x, x ? -4.6 : -6); } },
  fischgestell(f, l) { way(l, [-6, -4.6], [6, -4.6]); way(l, [-5.4, -6], [-5.4, 6]); way(l, [5.4, -6], [5.4, 6]); for (const x of [-2.1, 2.1]) { f.moveTo(x - 1.4, -4); f.lineTo(x + 1.4, -4); f.lineTo(x + 0.5, -2); f.bezierCurveTo(x + 2.4, 0.4, x + 1.4, 3, x, 4.4); f.bezierCurveTo(x - 1.4, 3, x - 2.4, 0.4, x - 0.5, -2); f.closePath(); } },
  muehlrad(f, l) { ring(l, 0, -1.4, 2.9); ring(f, 0, -1.4, 1.1); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + 0.35; way(l, [Math.cos(a) * 3.2, -1.4 + Math.sin(a) * 3.2], [Math.cos(a) * 4.9, -1.4 + Math.sin(a) * 4.9]); } l.moveTo(-6, 5.4); l.quadraticCurveTo(-4.5, 3.8, -3, 5.4); l.quadraticCurveTo(-1.5, 7, 0, 5.4); l.quadraticCurveTo(1.5, 3.8, 3, 5.4); l.quadraticCurveTo(4.5, 7, 6, 5.4); },
  schiefturm(f, l) { const c = Math.cos(0.26), s = Math.sin(0.26), at = (x, y) => [x * c - y * s - 1.4, x * s + y * c + 0.2]; poly(f, [at(-2.6, 5), at(-2.6, -5.6), at(2.6, -5.6), at(2.6, 5)]); for (const y of [-3.6, -0.4, 2.8]) poly(f, [at(-1, y), at(1, y), at(1, y + 1.6), at(-1, y + 1.6)]); way(l, [-5.6, 5.8], [5.6, 5.8]); },
  ziehbrunnen(f, l) { way(l, [-5, -5.8], [6, -1.2]); way(l, [3, 5.8], [3, -2.4]); way(l, [-4, -5], [-4, -1]); poly(f, [[-6, 2.4], [-1.4, 2.4], [-1.8, 6], [-5.6, 6]]); f.rect(-5.2, -1.6, 2.4, 2.4); },
  marktlinde(f, l) { ring(f, 0, -2.2, 4); f.rect(-0.9, 1.6, 1.8, 3); ring(f, -4.4, -1, 0.01); way(l, [-5.4, 4.2], [5.4, 4.2]); way(l, [-4.4, 4.2], [-4.4, 6]); way(l, [4.4, 4.2], [4.4, 6]); },
  windmuehle(f, l) { poly(f, [[-2.8, 6], [-1.5, -0.6], [1.5, -0.6], [2.8, 6]]); for (const [x, y] of [[-5, -4.4], [4, -6], [5.4, 1.4]]) { way(l, [0, -1.8], [x, y]); } ring(f, 0, -1.8, 1.4); l.moveTo(-5.4, -2.8); l.lineTo(-3.8, -5.6); l.moveTo(2.6, -6.2); l.lineTo(5.2, -5); l.moveTo(5.8, 0); l.lineTo(4.6, 2.8); },
  taubenhaus(f, l) { poly(f, [[-5.4, -2], [0, -6.2], [5.4, -2]]); f.rect(-4, -1.4, 8, 4.8); ring(f, -1.9, 1, 1); ring(f, 1.9, 1, 1); f.rect(-0.8, 3.4, 1.6, 2.8); },
  heckenlabyrinth(f, l) { way(l, [0, 5.4], [-5.2, 5.4], [-5.2, -5.2], [5.2, -5.2], [5.2, 5.4], [2.8, 5.4]); way(l, [-2.4, 2.6], [-2.4, -2.4], [2.4, -2.4], [2.4, 2.6], [0, 2.6], [0, 0.2]); },
  zollschranke(f, l) { f.rect(2, 0.4, 3.8, 5.6); poly(f, [[1.2, -0.2], [3.9, -2.8], [6.6, -0.2]]); for (let k = 0; k < 3; k++) { const x = 1.4 - k * 2.7, y = 1.4 - k * 2.3; poly(f, [[x - 0.7, y - 1.9], [x + 0.9, y], [x - 0.9, y + 1.5 - 1.6 * 0.2], [x - 2.5, y - 0.6]]); } way(l, [-6, 5.4], [0, 5.4]); },
  karpfenteich(f, l) { f.moveTo(-6, -1.6); f.quadraticCurveTo(-2.4, -5.8, 2.4, -2.2); f.lineTo(5.8, -4.6); f.lineTo(5, -1.2); f.lineTo(5.8, 1.6); f.lineTo(2.4, -0.4); f.quadraticCurveTo(-2.4, 2.6, -6, -1.6); f.closePath(); ring(f, -3.4, -2, 0.7); l.moveTo(-5.6, 4.8); l.quadraticCurveTo(-3.6, 2.6, -1.8, 4.6); l.quadraticCurveTo(0, 6.4, 1.8, 4.6); l.quadraticCurveTo(3.6, 2.6, 5.6, 4.8); },
  wetterhahn(f, l) { f.moveTo(-5.8, -3); f.lineTo(-4.2, -4); f.quadraticCurveTo(-3.6, -6.4, -1.8, -5.6); f.quadraticCurveTo(-1, -3.4, 0.8, -2.8); f.quadraticCurveTo(2.2, -6, 6, -5.4); f.quadraticCurveTo(4.6, -4, 6, -2); f.quadraticCurveTo(4.6, -1.6, 5, 0); f.quadraticCurveTo(3, 2.4, 0, 2); f.quadraticCurveTo(-3.8, 1.4, -4.2, -2.4); f.closePath(); way(l, [0.2, 2], [0.2, 6]); way(l, [-3, 5.9], [3.4, 5.9]); },
  riesenrad(f, l) { ring(l, 0, -1.2, 3.7); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU - 1.571; ring(f, Math.cos(a) * 4.4, -1.2 + Math.sin(a) * 4.4, 1.25); } way(l, [-3, 6], [0, -1.2], [3, 6]); },
  gasometer(f, l) { f.moveTo(-4, 5.8); f.lineTo(-4, -1.6); f.quadraticCurveTo(0, -3.6, 4, -1.6); f.lineTo(4, 5.8); f.closePath(); for (const x of [-5.6, 5.6]) way(l, [x, 6], [x, -5]); way(l, [-5.6, -5], [5.6, -5]); f.rect(-4, 1, 8, 1.1); },
  freibad(f, l) { way(l, [4.6, 2], [4.6, -5.6]); l.moveTo(4.6, -5); l.bezierCurveTo(-1, -5.4, 1.6, 0.6, -4.8, 1); for (const y of [3.4, 5.8]) { l.moveTo(-6, y); l.quadraticCurveTo(-4.5, y - 1.6, -3, y); l.quadraticCurveTo(-1.5, y + 1.6, 0, y); l.quadraticCurveTo(1.5, y - 1.6, 3, y); l.quadraticCurveTo(4.5, y + 1.6, 6, y); } },
  minigolf(f, l) { way(l, [0.6, 4.4], [0.6, -6]); poly(f, [[0.6, -6.2], [6, -3.6], [0.6, -1]]); ring(f, -3.6, 3.4, 1.7); l.moveTo(-1.6, 5.4); l.quadraticCurveTo(0.6, 6.2, 3.4, 5.4); },
  kreisverkehr(f, l) { ring(l, 0, 0, 3.5); ring(f, 0, 0, 1.5); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.52, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, s * u + c * v]; poly(f, [at(4, -1.3), at(6.4, -1.3), at(6.4, 1.3), at(4, 1.3)]); } },
  hafenkran(f, l) { way(l, [-2.8, 5.6], [-2.8, -0.6], [5, -5.8], [5, 0]); way(l, [-2.8, -0.6], [-5.6, -2.2]); f.rect(-5.2, 4.6, 5, 1.6); f.rect(3.2, 0, 3.6, 3); },
  dachgarten(f) { f.rect(-4.6, -0.6, 9.2, 6.6); for (const [x, y] of [[-2.8, 1.2], [0.8, 1.2], [-2.8, 3.8], [0.8, 3.8]]) f.rect(x, y, 2, 1.5); for (const [x, y, r] of [[-3.4, -2.6, 1.6], [0.4, -3.8, 2.4], [4, -2.6, 1.5]]) ring(f, x, y, r); },
  parkschnecke(f) { f.roundRect(-5.6, -5.8, 11.2, 11.6, 2.2); f.moveTo(-2.4, -3.8); f.lineTo(0.8, -3.8); f.bezierCurveTo(4.4, -3.6, 4.4, 1.4, 0.8, 1.6); f.lineTo(-0.5, 1.6); f.lineTo(-0.5, 4); f.lineTo(-2.4, 4); f.closePath(); f.rect(-0.5, -2, 1.7, 1.8); },
  sternwarte(f, l) { f.moveTo(-5, 1.6); f.bezierCurveTo(-5, -4.8, 3.4, -4.8, 3.6, 1.6); f.closePath(); f.rect(-4.6, 2.6, 7.8, 3.4); way(l, [0.4, -1.4], [5.2, -5.4]); },
  riesendonut(f) { ring(f, 0, 0, 5.8); ring(f, 0, 0, 1.9); for (const a of [0.5, 1.6, 2.7, 3.9, 5.2]) ring(f, Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0.7); },
};
export const hasSign = (id) => !!SIGNS[id];
// Gestanzt: dunkler Ausschnitt mit heller Kante unten rechts; k = Größe gegen 12 × 12
export function drawSign(g, id, x, y, k, ink, rim = '#ffffff') {
  const sign = SIGNS[id]; if (!sign) return;
  const f = new Path2D(), l = new Path2D(); sign(f, l); g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.35;
  for (const [d, c] of [[0.7, rim], [0, ink]]) { g.save(); g.translate(d, d); g.fillStyle = g.strokeStyle = c; g.fill(f, 'evenodd'); g.stroke(l); g.restore(); } g.restore();
}
