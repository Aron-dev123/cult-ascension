// Anführer und Jünger: Papierfiguren mit Kopfputz statt Maske. Rang = Scheiben hinter der Figur,
// Lehre = Umhang und Beigabe, Persönlichkeit = Haltung, Gesicht und Gefolge.
import { hash2 } from '../core/rng.js';
import { RISE, TOWN_RADIUS } from '../core/config.js';
import { isWater } from '../core/world.js';
import { PALETTES, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, piece, P, poly, shadow, noShadow } from './paper.js';
import { hole, eachHole, patternOf } from './patterns.js';
import { bloom } from './light.js';
import { Store, snip, cutout, groundShadow, person, figureSprite, folkFrame, SKIN, HAIR, nightTone, pace } from './figures.js';
import { drawFlame, sheetArt, FOOTPRINT } from './structures.js';
import { land } from './scenery.js';

export const HALO = [0, 22, 30, 36];  // Halbmesser der Scheiben; der Gott reicht mit seinen Bögen bis 41
const GOLD = '#e9b445', CREAM = '#fffaf0';
export const DOCTRINES = ['wurzel', 'glut', 'weg', 'fest', 'schleier', 'waage'];
const HABIT = { eiferer: 'glut', baumeister: 'wurzel', wanderer: 'weg', intrigant: 'schleier', asket: 'schleier', prasser: 'fest', spiegel: 'waage' };
export const doctrineOf = (c) => (DOCTRINES.includes(c.doctrine) ? c.doctrine : HABIT[c.personality] ?? 'wurzel');

// Haltung des linken Arms, Gesicht, Leibesfülle, Gefolge [dx, dy, Gestalt, Haltung]
const NATURE = {
  eiferer: { arm: [1.35, 1.55], lean: 1, brow: 0.5, mouth: 'o', beard: 'spitz', crew: [[-24, 6, 0, 'raise'], [-19, 15, 4, 'point'], [22, 12, 1, 'raise']] },
  baumeister: { arm: [1.15, -1.25], brow: 0.1, mouth: 'gerade', beard: 'voll', wide: 1, crew: [[-23, 10, 4, 'hammer'], [23, 12, 4, 'carry']] },
  wanderer: { arm: [2.15, -2.25], lean: 0.6, brow: -0.2, mouth: 'froh', beard: 'stoppel', crew: [[-23, 11, 2, 'walk'], [22, 13, 3, 'stand']] },
  intrigant: { arm: [0.55, -2.65], lean: -0.7, brow: 0.35, mouth: 'schief', beard: 'schnurr', eyes: 'schmal', slim: 1, crew: [[-22, 9, 5, 'stand'], [-17, 15, 6, 'point']] },
  asket: { arm: [0.45, -1.75], brow: -0.3, mouth: 'gerade', beard: 'lang', eyes: 'zu', slim: 1.4, crew: [[-23, 11, 3, 'bow'], [22, 13, 8, 'bow']] },
  prasser: { arm: [1.7, 2.5], brow: -0.3, mouth: 'froh', beard: 'backen', belly: 3.4, crew: [[-25, 7, 6, 'carry'], [-20, 15, 1, 'raise'], [23, 7, 0, 'carry'], [20, 15, 2, 'wave']] },
  spiegel: { arm: [1.5, 2.7], brow: 0, mouth: 'froh', beard: null, crew: [[-22, 11, 1, 'wave'], [22, 11, 1, 'wave']] },
  selbst: { arm: [2.05, 2.55], brow: -0.15, mouth: 'froh', beard: null, crew: [[-23, 11, 0, 'raise'], [22, 13, 1, 'wave'], [-18, 17, 2, 'raise']] },
};
const natureOf = (c) => NATURE[c.isPlayer ? 'selbst' : c.personality] ?? NATURE.selbst;

const limb = (g, pts, w, col, line) => { g.lineCap = g.lineJoin = 'round'; for (const [c, ww, d] of [[tone(col, line, 0.6), w + 0.8, 0.2], [col, w, 0]]) { g.strokeStyle = c; g.lineWidth = ww; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d) : g.moveTo(x + d, y + d))); g.stroke(); } };

