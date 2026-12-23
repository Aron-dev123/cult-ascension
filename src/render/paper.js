// Papierwerkzeuge: Fasertexturen, Bögen mit Kante und weichem Schatten, gebackene Bildchen.
// Alles hier wird einmal in Zwischenflächen gerendert; pro Bild wird nur kopiert.
import { hash2 } from '../core/rng.js';
import { tone, rgba } from './palette.js';

export const TAU = Math.PI * 2;

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Bild mit Ursprung in der Mitte backen: draw(ctx) zeichnet in Welteinheiten um (0, 0)
export function bake(hw, hh, scale, draw) {
  const cv = makeCanvas(hw * 2 * scale, hh * 2 * scale);
  const ctx = cv.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, hw * scale, hh * scale);
  draw(ctx, scale);
  return { cv, hw, hh, put(c, x, y, k = 1) { c.drawImage(cv, x - hw * k, y - hh * k, hw * 2 * k, hh * 2 * k); } };
}

// ---------- Papiersorten als kachelbare Muster ----------
const T = 256;
function grain(g, seed, lo, hi, amp) {
  const img = g.createImageData(T, T);
  const lat = (i, j, P) => hash2(seed + P, ((i % P) + P) % P, ((j % P) + P) % P);
  const vn = (x, y, P) => {
    const u = x / T * P, v = y / T * P, i = Math.floor(u), j = Math.floor(v);
    const fx = u - i, fy = v - j, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const p = lat(i, j, P), q = lat(i + 1, j, P), r = lat(i, j + 1, P), s = lat(i + 1, j + 1, P);
    return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
  };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const v = vn(x, y, lo) * 0.45 + vn(x, y, hi) * 0.35 + hash2(seed + 9, x, y) * 0.2 - 0.5;
    const o = (y * T + x) * 4, w = v > 0 ? 255 : 0;
    img.data[o] = w; img.data[o + 1] = w; img.data[o + 2] = v > 0 ? 250 : 20;
    img.data[o + 3] = Math.min(255, Math.abs(v) * amp * 255);
  }
  g.putImageData(img, 0, 0);
}
const wrapped = (g, draw) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { g.save(); g.translate(dx, dy); draw(); g.restore(); } };

const MAKERS = {
  // Handgeschöpftes Faserpapier: lange Fasern, Rindenstückchen
  faser(g) {
    grain(g, 11, 12, 48, 0.2);
    g.lineCap = 'round';
    for (let k = 0; k < 110; k++) {
      const x = hash2(1, k, 0) * T, y = hash2(1, k, 1) * T, a = hash2(1, k, 2) * TAU, l = 12 + hash2(1, k, 3) * 40, b = (hash2(1, k, 4) - 0.5) * 22;
      const light = hash2(1, k, 5) < 0.6;
      wrapped(g, () => {
        g.strokeStyle = light ? 'rgba(255,250,238,0.4)' : 'rgba(90,62,46,0.13)';
        g.lineWidth = 0.7 + hash2(1, k, 6) * 0.9;
        g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * b, y + Math.sin(a) * l / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      });
    }
    for (let k = 0; k < 46; k++) {
      g.fillStyle = `rgba(74,48,36,${0.08 + hash2(2, k, 3) * 0.16})`;
      g.beginPath(); g.ellipse(hash2(2, k, 0) * T, hash2(2, k, 1) * T, 0.8 + hash2(2, k, 2) * 2.2, 0.8, hash2(2, k, 4) * TAU, 0, TAU); g.fill();
    }
  },
  // Büttenpapier: feine Rippung mit Kettlinien
  buetten(g) {
    grain(g, 21, 8, 64, 0.2);
    for (let y = 0; y < T; y += 4) { g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(0, y, T, 1.4); g.fillStyle = 'rgba(50,50,90,0.055)'; g.fillRect(0, y + 2, T, 1.2); }
    for (let x = 0; x < T; x += 64) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, 0, 1.6, T); g.fillStyle = 'rgba(50,50,90,0.09)'; g.fillRect(x + 2, 0, 1.4, T); }
  },
  // Wellpappe: Wellen unter der Decklage
  wellpappe(g) {
    grain(g, 31, 16, 64, 0.2);
    for (let x = 0; x < T; x += 16) {
      const l = g.createLinearGradient(x, 0, x + 16, 0);
      l.addColorStop(0, 'rgba(60,38,20,0.20)'); l.addColorStop(0.35, 'rgba(255,240,210,0.20)'); l.addColorStop(0.7, 'rgba(255,240,210,0.02)'); l.addColorStop(1, 'rgba(60,38,20,0.20)');
      g.fillStyle = l; g.fillRect(x, 0, 16, T);
    }
  },
  // Blaupause: Raster und Hilfslinien
  blaupause(g) {
    grain(g, 41, 8, 32, 0.12);
    g.strokeStyle = 'rgba(235,248,255,0.2)'; g.lineWidth = 1;
    for (let k = 0; k < T; k += 32) { g.beginPath(); g.moveTo(k + 0.5, 0); g.lineTo(k + 0.5, T); g.moveTo(0, k + 0.5); g.lineTo(T, k + 0.5); g.stroke(); }
    g.strokeStyle = 'rgba(235,248,255,0.4)'; g.beginPath(); g.moveTo(0.5, 0); g.lineTo(0.5, T); g.moveTo(0, 0.5); g.lineTo(T, 0.5); g.stroke();
  },
  // Zeitungsdruck: Spalten mit Zeilen, Bild als Raster
  zeitung(g) {
    grain(g, 51, 8, 64, 0.16);
    g.fillStyle = 'rgba(30,34,50,0.2)';
    for (let c = 0; c < 4; c++) for (let y = 6; y < T; y += 8) {
      if (hash2(5, c, y) < 0.1) continue;
      let x = c * 64 + 5; const end = c * 64 + 58 - (hash2(6, c, y) < 0.18 ? 24 : 0);
      while (x < end) { const w = Math.min(end - x, 4 + hash2(7, x | 0, y) * 13); g.fillRect(x, y, w, 2.6); x += w + 3; }
    }
  },
  // Rasterfolie: Halbtonpunkte
  raster(g) {
    grain(g, 61, 8, 32, 0.12);
    g.fillStyle = 'rgba(20,50,50,0.2)';
    for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + (j % 2) * 8, j * 8, 1.6 + Math.sin(j / 32 * TAU) * 1.1, 0, TAU); g.fill(); }
  },
  // Große, weiche Flecken gegen tote Flächen
  wolken(g) { grain(g, 71, 3, 7, 0.62); },
};
const texCache = new Map();
export function texture(ctx, kind, unit = 0.5) {
  const key = kind + unit;
  let p = texCache.get(key);
  if (!p) {
    const c = makeCanvas(T, T);
    MAKERS[kind](c.getContext('2d'));
    p = ctx.createPattern(c, 'repeat');
    p.setTransform(new DOMMatrix().scale(unit));
    texCache.set(key, p);
  }
  return p;
}

