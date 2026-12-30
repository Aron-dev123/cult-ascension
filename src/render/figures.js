// Menschen als gefaltete Papierfiguren: fünf Gestalten, drei Epochen, dazu Haltungen mit Gerät (GEAR) und
// die Werkstücke, an denen gearbeitet wird (workpiece: Feuer, Trommel, Baumstamm, Amboss, Schaltkasten).
// Jedes Einzelbild wird erst beim ersten Gebrauch gebacken; pro Bild wird nur kopiert.
import { hash2 } from '../core/rng.js';
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { hole } from './patterns.js';
import { TAU, bake, makeCanvas, P, poly, shadow, noShadow, texture } from './paper.js';

export const nightTone = (pal, c, k = 0.7) => tone(c, pal.night, k);

// Bildervorrat mit Obergrenze in Pixeln; am längsten Unbenutztes fliegt zuerst raus
export class Store {
  constructor(maxPx) { this.max = maxPx; this.map = new Map(); this.px = 0; this.made = this.lost = 0; }   // made, lost: wie viele Bilder neu gemalt und verdrängt wurden
  get(k) { const e = this.map.get(k); if (e) { this.map.delete(k); this.map.set(k, e); } return e; }
  set(k, e) {
    this.map.set(k, e); this.made++; this.px += e.cv.width * e.cv.height;
    while (this.px > this.max && this.map.size > 1) { const [k0, e0] = this.map.entries().next().value; this.map.delete(k0); this.lost++; this.px -= e0.cv.width * e0.cv.height; }
    return e;
  }
  clear() { this.map.clear(); this.px = 0; }
}

// Backbudget je Spielbild: frame() eröffnet es, nach dem synchronen Zeichnen gilt wieder „alles sofort“
// (Menüs, Titelbild, Musterbogen). full = true schaltet das Sparen ganz ab.
export const pace = { left: Infinity, full: false, frame(n = 5) { if (pace.full) return; pace.left = n; queueMicrotask(() => { pace.left = Infinity; }); }, take: () => pace.left-- > 0 };

// Papierteil einer Figur: der Schatten fällt nur auf die Figur selbst, damit die Silhouette scharf bleibt
export function snip(g, S, path, col, { lift = 0.8, shade = '#2a2342', edge = 0.3, dark = null, light = null } = {}) {
  if (lift > 0) { g.save(); g.globalCompositeOperation = 'source-atop'; shadow(g, S, lift * 0.6, lift, lift * 1.3, shade, 0.6); g.fillStyle = col; g.fill(path); g.restore(); noShadow(g); }
  g.save(); g.translate(edge, edge * 1.3); g.fillStyle = dark ?? tone(col, shade, 0.55); g.fill(path); g.restore();
  g.fillStyle = light ?? tone(col, '#fffdf6', 0.6); g.fill(path);
  g.save(); g.clip(path); g.translate(edge, edge * 1.2); g.fillStyle = col; g.fill(path); g.restore();
}

// Ausgeschnittene Figur mit eigener Schnittkante: rims = [[Farbe, Breite], …] von außen nach innen
export function cutout(hw, hh, scale, draw, rims, under = null) {
  const src = bake(hw, hh, scale, draw), W = src.cv.width, H = src.cv.height;
  return bake(hw, hh, scale, (c, S) => {
    under?.(c, S); c.setTransform(1, 0, 0, 1, 0, 0);
    for (const [col, w] of rims) {
      const t = makeCanvas(W, H), q = t.getContext('2d'); q.drawImage(src.cv, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, H);
      for (let k = 0; k < 16; k++) c.drawImage(t, Math.cos((k / 16) * TAU) * w * S, Math.sin((k / 16) * TAU) * w * S);
    }
    c.drawImage(src.cv, 0, 0);
  });
}
// Papierstreifen (Arme, Beine, Stäbe): flach, an den Enden gerade geschnitten, helle Kante oben links, dunkle unten rechts
function strip(g, pts, w, col, shade, lift = 0) {
  const line = (c, d) => { g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d * 1.2) : g.moveTo(x + d, y + d * 1.2))); g.stroke(); };
  g.lineCap = 'butt'; g.lineJoin = 'bevel'; g.lineWidth = w; if (lift) { g.globalCompositeOperation = 'source-atop'; line(rgba(shade, 0.32), lift); g.globalCompositeOperation = 'source-over'; }
  line(tone(col, shade, 0.5), 0.2); line(tone(col, '#fffdf6', 0.55), -0.18); line(col, 0);
}
// Ausgeschnittenes Papier ohne Umriss: weicher Schatten nach unten rechts, dort die Papierdicke, oben links die helle Schnittkante
// (der Schattenriss kommt aus dem Schlagschatten des Bilds selbst, das dafür links außerhalb liegt)
function paperCut(hw, hh, scale, draw, { shade, light, thick, a = 0.72, edge = 0.36 }, under = null) {
  const src = bake(hw, hh, scale, draw).cv, far = src.width + 40;
  return bake(hw, hh, scale, (c, S) => {
    under?.(c, S); c.setTransform(1, 0, 0, 1, 0, 0);
    const cast = (x, y, col, op = 1, blur = 0) => { shadow(c, S, x + far / S, y, blur, col, op); c.drawImage(src, -far, 0); };
    cast(edge + 0.5, edge * 1.25 + 0.7, shade, a, 1.1); cast(edge, edge * 1.25, thick); cast(-edge, -edge * 0.4, light); cast(-edge * 0.6, -edge, light); noShadow(c); c.drawImage(src, 0, 0);
  });
}
export function groundShadow(c, S, pal, x, y, rx, ry, a = 0.5) { c.save(); c.translate(x, y); c.scale(1, ry / rx); shadow(c, S, 0, 0, rx * 0.45, pal.shade, a); c.fillStyle = rgba(pal.shade, a); c.beginPath(); c.arc(0, 0, rx * 0.82, 0, TAU); c.fill(); noShadow(c); c.restore(); }

export const SKIN = ['#eccfb4', '#c0906f', '#8f6552', '#ddb592', '#a97b62'];
export const HAIR = ['#4d3b38', '#75553f', '#2f2a35', '#94735a', '#5b4a4e'];
const CLOTH = {
  stamm: ['#a8957f', '#93836f', '#b7a48a', '#867a72', '#9c8468'],
  mittel: ['#8f8d98', '#a1937f', '#84908b', '#857d8e', '#9d8b70'],
  neu: ['#7d828d', '#958875', '#6c727e', '#a19c93', '#87817a'],
};
const LEGS = { stamm: '#6b5648', mittel: '#5a5160', neu: '#434855' };

export const VARIANTS = ['mann', 'frau', 'kind', 'alt', 'arbeiter'];
export const FRAMES = { stand: 1, walk: 4, raise: 2, bow: 2, sit: 1, carry: 4, hoe: 2, hammer: 2, wave: 2, point: 1, flee: 4, sleep: 1,
  run: 4, haul: 4, push: 4, roll: 4, chop: 2, fish: 2, stoke: 2, drum: 2, sweep: 2, reap: 2, phone: 2, repair: 2, kite: 2, back: 1,
  bundle: 4, lamp: 4, cart: 4, scold: 2, throw: 2, dance: 4 };
// Bilder je Schritt: Diese Haltungen gehören zum Gehen, der Rest wird an Ort und Stelle getan
export const STEPS = new Set(['walk', 'carry', 'flee', 'run', 'haul', 'push', 'roll', 'bundle', 'lamp', 'cart']);
const WIDE = { bundle: 16, lamp: 19, cart: 29, scold: 15, push: 29, roll: 19, fish: 23, stoke: 19, sweep: 23, chop: 18, repair: 17, reap: 15, hoe: 15, hammer: 15, point: 14, sleep: 15, run: 14, throw: 15, dance: 14 };   // halbe Bildbreite, sonst 12
export const POSES = Object.keys(FRAMES);
// Bilder je Sekunde einer Haltung; folkFrame liefert das passende Einzelbild
const RATE = { walk: 7, carry: 6, flee: 11, raise: 1.6, bow: 0.8, hoe: 1.8, hammer: 3, wave: 3.4, run: 11, haul: 6, push: 6, roll: 6, chop: 1.7, fish: 0.6, stoke: 1.4, drum: 4.4, sweep: 1.9, reap: 1.7, phone: 0.7, repair: 2.2, kite: 1.1, bundle: 7, lamp: 6, cart: 6, scold: 3.2, throw: 1.1, dance: 5 };
export const folkFrame = (pose, t, seed = 0) => Math.floor(t * (RATE[pose] || 1) + (seed % 7) * 0.61) % FRAMES[pose];