// Figur, Füße bei y = 13, Kopf um (0, -15.5). step: 0 steht, 1/2 geht; preach hebt den Arm
function chief(g, S, ep, cult, step, preach) {
  const pal = PALETTES[ep], L = cultLight(cult.color), n = natureOf(cult), doc = doctrineOf(cult), id = cult.id, skin = SKIN[(id * 2 + 1) % 5], hair = HAIR[(id * 3 + 2) % 5], line = L.cut, opt = { shade: line, edge: 0.4, lift: 1.3 };
  const coat = tone(L.deep, L.dark, 0.88), inner = L.paper, shirt = { stamm: '#ecdcc0', mittel: '#f4ecdc', neu: '#f1eee6' }[ep], leg = { stamm: '#7a6350', mittel: '#4f4558', neu: '#3f4451' }[ep], lean = n.lean || 0, X = (x, y) => x + lean * (12 - y) * 0.07, slim = n.slim || 0, wide = (n.wide || 0) + (n.belly ? 0.8 : 0), sw = 5.6 + wide - slim * 0.5;
  const part = (pts, col, o = {}) => snip(g, S, Array.isArray(pts) ? P((p) => poly(p, pts.map(([x, y]) => [X(x, y), y]))) : pts, col, { ...opt, ...o });
  const curve = (f) => P((p) => f({ M: (x, y) => p.moveTo(X(x, y), y), L: (x, y) => p.lineTo(X(x, y), y), Q: (a, b, c, d) => p.quadraticCurveTo(X(a, b), b, X(c, d), d), Z: () => p.closePath() }));
  // Umhang hinter dem Körper
  const hem = (w, y, k, d, f = 0) => curve((c) => { c.M(-4, -10.5); c.Q(-w * 0.78, -8, -w * 0.86 + f, y * 0.4); c.L(-w + f, y); for (let i = 0; i < k; i++) { const x0 = -w + f + ((w * 2) / k) * i, x1 = x0 + (w * 2) / k; c.Q(x0 + (x1 - x0) * 0.5, y + d * 2, x1, y); } c.L(w * 0.86 + f * 0.4, y * 0.4); c.Q(w * 0.78, -8, 4, -10.5); c.Z(); });
  if (doc === 'wurzel') { part(hem(14.4, 9.6, 6, 1.6), coat); g.fillStyle = inner; const q = new Path2D(); for (let i = 0; i < 6; i++) hole(q, 'auge', X(-12 + i * 4.8, 7.4), 7.4 + (i % 2) * 0.6, 0.9, 0); g.fill(q); }
  if (doc === 'glut') { part(curve((c) => { c.M(-4, -10.5); c.Q(-11, -9, -14.5, 0.6); c.L(-11, -0.6); c.L(-10.6, 4.4); c.L(-6.6, 0.8); c.L(-3, 5); c.L(0, 1); c.L(3, 5); c.L(6.6, 0.8); c.L(10.6, 4.4); c.L(11, -0.6); c.L(14.5, 0.6); c.Q(11, -9, 4, -10.5); c.Z(); }), coat); }
  if (doc === 'weg') part(curve((c) => { c.M(-4, -10.5); c.Q(-10, -7, -18, 6 + (step === 1 ? -1.6 : 0)); c.Q(-13, 5, -11, 9.4); c.Q(-5, 7, 0, 10); c.L(9, 9); c.Q(9.6, -4, 4, -10.5); c.Z(); }), coat);
  if (doc === 'fest') part(hem(10.6, 5.4, 5, -1), coat);
  if (doc === 'schleier') { part(hem(9.8, 11.4, 3, 0.6), coat); }
  if (doc === 'waage') { const p = hem(11.6, 9.8, 2, 0); part(p, coat); g.save(); g.clip(p); g.fillStyle = tone(L.warm, CREAM, 0.35); g.fillRect(X(0, 0), -20, 30, 50); g.fillStyle = rgba(line, 0.18); g.fillRect(8, -20, 30, 50); g.restore(); }
  // Beine, Schuhe
  const s = step === 1 ? 1 : step === 2 ? -1 : 0; for (const d of [-1, 1]) { const fx = d * (2.7 + wide * 0.3) + s * d * 1.9, up = d * s > 0 ? 1.5 : 0; limb(g, [[d * 2.3, 3], [fx, 11.6 - up]], ep === 'neu' ? 3.4 : 2.7, leg, line); snip(g, S, P((p) => p.ellipse(fx + d * 0.5, 12.4 - up, 2.3, 1.3, 0, 0, TAU)), tone(leg, '#1c1620', 0.4), { ...opt, lift: 0 }); }
  // Gewand
  const by = ep === 'mittel' ? 9.6 : ep === 'stamm' ? 6.4 : 3.4, bw = (ep === 'neu' ? 5.2 : 6.8) + wide - slim * 0.6 + (n.belly || 0) * 0.55, body = curve((c) => { c.M(-sw * 0.62, -10.6); c.L(sw * 0.62, -10.6); c.L(sw, -7.6); c.Q(sw + (n.belly || 0) * 1.25, -1, bw, by); if (ep === 'stamm') for (let i = 0; i < 6; i++) { const w = bw / 3; c.L(bw - (i + 0.5) * w, by + 2.2); c.L(bw - (i + 1) * w, by); } else c.Q(0, by + (ep === 'mittel' ? 2 : 0.6), -bw, by); c.Q(-sw - (n.belly || 0) * 1.25, -1, -sw, -7.6); c.Z(); });
  snip(g, S, body, shirt, opt); g.save(); g.clip(body); { const q = g.createLinearGradient(0, -8, 0, by + 2); q.addColorStop(0, rgba(L.warm, 0)); q.addColorStop(1, rgba(L.warm, 0.8)); g.fillStyle = q; g.fillRect(-20, -14, 40, 40); }
  g.fillStyle = rgba(line, 0.16); g.beginPath(); g.moveTo(X(0.6, -10), -10); g.lineTo(20, -10); g.lineTo(20, 20); g.lineTo(1.6, 20); g.fill();
  if (ep === 'mittel') { g.fillStyle = GOLD; g.fillRect(-12, by - 1.2, 24, 1.3); } g.fillStyle = ep === 'stamm' ? '#a98d68' : ep === 'mittel' ? L.deep : '#4a4652'; g.fillRect(-14, -0.6 + (n.belly || 0) * 0.4, 28, 1.7);
  if (ep === 'neu') { g.fillStyle = L.deep; g.beginPath(); g.moveTo(X(-1, -9.6), -9.6); g.lineTo(X(1, -9.6), -9.6); g.lineTo(X(1.5, -2), -2.4); g.lineTo(X(0, -0.6), -0.6); g.lineTo(X(-1.5, -2), -2.4); g.fill(); } g.restore();
  // Vorderbahnen des Umhangs und Kragen
  if (doc !== 'fest') { const y1 = { wurzel: 8.4, glut: -2, weg: 5, schleier: 10.4, waage: 8.6 }[doc], w1 = sw + 1.4; for (const d of [-1, 1]) { const c1 = doc === 'waage' && d > 0 ? tone(L.warm, CREAM, 0.35) : d < 0 ? tone(coat, L.deep, 0.25) : coat; part([[d * 2.4, -10.8], [d * (sw + 0.6), -8.6], [d * (w1 + 1.6 + (doc === 'wurzel' ? 2.4 : 0)), y1 * 0.5], [d * (w1 + 2 + (doc === 'wurzel' ? 3.4 : 0)), y1], [d * (3.8 + (n.belly || 0) * 0.8), y1 - 0.8], [d * (4 + (n.belly || 0)), -2]], c1, { lift: 1 }); } }
  else { const cols = [L.deep, CREAM, L.warm, tone(L.deep, L.dark, 0.5)]; g.strokeStyle = line; g.lineWidth = 0.6; for (let i = 0; i < 9; i++) { const t = i / 8, x = -6.4 + t * 12.8, y = -8 + Math.sin(t * Math.PI) * 6.4; part([[x - 1.5, y - 0.6], [x + 1.5, y - 0.6], [x, y + 3.2]], cols[i % 4], { lift: 0.5, edge: 0.25 }); } snip(g, S, P((p) => { p.ellipse(X(-9, 2), 2.6, 4.4, 5, 0, 0, TAU); }), '#c9a87c', opt); snip(g, S, P((p) => p.ellipse(X(-9, 2), 0.2, 4.2, 2.2, 0, 0, TAU)), CREAM, { ...opt, lift: 0 }); }
  part([[-5, -9.4], [-3, -12], [3, -12], [5, -9.4], [2.6, -8.6], [0, -6.8], [-2.6, -8.6]], doc === 'schleier' ? coat : inner, { lift: 0.8, light: GOLD });
  // Arme: rechts hält die Beigabe, links zeigt das Wesen
  const sleeve = doc === 'fest' ? shirt : tone(coat, L.deep, 0.35), a = preach ? [2.2, 2.7] : n.arm, sx = X(-sw + 0.4, -8), l1 = [sx - Math.sin(a[0]) * 5.2, -7.6 + Math.cos(a[0]) * 5.2], l2 = [l1[0] - Math.sin(a[1]) * 5, l1[1] + Math.cos(a[1]) * 5], front = !preach && Math.sin(a[1]) < 0;
  limb(g, [[X(sw - 0.4, -8), -7.6], [X(9.2, -4), -3.6], [13, -5]], 3, sleeve, line); if (!front) { limb(g, [[sx, -7.6], l1, l2], 3, sleeve, line); }
  // Kopf
  const hx = X(0, -15.5) + lean * 0.5, hy = -15.6, R = 5.3, ink = '#2b1f2a', face = P((p) => p.ellipse(hx, hy, R - slim * 0.3, R * 1.08, 0, 0, TAU));
  if (doc === 'schleier') { const h = P((p) => { p.moveTo(hx - 7.4, hy + 6.4); p.quadraticCurveTo(hx - 9, hy - 4, hx - 1.4, hy - 9.6); p.quadraticCurveTo(hx + 1, hy - 11.6, hx + 3.6, hy - 9.4); p.quadraticCurveTo(hx + 8.8, hy - 4, hx + 7.4, hy + 6.4); p.quadraticCurveTo(hx, hy + 9, hx - 7.4, hy + 6.4); p.closePath(); }); snip(g, S, h, coat, opt); snip(g, S, P((p) => p.ellipse(hx, hy + 0.4, R + 1, R * 1.2, 0, 0, TAU)), L.dark, { ...opt, lift: 0 }); }
  else { snip(g, S, P((p) => p.ellipse(hx, hy - 0.4, R + 0.7, R * 1.06, 0, 0, TAU)), hair, { ...opt, lift: 0 }); for (const d of [-1, 1]) snip(g, S, P((p) => p.ellipse(hx + d * (R - 0.1), hy + 0.9, 1.1, 1.5, 0, 0, TAU)), skin, { ...opt, lift: 0 }); }
  snip(g, S, face, skin, { ...opt, lift: 1, dark: tone(skin, line, 0.5) }); g.save(); g.clip(face); g.fillStyle = rgba(line, 0.13); g.fillRect(hx + 1, hy - 8, 9, 18); g.fillStyle = hair; g.beginPath(); g.ellipse(hx, hy - R * 0.95, R * 1.2, R * 0.5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(214,96,84,0.3)'; for (const d of [-1, 1]) { g.beginPath(); g.arc(hx + d * 3.2, hy + 2, 1.3, 0, TAU); g.fill(); }
  const B = n.beard, bc = B === 'lang' ? '#e9e2d8' : hair; g.fillStyle = B === 'stoppel' ? rgba(hair, 0.35) : bc; if (B === 'voll' || B === 'stoppel' || B === 'lang') { g.beginPath(); g.ellipse(hx, hy + 5, R * 1.1, 3.6, 0, 0, TAU); g.fill(); } g.restore();
  if (B === 'lang') snip(g, S, P((p) => { p.moveTo(hx - 3.4, hy + 2.8); p.quadraticCurveTo(hx, hy + 4.4, hx + 3.4, hy + 2.8); p.quadraticCurveTo(hx + 3, hy + 11, hx + 0.4, hy + 14.5); p.quadraticCurveTo(hx - 3, hy + 11, hx - 3.4, hy + 2.8); p.closePath(); }), bc, { ...opt, lift: 0.8 }); if (B === 'voll') snip(g, S, P((p) => { p.moveTo(hx - 4.2, hy + 2.6); p.quadraticCurveTo(hx, hy + 4.2, hx + 4.2, hy + 2.6); p.lineTo(hx + 3.2, hy + 7.6); p.lineTo(hx - 3.2, hy + 7.6); p.closePath(); }), bc, { ...opt, lift: 0.7 });
  if (B === 'spitz') snip(g, S, P((p) => { p.moveTo(hx - 1.8, hy + 4.2); p.lineTo(hx + 1.8, hy + 4.2); p.lineTo(hx, hy + 9); p.closePath(); }), bc, { ...opt, lift: 0.5 }); if (B === 'backen') for (const d of [-1, 1]) snip(g, S, P((p) => p.ellipse(hx + d * 4.3, hy + 2.6, 1.7, 2.7, d * -0.2, 0, TAU)), bc, { ...opt, lift: 0.4 });
  // Gesicht: Augen, Brauen, gefaltete Nase, Mund
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; for (const d of [-1, 1]) { const ex = hx + d * 2.05, ey = hy + 0.1; if (n.eyes === 'zu') { g.lineWidth = 0.65; g.beginPath(); g.arc(ex, ey - 0.4, 0.95, 0.35, Math.PI - 0.35); g.stroke(); } else { g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(ex, ey, 1.2, n.eyes === 'schmal' ? 0.62 : 1.15, 0, 0, TAU); g.fill(); g.fillStyle = ink; g.beginPath(); g.ellipse(ex + (n.eyes ? 0.3 : 0.12), ey + 0.1, 0.68, n.eyes === 'schmal' ? 0.6 : 0.8, 0, 0, TAU); g.fill(); } g.lineWidth = 0.95; g.strokeStyle = tone(hair, ink, 0.4); g.beginPath(); g.moveTo(ex - d * 1.2, ey - 2 + n.brow); g.lineTo(ex + d * 1.3, ey - 2 - n.brow); g.stroke(); }
  g.fillStyle = tone(skin, line, 0.3); g.beginPath(); g.moveTo(hx, hy + 0.2); g.lineTo(hx + 1.35, hy + 2.7); g.lineTo(hx, hy + 2.9); g.fill(); g.fillStyle = tone(skin, '#fffdf6', 0.45); g.beginPath(); g.moveTo(hx, hy + 0.2); g.lineTo(hx - 1, hy + 2.7); g.lineTo(hx, hy + 2.9); g.fill();
  g.strokeStyle = ink; g.lineWidth = 0.65; if (B === 'schnurr') { g.strokeStyle = tone(hair, ink, 0.4); g.beginPath(); g.moveTo(hx - 3, hy + 3); g.quadraticCurveTo(hx - 1.4, hy + 3.9, hx, hy + 3.4); g.quadraticCurveTo(hx + 1.4, hy + 3.9, hx + 3, hy + 3); g.stroke(); g.strokeStyle = ink; } g.beginPath(); if (n.mouth === 'o' || preach) { g.fillStyle = '#6b2a30'; g.ellipse(hx, hy + 4.2, 1, 0.9, 0, 0, TAU); g.fill(); } else if (n.mouth === 'froh') { g.arc(hx, hy + 3, 1.6, 0.4, Math.PI - 0.4); g.stroke(); } else if (n.mouth === 'schief') { g.moveTo(hx - 1, hy + 4.6); g.lineTo(hx + 1.5, hy + 4.1); g.stroke(); } else { g.moveTo(hx - 1.1, hy + 4.3); g.lineTo(hx + 1.1, hy + 4.3); g.stroke(); }
  headdress(g, S, ep, doc, L, hx, hy, R, coat, opt);
  if (front) limb(g, [[sx, -7.6], l1, l2], 3, sleeve, line); snip(g, S, P((p) => p.arc(l2[0], l2[1], 1.75, 0, TAU)), skin, { ...opt, lift: 0.6 });
  if (!preach) { const [x, y] = l2; if (cult.personality === 'eiferer' && !cult.isPlayer) limb(g, [[x, y], [x - 3, y]], 1, skin, line); if (cult.personality === 'prasser') { snip(g, S, P((p) => poly(p, [[x - 2.4, y - 6], [x + 2.4, y - 6], [x + 1, y - 2.4], [x + 0.6, y], [x - 0.6, y], [x - 1, y - 2.4]])), GOLD, opt); } if (cult.personality === 'spiegel') { snip(g, S, P((p) => p.ellipse(x, y - 5, 3, 3.6, 0, 0, TAU)), GOLD, opt); g.fillStyle = '#eef4f5'; g.beginPath(); g.ellipse(x, y - 5, 2.1, 2.7, 0, 0, TAU); g.fill(); } if (cult.personality === 'baumeister') { limb(g, [[-8.6, 3.4], [-6.4, -2.6]], 1, '#8a6c50', line); limb(g, [[-10, 3], [-7.6, 3.9]], 2.2, '#9b9aa3', line); } }
}

// Kopfputz der Lehre; Papierart je Epoche
function headdress(g, S, ep, doc, L, x, y, R, coat, opt) {
  const edge = ep === 'mittel' ? GOLD : null, o = { ...opt, lift: 0.9, light: edge }, sn = (f, c, q = {}) => snip(g, S, P(f), c, { ...o, ...q }), band = ep === 'stamm' ? '#c9ae82' : ep === 'mittel' ? GOLD : '#6c6f7a';
  if (doc === 'wurzel') { sn((p) => { p.moveTo(x - R - 0.6, y - 1.6); p.bezierCurveTo(x - R, y - 9.4, x + R, y - 9.4, x + R + 0.6, y - 1.6); p.quadraticCurveTo(x, y - 3.6, x - R - 0.6, y - 1.6); p.closePath(); }, ep === 'neu' ? '#8b8f99' : '#a58f74'); const lf = (bx, by, a, l, c) => sn((p) => { const u = Math.cos(a), s = Math.sin(a); p.moveTo(bx, by); p.quadraticCurveTo(bx + u * l * 0.5 - s * 1.7, by + s * l * 0.5 + u * 1.7, bx + u * l, by + s * l); p.quadraticCurveTo(bx + u * l * 0.5 + s * 1.7, by + s * l * 0.5 - u * 1.7, bx, by); }, c, { lift: 0.5, light: null });
    // Kranz aus liegenden Blättern, die der Stirn folgen; oben ein Trieb mit zwei Keimblättern
    for (const d of [-1, 1]) for (let k = 2; k >= 0; k--) { const bx = x + d * (0.6 + k * 2), by = y - 3.4 + k * k * 0.22; lf(bx, by, d > 0 ? 0.32 + k * 0.16 : Math.PI - 0.32 - k * 0.16, 4.4, k % 2 ? '#b2c0a2' : '#8a9f7b'); lf(bx, by, d > 0 ? -0.38 : Math.PI + 0.38, 3.8, k % 2 ? '#8a9f7b' : '#a3b494'); }
    g.strokeStyle = '#6f8464'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y - 7.6); g.lineTo(x + 0.2, y - 10); g.stroke(); lf(x + 0.2, y - 9.8, Math.PI + 0.45, 3.8, L.paper); lf(x + 0.2, y - 9.8, -0.45, 3.8, L.paper); }
  if (doc === 'glut') { sn((p) => { p.moveTo(x - R - 0.7, y - 1.4); p.quadraticCurveTo(x - R - 1, y - 8, x - 1.4, y - 9.6); p.quadraticCurveTo(x + 2.4, y - 11, x + 1.6, y - 15.4); p.quadraticCurveTo(x + 7, y - 11, x + R + 0.7, y - 1.4); p.quadraticCurveTo(x, y - 3.8, x - R - 0.7, y - 1.4); p.closePath(); }, L.deep); sn((p) => { p.moveTo(x - 2.6, y - 3.2); p.quadraticCurveTo(x - 2.4, y - 7, x + 1, y - 8.6); p.quadraticCurveTo(x + 3.8, y - 6, x + 2.8, y - 3.2); p.closePath(); }, L.warm, { lift: 0.5, light: null }); }
  if (doc === 'weg') { sn((p) => p.ellipse(x, y - 3.2, R * 1.95, R * 0.56, -0.06, 0, TAU), ep === 'neu' ? '#8a8078' : '#b79b74', { lift: 1.4 }); sn((p) => { p.moveTo(x - 4.4, y - 3.6); p.quadraticCurveTo(x - 4.2, y - 9.4, x - 0.6, y - 9.2); p.quadraticCurveTo(x + 4.2, y - 9.8, x + 4.4, y - 3.6); p.quadraticCurveTo(x, y - 2.4, x - 4.4, y - 3.6); p.closePath(); }, ep === 'neu' ? '#9b9188' : '#c7ad85', { lift: 0.5 }); g.fillStyle = L.deep; g.beginPath(); g.moveTo(x - 4.5, y - 4.8); g.quadraticCurveTo(x, y - 3.6, x + 4.5, y - 4.8); g.lineTo(x + 4.4, y - 3.4); g.quadraticCurveTo(x, y - 2.2, x - 4.4, y - 3.4); g.fill(); }
  if (doc === 'fest') { sn((p) => { p.moveTo(x - R - 0.3, y - 2); const n = 5; for (let k = 0; k < n; k++) { const w = (R * 2 + 0.6) / n; p.lineTo(x - R - 0.3 + w * k - 0.3, y - 7.6 + (k % 2)); p.lineTo(x - R - 0.3 + w * (k + 0.5), y - 11.4 + Math.abs(k - 2) * 0.7); p.lineTo(x - R - 0.3 + w * (k + 1) + 0.3, y - 7.6 + ((k + 1) % 2)); } p.lineTo(x + R + 0.3, y - 2); p.quadraticCurveTo(x, y - 4, x - R - 0.3, y - 2); p.closePath(); }, L.paper, { light: GOLD }); g.fillStyle = CREAM; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(x + k * 3.2, y - 5.2 + Math.abs(k) * 0.4, 0.95, 0, TAU); g.fill(); } }
  if (doc === 'schleier') { g.lineWidth = 1; g.strokeStyle = L.warm; g.beginPath(); g.moveTo(x - 6.6, y + 4.6); g.quadraticCurveTo(x - 7.8, y - 4, x - 0.6, y - 8); g.quadraticCurveTo(x + 7.6, y - 4, x + 6.6, y + 4.6); g.stroke(); const v = P((p) => { p.moveTo(x + 4.6, y - 5.6); p.quadraticCurveTo(x + 12, y - 1, x + 8.6, y + 9); p.quadraticCurveTo(x + 10.6, y + 14, x + 7, y + 20); p.quadraticCurveTo(x + 5.6, y + 10, x + 6, y + 4); p.closePath(); }); g.fillStyle = rgba(L.warm, 0.86); g.fill(v); const q = new Path2D(); for (let k = 0; k < 6; k++) hole(q, 'punkt', x + 7.6 - (k > 3 ? 0.3 : 0), y - 1 + k * 3, 0.7, 0); g.fillStyle = L.deep; g.fill(q); }
  if (doc === 'waage') { sn((p) => { p.moveTo(x - R - 0.5, y - 1.8); p.quadraticCurveTo(x - R, y - 7, x, y - 7.2); p.quadraticCurveTo(x + R, y - 7, x + R + 0.5, y - 1.8); p.quadraticCurveTo(x, y - 3.8, x - R - 0.5, y - 1.8); p.closePath(); }, coat); const top = P((p) => poly(p, [[x - 8.6, y - 7.4], [x, y - 10.2], [x + 8.6, y - 7.4], [x, y - 4.9]])); snip(g, S, top, coat, { ...o, lift: 1.1, light: GOLD }); g.save(); g.clip(top); g.fillStyle = tone(L.warm, CREAM, 0.35); g.fillRect(x, y - 14, 14, 14); g.restore(); for (const d of [-1, 1]) { g.strokeStyle = GOLD; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + d * 8.2, y - 7.4); g.lineTo(x + d * 8.2, y - 3); g.stroke(); sn((p) => p.arc(x + d * 8.2, y - 2.4, 1, 0, TAU), GOLD, { lift: 0 }); } return; }
  if (doc !== 'schleier' && doc !== 'weg') { g.strokeStyle = tone(band, L.cut, 0.35); g.lineWidth = 1.7; g.beginPath(); g.moveTo(x - R - 0.4, y - 1.8); g.quadraticCurveTo(x, y - 3.9, x + R + 0.4, y - 1.8); g.stroke(); g.strokeStyle = band; g.lineWidth = 1.1; g.stroke(); }
}

