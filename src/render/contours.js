// Höhenlinien als geschlossene Papierkanten: Marching Squares über ein Raster, dann je
// Epoche geformt (Stamm gerissen, Mittelalter mit der Schere, Neuzeit mit dem Laser).
import { hash2 } from '../core/rng.js';

// Liefert Vielecke mit der hohen Seite links der Laufrichtung. snap = Kantenmitten (45°-Schnitte)
function contour(f, n, cell, level, snap) {
  const next = new Int32Array(n * n * 2).fill(-1), starts = [];
  const seg = (a, b) => { next[a] = b; starts.push(a); };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const o = j * n + i;
    const tl = f[o] >= level, tr = f[o + 1] >= level, bl = f[o + n] >= level, br = f[o + n + 1] >= level;
    const c = (tl ? 1 : 0) | (tr ? 2 : 0) | (br ? 4 : 0) | (bl ? 8 : 0);
    if (c === 0 || c === 15) continue;
    const Tp = o * 2, B = (o + n) * 2, L = o * 2 + 1, R = (o + 1) * 2 + 1;
    const mid = c === 5 || c === 10 ? (f[o] + f[o + 1] + f[o + n] + f[o + n + 1]) / 4 >= level : false;
    switch (c) {
      case 1: seg(L, Tp); break; case 2: seg(Tp, R); break; case 4: seg(R, B); break; case 8: seg(B, L); break;
      case 3: seg(L, R); break; case 6: seg(Tp, B); break; case 12: seg(R, L); break; case 9: seg(B, Tp); break;
      case 14: seg(Tp, L); break; case 13: seg(R, Tp); break; case 11: seg(B, R); break; case 7: seg(L, B); break;
      case 5: if (mid) { seg(R, Tp); seg(L, B); } else { seg(L, Tp); seg(R, B); } break;
      case 10: if (mid) { seg(Tp, L); seg(B, R); } else { seg(Tp, R); seg(B, L); } break;
    }
  }
  const at = (e) => {
    const o = e >> 1, i = o % n, j = (o / n) | 0, v = e & 1, o2 = v ? o + n : o + 1;
    const t = snap ? 0.5 : Math.max(0.02, Math.min(0.98, (level - f[o]) / (f[o2] - f[o])));
    return v ? [i * cell, (j + t) * cell] : [(i + t) * cell, j * cell];
  };
  const out = [];
  for (const s of starts) {
    if (next[s] < 0) continue;
    const pts = [];
    let e = s;
    while (next[e] >= 0) { pts.push(at(e)); const m = next[e]; next[e] = -1; e = m; }
    if (pts.length > 3) out.push(pts);
  }
  return out;
}

function area(p) { let a = 0; for (let k = 0, m = p.length - 1; k < p.length; m = k++) a += p[m][0] * p[k][1] - p[k][0] * p[m][1]; return a / 2; }

function resample(p, step) {
  const out = []; let carry = 0;
  for (let k = 0; k < p.length; k++) {
    const a = p[k], b = p[(k + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = carry;
    while (d < l) { const t = d / l; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); d += step; }
    carry = d - l;
  }
  return out;
}
function chaikin(p) {
  const out = [];
  for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
  return out;
}
function mergeLines(p) {
  return p.filter((b, k) => { const a = p[(k + p.length - 1) % p.length], c = p[(k + 1) % p.length]; return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-3; });
}

const vnoise = (s, x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = hash2(s, i, j), b = hash2(s, i + 1, j), c = hash2(s, i, j + 1), d = hash2(s, i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

// Ein Bogen: Außenkante (Papierkern) und Innenkante (Deckfläche) je Vieleck
export function cutSheets(f, n, cell, level, epoch, seed) {
  const out = [];
  for (let p of contour(f, n, cell, level, epoch === 'neu')) {
    if (Math.abs(area(p)) < 900) continue;
    if (epoch === 'stamm') p = resample(p, 6);
    else if (epoch === 'mittel') p = chaikin(chaikin(p));
    else p = mergeLines(p);
    const m = p.length, o = new Float32Array(m * 2), i = new Float32Array(m * 2);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k < m; k++) {
      const a = p[(k + m - 1) % m], b = p[k], c = p[(k + 1) % m];
      let nx, ny, inset;
      if (epoch === 'neu') {
        // Gehrung: beide Kanten gleich weit nach innen
        const u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
        const n1 = [-(b[1] - a[1]) / u, (b[0] - a[0]) / u], n2 = [-(c[1] - b[1]) / v, (c[0] - b[0]) / v];
        const q = 1 + n1[0] * n2[0] + n1[1] * n2[1];
        nx = (n1[0] + n2[0]) / q; ny = (n1[1] + n2[1]) / q; inset = 1.5;
      } else {
        const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1;
        nx = -dy / l; ny = dx / l; inset = 1;
      }
      let ox = b[0], oy = b[1];
      if (epoch === 'stamm') {
        const d = (vnoise(seed, ox / 13, oy / 13) - 0.5) * 6 + (hash2(seed + 1, ox * 3, oy * 3) - 0.5) * 1.8;
        ox += nx * d; oy += ny * d;
        inset = 0.7 + vnoise(seed + 7, ox / 8, oy / 8) * 2.9;
      }
      o[k * 2] = ox; o[k * 2 + 1] = oy; i[k * 2] = ox - nx * inset; i[k * 2 + 1] = oy - ny * inset;
      if (ox < x0) x0 = ox; if (ox > x1) x1 = ox; if (oy < y0) y0 = oy; if (oy > y1) y1 = oy;
    }
    out.push({ o, i, x0, y0, x1, y1 });
  }
  return out;
}

// Vieleck in einen Pfad; Punkte, die auf derselben Seite außerhalb des Kastens liegen, entfallen.
// Liefert true, wenn die Kante den Kasten berühren könnte.
function trace(path, a, bx) {
  let prev = -1, px = 0, py = 0, pend = false, edge = false;
  for (let k = 0; k < a.length; k += 2) {
    const x = a[k], y = a[k + 1], s = x < bx[0] ? 1 : x > bx[2] ? 2 : y < bx[1] ? 3 : y > bx[3] ? 4 : 0;
    if (!s || (k && prev && s !== prev)) edge = true;
    if (!k) path.moveTo(x, y);
    else if (s && s === prev) { px = x; py = y; pend = true; continue; }
    else { if (pend) { path.lineTo(px, py); pend = false; } path.lineTo(x, y); }
    prev = s;
  }
  if (pend) path.lineTo(px, py);
  path.closePath();
  return edge;
}

// Pfade eines Bogens für einen Ausschnitt; null, wenn er dort nicht vorkommt
export function sheetPaths(polys, x0, y0, x1, y1) {
  const outer = new Path2D(), inner = new Path2D(), box = [x0, y0, x1, y1];
  let any = false, edge = false;
  for (const p of polys) {
    if (p.x1 < x0 || p.x0 > x1 || p.y1 < y0 || p.y0 > y1) continue;
    edge = trace(outer, p.o, box) || edge; trace(inner, p.i, box);
    any = true;
  }
  return any ? { outer, inner, edge } : null;
}