// Winkel: 0 = Arm hängt, 1.57 = waagrecht nach außen, 3.1 = nach oben. arm = [Oberarm, Unterarm]
function stance(pose, f, ep) {
  const s = [1, 0, -1, 0][f % 4], up = f % 2;
  switch (pose) {
    case 'walk': return { feet: [-1.3 - s * 1.7, 1.3 + s * 1.7], up: [s > 0 ? 0.7 : 0, s < 0 ? 0.7 : 0], dy: up ? -0.8 : 0, l: [0.35 + s * 0.35, 0.2 + s * 0.3], r: [0.35 - s * 0.35, 0.2 - s * 0.3], lean: 0.5 };
    case 'carry': return { feet: [-1.3 - s * 1.5, 1.3 + s * 1.5], up: [s > 0 ? 0.6 : 0, s < 0 ? 0.6 : 0], dy: up ? -0.6 : 0, ...(ep === 'neu' ? { l: [0.75, 0.15], r: [0.75, 0.15] } : { l: [2.2, 3.3], r: [2.2, 3.3] }), prop: 'last' };
    case 'flee': return { feet: [-1.6 - s * 2.9, 1.6 + s * 2.9], up: [s > 0 ? 1.8 : 0, s < 0 ? 1.8 : 0], dy: up ? -1.4 : 0, l: [2.3 + s * 0.3, 2.9], r: [2.3 - s * 0.3, 2.9], lean: 1.7, face: 'angst' };
    case 'raise': return f ? { l: [2.35, 2.75], r: [2.35, 2.75], dy: -0.5 } : { l: [2, 2.6], r: [2, 2.6] };
    case 'bow': return { bend: f ? 1.25 : 0.8, l: [0.5, -0.5], r: [0.5, -0.5] };
    case 'sit': return { sink: 3.4, sit: true, l: [0.7, -0.6], r: [0.7, -0.6] };
    case 'hoe': return f ? { bend: 0.6, l: [0.9, -0.4], r: [0.9, -0.2], prop: 'hacke1', lean: 0.8 } : { l: [1.2, 2.4], r: [2, 2.7], prop: 'hacke0' };
    case 'hammer': return f ? { l: [0.9, 0.6], r: [1.1, 0.5], prop: 'hammer1', bend: 0.3 } : { l: [0.9, 0.6], r: [2.5, 2.9], prop: 'hammer0' };
    case 'wave': return { l: [0.25, 0.1], r: f ? [2.3, 3.2] : [2.2, 2.4] };
    case 'point': return { l: [0.3, 0.1], r: [1.5, 1.5], lean: 0.6 };
    case 'run': return { feet: [-1.6 - s * 2.9, 1.6 + s * 2.9], up: [s > 0 ? 1.8 : 0, s < 0 ? 1.8 : 0], dy: up ? -1.4 : 0, l: [1.1 + s * 0.5, 1.9 + s * 0.5], r: [1.1 - s * 0.5, 1.9 - s * 0.5], lean: 1.5 };
    case 'haul': return { feet: [-1.3 - s * 1.6, 1.3 + s * 1.6], up: [s > 0 ? 0.6 : 0, s < 0 ? 0.6 : 0], dy: up ? -0.6 : 0, l: [0.6 + s * 0.3, 0.5 + s * 0.3], r: [0.5, 0.05], lean: 0.3, prop: 'eimer' };
    case 'push': return { feet: [-1.6 - s * 1.7, 1 + s * 1.7], up: [s > 0 ? 0.7 : 0, s < 0 ? 0.7 : 0], dy: up ? -0.5 : 0, l: [-0.35, -1.25], r: [1, 1.2], lean: 1.3, prop: 'karre' };
    case 'roll': return { feet: [-1.3 - s * 1.7, 1.3 + s * 1.7], up: [s > 0 ? 0.7 : 0, s < 0 ? 0.7 : 0], dy: up ? -0.7 : 0, l: [0.8, 0.9], r: [0.4 - s * 0.3, 0.3 - s * 0.3], lean: 0.7, prop: 'koffer' };
    case 'chop': return f ? { bend: 0.55, l: [0.5, -0.9], r: [1.1, 0.9], lean: 0.9, prop: 'axt1' } : { l: [1.5, 2.9], r: [2.2, 2.9], lean: -0.4, prop: 'axt0' };
    case 'fish': return { sink: 3.4, sit: true, l: [-0.5, -1.3], r: [1.2, 1.8], prop: f ? 'angel1' : 'angel0' };
    case 'stoke': return { bend: 0.6, l: [-0.3, -1.1], r: [1.1, 1], lean: 0.9, prop: f ? 'stock1' : 'stock0' };
    case 'drum': return { sink: 3.4, sit: true, l: f ? [0.8, -0.9] : [1.1, -0.2], r: f ? [1, -0.7] : [1.5, 2.6], prop: f ? 'schlegel1' : 'schlegel0' };
    case 'sweep': return { bend: 0.2, l: [0.2, -1.5], r: f ? [1.2, 1] : [1, 0.2], lean: f ? 0.9 : 0.2, prop: f ? 'besen1' : 'besen0' };
    case 'reap': return { bend: f ? 1.05 : 0.8, l: [-0.1, -0.9], r: f ? [1.1, 0.5] : [1.6, 1.7], lean: 0.8, prop: f ? 'sichel1' : 'sichel0' };
    case 'phone': return { l: f ? [1.2, 2.2] : [0.35, 0.1], r: [1.9, -2.62], prop: 'telefon' };
    case 'repair': return { sink: 2.6, sit: true, bend: 0.35, l: [0.4, -0.8], r: f ? [1.3, 1.9] : [1.2, 1.2], lean: 0.8, prop: f ? 'zange1' : 'zange0' };
    case 'bundle': case 'lamp': case 'cart': return { ...stance(pose === 'cart' ? 'push' : 'walk', f), ...(pose === 'bundle' ? { r: [0.7, -2.3], prop: 'buendel' } : pose === 'lamp' ? { r: [1.3, 2.2], prop: 'leuchte' } : { prop: 'hausrat' }) };
    case 'scold': return { l: [1, -1.3], r: f ? [1.5, 2.3] : [1.45, 1.5], lean: 1.4, face: 'zorn', prop: 'finger' };
    case 'throw': return f ? { l: [0.8, 0.9], r: [1.5, 1.2], lean: 1.6, face: 'zorn' } : { l: [1.2, 1.4], r: [2.4, 3.1], lean: -0.6, face: 'zorn', prop: 'knaeuel' };
    case 'dance': return { feet: [-1.6 - (s > 0 ? 2.4 : 0), 1.6 + (s < 0 ? 2.4 : 0)], up: [s > 0 ? 2.2 : 0, s < 0 ? 2.2 : 0], dy: up ? -1.6 : 0, l: [1.75 + s * 0.25, 2 + s * 0.3], r: [1.75 - s * 0.25, 2 - s * 0.3], lean: s * 0.7 };
    case 'back': return { l: [0.55, -0.5], r: [0.55, -0.5], back: true };   // von hinten: hört zu oder kehrt den Rücken
    case 'kite': return { l: [0.3, 0.1], r: f ? [2.5, 3] : [2.2, 2.7], lean: -0.3 };
    default: return { l: [0.25, 0.05], r: [0.25, 0.05] };
  }
}