// Beigabe in der rechten Hand (13, -5); eigene Lage, damit sie aufstoßen kann
const FIRE = [13.4, -19];
function gear(g, S, ep, cult) {
  const L = cultLight(cult.color), doc = doctrineOf(cult), o = { shade: L.cut, edge: 0.35, lift: 0.8 }, wood = ep === 'neu' ? '#8d929c' : '#8a6c50', x = 13.4, line = L.cut, pole = (y0, y1, w = 1.7) => limb(g, [[x, y0], [x + 0.4, y1]], w, wood, line), leaf = (u, v, a, l, c) => snip(g, S, P((p) => { const k = Math.cos(a), s = Math.sin(a); p.moveTo(u, v); p.quadraticCurveTo(u + k * l * 0.45 - s * l * 0.42, v + s * l * 0.45 + k * l * 0.42, u + k * l, v + s * l); p.quadraticCurveTo(u + k * l * 0.45 + s * l * 0.42, v + s * l * 0.45 - k * l * 0.42, u, v); }), c, o);
  if (doc === 'wurzel') { limb(g, [[x, 13], [x + 0.6, 2], [x - 0.6, -8], [x + 0.6, -18]], 1.9, wood, line); limb(g, [[x, -12], [x - 4, -19]], 1.3, wood, line); limb(g, [[x + 0.6, -17], [x + 4, -23]], 1.3, wood, line); for (const [u, v, a, l] of [[x - 4, -19, -2.4, 6], [x - 3.4, -18, -1.1, 5.4], [x + 4, -23, -0.5, 6], [x + 3.6, -22, -1.9, 6.4], [x + 0.6, -18, -1.5, 5.4], [x + 0.4, -9, 0.1, 5]]) leaf(u, v, a, l, l > 5.8 ? L.paper : '#93a884'); }
  if (doc === 'glut') { pole(8, -14, 2); snip(g, S, P((p) => poly(p, [[x - 3.4, -18.6], [x + 4, -18.6], [x + 2, -12.6], [x - 1.4, -12.6]])), ep === 'mittel' ? GOLD : '#6a5a5a', o); }
  if (doc === 'weg') { pole(13, -25); snip(g, S, P((p) => poly(p, [[x + 0.6, -25], [x + 11, -22.4], [x + 7.6, -20.4], [x + 11, -18.2], [x + 0.5, -17]])), L.deep, { ...o, light: CREAM }); const q = new Path2D(); hole(q, 'punkt', x + 4, -21, 1.2, 0); g.fillStyle = L.core; g.fill(q); snip(g, S, P((p) => p.ellipse(x + 1.8, 1.4, 2.2, 3, 0, 0, TAU)), '#c09a6a', o); }
  if (doc === 'fest') { limb(g, [[x - 3, -1], [x + 2.4, -13]], 1.4, wood, line); snip(g, S, P((p) => p.arc(x + 2.8, -14, 2.5, 0, TAU)), CREAM, o); for (const [d, c] of [[-1.4, L.deep], [0.6, L.warm], [2.4, CREAM]]) { g.strokeStyle = tone(c, line, 0.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 1.6, -10.6); g.quadraticCurveTo(x + d + 3.6, -5, x + d * 1.6 + 1, 1); g.stroke(); g.strokeStyle = c; g.lineWidth = 1; g.stroke(); } }
  if (doc === 'schleier') { limb(g, [[x, 13], [x + 0.4, -20], [x + 2.6, -24], [x + 6, -23], [x + 6.4, -20]], 1.6, wood, line); snip(g, S, P((p) => poly(p, [[x + 3.2, -13], [x + 3.4, -18], [x + 6.4, -20.6], [x + 9.4, -18], [x + 9.6, -13]])), L.dark, { ...o, light: GOLD }); g.fillStyle = L.core; for (const k of [0, 1, 2]) g.fillRect(x + 4.4 + k * 1.6, -17.4, 0.8, 3.4); }
  if (doc === 'waage') { limb(g, [[x, -5], [x, -13]], 1.3, GOLD, line); limb(g, [[x - 7.4, -11], [x - 4, -13.4], [x, -13.6], [x + 4, -13.4], [x + 7.4, -11]], 1.2, GOLD, line); for (const d of [-1, 1]) { const bx = x + d * 7.4, by = -4 + d; g.strokeStyle = line; g.lineWidth = 0.45; g.beginPath(); g.moveTo(bx, -11); g.lineTo(bx - 3, by); g.moveTo(bx, -11); g.lineTo(bx + 3, by); g.stroke(); snip(g, S, P((p) => { p.moveTo(bx - 3.6, by); p.quadraticCurveTo(bx, by + 5.4, bx + 3.6, by); p.closePath(); }), d < 0 ? L.dark : L.warm, { ...o, light: GOLD }); } }
  snip(g, S, P((p) => p.arc(13, -5, 1.75, 0, TAU)), SKIN[(cult.id * 2 + 1) % 5], { ...o, lift: 0.5 });
}

