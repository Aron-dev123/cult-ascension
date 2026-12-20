// Holzschnitt-Werkzeuge (STYLE.md): Tuschekontur, Schraffur-Schatten, geschnitzte Formen.
import { hash2 } from '../core/rng.js';
import { rgba } from './palette.js';

export const TAU = Math.PI * 2;
export const W_BIG = 1.8, W_SMALL = 1.3, W_INNER = 1;

// Schraffur als Muster in Weltgröße (Linienabstand 5, Strich 1,3), je Tuschefarbe einmal
const hatchCache = new Map();
function hatchPattern(ctx, ink) {
  let p = hatchCache.get(ink);
  if (!p) {
    const c = document.createElement('canvas');
    c.width = c.height = 10;
    const g = c.getContext('2d');
    g.strokeStyle = rgba(ink, 0.6); g.lineWidth = 2.6;
    g.beginPath();
    for (let k = -10; k <= 20; k += 5) { g.moveTo(k, 10); g.lineTo(k + 10, 0); }
    g.stroke();
    p = ctx.createPattern(c, 'repeat');
    p.setTransform(new DOMMatrix().scale(0.5));
    hatchCache.set(ink, p);
  }
  return p;
}

// Schatten: path() beschreibt die Fläche, die schraffiert wird
export function hatch(ctx, ink, path) {
  ctx.fillStyle = hatchPattern(ctx, ink);
  ctx.beginPath(); path(); ctx.fill();
}

// Fläche füllen und mit Tusche umranden
export function solid(ctx, fill, ink, w, path) {
  ctx.beginPath(); path();
  ctx.fillStyle = fill; ctx.fill();
  if (w) { ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(); }
}

// Geschnitzter Kreis: unregelmäßiges Vieleck, stabil je seed
export function blob(ctx, x, y, r, seed, n = 10, j = 0.08) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, rr = r * (1 - j + 2 * j * hash2(seed, k, 77));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

// Langer Schatten eines runden Körpers, nach rechts unten
export function capsule(ctx, x, y, r, len) {
  const d = len * Math.SQRT1_2;
  ctx.moveTo(x + d + Math.cos(-Math.PI / 4) * r, y + d + Math.sin(-Math.PI / 4) * r);
  ctx.arc(x + d, y + d, r, -Math.PI / 4, Math.PI * 0.75);
  ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 1.75);
  ctx.closePath();
}

// Gedrehtes Rechteck um (x, y)
export function rect(ctx, x, y, w, h, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  pts.forEach(([px, py], i) => {
    const X = x + px * c - py * s, Y = y + px * s + py * c;
    if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
  });
  ctx.closePath();
}

// Doppelstrich: Tusche-Unterlage, darauf Farbe (Ringe, Strahlen, Bänder)
// pad = Breite des Tusche-Rands (beide Seiten zusammen) in Welteinheiten; beim
// Herauszoomen mit 1/zoom übergeben, damit der Rand am Bildschirm sichtbar bleibt.
export function inkStroke(ctx, ink, color, w, path, pad = 2.4) {
  ctx.beginPath(); path();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = ink; ctx.lineWidth = w + pad; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