// Zeichnet eine Figur mit den Füßen bei y = 6.5. o: ep, pal, L, night, cloth, skin, hair, form, robe, pose, hat, hold
export function person(g, S, o) {
  const { ep, pal, L = null, night = false, form = 'mann', q = {} } = o, dim = night ? (L ? 0.12 : o.sash ? 0.2 : 0.46) : 0, N = dim ? (c) => nightTone(pal, c, dim) : (c) => c;
  const cloth = N(o.cloth), skin = N(o.skin), hair = N(o.hair), leg = N(o.legs ?? LEGS[ep]), line = L ? L.cut : pal.shade, bend = q.bend || 0, sink = q.sink || 0, dy = (q.dy || 0) + sink;
  const robe = o.robe ?? (form === 'alt' || (form === 'frau' && ep !== 'neu')), sy = -4.6 + bend * 2.5 + dy, X = (x, y) => x + (q.lean || 0) * (6 - y) * 0.09, opt = { shade: line };
  const hemY = Math.min(5.9, (robe ? 5 : ep === 'neu' ? 1.8 : 3) + dy * 0.8), wide = (robe ? 4.4 : ep === 'neu' ? 3.2 : 3.9) + (o.belly || 0) + (q.sit ? 0.8 : 0);
  const stroke = (pts, w, col, lift) => strip(g, pts, w, col, line, lift);
  const arm = (d, a) => { const sx = X(d * 2.7, sy), y0 = sy + 0.9, ex = sx + d * Math.sin(a[0]) * 3.1, ey = y0 + Math.cos(a[0]) * 3.1; return [[sx, y0], [ex, ey], [ex + d * Math.sin(a[1]) * 3, ey + Math.cos(a[1]) * 3]]; };
  const aL = arm(-1, q.l || [0.25, 0.05]), aR = arm(1, q.r || [0.25, 0.05]), sleeve = o.sleeve ? N(o.sleeve) : tone(cloth, line, L ? 0.05 : 0.14);
  const hx = X(0, sy - 4) + bend * 1.7, hy = sy - 3.5 + bend * 1.2, R = form === 'kind' ? 3.2 : 2.85;
  // Beine und Schuhe
  if (q.sit) stroke([[-1.6, hemY - 0.6], [-2.6, 6.1]], 2, leg), stroke([[1.6, hemY - 0.6], [2.6, 6.1]], 2, leg);
  else (q.feet || [-1.5, 1.5]).forEach((fx, i) => { const u = q.up ? q.up[i] : 0; stroke([[i ? 1.3 : -1.3, hemY - 1.2], [fx, 6 - u]], ep === 'neu' ? 2 : 1.7, leg); const x = fx + (q.lean ? 0.4 : (i ? 0.3 : -0.3)), y = 6.9 - u; g.fillStyle = tone(leg, pal.shade, 0.55); g.fill(P((p) => poly(p, [[x - 1.4, y], [x - 1.1, y - 1.3], [x + 0.9, y - 1.3], [x + 1.5, y]]))); });
  o.back?.(g, S, { hx, hy, sy, aL, aR, X });
  if (q.prop === 'buendel') { const [x, y] = aR[2]; stroke([[x + 1.4, y + 1], [-8.4, -10.6]], 0.95, N('#7a604c')); snip(g, S, P((p) => { p.moveTo(-8.4, -10.8); p.bezierCurveTo(-13.6, -9.6, -14, -3, -9.4, -2.6); p.bezierCurveTo(-4.6, -2.8, -4.8, -9, -8.4, -10.8); p.closePath(); }), N(ep === 'neu' ? '#8fa0a0' : '#c9ae86'), opt); g.fillStyle = N(ep === 'neu' ? '#d8dcd4' : '#efdfbf'); for (const [u, v] of [[-10.6, -7], [-8, -5.4], [-10.4, -4.4]]) { g.beginPath(); g.arc(u, v, 0.65, 0, TAU); g.fill(); } }
  // Haar hinter dem Kopf
  if (form === 'frau') snip(g, S, P((p) => p.ellipse(hx, hy + 1, R * 1.12, R * 1.45, 0, 0, TAU)), hair, { ...opt, lift: 0 });
  // Umhang: ein gefalteter Bogen, links der helle, rechts der dunkle Ton. Gläubige tragen darunter eine Lage in Kultfarbe, die am Saum vorschaut
  const sw = form === 'kind' ? 2.4 : 2.9, a = X(-sw, sy), b = X(sw, sy), lit = L && !o.plain;
  const robeCut = (d) => P((p) => {
    p.moveTo(a + 0.9, sy - 0.8); p.lineTo(b - 0.9, sy - 0.8); p.lineTo(b, sy + 0.5); p.lineTo(wide + d * 0.2, hemY + d);
    if (ep === 'stamm') for (let k = 0; k < 5; k++) { const w = (wide * 2) / 5; p.lineTo(wide - (k + 0.5) * w, hemY + 1.3 + d); p.lineTo(wide - (k + 1) * w, hemY + d); }
    else if (ep === 'mittel') p.quadraticCurveTo(0, hemY + 1.5 + d, -wide - d * 0.2, hemY + d); else { p.lineTo(wide - 0.7, hemY + 0.8 + d); p.lineTo(0.7 - wide, hemY + 0.8 + d); }
    p.lineTo(-wide - d * 0.2, hemY + d); p.lineTo(a, sy + 0.5); p.closePath();
  });
  if (lit) snip(g, S, robeCut(1.2), L.paper, { ...opt, lift: 0, light: L.warm });
  const body = robeCut(0), fold = X(0.35, sy), near = lit ? tone(cloth, L.warm, 0.3) : cloth, far = lit ? tone(L.warm, L.paper, night ? 0.2 : 0.5) : tone(cloth, line, L ? 0.2 : 0.3);
  snip(g, S, body, near, opt); g.save(); g.clip(body);
  g.fillStyle = far; g.fill(P((p) => poly(p, [[fold, sy - 1], [12, sy - 1], [12, 10], [1, 10], [1, hemY]]))); g.strokeStyle = tone(near, '#fffdf6', lit ? 0.6 : 0.16); g.lineWidth = 0.25; g.beginPath(); g.moveTo(fold - 0.1, sy - 0.8); g.lineTo(0.9, hemY + 2); g.stroke();
  if (S >= 3) { g.save(); g.scale(0.5, 0.5); g.globalAlpha = ep === 'neu' ? 0.55 : 0.75; g.fillStyle = texture(g, GRAIN[ep], 0.4); g.fillRect(-12, -16, 24, 32); g.restore(); }   // Papierstruktur, sobald sie groß genug gezeigt wird
  if (form === 'arbeiter') { g.fillStyle = N(ep === 'neu' ? '#d8d2c4' : '#d3c2a4'); g.fillRect(-2, sy + 2.6, 4, 9); }
  g.restore();
  if (o.sash) { const Q = o.sash; snip(g, S, P((p) => poly(p, [[a - 0.1, sy + 0.2], [a + 1.6, sy - 0.8], [wide * 0.92, hemY - 1.6], [wide * 0.96, hemY + 0.6]])), Q.deep, { shade: Q.cut, lift: 0.5, light: Q.warm }); }
  // Arme, Kragen
  for (const m of [aL, aR]) { stroke(m, 1.8, sleeve, 0.7); g.fillStyle = skin; g.beginPath(); g.arc(m[2][0], m[2][1], 1.05, 0, TAU); g.fill(); }
  if (L) snip(g, S, P((p) => poly(p, [[a + 0.2, sy - 0.7], [b - 0.2, sy - 0.7], [b - 0.1, sy + 0.7], [X(0, sy) + bend * 0.8, sy + (q.back ? 1.5 : 2.9)], [a + 0.1, sy + 0.7]])), L.deep, { ...opt, lift: 0.5 });
  // Kopf
  const head = P((p) => p.ellipse(hx, hy, R, R * 1.06, 0, 0, TAU)); snip(g, S, head, skin, { ...opt, lift: 0.7, dark: tone(skin, line, 0.5) });
  g.save(); g.clip(head);
  g.fillStyle = hair; if (o.hat !== 'glatze') { g.beginPath(); g.ellipse(hx, hy - R * (bend ? 0.35 : 0.72), R * 1.2, R * (bend ? 0.95 : 0.66), 0, 0, TAU); g.fill(); }
  if (q.back && o.hat !== 'glatze') { g.fillRect(hx - R * 1.2, hy - R * 1.2, R * 2.4, R * 1.75); }
  if (form === 'alt' && !q.back) { g.fillStyle = N('#efe9df'); g.beginPath(); g.ellipse(hx, hy + R * 0.95, R * 0.78, R * 0.6, 0, 0, TAU); g.fill(); }
  g.fillStyle = rgba(line, 0.13); g.fillRect(hx + 0.5, hy - 5, 6, 10); g.restore();
  if (bend < 0.5 && !q.back) {
    const ey = hy + 0.35 + bend; g.fillStyle = tone(line, '#241a24', 0.5); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(hx + d * 1.05, ey, 0.36, q.face === 'angst' ? 0.62 : 0.46, 0, 0, TAU); g.fill(); }
    if (q.face === 'zorn') { g.strokeStyle = tone(line, '#241a24', 0.5); g.lineWidth = 0.45; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(hx + d * 0.5, ey - 0.6); g.lineTo(hx + d * 1.7, ey - 1.25); } g.stroke(); g.beginPath(); g.ellipse(hx + 0.2, ey + 1.4, 0.7, 0.4, 0, 0, TAU); g.fill(); }
    if (q.face === 'angst') { g.beginPath(); g.ellipse(hx, ey + 1.4, 0.5, 0.6, 0, 0, TAU); g.fill(); }
  }
  const hat = o.hat ?? headwear(ep, form); if (hat && hat !== 'glatze' && hat !== 'keiner') cap(g, S, hat, hx, hy, R, N, opt, o.hatCol, hair);
  // Gerät
  const wood = N('#7a604c'), iron = N('#9b9aa3');
  if (q.prop === 'last' && ep === 'stamm') { const s = P((p) => { p.moveTo(-4.3, hy - 2.6); p.quadraticCurveTo(-5.4, hy - 6.4, -1.6, hy - 7.4); p.quadraticCurveTo(0, hy - 6.2, 1.6, hy - 7.4); p.quadraticCurveTo(5.4, hy - 6.4, 4.3, hy - 2.6); p.quadraticCurveTo(0, hy - 1.6, -4.3, hy - 2.6); p.closePath(); }); snip(g, S, s, N(ep === 'neu' ? '#c3a37c' : '#cbb592'), opt); }
  if (q.prop?.startsWith('hacke')) { const [x, y] = aR[2], down = q.prop === 'hacke1', e = down ? [x + 5.4, 5.6] : [x + 1.6, y - 6.6]; stroke([[x - (down ? 3 : 1.4), y - (down ? 3.4 : -4)], e], 0.9, wood); stroke(down ? [[e[0] + 0.2, e[1] - 0.6], [e[0] - 2, e[1] + 0.9]] : [e, [e[0] + 2.8, e[1] + 0.8]], 1.3, iron); }
  if (q.prop?.startsWith('hammer')) { const [x, y] = aR[2], down = q.prop === 'hammer1', e = down ? [x + 3, y + 1.6] : [x + 0.6, y - 3.8], n = down ? [0.6, 1.5] : [1.6, -0.2]; stroke([[x, y], e], 0.9, wood); stroke([[e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]]], 1.8, iron); }
  const gear = q.prop && GEAR[q.prop.replace(/\d$/, '')]; if (gear) gear({ g, ep, N, L0: L, wood, iron, skin, stroke, hy, L: aL[2], H: aR[2], f: +q.prop.at(-1) || 0, cut: (path, col, o2) => snip(g, S, Array.isArray(path) ? P((p) => poly(p, path)) : path, N(col), { ...opt, ...o2 }) });
  if (form === 'alt' && !q.prop && !q.sit && !o.hold) { const [x, y] = aR[2]; stroke([[x + 0.4, y - 1.6], [x + 0.9, 6.2]], 0.8, wood); }
  o.hold?.(g, S, { hx, hy, sy, R, aL, aR, N, opt, stroke, skin });
}