// ---------- Bildervorrat ----------
const arts = new Store(3e6), NONE = { put() {} };
// Fehlt ein Teil und ist das Backbudget des Bildes verbraucht, kommt es ein paar Bilder später.
// now = sofort, für Teile, die in ein größeres Bild eingehen: Dort bliebe die Lücke sonst für immer
const once = (key, make, now = false) => arts.get(key) ?? (now || pace.take() ? arts.set(key, make()) : NONE);
export const clearLeaders = () => arts.clear();
export const leaderMemory = () => arts.px * 4;
// Maßstab der gebackenen Figur zu den Bildpunkten je Einheit: nah scharf, ohne mehr zu backen als nötig
const sharp = (px) => (px < 3.55 ? 3.4 : px < 4.3 ? 4.1 : 5);
const who = (epoch, c) => `${epoch}${c.color}${c.id}${doctrineOf(c)}${c.isPlayer ? 'du' : c.personality}`;
const rims = (c) => { const L = cultLight(c.color); return c.isPlayer ? [['#7a5312', 1.75], [GOLD, 1.4], [CREAM, 0.55]] : [[L.cut, 1.3], [CREAM, 0.9]]; };
const bodyArt = (epoch, c, pose, scale, now) => once(`k${who(epoch, c)}${pose}${scale}`, () => cutout(26, 34, scale, (g, S) => chief(g, S, epoch, c, pose === 'geh1' ? 1 : pose === 'geh2' ? 2 : 0, pose === 'predigt'), rims(c)), now);
const gearArt = (epoch, c, scale, now) => once(`s${who(epoch, c)}${scale}`, () => cutout(28, 34, scale, (g, S) => gear(g, S, epoch, c), rims(c).slice(-2)), now);
// Ganze Figur als ein Bild (Titelbild, Tafeln)
export function leaderArt(epoch, cult, scale = 5) {
  return once(`g${who(epoch, cult)}${scale}`, () => bake(28, 34, scale, (g, S) => { groundShadow(g, S, PALETTES[epoch], 2.4, 12.8, 13, 4.4, 0.5); if (doctrineOf(cult) === 'glut') drawFlame(g, cult.color, FIRE[0] + 0.3, FIRE[1] + 1, 0.95, 1.3); gearArt(epoch, cult, scale, true).put(g, 0, 0); bodyArt(epoch, cult, 'steh', scale, true).put(g, 0, 0); }));
}
// Heller Standbogen: Du mit doppelter Goldkante, Rivalen mit Kante in Kultfarbe
const standArt = (epoch, c) => once(`b${epoch}${c.color}${c.isPlayer}`, () => bake(24, 14, 4, (g, S) => { const pal = PALETTES[epoch], L = cultLight(c.color), e = (r, y = 0) => P((p) => p.ellipse(0, y, r, r * 0.46, 0, 0, TAU)); piece(g, S, e(c.isPlayer ? 19.4 : 18.4), c.isPlayer ? GOLD : L.deep, { lift: 2.2, shade: pal.shade, a: 0.6 }); piece(g, S, e(17), CREAM, { lift: 0.6, shade: pal.shade, dark: c.isPlayer ? '#8a5f17' : L.cut }); if (c.isPlayer) { g.strokeStyle = GOLD; g.lineWidth = 0.9; g.stroke(e(14.6)); } const q = new Path2D(), n = 26; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; hole(q, 'punkt', Math.cos(a) * 15.8, Math.sin(a) * 15.8 * 0.46, 0.55, 0); } g.fillStyle = L.deep; g.fill(q); }));

// Gelochte Scheibe des Rangs. teeth = Zacken, inner = offene Mitte
const ringArt = (c, R, teeth, depth, inner, col, k) => once(`r${c.color}${patternOf(c)}${c.sigil.rot}${R}${teeth}${inner}${col}`, () => bake(R + 2, R + 2, 3.4, (g) => {
  const L = cultLight(c.color), m = teeth ? teeth * 2 : 90, face = P((p) => { for (let i = 0; i <= m; i++) { const a = (i / m) * TAU, d = teeth && i % 2 ? R * (1 - depth) : R; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); p.moveTo(R * inner, 0); p.arc(0, 0, R * inner, 0, TAU, true); });
  g.fillStyle = L.cut; g.save(); g.translate(0.45, 0.7); g.fill(face); g.restore(); g.fillStyle = tone(col, CREAM, 0.6); g.fill(face); g.save(); g.clip(face); g.translate(0.45, 0.6); g.fillStyle = col; g.fill(face); g.restore();
  const q = g.createLinearGradient(-R, -R, R, R); q.addColorStop(0, rgba(CREAM, 0.28)); q.addColorStop(0.5, rgba(CREAM, 0)); q.addColorStop(1, rgba(L.cut, 0.3)); g.fillStyle = q; g.fill(face);
  const h = new Path2D(), d = new Path2D(); eachHole(c, R * inner - 2, R * (1 - depth) * 0.95, (f, r, a, s, o) => { hole(h, f, Math.cos(a) * r, Math.sin(a) * r, s, a + o); hole(d, f, Math.cos(a) * r - 0.35, Math.sin(a) * r - 0.45, s * 1.12, a + o); }, k); g.fillStyle = L.cut; g.fill(d); g.fillStyle = L.core; g.fill(h);
}));
const backArt = (c, R, rays) => once(`h${c.color}${c.isPlayer}${R}${rays}`, () => bake(R * 1.3 + 4, R * 1.3 + 4, 3, (g, S) => { const L = cultLight(c.color), m = rays ? rays * 4 : 96, f = (e) => P((p) => { for (let i = 0; i <= m; i++) { const a = (i / m) * TAU, z = i % 4, d = rays ? (z === 0 ? R : z === 2 ? R * 0.93 : R * 0.84) : R; p.lineTo(Math.cos(a) * (d + e), Math.sin(a) * (d + e)); } p.closePath(); }); shadow(g, S, 3, 5, 7, '#2a2342', 0.55); g.fillStyle = CREAM; g.fill(f(0)); noShadow(g); piece(g, S, f(0), CREAM, { lift: 0, edge: 0.6, dark: L.cut }); g.strokeStyle = c.isPlayer ? GOLD : L.deep; g.lineWidth = c.isPlayer ? 1.5 : 0.9; g.stroke(f(-0.9)); const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, '#ffffff'); q.addColorStop(0.62, L.core); q.addColorStop(1, rgba(L.warm, 0.5)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R * (rays ? 0.8 : 0.88), 0, TAU); g.fill(); }));
const spin = (ctx, e, x, y, a, k) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); e.put(ctx, 0, 0, k); ctx.restore(); };

