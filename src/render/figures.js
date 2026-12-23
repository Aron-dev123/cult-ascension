// Menschen als gefaltete Papierfiguren: fünf Gestalten, zwölf Haltungen, drei Epochen.
// Jedes Einzelbild wird erst beim ersten Gebrauch gebacken; pro Bild wird nur kopiert.
import { hash2 } from '../core/rng.js';
import { PALETTES, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, makeCanvas, P, poly, shadow, noShadow } from './paper.js';

export const nightTone = (pal, c, k = 0.7) => tone(c, pal.night, k);

// Bildervorrat mit Obergrenze in Pixeln; am längsten Unbenutztes fliegt zuerst raus
export class Store {
  constructor(maxPx) { this.max = maxPx; this.map = new Map(); this.px = 0; }
  get(k) { const e = this.map.get(k); if (e) { this.map.delete(k); this.map.set(k, e); } return e; }
  set(k, e) {
    this.map.set(k, e); this.px += e.cv.width * e.cv.height;
    while (this.px > this.max && this.map.size > 1) { const [k0, e0] = this.map.entries().next().value; this.map.delete(k0); this.px -= e0.cv.width * e0.cv.height; }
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
export const FRAMES = { stand: 1, walk: 4, raise: 2, bow: 2, sit: 1, carry: 4, hoe: 2, hammer: 2, wave: 2, point: 1, flee: 4, sleep: 1 };
export const POSES = Object.keys(FRAMES);
// Bilder je Sekunde einer Haltung; folkFrame liefert das passende Einzelbild
const RATE = { walk: 7, carry: 6, flee: 11, raise: 1.6, bow: 0.8, hoe: 1.8, hammer: 3, wave: 3.4 };
export const folkFrame = (pose, t, seed = 0) => Math.floor(t * (RATE[pose] || 1) + (seed % 7) * 0.61) % FRAMES[pose];

// Winkel: 0 = Arm hängt, 1.57 = waagrecht nach außen, 3.1 = nach oben. arm = [Oberarm, Unterarm]
function stance(pose, f) {
  const s = [1, 0, -1, 0][f % 4], up = f % 2;
  switch (pose) {
    case 'walk': return { feet: [-1.3 - s * 1.7, 1.3 + s * 1.7], up: [s > 0 ? 0.7 : 0, s < 0 ? 0.7 : 0], dy: up ? -0.8 : 0, l: [0.35 + s * 0.35, 0.2 + s * 0.3], r: [0.35 - s * 0.35, 0.2 - s * 0.3], lean: 0.5 };
    case 'carry': return { feet: [-1.3 - s * 1.5, 1.3 + s * 1.5], up: [s > 0 ? 0.6 : 0, s < 0 ? 0.6 : 0], dy: up ? -0.6 : 0, l: [2.2, 3.3], r: [2.2, 3.3], prop: 'last' };
    case 'flee': return { feet: [-1.6 - s * 2.9, 1.6 + s * 2.9], up: [s > 0 ? 1.8 : 0, s < 0 ? 1.8 : 0], dy: up ? -1.4 : 0, l: [2.3 + s * 0.3, 2.9], r: [2.3 - s * 0.3, 2.9], lean: 1.7, face: 'angst' };
    case 'raise': return f ? { l: [2.35, 2.75], r: [2.35, 2.75], dy: -0.5 } : { l: [2, 2.6], r: [2, 2.6] };
    case 'bow': return { bend: f ? 1.25 : 0.8, l: [0.5, -0.5], r: [0.5, -0.5] };
    case 'sit': return { sink: 3.4, sit: true, l: [0.7, -0.6], r: [0.7, -0.6] };
    case 'hoe': return f ? { bend: 0.6, l: [0.9, -0.4], r: [0.9, -0.2], prop: 'hacke1', lean: 0.8 } : { l: [1.2, 2.4], r: [2, 2.7], prop: 'hacke0' };
    case 'hammer': return f ? { l: [0.9, 0.6], r: [1.1, 0.5], prop: 'hammer1', bend: 0.3 } : { l: [0.9, 0.6], r: [2.5, 2.9], prop: 'hammer0' };
    case 'wave': return { l: [0.25, 0.1], r: f ? [2.3, 3.2] : [2.2, 2.4] };
    case 'point': return { l: [0.3, 0.1], r: [1.5, 1.5], lean: 0.6 };
    default: return { l: [0.25, 0.05], r: [0.25, 0.05] };
  }
}

// Zeichnet eine Figur mit den Füßen bei y = 6.5. o: ep, pal, L, night, cloth, skin, hair, form, robe, pose, hat, hold
export function person(g, S, o) {
  const { ep, pal, L = null, night = false, form = 'mann', q = {} } = o, dim = night ? (L ? 0.12 : o.sash ? 0.2 : 0.58) : 0, N = dim ? (c) => nightTone(pal, c, dim) : (c) => c;
  const cloth = N(o.cloth), skin = N(o.skin), hair = N(o.hair), leg = N(o.legs ?? LEGS[ep]), line = L ? L.cut : pal.shade, bend = q.bend || 0, sink = q.sink || 0, dy = (q.dy || 0) + sink;
  const robe = o.robe ?? (form === 'alt' || (form === 'frau' && ep !== 'neu')), sy = -4.6 + bend * 2.5 + dy, X = (x, y) => x + (q.lean || 0) * (6 - y) * 0.09, opt = { shade: line };
  const hemY = Math.min(5.9, (robe ? 5 : ep === 'neu' ? 1.8 : 3) + dy * 0.8), wide = (robe ? 4.4 : ep === 'neu' ? 3.2 : 3.9) + (o.belly || 0) + (q.sit ? 0.8 : 0);
  const stroke = (pts, w, col) => { g.lineCap = g.lineJoin = 'round'; for (const [c, ww, d] of [[tone(col, line, 0.6), w + 0.55, 0.12], [col, w, 0]]) { g.strokeStyle = c; g.lineWidth = ww; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d) : g.moveTo(x + d, y + d))); g.stroke(); } };
  const arm = (d, a) => { const sx = X(d * 2.7, sy), y0 = sy + 0.9, ex = sx + d * Math.sin(a[0]) * 3.1, ey = y0 + Math.cos(a[0]) * 3.1; return [[sx, y0], [ex, ey], [ex + d * Math.sin(a[1]) * 3, ey + Math.cos(a[1]) * 3]]; };
  const aL = arm(-1, q.l || [0.25, 0.05]), aR = arm(1, q.r || [0.25, 0.05]), sleeve = o.sleeve ? N(o.sleeve) : tone(cloth, line, L ? 0.05 : 0.14);
  const hx = X(0, sy - 4) + bend * 1.7, hy = sy - 3.5 + bend * 1.2, R = form === 'kind' ? 3.2 : 2.85;
  // Beine und Schuhe
  if (q.sit) stroke([[-1.6, hemY - 0.6], [-2.6, 6.1]], 2, leg), stroke([[1.6, hemY - 0.6], [2.6, 6.1]], 2, leg);
  else (q.feet || [-1.5, 1.5]).forEach((fx, i) => { const u = q.up ? q.up[i] : 0; stroke([[i ? 1.3 : -1.3, hemY - 1.2], [fx, 6 - u]], ep === 'neu' ? 2 : 1.7, leg); g.fillStyle = tone(leg, pal.shade, 0.55); g.beginPath(); g.ellipse(fx + (q.lean ? 0.4 : (i ? 0.3 : -0.3)), 6.3 - u, 1.35, 0.8, 0, 0, TAU); g.fill(); });
  o.back?.(g, S, { hx, hy, sy, aL, aR, X });
  // Haar hinter dem Kopf
  if (form === 'frau') snip(g, S, P((p) => p.ellipse(hx, hy + 1, R * 1.12, R * 1.45, 0, 0, TAU)), hair, { ...opt, lift: 0 });
  // Umhang: links Licht, rechts Falzschatten
  const sw = form === 'kind' ? 2.4 : 2.9, a = X(-sw, sy), b = X(sw, sy);
  const body = P((p) => {
    p.moveTo(a + 0.9, sy - 0.8); p.lineTo(b - 0.9, sy - 0.8); p.lineTo(b, sy + 0.5); p.quadraticCurveTo(X(wide * 0.95, 0), (sy + hemY) / 2, wide, hemY);
    if (ep === 'stamm') for (let k = 0; k < 5; k++) { const w = (wide * 2) / 5; p.lineTo(wide - (k + 0.5) * w, hemY + 1.3); p.lineTo(wide - (k + 1) * w, hemY); }
    else p.quadraticCurveTo(0, hemY + (ep === 'mittel' ? 1.4 : 0.5), -wide, hemY);
    p.quadraticCurveTo(X(-wide * 0.95, 0), (sy + hemY) / 2, a, sy + 0.5); p.closePath();
  });
  snip(g, S, body, cloth, opt); g.save(); g.clip(body);
  if (L && !o.plain) { const w = g.createLinearGradient(0, sy, 0, hemY + 1); w.addColorStop(0, rgba(L.warm, 0)); w.addColorStop(0.45, rgba(L.warm, 0.6)); w.addColorStop(1, rgba(L.paper, 0.95)); g.fillStyle = w; g.fillRect(-9, sy - 2, 18, 16); }
  g.fillStyle = rgba(line, L ? 0.2 : 0.26); g.beginPath(); g.moveTo(X(0.5, sy), sy); g.lineTo(9, sy); g.lineTo(9, 9); g.lineTo(1.3, 9); g.fill();
  if (form === 'arbeiter') { g.fillStyle = N(ep === 'neu' ? '#d8d2c4' : '#d3c2a4'); g.fillRect(-2, sy + 2.6, 4, 9); }
  g.restore();
  if (o.sash) { const Q = o.sash; snip(g, S, P((p) => poly(p, [[a - 0.1, sy + 0.2], [a + 1.6, sy - 0.8], [wide * 0.92, hemY - 1.6], [wide * 0.96, hemY + 0.6]])), Q.deep, { shade: Q.cut, lift: 0.5, light: Q.warm }); }
  // Arme, Kragen
  for (const m of [aL, aR]) { stroke(m, 1.75, sleeve); g.fillStyle = skin; g.beginPath(); g.arc(m[2][0], m[2][1], 1.05, 0, TAU); g.fill(); }
  if (L) snip(g, S, P((p) => poly(p, [[a + 0.2, sy - 0.7], [b - 0.2, sy - 0.7], [b - 0.1, sy + 0.7], [X(0, sy) + bend * 0.8, sy + 2.9], [a + 0.1, sy + 0.7]])), L.deep, { ...opt, lift: 0.5 });
  // Kopf
  const head = P((p) => p.ellipse(hx, hy, R, R * 1.06, 0, 0, TAU)); snip(g, S, head, skin, { ...opt, lift: 0.7, dark: tone(skin, line, 0.5) });
  g.save(); g.clip(head);
  g.fillStyle = hair; if (o.hat !== 'glatze') { g.beginPath(); g.ellipse(hx, hy - R * (bend ? 0.35 : 0.72), R * 1.2, R * (bend ? 0.95 : 0.66), 0, 0, TAU); g.fill(); }
  if (form === 'alt') { g.fillStyle = N('#efe9df'); g.beginPath(); g.ellipse(hx, hy + R * 0.95, R * 0.78, R * 0.6, 0, 0, TAU); g.fill(); }
  g.restore();
  if (bend < 0.5) {
    const ey = hy + 0.35 + bend; g.fillStyle = tone(line, '#241a24', 0.5); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(hx + d * 1.05, ey, 0.36, q.face === 'angst' ? 0.62 : 0.46, 0, 0, TAU); g.fill(); }
    if (q.face === 'angst') { g.beginPath(); g.ellipse(hx, ey + 1.4, 0.5, 0.6, 0, 0, TAU); g.fill(); }
  }
  const hat = o.hat ?? headwear(ep, form); if (hat && hat !== 'glatze' && hat !== 'keiner') cap(g, S, hat, hx, hy, R, N, opt, o.hatCol, hair);
  // Gerät
  const wood = N('#7a604c'), iron = N('#9b9aa3');
  if (q.prop === 'last') { const s = P((p) => { p.moveTo(-4.3, hy - 2.6); p.quadraticCurveTo(-5.4, hy - 6.4, -1.6, hy - 7.4); p.quadraticCurveTo(0, hy - 6.2, 1.6, hy - 7.4); p.quadraticCurveTo(5.4, hy - 6.4, 4.3, hy - 2.6); p.quadraticCurveTo(0, hy - 1.6, -4.3, hy - 2.6); p.closePath(); }); snip(g, S, s, N(ep === 'neu' ? '#c3a37c' : '#cbb592'), opt); }
  if (q.prop?.startsWith('hacke')) { const [x, y] = aR[2], down = q.prop === 'hacke1', e = down ? [x + 5.4, 5.6] : [x + 1.6, y - 6.6]; stroke([[x - (down ? 3 : 1.4), y - (down ? 3.4 : -4)], e], 0.9, wood); stroke(down ? [[e[0] + 0.2, e[1] - 0.6], [e[0] - 2, e[1] + 0.9]] : [e, [e[0] + 2.8, e[1] + 0.8]], 1.3, iron); }
  if (q.prop?.startsWith('hammer')) { const [x, y] = aR[2], down = q.prop === 'hammer1', e = down ? [x + 3, y + 1.6] : [x + 0.6, y - 3.8], n = down ? [0.6, 1.5] : [1.6, -0.2]; stroke([[x, y], e], 0.9, wood); stroke([[e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]]], 1.8, iron); }
  if (form === 'alt' && !q.prop && !q.sit && !o.hold) { const [x, y] = aR[2]; stroke([[x + 0.4, y - 1.6], [x + 0.9, 6.2]], 0.8, wood); }
  o.hold?.(g, S, { hx, hy, sy, R, aL, aR, N, opt, stroke, skin });
}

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