// ---------- Schatten (nur beim Backen) ----------
export function shadow(ctx, S, dx, dy, blur, color, a) {
  ctx.shadowColor = rgba(color, a); ctx.shadowBlur = blur * S; ctx.shadowOffsetX = dx * S; ctx.shadowOffsetY = dy * S;
}
export function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; }

// Weicher Schlagschatten großer Pfade: in Viertelauflösung gemalt und vergrößert, rund viermal so
// schnell wie shadowBlur auf voller Fläche. Kasten (x0, y0, w, h) in Welteinheiten, ctx in Weltkoordinaten.
let soft = null;
export function castShadow(ctx, S, path, dx, dy, blur, color, a, x0, y0, w, h) {
  const q = S / 4, W = Math.ceil(w * q) + 2, H = Math.ceil(h * q) + 2, far = 6000;
  if (!soft || soft.width < W || soft.height < H) soft = makeCanvas(Math.max(W, soft?.width || 0), Math.max(H, soft?.height || 0));
  const g = soft.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  // der Pfad liegt links außerhalb, nur sein Schatten fällt in die Fläche
  g.setTransform(q, 0, 0, q, -(x0 + far) * q + 1, -y0 * q + 1); shadow(g, q, dx + far, dy, blur, color, a);
  g.fillStyle = '#000'; g.fill(path); noShadow(g);
  ctx.drawImage(soft, 0, 0, W, H, x0 - 1 / q, y0 - 1 / q, W / q, H / q);
}

// Ein ausgeschnittenes Papierteil: Schlagschatten, dunkle Schnittkante unten rechts,
// helle Kante oben links, Fläche. path = Path2D.
export function piece(ctx, S, path, color, { lift = 2, shade = '#2b2436', a = 0.42, edge = 0.45, light = null, dark = null, tex = null } = {}) {
  if (lift > 0) { shadow(ctx, S, lift * 0.6, lift * 0.95, lift * 1.5 + 0.8, shade, a); ctx.fillStyle = color; ctx.fill(path); noShadow(ctx); }
  ctx.save(); ctx.translate(edge, edge * 1.35); ctx.fillStyle = dark ?? tone(color, shade, 0.5); ctx.fill(path); ctx.restore();
  ctx.fillStyle = light ?? tone(color, '#fffdf6', 0.62); ctx.fill(path);
  ctx.save(); ctx.clip(path); ctx.translate(edge, edge * 1.2); ctx.fillStyle = color; ctx.fill(path);
  if (tex) { ctx.fillStyle = tex; ctx.fill(path); }
  ctx.restore();
}

export const P = (draw) => { const p = new Path2D(); draw(p); return p; };
export function poly(p, pts) { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }

// Unregelmäßiger Kreis (gerissen/geschnitten), stabil je seed
export function blobPath(x, y, r, seed, n = 14, j = 0.06) {
  const p = new Path2D(), pts = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, rr = r * (1 - j + 2 * j * hash2(seed, k, 77)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  for (let k = 0; k < n; k++) { const a = pts[k], b = pts[(k + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (k) p.quadraticCurveTo(a[0], a[1], mx, my); else p.moveTo((pts[n - 1][0] + a[0]) / 2, (pts[n - 1][1] + a[1]) / 2), p.quadraticCurveTo(a[0], a[1], mx, my); }
  p.closePath();
  return p;
}

export function rectPath(x, y, w, h, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return P((p) => poly(p, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c])));
}