// ---------- Aufstellung ----------
// Wo eine Figur zu sehen ist. Stehen Anführer dicht beieinander, rücken sie auseinander: am Thron und am Ort im Bogen um ihn herum,
// sonst zur nächsten freien Stelle. Du bleibst stehen, danach gilt: Wer zuerst da war, bleibt. Wer geht, ist an seinem wahren Ort.
// Alles, was an der Figur hängt, richtet sich nach leaderSpot. at = Ort aus einer Meldung statt des heutigen
const places = new WeakMap(), scene = { state: null, time: 0, size: 0, at: 0, nr: 0 }, STEP = 1 / 30;
export const leaderSpot = (cult, at = cult.leader) => { const p = places.get(cult.leader); return { x: at.x + (p?.dx ?? 0), y: at.y + (p?.dy ?? 0) }; };
export const figureScale = (zoom) => Math.max(1.12, 0.54 / zoom);
const walks = (F) => !!F.task && (F.task.kind === 'move' || F.channel === 0), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Einmal je Bild, ehe etwas gezeichnet wird (gait.js). size = wie viel Platz eine Figur bekommt: Weit herausgezoomt sind sie
// größer gezeichnet und dürfen sich überlappen, sonst stünden sie zu weit von ihrem wahren Ort
export function placeLeaders(state, t, zoom) {
  const size = zoom > 0.48 ? 1.12 : 1.4, same = scene.state === state, gone = same ? state.time - scene.time : 0, zoomed = size !== scene.size; let anew = !same || zoomed;
  if (gone > 0) scene.at = t; const rest = t - scene.at > 0.2;   // Pause: Dann rückt auch niemand
  for (const c of state.cults) {
    const F = c.leader; let p = places.get(F);
    if (!c.alive || F.dead > 0) { if (p) { places.delete(F); anew = true; } continue; }
    // x, y = wahrer Ort zuletzt, dx, dy = Versatz, tx, ty = sein Ziel, sx, sy = Ort der Figur beim letzten Schritt (seen), since = zuletzt gegangen
    if (!p) { places.set(F, (p = { x: F.x, y: F.y, dx: 0, dy: 0, tx: 0, ty: 0, vx: 0, vy: 0, sx: F.x, sy: F.y, seen: -9, since: walks(F) ? state.time : -9, stands: false, fresh: true, nr: 0, look: 0 })); anew = true; }
    const d = gap(F, p), jump = d > 120; if (d > 0.01) { p.x = F.x; p.y = F.y; p.since = jump ? -9 : state.time; }
    if (jump) { p.stands = false; p.fresh = true; }
    const stands = state.time - p.since > 0.25 || state.time < p.since;
    if (stands !== p.stands) { p.stands = stands; p.nr = ++scene.nr; p.tx = p.ty = p.look = 0; anew = true; }
  }
  if (anew) settle(state, size, zoomed);
  for (const c of state.cults) {
    const F = c.leader, p = places.get(F); if (!p) continue;
    if (p.fresh || (rest && zoomed)) { p.dx = p.tx; p.dy = p.ty; p.vx = p.vy = 0; if (p.fresh) { p.sx = F.x + p.dx; p.sy = F.y + p.dy; } p.fresh = false; } else slip(p, Math.min(gone, 0.2));
    const x = F.x + p.dx, y = F.y + p.dy; if (Math.hypot(x - p.sx, y - p.sy) > 0.6) { p.sx = x; p.sy = y; p.seen = t; }
  }
  Object.assign(scene, { state, size, time: state.time });
}
// Rücken: gedämpfte Feder, höchstens so schnell, wie einer eilt
function slip(p, left) {
  for (const w = p.stands ? 7 : 4; left > 0.001; left -= STEP) {
    const h = Math.min(left, STEP); p.vx += ((p.tx - p.dx) * w - p.vx * 2) * w * h; p.vy += ((p.ty - p.dy) * w - p.vy * 2) * w * h;
    const f = Math.min(1, 200 / (Math.hypot(p.vx, p.vy) || 1)); p.vx *= f; p.vy *= f; p.dx += p.vx * h; p.dy += p.vy * h;
  }
  if (Math.abs(p.tx - p.dx) + Math.abs(p.ty - p.dy) < 0.05) { p.dx = p.tx; p.dy = p.ty; p.vx = p.vy = 0; }
}
// Plätze verteilen: der Reihe nach, jeder an seinem Ort oder auf der nächsten freien Stelle. Wer schon gerückt ist, bleibt dort
function settle(state, size, anew) {
  const set = [], at = (c) => places.get(c.leader), list = state.cults.filter((c) => at(c)?.stands).sort((a, b) => !!b.isPlayer - !!a.isPlayer || at(a).nr - at(b).nr);
  for (const c of list) {
    const F = c.leader, p = at(c), r = (Math.max(24, HALO[Math.min(3, c.tier || 0)]) + 4) * size, free = (x, y, k) => set.every((o) => Math.hypot(o.x - x, o.y - y) >= (o.r + r) * k);
    if (c.isPlayer) p.tx = p.ty = 0;
    else if (anew || !(p.tx || p.ty) || !free(F.x + p.tx, F.y + p.ty, 0.8)) { p.tx = p.ty = p.look = 0; if (!free(F.x, F.y, 0.8)) findSpot(state, F, p, r, size, free); }
    set.push({ x: F.x + p.tx, y: F.y + p.ty, r });
  }
}
function findSpot(state, F, p, r, size, free) {
  const thron = state.buildings.find((b) => b.type === 'thron' && gap(b, F) <= RISE.range), town = thron ? null : state.settlements.find((o) => gap(o, F) <= TOWN_RADIUS[o.size] + 70), mid = thron ?? town, wet = isWater(state.seed, F.x, F.y); let best = 1e9;
  const look = (x, y, more = 0) => {   // weiter Weg, Wasser, Bauten und Häuser zählen als Kosten
    let v = Math.hypot(x - F.x, y - F.y) + more; if (v >= best || !free(x, y, 1)) return;
    if (!wet && isWater(state.seed, x, y)) v += 400;
    if (thron && y < thron.y && Math.abs(x - thron.x) < 42 + 14 * size) v += 200;   // nicht hinter den Thron
    for (const b of state.buildings) if (gap(b, { x, y }) < (FOOTPRINT[b.type] ?? 30) + 16 * size) v += 300;
    for (const o of state.settlements) if (gap(o, { x, y }) < TOWN_RADIUS[o.size]) v += 150;
    if (v < best) { best = v; p.tx = x - F.x; p.ty = y - F.y; p.look = mid ? Math.sign(mid.x - x) : 0; }
  };
  const round = (o, R, n, a, more) => { for (let k = 0; k < n; k++) look(o.x + Math.cos(a + (k / n) * TAU) * R, o.y + Math.sin(a + (k / n) * TAU) * R, more); };
  if (!mid) { for (const q of [1, 1.5, 2, 2.6, 3.4]) round(F, r * q, 16, 0); return; }
  const R = Math.max(gap(F, mid), (thron ? FOOTPRINT.thron : TOWN_RADIUS[town.size]) + 14 * size), a = Math.atan2(F.y - mid.y, F.x - mid.x);
  round(mid, R, 36, a, 0); round(mid, R + r * 2, 36, a, r * 2);
}

// Zustände, die gait.js je Bild aus dem Spielstand liest: erschöpft nach einem Duell, auf dem Wasser (Kult-Nummern)
export const mood = { weary: new Set(), afloat: new Set() };
// Scheiben je Rang (0 nur weit herausgezoomt): Rückscheibe [Halbmesser, Strahlen], davor die Ringe [Halbmesser, Zacken, Tiefe, Mitte, Farbe, Lochmaß]
const DISCS = [{ back: [17, 0], rings: [] }, { back: [22, 0], rings: [[18, 0, 0, 0.44, 'hell', 0.5]] }, { back: [30, 0], rings: [[26, 24, 0.16, 0.62, 'dunkel', 0.56], [17.4, 15, 0.17, 0.42, 'blass', 0.44]] }, { back: [41, 14], rings: [[32, 30, 0.13, 0.56, 'dunkel', 0.62], [20, 17, 0.14, 0.42, 'blass', 0.46]] }];
export function drawLeader(ctx, cult, pal, t, zoom, epoch, night = 0) {
  const F = cult.leader; if (F.dead > 0) return;
  // Gehen zeigt der Weg der Figur: In der Pause steht sie. Ohne Aufstellung (Musterbogen, Doppelgänger) gilt der Auftrag
  const p = places.get(F), slide = p?.stands ? p.tx - p.dx : 0, face = Math.abs(slide) > 3 ? slide : p?.look || F.face, { x, y } = leaderSpot(cult);
  const moving = p ? t - p.seen < 0.2 : walks(F), preach = F.task?.kind === 'preach' && F.channel > 0, busy = moving || preach;
  const k = figureScale(zoom), px = ctx.getTransform().a, L = cultLight(cult.color), tier = Math.min(3, cult.tier || 0), dir = face < 0 ? -1 : 1, seed = cult.id * 1.7, hy = y - 6 * k;
  const idle = land.calm ? 0 : t, wave = (f) => (land.calm ? 0 : Math.sin(t * f + seed));   // „Weniger Bewegung“: Zierde ruht, Gehen und Predigt bleiben
  if (night > 0) bloom(ctx, x, hy, ((HALO[tier] || (zoom < 0.45 ? 17 : 0)) + 26) * k, L, night * 0.6);
  if (tier || zoom < 0.45) {
    const { back, rings } = DISCS[tier], tint = { hell: L.paper, dunkel: tone(L.deep, L.dark, 0.34), blass: tone(L.paper, L.core, 0.42) }; backArt(cult, ...back).put(ctx, x, hy, k);
    rings.forEach(([R, teeth, depth, inner, col, h], i) => spin(ctx, ringArt(cult, R, teeth, depth, inner, tint[col], h), x, hy, idle * (preach ? 0.8 : 0.2) * (i ? -1.5 : 1), k));
  }
  standArt(epoch, cult).put(ctx, x, y + 12.4 * k, k);
  if (zoom > 0.6) for (const [i, [dx, dy, v, own]] of natureOf(cult).crew.slice(0, 2 + tier).entries()) { // Gefolge, leicht hinterher
    const pose = moving ? (own === 'carry' ? 'carry' : 'walk') : preach ? 'raise' : own;
    figureSprite(epoch, v, pose, folkFrame(pose, busy ? t : idle, i * 3 + cult.id), cult.color, false, px > 2.4 ? 3.6 : 2.6).put(ctx, x + dx * dir * k * 0.96, y + dy * k * 0.9, 1, dir < 0 || dx > 0);
  }
  // Der Stab stößt auf; erschöpft: geknickt, tiefer Atem, der Stab stützt
  const step = Math.sin(t * 8 + seed), bob = moving ? Math.abs(step) * 1.9 : wave(1.6) * 0.35, pose = preach ? 'predigt' : moving ? (step > 0 ? 'geh1' : 'geh2') : 'steh', sc = sharp(k * px);
  const tap = (busy ? Math.max(0, Math.sin(t * (preach ? 5.44 : 6.4) + seed)) : Math.max(0, wave(0.88)) ** 6) * 2.2, weary = mood.weary.has(cult.id) && !preach;
  ctx.save(); ctx.translate(x, y - bob * k); ctx.scale(dir * k, k); if (weary) { ctx.translate(0, 13); ctx.transform(1, 0, -0.13, 0.9 + wave(1.1) * 0.022, 0, 0); ctx.translate(0, -13); }
  if (doctrineOf(cult) === 'glut') drawFlame(ctx, cult.color, FIRE[0] + 0.3, FIRE[1] + 1 - tap, 0.95, idle, seed);
  gearArt(epoch, cult, sc).put(ctx, 0, -tap); bodyArt(epoch, cult, pose, sc).put(ctx, 0, 0); ctx.restore();
  if (tier === 3) for (let i = 0; i < 6; i++) { // schwebende Bögen
    const a = idle * 0.3 + (i / 6) * TAU; ctx.save(); ctx.translate(x + Math.cos(a) * 36.5 * k, hy + (Math.sin(a) * 36.5 + Math.sin(idle * 1.7 + i) * 1.4) * k); ctx.rotate(Math.sin(idle + i * 2) * 0.25 + a + Math.PI / 2); sheetArt(cult).put(ctx, 0, 0, 0.92 * k); ctx.restore();
  }
  if (night > 0) bloom(ctx, x + 13 * k * dir, y - 17 * k, 11 * k * (1 + Math.sin(idle * 7) * 0.06), L, night * 0.7);
}