// Gerät in den Händen. H = rechte, L = linke Hand, f = Bild 0/1; cut schneidet ein Papierteil, stroke zieht einen Stab.
// Liegt etwas auf dem Boden, steht es bei y = 6.3. Alles schaut nach rechts, gespiegelt wird beim Stempeln.
const round = (x, y, a, b = a) => P((p) => p.ellipse(x, y, a, b, 0, 0, TAU));
const GEAR = {
  // Korb auf dem Kopf (Mittelalter), Paket vor dem Bauch (Neuzeit); das Bündel der Stammeszeit steht in person
  last({ g, ep, cut, N, hy, skin }) {
    if (ep === 'mittel') { for (const [x, c] of [[-2.4, '#c98a4c'], [0.2, '#d9b36a'], [2.6, '#b9713f']]) cut(round(x, hy - 5.9, 1.7), c, { lift: 0 }); cut([[-4.9, hy - 5.6], [4.9, hy - 5.6], [3.7, hy - 2.2], [-3.7, hy - 2.2]], '#b08d5e', { lift: 0.5 }); g.strokeStyle = N('#7d6140'); g.lineWidth = 0.45; g.beginPath(); for (const x of [-3, -1.1, 0.8, 2.7]) { g.moveTo(x, hy - 5.2); g.lineTo(x * 0.84, hy - 2.6); } g.moveTo(-4.3, hy - 3.9); g.lineTo(4.3, hy - 3.9); g.stroke(); }
    if (ep === 'neu') { const y = hy + 4.2; cut([[-4.4, y], [4.4, y], [4.4, y + 6.2], [-4.4, y + 6.2]], '#c99f6b', { lift: 0.9 }); g.fillStyle = N('#f0e6cf'); g.fillRect(-0.8, y + 0.4, 1.6, 5.8); g.fillStyle = N('#fbf7ea'); g.fillRect(1.7, y + 3.3, 2, 1.5); for (const x of [-4.4, 4.4]) { g.fillStyle = skin; g.beginPath(); g.arc(x, y + 4.8, 1.15, 0, TAU); g.fill(); } }
  },
  // Kürbisflasche, Wassereimer, Werkzeugkasten
  eimer({ g, ep, cut, stroke, wood, H: [x, y], N }) {
    if (ep === 'stamm') { stroke([[x, y], [x + 0.4, y + 1.6]], 0.6, wood); cut(P((p) => { p.moveTo(x - 0.6, y + 1.2); p.quadraticCurveTo(x - 3.2, y + 5.6, x + 0.4, y + 5.8); p.quadraticCurveTo(x + 4, y + 5.6, x + 1.4, y + 1.2); p.closePath(); }), '#c08a55', { lift: 0.4 }); return; }
    if (ep === 'mittel') { g.strokeStyle = wood; g.lineWidth = 0.7; g.beginPath(); g.arc(x + 0.2, y + 2.2, 2.4, Math.PI, 0); g.stroke(); cut([[x - 2.7, y + 1.7], [x + 3.1, y + 1.7], [x + 2.5, y + 5.6], [x - 2.1, y + 5.6]], '#a07c54', { lift: 0.4 }); g.fillStyle = N('#8fc0cf'); g.beginPath(); g.ellipse(x + 0.2, y + 1.9, 2.5, 0.75, 0, 0, TAU); g.fill(); return; }
    g.strokeStyle = N('#3d4352'); g.lineWidth = 0.8; g.strokeRect(x - 1.3, y + 0.2, 3, 1.8); cut([[x - 4, y + 1.7], [x + 4.6, y + 1.7], [x + 4.6, y + 5.6], [x - 4, y + 5.6]], '#a65f4e', { lift: 0.4 }); g.fillStyle = N('#e8ddc4'); g.fillRect(x - 0.5, y + 2.7, 1.6, 1);
  },
  // Schleppkarre mit Bündeln, Schubkarre mit Heu, Sackkarre mit Schachteln
  karre({ g, ep, cut, stroke, wood, iron, H: [x, y], N }) {
    const wheel = (u, r) => { cut(round(u, 6.2 - r, r), '#6d5644', { lift: 0.3 }); cut(round(u, 6.2 - r, r * 0.45), '#cdb38c', { lift: 0 }); };
    if (ep === 'neu') { stroke([[x, y], [x + 1.6, -5.6]], 0.8, iron); stroke([[x + 1.4, -6], [x + 4.4, 5.6]], 0.9, iron); for (const [a, b, w, h, c] of [[x + 4.6, 0, 8.6, 5.6, '#c99f6b'], [x + 3.8, -5, 7.2, 4.8, '#dcc29a'], [x + 3.4, -8.6, 4.6, 3.4, '#b5875a']]) { cut([[a, b], [a + w, b], [a + w, b + h], [a, b + h]], c, { lift: 0.6 }); g.fillStyle = N('#efe4cc'); g.fillRect(a + w * 0.42, b + 0.4, 1.1, h - 0.4); } wheel(x + 4.6, 1.7); return; }
    const a = x + 2.6, col = ep === 'stamm' ? '#8d6f55' : '#a88359';
    if (ep === 'mittel') cut(P((p) => { p.moveTo(a - 0.6, -1.4); p.bezierCurveTo(a - 1, -9, a + 13, -9.4, a + 12.4, -1.4); p.closePath(); }), '#dcbc6c', { lift: 0.6 }); else for (const [u, v, c] of [[2.6, -3.4, '#c9ae86'], [8.4, -3.2, '#ab8a66'], [5.4, -6.4, '#d8c39c']]) cut(round(a + u, v, 3.2, 2.7), c, { lift: 0.6 });
    if (ep === 'mittel') { g.strokeStyle = N('#b08f45'); g.lineWidth = 0.6; g.beginPath(); for (const [u, v] of [[2, -4], [5, -6], [8, -5.4], [10, -3.4], [4, -2.6]]) { g.moveTo(a + u, v); g.lineTo(a + u + 1.8, v - 1.4); } g.stroke(); }
    stroke([[x - 0.6, y], [a + 2.4, 2.4]], 1, wood); stroke([[a + 2.4, 2], [a + 1.6, 6]], 1, wood); cut([[a - 1.4, -1.8], [a + 13.4, -1.8], [a + 10.6, 3], [a + 1, 3]], col, { lift: 0.9 }); wheel(a + 10.8, 2.7);
  },
  // Schleppschlitten, Handwagen, Rollkoffer: gezogen wird mit der linken Hand
  koffer({ g, ep, cut, stroke, wood, iron, L: [x, y], N }) {
    if (ep === 'neu') { stroke([[x, y], [x - 1.8, 0.6]], 0.7, iron); g.save(); g.translate(x - 2.4, 5.4); g.rotate(-0.22); cut([[-3.4, -7.4], [2.6, -7.4], [2.6, 0], [-3.4, 0]], '#7d8a86', { lift: 0.8 }); g.fillStyle = N('#c5c9bd'); for (const u of [-2.2, -0.4, 1.3]) g.fillRect(u, -6.6, 0.55, 5.8); g.restore(); cut(round(x - 1.2, 5.6, 0.9), '#3d4352', { lift: 0 }); return; }
    stroke([[x, y], [x - 2, 3.6]], 0.7, wood); cut(round(x - 5, 0.8, 3.6, 2.9), ep === 'stamm' ? '#c9ae86' : '#d8c8a8', { lift: 0.6 }); cut([[x - 10, 2.6], [x - 1, 2.6], [x - 1.6, 4.8], [x - 9.4, 4.8]], '#8d6f55', { lift: 0.5 }); if (ep === 'mittel') for (const u of [-8, -3]) cut(round(x + u, 5, 1.3), '#6d5644', { lift: 0 }); else stroke([[x - 10, 5.8], [x - 0.6, 5.8]], 0.8, wood);
  },
  // Pilgerlaterne am Stab: leuchtet in der Farbe des Kults, ohne Kult warmweiß
  leuchte({ g, cut, stroke, wood, H: [x, y], L0 }) {
    stroke([[x - 0.6, 6], [x + 0.7, -12.4], [x + 3.6, -12.8]], 0.95, wood); const u = x + 3.8, c = L0 ?? { cut: '#8a6a3a', warm: '#ffd88a', core: LIGHT.core };
    const body = P((p) => poly(p, [[u - 2.5, -11.2], [u + 2.5, -11.2], [u + 2, -4.8], [u - 2, -4.8]])); g.fillStyle = c.cut; g.fill(P((p) => poly(p, [[u - 3.1, -11.9], [u + 3.1, -11.9], [u + 2.5, -4.1], [u - 2.5, -4.1]]))); g.fillStyle = c.warm; g.fill(body); g.fillStyle = LIGHT.core; g.beginPath(); g.ellipse(u, -7.8, 1.3, 2.1, 0, 0, TAU); g.fill();
  },
  // Handkarren mit Hausrat: Matratzenrolle, Stuhl, Topf
  hausrat({ g, cut, stroke, wood, iron, H: [x, y], N }) {
    const a = x + 2.6; stroke([[a + 9.4, -2], [a + 9.4, -9.4]], 0.9, wood); stroke([[a + 12.4, -2], [a + 12.4, -6]], 0.9, wood); cut([[a + 8.6, -6.6], [a + 13.2, -6.6], [a + 13.2, -5.4], [a + 8.6, -5.4]], '#9c7a58', { lift: 0.3 });
    cut(round(a + 3.2, -4, 4.2, 3), '#d9cdb4', { lift: 0.6 }); cut(round(a + 3.2, -4, 2, 1.4), '#b9a98c', { lift: 0 }); cut(round(a + 5.6, -8, 2.7, 2.1), '#8f9aa6', { lift: 0.5 });
    stroke([[x - 0.6, y], [a + 2.4, 2.4]], 1, wood); cut([[a - 1.4, -1.8], [a + 13.8, -1.8], [a + 12.4, 2.8], [a, 2.8]], '#8d6f55', { lift: 0.9 }); g.strokeStyle = N('#6d5644'); g.lineWidth = 0.5; g.beginPath(); g.moveTo(a - 0.6, 0.5); g.lineTo(a + 13, 0.5); g.stroke(); cut(round(a + 7, 3.4, 2.9), '#6d5644', { lift: 0.3 }); cut(round(a + 7, 3.4, 1.3), '#cdb38c', { lift: 0 });
  },
  finger: ({ g, H: [x, y], f, skin }) => { g.strokeStyle = skin; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (f ? 1.6 : 2.4), y - (f ? 1.9 : 0.3)); g.stroke(); },
  knaeuel: ({ cut, H: [x, y] }) => cut(round(x, y - 1.3, 1.7, 1.5), '#fbf4e2', { lift: 0.2 }),
  axt({ cut, stroke, wood, H: [x, y], f, ep }) {
    const e = f ? [x + 4.4, y + 3.4] : [x + 1.6, y - 4.4], b = f ? [x - 4.2, y - 2] : [x - 2.4, y + 4], col = ep === 'stamm' ? '#8e8a90' : '#b9bac4'; stroke([b, e], 1, wood);
    cut(f ? [[e[0] - 1.8, e[1] - 1.6], [e[0] + 0.6, e[1] - 2], [e[0] + 2.4, e[1] + 2], [e[0] - 1.6, e[1] + 2.6]] : [[e[0] - 0.4, e[1] - 1.4], [e[0] + 3.4, e[1] - 2.4], [e[0] + 4, e[1] + 2], [e[0], e[1] + 1.4]], col, { lift: 0.3 });
  },
  angel({ g, stroke, cut, wood, L, H: [x, y], f, N }) {
    const t = f ? [17.4, -10.6] : [19, -8.6]; g.strokeStyle = N('#f4f1e6'); g.lineWidth = 0.5; g.beginPath(); g.moveTo(...t); g.quadraticCurveTo(t[0] + 1.4, -1, 18.4, f ? 5.6 : 7.4); g.stroke();
    stroke([[L[0] - 1, L[1] + 0.6], [x, y], [(x + t[0]) / 2 + 0.6, (y + t[1]) / 2 - 1], t], 0.75, wood); cut(round(18.4, f ? 6 : 7.8, 1.15), '#c9694f', { lift: 0 });
  },
  stock: ({ stroke, wood, L, H: [x, y], f }) => stroke([[L[0] - 1, L[1] - 0.8], [x, y], f ? [x + 7, y + 1.6] : [x + 6, y + 4]], 0.95, wood),
  schlegel({ cut, stroke, wood, H: [x, y], f }) { const e = f ? [x - 2.4, y + 2] : [x - 0.6, y - 3.8]; stroke([[x, y], e], 0.8, wood); cut(round(e[0], e[1], 1.3), '#d8c39c', { lift: 0.2 }); },
  besen({ g, cut, stroke, wood, L, H: [x, y], f, N, ep }) {
    const e = f ? [x + 4.8, 3.6] : [x + 1.6, 3.8], k = f ? 0.7 : 0.25; stroke([[L[0] - 3.2, L[1] - 1.6], [x, y], e], 0.95, wood);
    cut([[e[0] - 1.2, e[1] - 0.8], [e[0] + 1.1, e[1] - 1], [e[0] + 2.2 + k, 6.6], [e[0] - 2.6 + k * 2, 6.7]], ep === 'neu' ? '#7f8a94' : '#cfae6a', { lift: 0.3 });
    g.fillStyle = N(ep === 'neu' ? '#f3efe2' : '#b9925a'); for (const [u, v] of f ? [[4.4, 6], [6, 4.6], [6.6, 6.4]] : [[4, 6.2], [5.6, 5.8]]) { g.beginPath(); g.ellipse(e[0] + u - 0.4, v, 0.85, 0.5, u, 0, TAU); g.fill(); }
  },
  // Halme stehen gebündelt in der linken Hand, die Sichel zieht durch
  sichel({ g, stroke, wood, L, H: [x, y], f, N }) {
    g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const u = L[0] + 3 + k * 1.05, top = -2.4 + (k % 3) * 0.7 - f * 0.6, lean = (k - 2.5) * 0.35; g.strokeStyle = N('#a98a3f'); g.lineWidth = 0.7; g.beginPath(); g.moveTo(u, 6.4); g.lineTo(u + lean, top); g.stroke(); g.fillStyle = N('#e2bd5c'); g.beginPath(); g.ellipse(u + lean * 1.2, top - 0.7, 0.75, 1.7, lean * 0.25, 0, TAU); g.fill(); }
    stroke([[x + 1.6, y - 1.8], [x - 0.4, y + 0.8]], 1.3, wood); for (const [c, w] of [['#565867', 1.6], ['#d5d7df', 0.95]]) { g.strokeStyle = N(c); g.lineWidth = w; g.beginPath(); g.moveTo(x - 0.4, y + 0.8); g.quadraticCurveTo(x + 1.6, y + 4.6, x - 3, y + 4.4); g.stroke(); }
  },
  // Neuzeit: Telefon am Ohr. In älteren Zeiten lauscht nur die Hand
  telefon({ g, ep, cut, H: [x, y] }) { if (ep !== 'neu') return; g.save(); g.translate(x - 0.3, y - 0.8); g.rotate(0.22); cut([[-1, -2.6], [1, -2.6], [1, 2.2], [-1, 2.2]], '#30343f', { lift: 0.2, light: '#aeb6c6' }); g.restore(); },
  // Kniet neben dem offenen Kasten: Zange, Hobel, Faustkeil
  zange({ g, ep, cut, stroke, wood, iron, H: [x, y], f, N }) {
    if (ep === 'neu') { cut([[-13.4, 1.6], [-5.4, 1.6], [-5.4, 6.2], [-13.4, 6.2]], '#a65f4e', { lift: 0.7 }); cut([[-13.4, 1.4], [-12.2, -2], [-6.4, -2], [-5.4, 1.4]], '#8a4b3f', { lift: 0 }); stroke([[-11.4, 1.6], [-10.6, -0.8]], 0.8, iron); stroke([[-8, 1.6], [-7.6, -0.4]], 0.8, N('#d8b45a')); } else { cut([[-12, 2.6], [-5.6, 2.6], [-6.2, 6.2], [-11.4, 6.2]], ep === 'stamm' ? '#9c8468' : '#a07c54', { lift: 0.6 }); stroke([[-10.4, 2.6], [-10.8, 0]], 0.8, wood); stroke([[-7.6, 2.6], [-7, 0.6]], 0.8, iron); }
    const e = [x + 3.4, y + (f ? -0.8 : 0.8)]; stroke([[x, y], e], 1, iron); stroke([[e[0] + 1, e[1] - 1.2], [e[0], e[1]], [e[0] + 1.2, e[1] + 0.9]], 0.8, iron);
  },
};