const sprites = new Store(3.2e6);
// Fertiges Bildchen: put(ctx, x, y, k = 1, flip = false); (x, y) liegt in Körpermitte, Füße bei y + 6.5
export function figureSprite(epoch, variant, pose = 'stand', frame = 0, cultColor = null, night = false, scale = 4) {
  const vi = typeof variant === 'string' ? Math.max(0, VARIANTS.indexOf(variant)) : ((variant % 5) + 5) % 5, tint = typeof variant === 'number' ? Math.floor(variant / 5) % 3 : 0;
  if (!FRAMES[pose]) pose = 'stand';
  const f = frame % FRAMES[pose], key = `${epoch}${vi}.${tint}${pose}${f}${cultColor}${night ? 1 : 0}${scale}`;
  let e = sprites.get(key);
  if (e) return e;
  if (pose !== 'stand' && !pace.take() && (e = sprites.get(`${epoch}${vi}.${tint}stand0${cultColor}${night ? 1 : 0}${scale}`))) return e;
  const pal = PALETTES[epoch], L = cultColor ? cultLight(cultColor) : null, form = VARIANTS[vi], n = vi + tint * 2, child = form === 'kind' ? 0.76 : 1;
  const cloth = L ? ['#fffaf0', '#fdf3e2', '#fff7ea'][n % 3] : CLOTH[epoch][n % 5], draw = (g, S) => {
    g.translate(0, 6.5); g.scale(child, child); g.translate(0, -6.5);
    if (pose === 'sleep') { g.translate(-1, 5.2); g.rotate(-Math.PI / 2 + 0.12); g.translate(0, 1.5); }
    person(g, S, { ep: epoch, pal, L, night, form, cloth, skin: SKIN[(n * 2 + 1) % 5], hair: form === 'alt' ? '#cfc8c0' : HAIR[(n + 1) % 5], q: stance(pose, f) });
  };
  const rim = L ? L.cut : tone(night ? pal.night : CLOTH[epoch][n % 5], pal.shade, 0.72);
  e = cutout(12, 18, scale, draw, [[rim, 0.4]], (c, S) => (pose === 'sleep' ? groundShadow(c, S, pal, 0.6, 5, 9.5, 3.2, 0.42) : groundShadow(c, S, pal, 1.8, 6.7, 5.2 * child, 2, 0.5)));
  const put = e.put; e.put = (c, x, y, k = 1, flip = false) => { if (!flip) return put(c, x, y, k); c.save(); c.translate(x, y); c.scale(-1, 1); put(c, 0, 0, k); c.restore(); };
  return sprites.set(key, e);
}
export const clearFigures = () => sprites.clear();
export const figureMemory = () => sprites.px * 4;
// Gestalt einer Person aus einer Zahl: vor allem Erwachsene, dazu Kinder, Alte, Arbeiter
export const variantOf = (seed) => { const h = hash2(seed, 5, 17), base = h < 0.32 ? 0 : h < 0.62 ? 1 : h < 0.74 ? 2 : h < 0.85 ? 3 : 4; return base + 5 * Math.floor(hash2(seed, 6, 17) * 3); };