// ---------- Jünger ----------
export const TRAITS = ['redner', 'heiler', 'waechter', 'baumeister', 'spaeher', 'haendler', 'verfuehrer'];
// Kleidung und Gegenstand je Epoche: l, r = Arme (Winkel wie in figures.js), back = hinter dem Leib, hold = davor und in den Händen.
// K: cut schneidet ein Papierteil (SVG-Pfad oder Ecken), rod zieht einen Stab, ink zeichnet dünn, at setzt um; R, L = Hände, H = Kopf, C = Kultlicht
const LEAF = 'M0 0Q1.9 -2.6 0 -6.4Q-1.9 -2.6 0 0Z', ring = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`, box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const leaves = (K, x, y, list) => { for (const [a, k, c] of list) K.at(x, y, a, k, () => K.cut(LEAF, c, { lift: 0.4 })); };
const apron = (K, col) => K.cut('M-2.3 -2.2H2.3L3 4.6Q0 5.6 -3 4.6Z', col, { lift: 0.4 });
const DRESS = {
  stamm: {
    redner: { cloth: '#a5795a', hat: 'band', robe: true, l: [0.9, -0.9], r: [1.9, 2.1], hold(K) { // Muscheltrompete
      K.cut('M1.4 -7.4Q4.4 -8.4 5.6 -11.2L7 -10.6L7.8 -13L9.4 -11.8L11 -13.6L11.8 -11.6Q14.6 -9.6 13.4 -6Q11.6 -3.6 8 -4.4Q4.4 -5 1.4 -6Z', '#f0d3c0', { light: CREAM }); K.cut(ring(11.4, -7.8, 1.7, 3), '#c4806c', { lift: 0 }); K.ink('M4.4 -8.6Q5.4 -7 4.8 -5.4M6.8 -10.4Q8.4 -7.6 7.2 -4.8', '#b98c72', 0.6); } },
    heiler: { cloth: '#8f9670', form: 'frau', l: [0.8, -0.9], r: [1.7, 2.5], hold(K) { // Kräuterbündel und Tonschale
      leaves(K, ...K.R, [[-0.75, 1, '#7f9a68'], [0.95, 1, '#8fa878'], [-0.35, 1.2, '#a6b98c'], [0.55, 1.2, '#7f9a68'], [0.1, 1.35, '#b7c79c']]); K.cut(box(K.R[0] - 1.2, K.R[1] - 1.2, 2.4, 1.5), '#c9ae82', { lift: 0.3 });
      K.cut('M-5 0.4H3.4Q2.8 5 -0.8 5Q-4.4 5 -5 0.4Z', '#c08f72'); K.cut(ring(-0.8, 0.5, 4.2, 1), '#7f9a68', { lift: 0 }); leaves(K, 0, K.H[1] - 1.6, [[-1.3, 0.62, '#8fa878'], [1.3, 0.62, '#8fa878'], [-0.6, 0.6, '#b7c79c'], [0.6, 0.6, '#b7c79c'], [0, 0.62, '#8fa878']]); } },
    waechter: { cloth: '#8b705a', hat: 'band', l: [0.7, 0.2], r: [0.5, 0.2], hold(K) { // Rindenschild und Speer
      K.rod([[K.R[0], 6.4], [K.R[0] + 0.6, -11]], 1.1, '#7a604c'); K.at(K.R[0] + 0.6, -10.6, 0, 0.75, () => K.cut(LEAF, '#a39c9c', { lift: 0.4 }));
      K.cut(ring(-5.4, -0.4, 4.6, 7.6), '#a8784f', { light: '#dcb78c', edge: 0.6 }); K.ink('M-7.8 -4.6Q-8.4 0 -7.6 4M-3.2 -5.2Q-2.4 -0.6 -3.2 4.4M-5.6 -7Q-5.2 -5.4 -5.6 -4M-5.4 3.6Q-5 5 -5.4 6.4', '#6d4d36', 0.6); for (const y of [-2.6, 0, 2.6]) K.cut(ring(-5.5, y, 1.05), K.C.core, { lift: 0 }); } },
    baumeister: { cloth: '#a58a68', form: 'arbeiter', hat: 'band', l: [0.9, 0.5], r: [1.9, 2.9], // Balken auf der Schulter, Steinhammer
      hold(K) { K.rod([[2, -5], [13.2, -9.8]], 3.5, '#a07a56'); K.rod([[-1.8, -3.6], [-12.6, 1]], 3.5, '#a07a56'); K.cut(ring(13.2, -9.8, 1.3, 1.8), '#e2c89c', { lift: 0 }); K.ink(ring(13.2, -9.8, 0.55, 0.85), '#a07a56', 0.35);
        const [x, y] = K.L; K.rod([[x, y - 1.6], [x - 0.6, y + 3.4]], 1.1, '#7a604c'); K.rod([[x - 3.8, y + 3.9], [x + 2.6, y + 4.3]], 3.2, '#a39c9c'); K.ink(`M${x - 1.2} ${y + 2.6}v3M${x + 0.2} ${y + 2.7}v3`, '#e2c89c', 0.6); } },
    spaeher: { cloth: '#7f8762', hat: 'band', l: [1.3, 1.9], r: [2.3, -2.36], hold(K) { // Blätterumhang, Falke auf der Faust, Hand über den Augen
      leaves(K, 0, -4.8, [[2.5, 1, '#7f9a68'], [-2.5, 1, '#8fa878'], [2.95, 1.05, '#a6b98c'], [-2.95, 1.05, '#7f9a68']]); K.rod([[2.9, -8.3], [-0.6, -9]], 1.3, K.skin);
      K.at(K.L[0], K.L[1] - 0.6, 0, 1, () => { K.cut('M-2.2 -3L-3.6 3.6L-0.8 2.6L0.6 -1Z', '#6f5a4c', { lift: 0.3 }); K.cut('M-2.6 -4.6Q-2.4 -9 0.6 -8.8Q2.6 -8.4 2.5 -6Q2.4 0 -0.4 0.6Q-2.6 -0.6 -2.6 -4.6Z', '#efe0c6', { lift: 0.5 }); K.cut('M-2.6 -5.6Q-0.2 -5 -0.4 -1Q-1.4 0.8 -2.6 1.4Q-3.6 -2 -2.6 -5.6Z', '#8d6f57', { lift: 0.4 }); K.cut('M-2.4 -6.4Q-1.8 -9.2 0.8 -8.9Q2.7 -8.4 2.6 -7L4.3 -6.2L2.4 -5.8Q0 -6.6 -2.4 -6.4Z', '#8d6f57', { lift: 0.3 }); K.cut(ring(1.2, -7.4, 0.5), '#2b1f2a', { lift: 0, light: '#2b1f2a' }); }); } },
    haendler: { cloth: '#b48d63', hat: 'tuch', hatCol: '#96584a', l: [1.5, 1.8], r: [1.5, 1.8], // Tragjoch mit zwei Körben
      hold(K) { K.rod([[-11.6, -4], [-6, -5.4], [6, -5.4], [11.6, -4]], 1.2, '#7a604c'); for (const d of [-1, 1]) { K.ink(`M${d * 11} -4L${d * 13.4} 0.8M${d * 11} -4L${d * 8.4} 0.8`, '#6d5644', 0.5); for (const [u, c] of d < 0 ? [[-1.7, '#b9604c'], [0.2, '#e4c67e'], [1.8, '#b9604c']] : [[-1.3, '#cf8f55'], [1.3, '#c3cbd0']]) K.cut(ring(d * 10.9 + u, 0.2, 1.6), c, { lift: 0.2 }); K.cut(`M${d * 10.9 - 3.3} 0.8H${d * 10.9 + 3.3}Q${d * 10.9 + 2.8} 5 ${d * 10.9} 5Q${d * 10.9 - 2.8} 5 ${d * 10.9 - 3.3} 0.8Z`, '#c9a570'); K.ink(`M${d * 10.9 - 2.8} 2.6H${d * 10.9 + 2.8}`, '#8d6f45', 0.5); } } },
    verfuehrer: { cloth: '#8c6070', form: 'frau', l: [0.9, -1.1], r: [1.6, 2.2], hold(K) { // große Blüte in der Hand, Blüten im Haar
      const bloom = (x, y, k, c) => K.at(x, y, 0.2, k, () => { for (let i = 0; i < 7; i++) K.at(0, 0, (i / 7) * TAU, 0.62, () => K.cut(LEAF, c, { lift: 0.3 })); K.cut(ring(0, 0, 1.3), GOLD, { lift: 0 }); });
      K.rod([[K.R[0] - 0.6, K.R[1] + 3.4], K.R, [K.R[0] + 0.8, K.R[1] - 3]], 0.9, '#7f9a68'); bloom(K.R[0] + 1, K.R[1] - 4.4, 1.2, '#f3c9c0'); bloom(-2.2, K.H[1] - 2.2, 0.5, '#f3c9c0'); bloom(0.3, K.H[1] - 3.1, 0.56, K.C.warm); bloom(2.5, K.H[1] - 2, 0.5, '#f3c9c0'); } },
  },
  mittel: {
    redner: { cloth: '#7d6c86', l: [1.2, 1.9], r: [1.8, 2.7], hold(K) { // Ausrufer: Schriftrolle und Handglocke
      beret(K, '#5f5470'); const [x, y] = K.L; K.cut(box(x - 3, y, 6, 10), '#fbf4e2', { light: GOLD }); K.ink(`M${x - 1.8} ${y + 2.6}h3.6M${x - 1.8} ${y + 4.2}h2.8M${x - 1.8} ${y + 5.8}h3.6`, '#8a7560', 0.6); for (const q of [0, 10]) K.rod([[x - 3.5, y + q], [x + 3.5, y + q]], 1.3, '#e6d3ab'); K.cut(ring(x + 1.2, y + 8, 1.1), K.C.deep, { lift: 0.2 });
      K.at(...K.R, -0.6, 1.05, () => { K.rod([[0, -1.4], [0, 1.6]], 1.2, '#6c584b'); K.cut(ring(0, 7.2, 1), '#8a6a30', { lift: 0 }); K.cut('M-1.3 1.4H1.3Q1.7 4.6 3.9 6.8H-3.9Q-1.7 4.6 -1.3 1.4Z', '#dba84a', { light: '#ffe9b0' }); K.ink('M-3 5.6H3', '#8a6a30', 0.6); }); } },
    heiler: { cloth: '#7e8f98', form: 'frau', hat: 'haube', l: [0.55, 0.2], r: [1.35, 1.95], hold(K) { // Schürze, Kräuterkorb und Phiole
      apron(K, '#fbf6ea'); const [x, y] = K.L; leaves(K, x - 0.6, y + 1.6, [[-0.8, 0.7, '#7c9682'], [0.7, 0.7, '#9db09a'], [0, 0.8, '#9db09a']]); K.cut(`M${x - 3.6} ${y + 1.2}H${x + 2.4}L${x + 1.7} ${y + 4.6}H${x - 2.9}Z`, '#b08d5e'); K.ink(`M${x - 3.2} ${y + 2.8}H${x + 2}`, '#7d6140', 0.45);
      const [u, v] = K.R; K.cut(`M${u - 1.1} ${v - 3.6}H${u + 1.5}V${v - 0.2}A4 4 0 1 1 ${u - 1.1} ${v - 0.2}Z`, '#e8f0e8', { light: '#ffffff' }); K.cut(`M${u - 3.4} ${v + 2.6}H${u + 3.8}A3.7 3.7 0 0 1 ${u - 3.4} ${v + 2.6}Z`, '#8fb56a', { lift: 0 }); K.cut(box(u - 1, v - 5.2, 2.4, 1.8), '#a07c54', { lift: 0.2 }); K.cut(ring(u + 1.2, v + 1, 0.6), '#ffffff', { lift: 0 }); } },
    waechter: { cloth: '#8d929e', l: [0.7, 0.2], r: [0.5, 0.2], hold(K) { // Eisenhut, Wappenschild, Lanze mit Wimpel
      const [, y] = K.H; K.cut(`M-3.2 ${y - 1}Q-2.6 ${y - 4.6} 0 ${y - 4.6}Q2.6 ${y - 4.6} 3.2 ${y - 1}Z`, '#a9aeb9', { light: '#eef0f4' }); K.cut(ring(0, y - 1.1, 5, 1.2), '#8f95a3', { light: '#eef0f4' });
      const x = K.R[0]; K.rod([[x, 6.4], [x + 0.4, -14]], 1, '#8a6c50'); K.cut(`M${x + 0.6} -13.6L${x + 7.6} -11.8L${x + 0.6} -9.4Z`, K.C.deep, { light: K.C.warm });
      K.cut('M-10.6 -5.8H-0.6V0.4Q-1.2 5 -5.6 7.2Q-10 5 -10.6 0.4Z', '#fdf6e4', { light: GOLD, edge: 0.7 }); K.cut('M-10.2 -5.4H-1V-2.4H-10.2Z', K.C.deep, { lift: 0 }); for (const [u, v] of [[-7.6, 0], [-3.6, 0], [-5.6, 3.4]]) K.cut(ring(u, v, 1.15), K.C.deep, { lift: 0 }); } },
    baumeister: { cloth: '#9a8a78', hat: 'bast', l: [1, 1.7], r: [1.1, 2], hold(K) { // Lederschürze, Winkelmaß mit Maßstrichen: ein einziger rechter Winkel, nie ein Zickzack (Rune!)
      apron(K, '#a9774c'); const [x, y] = K.L, [u, v] = K.R; K.cut([[x - 1.5, y - 9.4], [x + 1.5, y - 9.4], [x + 1.5, y + 3.6], [x - 5.8, y + 3.6], [x - 5.8, y + 0.7], [x - 1.5, y + 0.7]], '#ecd9ae', { light: GOLD }); K.ink([0, 1, 2, 3, 4].map((k) => `M${x - 1.3} ${y - 8 + k * 1.9}h${k % 2 ? 0.9 : 1.6}`).join('') + `M${x - 4.4} ${y + 0.9}v1.2M${x - 2.7} ${y + 0.9}v1.2`, '#6f5a44', 0.45);
      K.rod([[u, v + 2.4], [u + 0.8, v - 4.4]], 1.1, '#8a6c50'); K.rod([[u - 2.4, v - 5.1], [u + 4.4, v - 4.1]], 2.8, '#8f909b'); } },
    spaeher: { cloth: '#66745f', hat: 'haube', hatCol: '#66745f', robe: true, l: [0.4, 0.1], r: [1.7, 2.5], hold(K) { // Kapuzenumhang und Fernrohr
      K.cut('M-3.9 -4.4Q0 -6.2 3.9 -4.4L4.4 -1.6Q0 0.4 -4.4 -1.6Z', '#7c8b72', { lift: 0.6 }); K.at(1.4, K.H[1] + 0.2, -0.3, 1, () => { K.cut(box(0, -1.1, 4.4, 2.2), '#a8824c'); K.cut(box(4, -1.6, 4, 3.2), '#c79c58', { light: '#ffe9b0' }); K.cut(box(7.6, -2.1, 4.2, 4.2), '#dcb468', { light: '#ffe9b0' }); K.cut(ring(11.8, 0, 0.8, 2), K.C.core, { lift: 0 }); }); } },
    haendler: { cloth: '#8a5f58', robe: true, belly: 0.7, l: [0.4, 0.2], r: [1.5, 2.1], // Pelzkragen, Warensack und Waage
      back(K) { const y = K.H[1]; K.cut(`M-6.8 3Q-8 ${y - 4} -3 ${y - 5}H3Q8 ${y - 4} 6.8 3Z`, '#c3a274'); K.cut(ring(0, y - 5.4, 5.4, 1.9), '#e6d7bb', { lift: 0 }); },
      hold(K) { beret(K, '#6d4a48'); K.cut('M-3.6 -5Q0 -3.2 3.6 -5L4 -3Q0 -1 -4 -3Z', '#efe4cf', { lift: 0.4 }); const [x, y] = K.R; K.rod([[x, y], [x, y - 3.6]], 0.8, GOLD); K.rod([[x - 4.4, y - 2.8], [x + 4.4, y - 2.8]], 0.9, GOLD); for (const d of [-1, 1]) { const u = x + d * 4.4, v = y + 1.8 + d * 0.8; K.ink(`M${u} ${y - 2.8}L${u - 2} ${v}M${u} ${y - 2.8}L${u + 2} ${v}`, '#4a3f42', 0.4); K.cut(`M${u - 2.4} ${v}H${u + 2.4}Q${u} ${v + 3.6} ${u - 2.4} ${v}Z`, GOLD, { lift: 0.2 }); } } },
    verfuehrer: { cloth: '#79546f', form: 'frau', l: [0.5, 0.6], r: [1.8, 2.5], hold(K) { // Spitzhut mit Schleier, Handspiegel
      const [, y] = K.H; K.cut(`M0.4 ${y - 11.4}Q-8 ${y - 6} -6.4 ${y + 6}Q-4.4 ${y + 1} -2.4 ${y - 2}Z`, '#f4ecdf', { lift: 0.3 }); K.cut(`M-3 ${y - 1.4}L0.6 ${y - 12}L3 ${y - 1.4}Q0 ${y - 2.8} -3 ${y - 1.4}Z`, '#a5788f', { light: GOLD }); K.ink(`M-2.7 ${y - 2.2}Q0 ${y - 3.5} 2.7 ${y - 2.2}`, K.C.deep, 1.1);
      const [u, v] = K.R; K.rod([[u, v + 2], [u + 0.6, v - 1.6]], 1.3, GOLD); K.cut(ring(u + 1, v - 5.4, 3.7, 4.3), GOLD); K.cut(ring(u + 1, v - 5.4, 2.6, 3.2), '#a9c6cf', { lift: 0 }); K.ink(`M${u - 0.4} ${v - 4.4}l2 -2.6M${u + 1.2} ${v - 4}l1.4 -1.8`, '#ffffff', 0.7); } },
  },
  neu: {
    redner: { cloth: '#5d6370', l: [0.9, -0.9], r: [1.9, 2.1], hold(K) { // Anzug, Schlips und Megafon
      suit(K); K.cut('M1.8 -8L4.4 -8.8V-5L1.8 -5.8Z', '#4c5260', { lift: 0.2 }); K.cut('M4 -9.2L11.6 -13V-1.4L4 -4.8Z', '#eceae4', { light: '#ffffff' }); K.cut('M6.4 -10.4L8 -11.2V-3L6.4 -3.7Z', K.C.deep, { lift: 0 }); K.cut(ring(11.7, -7.2, 1.5, 5.8), '#b4b6bb', { light: '#ffffff' }); K.cut(ring(11.8, -7.2, 0.7, 3.2), '#4c5260', { lift: 0 }); } },
    heiler: { cloth: '#f2f0ea', form: 'frau', robe: true, sleeve: '#f2f0ea', l: [0.8, -0.9], r: [0.45, 0.1], hold(K) { // weißer Kittel, Abhörschlauch, Koffer mit Blatt
      K.ink('M0 -2.6V5', '#9aa0a6', 0.5); K.cut('M-1.5 -5.2H1.5L0 -2Z', '#8fa89a', { lift: 0 }); K.ink('M-1.9 -5Q-2.4 -0.6 0 -0.4Q2.4 -0.6 1.9 -5M0 -0.4V1.4', '#3d4352', 0.75); K.cut(ring(0, 2, 1.1), '#c9ced4', { lift: 0.2 });
      const [x, y] = K.R; K.ink(`M${x - 0.8} ${y + 1.2}V${y - 0.4}H${x + 2.8}V${y + 1.2}`, '#3d4352', 0.9); K.cut(`M${x - 3.2} ${y + 0.8}h8.6v5.4h-8.6Z`, '#c3a078', { light: '#f0dcbc' }); K.cut(ring(x + 1.1, y + 3.5, 2), '#fbf7ea', { lift: 0 }); K.at(x + 0.1, y + 4.8, 0.6, 0.46, () => K.cut(LEAF, '#5f8a5a', { lift: 0 })); } },
    waechter: { cloth: '#6d7583', l: [0.7, 0.2], r: [0.3, 0.1], hold(K) { // Helm mit Blende, Schutzweste, Lochschild mit Sichtfenster
      K.cut('M-3 -5H-1.2V-3.6H1.2V-5H3L3.4 1.6H-3.4Z', '#454c5a', { lift: 0.5 }); for (const y of [-1.8, 0.4]) K.cut(box(-3.2, y, 6.4, 0.9), '#eef0e6', { lift: 0 }); const h = K.H[1]; K.cut(`M-3.5 ${h + 0.4}Q-4 ${h - 4.6} 0 ${h - 4.6}Q4 ${h - 4.6} 3.5 ${h + 0.4}L2.6 ${h - 1}H-2.6Z`, '#434a58', { light: '#8d95a5' }); K.cut(`M-2.7 ${h - 2.6}H3.6V${h - 1.2}H-2.7Z`, '#c8d3d8', { lift: 0 });
      const x = K.R[0]; K.cut(box(x - 0.9, K.R[1] - 2.4, 2, 4), '#30343f', { lift: 0.2 }); K.rod([[x + 0.6, K.R[1] - 2.4], [x + 0.6, K.R[1] - 5]], 0.5, '#30343f');
      K.cut('M-11 -6.6Q-6 -9.6 -1 -6.6V5.2Q-6 8.4 -11 5.2Z', '#8e97a3', { light: '#ffffff', edge: 0.6 }); K.cut('M-9.8 -5.6Q-6 -7.8 -2.2 -5.6V-1.6H-9.8Z', '#e6eef0', { lift: 0 }); K.ink('M-8.4 -2.8L-5.8 -5.8M-6 -2.8L-4 -5', '#ffffff', 0.8); K.cut('M-10.9 -0.8H-1.1V1.2H-10.9Z', K.C.deep, { lift: 0 });
      K.ink([0, 1, 2, 3, 4].map((c) => [0, 1].map((r) => `M${-9.2 + c * 1.6} ${2.8 + r * 1.7}h0.01`).join('')).join(''), '#3d4352', 0.95); } },
    baumeister: { cloth: '#8b8f96', l: [1.1, 1.5], r: [1.45, 1.85], hold(K) { // Helm, Warnweste, Bauplan und Wasserwaage
      const [, h] = K.H; K.cut('M-3 -5H-1L0 -2.6L1 -5H3L3.4 2H-3.4Z', '#d59a4e', { lift: 0.4 }); K.cut(box(-3.3, -0.4, 6.6, 1), '#f6f1e0', { lift: 0 }); K.cut(`M-3.4 ${h - 0.9}Q-3.4 ${h - 5} 0 ${h - 5}Q3.4 ${h - 5} 3.4 ${h - 0.9}Z`, '#ecc25c', { light: '#fff1c4' }); K.cut(box(-4.2, h - 1.4, 8.8, 1.1), '#d9a73e', { lift: 0.2 });
      const [x, y] = K.L, [u, v] = K.R; K.cut(box(x - 4, y - 4.4, 7, 8), '#f3f1ea', { light: '#ffffff' }); K.ink(`M${x - 2.8} ${y + 2.4}V${y - 0.8}L${x - 0.5} ${y - 3}L${x + 1.8} ${y - 0.8}V${y + 2.4}ZM${x - 0.5} ${y + 2.4}V${y + 0.4}`, '#6c7484', 0.6); K.rod([[x - 4.3, y + 3.8], [x + 3.3, y + 3.8]], 1.2, '#dcdad2');
      K.cut(box(u - 6, v - 3.4, 12, 3), '#e3c04e', { light: '#fff1c4' }); K.cut(box(u - 1.8, v - 2.9, 3.6, 1.9), '#c5e08a', { lift: 0 }); K.ink(`M${u - 0.8} ${v - 2.9}v1.9M${u + 0.8} ${v - 2.9}v1.9`, '#4c5a34', 0.4); K.cut(ring(u - 4.2, v - 1.9, 0.7), '#4c5260', { lift: 0 }); K.cut(ring(u + 4.2, v - 1.9, 0.7), '#4c5260', { lift: 0 }); } },
    spaeher: { cloth: '#7f8468', hat: 'kappe', hatCol: '#5d644c', l: [2.3, -2.36], r: [2.3, -2.36], // Rucksack mit Antenne, Fernglas
      back(K) { K.cut('M-5.6 -4.6H5.6L6 2.4H-6Z', '#6a6f58'); K.cut([[-4.8, -4.6], [-6.4, -15], [-5.7, -15], [-3.9, -4.6]], '#4c5260', { light: null }); K.cut(ring(-6, -15, 1.1), K.C.core, { lift: 0 }); },
      hold(K) { const y = K.H[1] + 0.2; K.cut(box(-3, -2.4, 2.2, 2), '#6f7459', { lift: 0.2 }); K.cut(box(1, -2.4, 2.2, 2), '#6f7459', { lift: 0.2 }); K.cut(box(-1, y - 1, 2, 1.8), '#30343f', { lift: 0 }); for (const d of [-1, 1]) { K.cut(ring(d * 4.3, y + 0.5, 1.2), K.skin, { lift: 0 }); K.cut(ring(d * 2.1, y - 0.3, 2), '#3d4352', { light: '#aeb6c6' }); K.cut(ring(d * 2.1, y - 0.3, 1.15), K.C.core, { lift: 0 }); } } },
    haendler: { cloth: '#9a8f7c', hat: 'schieber', l: [0.95, -0.2], r: [0.95, -0.2], hold(K) { // Bauchladen mit Preisschild
      K.ink('M-2.6 -5L-6.4 -0.4M2.6 -5L6.4 -0.4', '#4c5260', 0.9); for (const [x, w, h, c] of [[-6.6, 2.6, 3.6, '#b9604c'], [-3.6, 2.2, 2.4, '#e4c67e'], [-1, 1.6, 4.2, '#8fae74'], [1, 2.8, 2.8, '#c99f6b'], [4.2, 2.2, 3.8, '#c3cbd0']]) K.cut(box(x, -0.4 - h, w, h), c, { lift: 0.3 }); K.cut('M-7.6 -0.6H7.6L7 3H-7Z', '#a98a68', { light: '#e6cfa8' });
      K.cut('M5.4 1.4L9.2 0.2L13 1.4V7H5.4Z', '#fbf7ea', { light: '#ffffff' }); K.cut(ring(9.2, 1.9, 0.6), '#4c5260', { lift: 0 }); K.ink('M7.2 6L11.2 3', K.C.deep, 0.8); K.cut(ring(7.5, 3.6, 0.75), K.C.deep, { lift: 0 }); K.cut(ring(10.9, 5.6, 0.75), K.C.deep, { lift: 0 }); } },
    verfuehrer: { cloth: '#5d4a64', form: 'frau', robe: false, l: [0.9, -1.1], r: [1.8, 2.2], hold(K) { // Sonnenbrille, Telefon am Stab, das Herz schon gesendet
      const y = K.H[1] + 0.3, [u, v] = K.R; K.cut(`M-2.7 ${y - 0.9}H2.7L2.2 ${y + 1}H0.5L0 ${y - 0.1}L-0.5 ${y + 1}H-2.2Z`, '#22242e', { lift: 0, light: '#8d93a4' }); K.rod([[u - 1, v + 1.6], [u + 2.4, v - 4]], 0.8, '#6c7484');
      K.at(u + 3, v - 6.6, 0.12, 1, () => { K.cut('M-2.7 -4.2H2.7V4.2H-2.7Z', '#30343f', { light: '#aeb6c6' }); K.cut(box(-2, -3.4, 4, 6.8), K.C.core, { lift: 0 }); K.cut('M0 2.2Q-3.4 -0.6 -1.4 -1.8Q-0.3 -2.2 0 -0.9Q0.3 -2.2 1.4 -1.8Q3.4 -0.6 0 2.2Z', K.C.deep, { lift: 0 }); }); } },
  },
};
// Barett mit Feder in Kultfarbe; Hemd und Schlips
function beret(K, col) { const y = K.H[1]; K.cut(`M-3.4 ${y - 1.2}Q-5 ${y - 4.6} -0.4 ${y - 4.6}Q5.4 ${y - 4.8} 4.6 ${y - 2.2}Q3.6 ${y - 0.8} 3 ${y - 1.1}Q0 ${y - 2} -3.4 ${y - 1.2}Z`, col); K.at(-2, y - 3, -0.5, 1, () => K.cut(LEAF, K.C.deep, { light: K.C.warm })); }
function suit(K) { K.cut('M-1.7 -5.2H1.7L0 -0.4Z', '#f6f3ea', { lift: 0 }); K.cut('M-0.6 -4.8H0.6L0.8 -1.6L0 -0.4L-0.8 -1.6Z', K.C.deep, { lift: 0 }); }
const EDGE = { stamm: '#f3e2c4', mittel: null, neu: '#f4f4f0' };   // helle Schnittkante; null = aus der Papierfarbe gemischt

export function discipleArt(epoch, trait, color, pose = 'stand', f = 0, night = false, scale = 5) {
  const t = TRAITS.includes(trait) ? trait : 'redner', o = DRESS[epoch][t]; f = pose === 'walk' ? [0, 1, 2, 1][f % 4] : 0;   // Schritt 1 und 3 sehen gleich aus
  return once(`j${epoch}${t}${color}${pose}${f}${night ? 1 : 0}${scale}`, () => {
    const pal = PALETTES[epoch], C = cultLight(color), i = TRAITS.indexOf(t) + Object.keys(DRESS).indexOf(epoch), s = [1, 0, -1][f], dim = (k) => (c) => nightTone(pal, c, night ? k : 0);
    const q = { l: o.l, r: o.r, ...(pose === 'walk' && { feet: [-1.3 - s * 1.7, 1.3 + s * 1.7], up: [s > 0 ? 0.7 : 0, s < 0 ? 0.7 : 0], dy: f % 2 ? -0.8 : 0 }) };
    // Werkzeug zum Zeichnen; dy hebt alles mit, wenn der Leib beim Gehen wippt
    const tools = (fn, N) => (g, S, h) => { const dy = q.dy ?? 0, K = { C, skin: h.skin, H: [h.hx, h.hy - dy], L: [h.aL[2][0], h.aL[2][1] - dy], R: [h.aR[2][0], h.aR[2][1] - dy],
      cut: (d, c, { light = EDGE[epoch], ...p } = {}) => snip(g, S, typeof d === 'string' ? new Path2D(d) : P((a) => poly(a, d)), N(c), { shade: C.cut, lift: 0.7, light: light && N(light), ...p }),
      ink: (d, c, w) => { g.strokeStyle = N(c); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); },
      rod: (pts, w, c) => h.stroke(pts, w, N(c)),   // nur in hold: hinter dem Leib gibt es keine Stäbe
      at: (x, y, a, k, draw) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); draw(); g.restore(); } }; g.save(); g.translate(0, dy); fn(K); g.restore(); };
    return cutout(16.5, t === 'verfuehrer' ? 22 : 18.5, scale, (g, S) => person(g, S, { ep: epoch, pal, night, form: o.form, robe: o.robe, belly: o.belly, sleeve: o.sleeve, hat: o.hat ?? 'keiner', hatCol: o.hatCol, cloth: o.cloth, skin: SKIN[(i * 2 + 1) % 5], hair: HAIR[(i + 2) % 5], q, sash: C, back: o.back && tools(o.back, dim(0.35)), hold: tools(o.hold, dim(0.2)) }), [[C.cut, 0.85], [CREAM, 0.55]],
      (c, S) => { const e = (r) => P((p) => p.ellipse(0, 6.8, r, r * 0.46, 0, 0, TAU)); piece(c, S, e(9), C.deep, { lift: 1.3, shade: pal.shade }); piece(c, S, e(7.9), dim(0.25)(CREAM), { lift: 0, shade: pal.shade, edge: 0.3 }); });
  });
}
// Wo der i-te Jünger d eines Kults zu sehen ist: Begleiter halten einen Bogen links hinter dem Anführer,
// Entsandte stehen je Kult versetzt am Ort. Alles, was an ihm hängt, richtet sich danach.
export function aideSpot(cult, d, i, zoom) {
  const L = cult.leader;
  if (d.sid !== null || d.bid !== null) return { x: d.x + Math.cos(cult.id * 1.7 + i) * 13, y: d.y + Math.sin(cult.id * 1.7 + i) * 9 };
  const a = Math.PI * (0.78 + i * 0.2), r = 50 * Math.max(1, 0.6 / zoom), near = Math.max(0, 1 - Math.hypot(d.x - L.x, d.y - L.y) / 90), S = leaderSpot(cult);
  return { x: d.x + (S.x + Math.cos(a) * r - d.x) * near, y: d.y + (S.y + Math.sin(a) * r * 0.62 - d.y) * near };
}
// Jünger auf der Karte: 1,4-fache Größe, Standbogen, Gangart beim Reisen
export function drawDisciple(ctx, state, cult, d, t, zoom, night = 0) {
  if (zoom < 0.4 || d.x == null) return;
  const k = 1.4 * Math.max(1, 0.6 / zoom), f = d.moving ? Math.floor(t * 7 + hash2(d.id ?? 0, 1, 1) * 4) % 4 : 0, y = d.y - (d.moving || land.calm ? 0 : Math.max(0, Math.sin(t * 1.5 + (d.id ?? 0))) * 0.5);
  if (night > 0) bloom(ctx, d.x, d.y, 24 * k, cultLight(cult.color), night * 0.5);
  discipleArt(state.epoch, d.trait, cult.color, d.moving ? 'walk' : 'stand', f, night > 0.5, sharp(k * ctx.getTransform().a)).put(ctx, d.x, y, k);
}