const headwear = (ep, form) => ({ stamm: { mann: 'band', frau: 'tuch', kind: null, alt: 'glatze', arbeiter: 'bast' }, mittel: { mann: 'kappe', frau: 'haube', kind: null, alt: 'glatze', arbeiter: 'bast' }, neu: { mann: null, frau: null, kind: 'pudel', alt: 'schieber', arbeiter: 'helm' } })[ep][form];
function cap(g, S, kind, x, y, R, N, opt, col, hair) {
  const half = (r, h, y0 = -0.3) => P((p) => { p.moveTo(x - r, y + y0); p.bezierCurveTo(x - r, y + y0 - h * 1.3, x + r, y + y0 - h * 1.3, x + r, y + y0); p.closePath(); });
  if (kind === 'band') { g.save(); g.strokeStyle = N('#d9c7a6'); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - R * 0.98, y - 0.9); g.quadraticCurveTo(x, y - 0.3, x + R * 0.98, y - 0.9); g.stroke(); g.restore(); snip(g, S, P((p) => p.arc(x + 0.3, y - R - 0.5, 1.2, 0, TAU)), hair, { ...opt, lift: 0 }); }
  if (kind === 'tuch') snip(g, S, half(R * 1.16, 3.7, 0.1), N(col ?? '#cdbda6'), { ...opt, lift: 0.5 });
  if (kind === 'haube') { snip(g, S, half(R * 1.2, 3.7, 0.5), N(col ?? '#ece5d8'), { ...opt, lift: 0.5 }); }
  if (kind === 'kappe') snip(g, S, P((p) => { p.moveTo(x - R * 1.05, y - 0.8); p.quadraticCurveTo(x - 2, y - R - 2.6, x + 2.6, y - R - 1.7); p.quadraticCurveTo(x + R * 1.3, y - 2.6, x + R * 1.05, y - 0.8); p.quadraticCurveTo(x, y - 0.1, x - R * 1.05, y - 0.8); p.closePath(); }), N(col ?? '#7e6f68'), { ...opt, lift: 0.5 });
  if (kind === 'bast') { snip(g, S, P((p) => p.ellipse(x, y - 1.3, R * 1.75, R * 0.62, 0, 0, TAU)), N('#cdb489'), { ...opt, lift: 0.7 }); snip(g, S, half(R * 0.9, 2.7, -1.4), N('#dcc79f'), { ...opt, lift: 0.3 }); }
  if (kind === 'helm') { snip(g, S, half(R * 1.14, 3.4, -0.6), N('#ece2c8'), { ...opt, lift: 0.5 }); g.fillStyle = N('#c9bda2'); g.fillRect(x - R * 1.3, y - 1, R * 2.6, 0.8); }
  if (kind === 'pudel') { snip(g, S, half(R * 1.08, 3.4, -0.4), N('#b8a99a'), { ...opt, lift: 0.5 }); snip(g, S, P((p) => p.arc(x, y - R - 1.2, 1.1, 0, TAU)), N('#efe9df'), { ...opt, lift: 0 }); }
  if (kind === 'schieber') { snip(g, S, half(R * 1.12, 2.6, -0.8), N('#8b8580'), { ...opt, lift: 0.5 }); g.fillStyle = N('#6d6864'); g.fillRect(x - 0.4, y - 1.3, R * 1.5, 0.8); }
}

const sprites = new Store(3.2e6), GRAIN = { stamm: 'faser', mittel: 'buetten', neu: 'zeitung' };
// Kante und Schatten eines Papierteils bei Tag und Nacht
const rimOf = (pal, L, night, col) => ({ shade: night ? '#05051a' : pal.shade, light: night ? (L ? L.core : tone(pal.paper, pal.night, 0.42)) : '#fffdf6', thick: L ? tone(L.cut, L.deep, 0.15) : tone(night ? pal.night : col, pal.shade, 0.6) });
// Fertiges Bildchen: put(ctx, x, y, k = 1, flip = false); (x, y) liegt in Körpermitte, Füße bei y + 6.5
export function figureSprite(epoch, variant, pose = 'stand', frame = 0, cultColor = null, night = false, scale = 4) {
  const vi = typeof variant === 'string' ? Math.max(0, VARIANTS.indexOf(variant)) : ((variant % 5) + 5) % 5, tint = typeof variant === 'number' ? Math.floor(variant / 5) % 3 : 0;
  if (!FRAMES[pose]) pose = 'stand';
  const f = frame % FRAMES[pose], hw = WIDE[pose] ?? 12, who = `${epoch}${vi}.${tint}${cultColor}${night ? 1 : 0}${scale}`, key = who + pose + f;
  let e = sprites.get(key);
  if (e) return e;
  // Ist das Backbudget des Bilds verbraucht, hilft ein anderes Bild derselben Haltung aus, notfalls das Stehen
  if (pose !== 'stand' && !pace.take()) { for (let k = 1; k < FRAMES[pose]; k++) if ((e = sprites.get(who + pose + ((f + k) % FRAMES[pose])))) return e; if (STEPS.has(pose) && (e = sprites.get(who + 'walk' + f))) return e; if ((e = sprites.get(who + 'stand0'))) return e; }
  const pal = PALETTES[epoch], L = cultColor ? cultLight(cultColor) : null, form = VARIANTS[vi], n = vi + tint * 2, child = form === 'kind' ? 0.76 : 1;
  const cloth = L ? ['#fffaf0', '#fdf3e2', '#fff7ea'][n % 3] : CLOTH[epoch][n % 5], draw = (g, S) => {
    g.translate(0, 6.5); g.scale(child, child); g.translate(0, -6.5);
    if (pose === 'sleep') { g.translate(-1, 5.2); g.rotate(-Math.PI / 2 + 0.12); g.translate(0, 1.5); }
    person(g, S, { ep: epoch, pal, L, night, form, cloth, skin: SKIN[(n * 2 + 1) % 5], hair: form === 'alt' ? '#cfc8c0' : HAIR[(n + 1) % 5], q: stance(pose, f, epoch) });
  };
  e = paperCut(hw, 18, scale, draw, rimOf(pal, L, night, CLOTH[epoch][n % 5]), (c, S) => (pose === 'sleep' ? groundShadow(c, S, pal, 0.8, 5.2, 9.5, 3.2, 0.36) : groundShadow(c, S, pal, 2, 6.9, 5.2 * child, 1.9, 0.4)));
  e.pose = pose; const put = e.put; e.put = (c, x, y, k = 1, flip = false) => { if (!flip) return put(c, x, y, k); c.transform(-1, 0, 0, 1, 2 * x, 0); put(c, x, y, k); c.transform(-1, 0, 0, 1, 2 * x, 0); };
  return sprites.set(key, e);
}

// ---------- Werkstücke: stehen fest im Ort, Fußpunkt (0, 0), gearbeitet wird von links ----------
const WORKPIECES = {
  // Feuerstelle; f lässt die Flammen klappen
  feuer({ g, S, N, cut, stroke, f }) {
    for (const [x, y] of [[-5.4, -0.6], [-3, -2.4], [0.4, -3], [3.6, -2.2], [5.4, -0.4]]) cut(round(x, y, 1.9, 1.5), '#a39a92', { lift: 0.4 });
    stroke([[-3.6, 0.6], [3.4, -1.4]], 1.7, N('#6b5140')); stroke([[-3.4, -1.4], [3.8, 0.6]], 1.7, N('#7d604b'));
    const w = [0, 0.9, -0.8][f], h = [9.6, 8.4, 10.4][f], flame = (r, t, col) => { g.fillStyle = col; g.fill(P((p) => { p.moveTo(-r, -0.8); p.quadraticCurveTo(-r * 1.2, -t * 0.55, w - 0.6, -t); p.quadraticCurveTo(w + r * 0.2, -t * 0.62, r * 0.9, -t * 0.72 - w); p.quadraticCurveTo(r * 1.3, -t * 0.3, r, -0.8); p.closePath(); })); };
    flame(3.9, h, '#e2703a'); flame(2.7, h * 0.72, LIGHT.ember); flame(1.5, h * 0.44, LIGHT.core);
    for (const [x, y] of [[-3.8, 1.4], [0, 2], [3.8, 1.5]]) cut(round(x, y, 1.9, 1.4), '#b5aca3', { lift: 0.5 });
  },
  // Erloschene Feuerstelle: Asche, ein Rest Glut
  glut({ g, cut, stroke, N }) {
    for (const [x, y] of [[-5.4, -0.6], [-3, -2.4], [0.4, -3], [3.6, -2.2], [5.4, -0.4]]) cut(round(x, y, 1.9, 1.5), '#a39a92', { lift: 0.4 }); g.fillStyle = N('#4a4048'); g.beginPath(); g.ellipse(0, -0.6, 4, 1.8, 0, 0, TAU); g.fill(); stroke([[-3, 0.2], [2.8, -1.2]], 1.5, N('#4d3f3a')); for (const [x, y] of [[-1.2, -0.8], [1.4, -0.2], [0.2, -1.5]]) { g.fillStyle = '#d8602e'; g.beginPath(); g.arc(x, y, 0.6, 0, TAU); g.fill(); } for (const [x, y] of [[-3.8, 1.4], [0, 2], [3.8, 1.5]]) cut(round(x, y, 1.9, 1.4), '#b5aca3', { lift: 0.5 });
  },
  // Halb bespannte Trommel, Fass mit Reifen, umgedrehter Farbeimer
  trommel({ g, ep, N, cut }) {
    const c = { stamm: ['#a87350', '#f0dfbd'], mittel: ['#a07c54', '#c9a878'], neu: ['#c3c7c4', '#8d959b'] }[ep], b = ep === 'neu' ? 1.12 : ep === 'mittel' ? 1.16 : 0.82;
    cut(P((p) => { p.moveTo(-4.6, -6.2); p.quadraticCurveTo(-4.6 * b, -2.6, -3.9, 0.8); p.quadraticCurveTo(0, 2.6, 3.9, 0.8); p.quadraticCurveTo(4.6 * b, -2.6, 4.6, -6.2); p.closePath(); }), c[0], { lift: 0.8 });
    g.strokeStyle = N(ep === 'stamm' ? '#f0dfbd' : ep === 'mittel' ? '#5d5a62' : '#7c868c'); g.lineWidth = ep === 'stamm' ? 0.55 : 0.8; g.beginPath(); if (ep === 'stamm') for (let k = 0; k < 4; k++) { g.moveTo(-4 + k * 2.2, -5); g.lineTo(-2.9 + k * 2, 0.6); g.lineTo(-1.8 + k * 2.2, -4.6); } else for (const y of [-4, -0.6]) { g.moveTo(-4.6, y); g.quadraticCurveTo(0, y + 1.8, 4.6, y); } g.stroke();
    cut(round(0, -6.2, 4.8, 2.1), c[1], { lift: 0.4 });
  },
  // Stamm auf Böcken, daneben Späne
  holz({ g, ep, N, cut, stroke, wood }) {
    if (ep === 'neu') { for (const x of [-4, 4.4]) { stroke([[x - 1.4, 0.8], [x, -4]], 0.9, wood); stroke([[x + 1.4, 0.8], [x, -4]], 0.9, wood); } cut([[-7, -5.6], [7.4, -5.6], [7.4, -3.8], [-7, -3.8]], '#c9a878', { lift: 0.6 }); return; }
    cut(P((p) => { p.moveTo(-4.6, -4.4); p.lineTo(8, -4.4); p.quadraticCurveTo(9.6, -2, 8, 0.6); p.lineTo(-4.6, 0.6); p.closePath(); }), '#8a6a50', { lift: 0.8 }); cut(round(-4.6, -1.9, 1.8, 2.5), '#e0c598', { lift: 0 }); cut(round(-4.6, -1.9, 0.8, 1.2), '#b98f60', { lift: 0 }); cut([[0.4, -4.8], [3.6, -4.8], [2, -2]], '#e8cfa2', { lift: 0 });
    for (const [x, y, a] of [[-1.4, 1.8, 0.4], [2.2, 2.2, -0.5], [5.2, 1.6, 0.2]]) { g.fillStyle = N('#e8cfa2'); g.beginPath(); g.ellipse(x, y, 1.3, 0.55, a, 0, TAU); g.fill(); }
  },
  amboss({ cut }) { cut([[-3.4, -2.6], [3.4, -2.6], [3.9, 1], [-3.9, 1]], '#8a6a50', { lift: 0.7 }); cut([[-2, -4.4], [2, -4.4], [2.8, -2.4], [-2.8, -2.4]], '#5f6170', { lift: 0.3 }); cut([[-3.6, -6.6], [3.4, -6.6], [7, -5.6], [3, -4.2], [-3.6, -4.2]], '#7d8090', { lift: 0.4 }); cut([[-2.6, -7.6], [1.8, -7.6], [1.8, -6.5], [-2.6, -6.5]], '#e58a4a', { lift: 0 }); },
  // Beet: Furchen mit Trieben, im Mittelalter stehendes Korn neben Stoppeln
  beet({ g, ep, N, cut }) {
    cut(P((p) => { p.moveTo(-13, -1.6); p.quadraticCurveTo(-12, -6.4, 0, -6.6); p.quadraticCurveTo(12.6, -6.4, 13, -1.4); p.quadraticCurveTo(12, 3, 0, 3.2); p.quadraticCurveTo(-12.6, 3, -13, -1.6); p.closePath(); }), ep === 'mittel' ? '#c9ae78' : ep === 'neu' ? '#8d7a66' : '#a98e70', { lift: 0.5 });
    g.lineCap = 'round'; for (let r = 0; r < 3; r++) { const y = -4.4 + r * 2.6, w = 10 - Math.abs(r - 1) * 1.2; g.strokeStyle = N(ep === 'mittel' ? '#a98d57' : '#7d6650'); g.lineWidth = 0.8; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 0.8, w, y); g.stroke(); for (let k = 0; k < 7; k++) { const x = -w + 1 + k * ((2 * w - 2) / 6), grain = ep === 'mittel' && x > -3; g.strokeStyle = N(grain ? '#dcb552' : ep === 'mittel' ? '#e6cf98' : '#7f9a68'); g.lineWidth = grain ? 1 : 0.8; const h = grain ? 5 + (k % 2) : ep === 'mittel' ? 1.2 : 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.5, y - h); if (!grain && ep !== 'mittel') { g.moveTo(x, y - 0.8); g.lineTo(x - 1.2, y - 2); } g.stroke(); } }
  },
  // Schaltkasten mit offener Tür
  kasten({ g, cut, stroke, N, iron }) { cut([[-4.6, -13], [4.6, -13], [4.6, 0.8], [-4.6, 0.8]], '#a9aeb0', { lift: 1 }); g.fillStyle = N('#454b58'); g.fillRect(-3.4, -11.6, 6.8, 9.4); for (const [y, c] of [[-10, '#d8b45a'], [-7.4, '#8fb0a6'], [-4.8, '#c98a6a']]) { g.strokeStyle = N(c); g.lineWidth = 0.7; g.beginPath(); g.moveTo(-3, y); g.quadraticCurveTo(0, y + 1.8, 3, y - 0.4); g.stroke(); } cut([[4.8, -12.6], [8.4, -11], [8.4, 2], [4.8, 0.6]], '#c3c7c4', { lift: 0.4 }); },
};
export const WORK_FRAMES = { feuer: 3 };
export function workpiece(epoch, kind, frame = 0, night = false, scale = 4) {
  const f = frame % (WORK_FRAMES[kind] ?? 1), key = `${epoch}*${kind}${f}${night ? 1 : 0}${scale}`; let e = sprites.get(key); if (e) return e;
  const pal = PALETTES[epoch], N = night ? (c) => nightTone(pal, c, kind === 'feuer' ? 0.35 : 0.58) : (c) => c, opt = { shade: pal.shade };
  const draw = (g, S) => WORKPIECES[kind]({ g, S, ep: epoch, N, f, wood: N('#7a604c'), iron: N('#9b9aa3'), cut: (path, col, o) => snip(g, S, Array.isArray(path) ? P((p) => poly(p, path)) : path, N(col), { ...opt, ...o }), stroke: (pts, w, col) => strip(g, pts, w, col, pal.shade) });
  e = paperCut(kind === 'beet' ? 15 : 13, 16, scale, draw, rimOf(pal, null, night, '#8a7560'), (c, S) => kind !== 'beet' && groundShadow(c, S, pal, 1.4, 1, 7.4, 2.2, 0.45));
  return sprites.set(key, e);
}

// ---------- Papierdrachen: Raute mit einem Falz und Schwanz aus Schleifen, Aufhängepunkt (0, 0) ----------
export function kiteSprite(epoch, tint, night = false, scale = 4) {
  const key = `${epoch}~${tint % 3}${night ? 1 : 0}${scale}`; let e = sprites.get(key); if (e) return e;
  const pal = PALETTES[epoch], N = night ? (c) => nightTone(pal, c, 0.42) : (c) => c, col = ['#fbf2dd', '#e9d3b4', '#dfe3dc'][tint % 3], dark = ['#c9a878', '#b98663', '#8fa3a0'][tint % 3];
  e = paperCut(12, 16, scale, (g, S) => {
    g.rotate(0.5); g.strokeStyle = N(dark); g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 5); g.bezierCurveTo(3, 8, -3.4, 10, 0, 14); g.stroke();
    for (const [x, y] of [[0.8, 8], [-0.9, 10.8], [0, 13.6]]) snip(g, S, P((p) => poly(p, [[x - 1.9, y - 1.1], [x, y], [x + 1.9, y - 1.1], [x + 1.9, y + 1.1], [x, y], [x - 1.9, y + 1.1]])), N(dark), { lift: 0, shade: pal.shade });
    snip(g, S, P((p) => poly(p, [[0, -8], [5.4, -2], [0, 6], [-5.4, -2]])), N(col), { lift: 0, shade: pal.shade }); g.fillStyle = rgba(pal.shade, 0.2); g.fill(P((p) => poly(p, [[0, -8], [5.4, -2], [0, 6]])));
    g.fillStyle = N(dark); for (const [x, y] of [[-2, -2.4], [2, -2.4], [0, 1.4]]) { g.beginPath(); g.arc(x, y, 0.8, 0, TAU); g.fill(); }
  }, rimOf(pal, null, night, dark));
  return sprites.set(key, e);
}

// ---------- Papierkugel, Sprechblase mit Lochzeichen, Floß ----------
const small = (key, hw, hh, scale, draw, rim) => sprites.get(key) ?? sprites.set(key, paperCut(hw, hh, scale, draw, rim));
export const ballSprite = (night, scale = 4) => small(`°${night ? 1 : 0}${scale}`, 4, 4, scale, (g, S) => { snip(g, S, P((p) => poly(p, [[-2, -1], [-0.6, -2.2], [1.4, -1.8], [2.2, 0.2], [1, 2], [-1.2, 1.8], [-2.3, 0.6]])), night ? '#b9b2c4' : '#fdf7e6', { lift: 0, shade: '#8d7a68' }); g.strokeStyle = rgba('#6b5a55', 0.5); g.lineWidth = 0.35; g.beginPath(); g.moveTo(-1.4, -0.8); g.lineTo(0.2, 0.3); g.lineTo(1.4, -0.9); g.moveTo(0.2, 0.3); g.lineTo(-0.4, 1.6); g.stroke(); }, { shade: '#2a2342', light: night ? '#d9d2da' : '#fffdf6', thick: '#8d7a78' });
// Blase: Spitze unten bei (0, 0); darin das Leitloch des Kults, darunter zwei Striche als Geschimpfe
export function speechSprite(color, kind, night, scale = 4) {
  const L = cultLight(color); return small(`"${color}${kind}${night ? 1 : 0}${scale}`, 11, 17, scale, (g, S) => {
    snip(g, S, P((p) => { p.moveTo(-8, -14); p.quadraticCurveTo(0, -15.6, 8, -14); p.quadraticCurveTo(9.4, -9, 8, -4.4); p.lineTo(2.4, -3.8); p.lineTo(0, 0); p.lineTo(-1.4, -3.8); p.lineTo(-8, -4.4); p.quadraticCurveTo(-9.4, -9, -8, -14); p.closePath(); }), night ? '#d9d2da' : '#fffaf0', { lift: 0, shade: L.cut });
    const h = new Path2D(); hole(h, kind, 0, -9.2, { keil: 2, welle: 1.4, auge: 1.9, dreieck: 2.8, punkt: 3 }[kind] ?? 2.1, kind === 'dreieck' || kind === 'keil' ? -Math.PI / 2 : 0); g.fillStyle = L.deep; g.fill(h);
  }, { shade: L.cut, light: '#fffdf6', thick: L.cut });
}
// Kleines Wasserfahrzeug der Wanderer: Floß, Kahn, gefaltetes Zeitungsboot. Wasserlinie bei y = 3; es deckt die Beine zu
export function raftSprite(epoch, night, scale = 4) {
  const pal = PALETTES[epoch], N = night ? (c) => nightTone(pal, c, 0.5) : (c) => c, opt = { shade: pal.shade }; return small(`${epoch}=${night ? 1 : 0}${scale}`, 17, 11, scale, (g, S) => {
    const cut = (pts, c, lift = 0.6) => snip(g, S, P((p) => poly(p, pts)), N(c), { ...opt, lift });
    if (epoch === 'stamm') { for (const [y, c] of [[-2.6, '#a5835f'], [0, '#957250'], [2.6, '#866446']]) cut([[-13, y - 1.4], [13, y - 1.4], [14, y], [13, y + 1.4], [-13, y + 1.4], [-14, y]], c); for (const x of [-8, 8]) { g.strokeStyle = N('#e0c99f'); g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, -4); g.lineTo(x, 4); g.stroke(); } return; }
    if (epoch === 'mittel') { cut([[-14.6, -3.6], [14.6, -3.6], [10, 4.6], [-10, 4.6]], '#9a7855'); cut([[-14.6, -3.8], [14.6, -3.8], [14, -2.2], [-14, -2.2]], '#c4a277', 0.3); return; }
    cut([[-15, -4.6], [-7, 5], [7, 5], [15, -4.6], [6, -1], [0, -3.4], [-6, -1]], '#f1ede0'); g.strokeStyle = N('#8d8f94'); g.lineWidth = 0.5; g.beginPath(); for (const [a, b, y] of [[-6, -1, 1], [1, 6, 1], [-5.4, -1, 2.6], [1, 5.4, 2.6]]) { g.moveTo(a, y); g.lineTo(b, y); } g.stroke();
  }, rimOf(pal, null, night, '#7a6552'));
}

export const clearFigures = () => sprites.clear();
export const figureMemory = () => sprites.px * 4;
export const figureStats = () => ({ bilder: sprites.map.size, gemalt: sprites.made, verdraengt: sprites.lost, voll: sprites.px / sprites.max });
// Gestalt einer Person aus einer Zahl: vor allem Erwachsene, dazu Kinder, Alte, Arbeiter
export const variantOf = (seed) => { const h = hash2(seed, 5, 17), base = h < 0.32 ? 0 : h < 0.62 ? 1 : h < 0.74 ? 2 : h < 0.85 ? 3 : 4; return base + 5 * Math.floor(hash2(seed, 6, 17) * 3); };
