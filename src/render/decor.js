// Bäume und Steine als aufgestellte Papierteile von oben, einmal je Epoche gebacken.
import { hash2 } from '../core/rng.js';
import { PALETTES, tone, rgba } from './palette.js';
import { TAU, bake, piece, P, poly, blobPath, shadow, noShadow, texture } from './paper.js';

const S = 3;
const ang = (a) => (1 + Math.cos(a - Math.PI * 1.25)) / 2;  // 1 = zum Licht (oben links)

// Plissee-Rosette: gefaltete Fächerscheibe, jede Falte hell/dunkel
function rosette(ctx, sc, r, folds, col, pal, seed, edge) {
  const tip = (k) => r * (edge === 'zack' ? (k % 2 ? 0.86 : 1) : 1 - 0.07 * hash2(seed, k, 3));
  const pts = []; for (let k = 0; k < folds * 2; k++) { const a = (k / (folds * 2)) * TAU + seed; pts.push([Math.cos(a) * tip(k), Math.sin(a) * tip(k)]); }
  const path = P((p) => poly(p, pts));
  piece(ctx, sc, path, col, { lift: r * 0.34, shade: pal.shade, a: 0.5 });
  for (let k = 0; k < folds * 2; k++) {
    const a = ((k + 0.5) / (folds * 2)) * TAU + seed, up = k % 2 ? 1 : -1;
    const l = ang(a + up * 1.2);
    ctx.fillStyle = l > 0.5 ? rgba('#fffdf0', (l - 0.5) * 0.75) : rgba(pal.shade, (0.5 - l) * 0.85);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...pts[k]); ctx.lineTo(...pts[(k + 1) % pts.length]); ctx.closePath(); ctx.fill();
  }
}

// Blattstern: einzeln gefaltete Blätter, Mittelfalz
function leafStar(ctx, sc, r, n, col, pal, seed) {
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < n; k++) {
    const a = ((k + ring * 0.5) / n) * TAU + seed, l = r * (ring ? 0.68 : 1) * (0.9 + hash2(seed * 97, k, ring) * 0.16), w = l * 0.3;
    const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [ca * u - sa * v, sa * u + ca * v];
    const c = tone(col, ring ? '#fffdf0' : pal.shade, ring ? 0.16 : 0.1);
    const leaf = P((p) => { p.moveTo(0, 0); p.quadraticCurveTo(...at(l * 0.5, -w * 1.25), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.5, w * 1.25), 0, 0); });
    piece(ctx, sc, leaf, c, { lift: ring ? 1.6 : r * 0.3, shade: pal.shade, a: 0.42, edge: 0.35 });
    ctx.fillStyle = Math.sin(a - Math.PI * 1.25) > 0 ? rgba(pal.shade, 0.2) : rgba('#fffdf0', 0.3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(...at(l * 0.5, -w * 1.25), ...at(l, 0)); ctx.closePath(); ctx.fill();
  }
}

// Schichtbaum: gestapelte Scheiben, nach oben heller
function stack(ctx, sc, r, col, pal, seed, shape) {
  [1, 0.7, 0.4].forEach((k, i) => {
    const c = tone(col, i ? '#fffdf0' : pal.shade, i ? i * 0.15 : 0.12), rr = r * k;
    let path;
    if (shape === 'stern') path = P((p) => poly(p, Array.from({ length: 16 }, (_, q) => { const a = (q / 16) * TAU + seed + i * 0.2, d = rr * (q % 2 ? 0.66 : 1.05); return [Math.cos(a) * d - i, Math.sin(a) * d - i * 1.4]; })));
    else if (shape === 'bogen') path = P((p) => { for (let q = 0; q < 9; q++) { const a = (q / 9) * TAU + seed + i * 0.35; p.moveTo(-i, -i * 1.4); p.arc(-i + Math.cos(a) * rr * 0.68, -i * 1.4 + Math.sin(a) * rr * 0.68, rr * 0.34, 0, TAU); } p.moveTo(-i + rr * 0.8, -i * 1.4); p.arc(-i, -i * 1.4, rr * 0.8, 0, TAU); });
    else path = blobPath(-i, -i * 1.4, rr, seed * 31 + i, 11, 0.12);
    piece(ctx, sc, path, c, { lift: i ? 1.8 : r * 0.32, shade: pal.shade, a: 0.48 });
  });
}

// Steckbaum: zwei Kartonscheiben über Kreuz auf runder Grundplatte
function slotTree(ctx, sc, r, col, pal, seed) {
  piece(ctx, sc, P((p) => p.arc(0, 0, r, 0, TAU)), tone(col, pal.shade, 0.14), { lift: 1.4, shade: pal.shade });
  ctx.fillStyle = texture(ctx, 'raster', 0.35); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  for (let k = 0; k < 3; k++) {
    const a = seed + (k / 3) * Math.PI, c = Math.cos(a) * r * 1.08, s = Math.sin(a) * r * 1.08;
    shadow(ctx, sc, r * 0.28, r * 0.42, 2.2, pal.shade, 0.5);
    ctx.lineCap = 'butt'; ctx.strokeStyle = tone(col, pal.shade, 0.35); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-c, -s); ctx.lineTo(c, s); ctx.stroke(); noShadow(ctx);
    ctx.strokeStyle = tone(col, '#fffdf0', 0.62); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-c - 0.3, -s - 0.4); ctx.lineTo(c - 0.3, s - 0.4); ctx.stroke();
  }
}

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

export const treeSprites = (epoch) => once('t' + epoch, () => {
  const pal = PALETTES[epoch], out = [];
  for (let v = 0; v < 12; v++) {
    const col = pal.trees[v % 4], seed = v * 1.37 + 0.4, r = 14;
    out.push(bake(26, 26, S, (c, sc) => {
      if (epoch === 'stamm') { if (v % 3 === 0) stack(c, sc, r, col, pal, seed); else if (v % 3 === 1) rosette(c, sc, r, 9 + (v % 4), col, pal, seed); else leafStar(c, sc, r * 1.12, 7, col, pal, seed); }
      else if (epoch === 'mittel') stack(c, sc, r, col, pal, seed, v % 2 ? 'stern' : 'bogen');
      else if (v % 4 === 3) rosette(c, sc, r, 12, col, pal, seed, 'zack'); else slotTree(c, sc, r * 0.92, col, pal, seed);
    }));
  }
  return out;
});

export const rockSprites = (epoch) => once('r' + epoch, () => {
  const pal = PALETTES[epoch];
  return Array.from({ length: 6 }, (_, v) => bake(18, 18, S, (c, sc) => {
    const n = epoch === 'neu' ? 4 : 5 + (v % 3), pts = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + v, r = 9 * (0.75 + hash2(v, k, 5) * 0.35); pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.85]); }
    piece(c, sc, P((p) => poly(p, pts)), pal.rock, { lift: 3.4, shade: pal.shade, a: 0.5 });
    const top = [-1.8, -2.4];
    pts.forEach((a, k) => {
      const b = pts[(k + 1) % n], l = ang(Math.atan2(a[1] + b[1], a[0] + b[0]));
      c.fillStyle = l > 0.45 ? rgba('#fffdf6', (l - 0.4) * 0.8) : rgba(pal.shade, (0.5 - l) * 0.7);
      c.beginPath(); c.moveTo(...top); c.lineTo(...a); c.lineTo(...b); c.closePath(); c.fill();
    });
  }));
});

// Kleine Aufsteller: Grasfächer, Stoppeln und Blüten, in der Neuzeit Schachteln und Marken
export const tuftSprites = (epoch) => once('g' + epoch, () => {
  const pal = PALETTES[epoch];
  return Array.from({ length: 8 }, (_, v) => bake(12, 12, S, (c, sc) => {
    const o = { lift: 1.5, shade: pal.shade, a: 0.42, edge: 0.28 };
    if (epoch === 'neu') {
      if (v % 2) { piece(c, sc, P((p) => p.rect(-4, -2.6, 8, 5.2)), v % 4 === 1 ? '#c79f6c' : '#e7e3d8', { ...o, lift: 2.6 }); c.strokeStyle = rgba(pal.shade, 0.4); c.lineWidth = 0.7; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, 0); c.stroke(); }
      else { piece(c, sc, P((p) => p.arc(0, 0, 3.2, 0, TAU)), v % 4 ? '#d9a08c' : '#6f9cc0', o); c.fillStyle = pal.paper; c.beginPath(); c.arc(0, 0, 1.2, 0, TAU); c.fill(); }
      return;
    }
    if (v % 4 === 3) { // Blüte
      const n = 5 + (v % 3), col = epoch === 'stamm' ? '#efe3d0' : ['#e9c9c0', '#f4efe2'][v % 2];
      piece(c, sc, P((p) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU; p.moveTo(Math.cos(a) * 2.4 + 1.8, Math.sin(a) * 2.4); p.arc(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 1.8, 0, TAU); } }), col, o);
      c.fillStyle = tone(col, pal.shade, 0.45); c.beginPath(); c.arc(0.2, 0.2, 1.1, 0, TAU); c.fill(); return;
    }
    const n = 3 + (v % 3), col = tone(pal.trees[v % 4], pal.land0, 0.3);
    for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.44, l = 8 - Math.abs(k - (n - 1) / 2) * 1.3, x = Math.cos(a) * l, y = Math.sin(a) * l + 3; piece(c, sc, P((p) => { p.moveTo(-1.1, 3); p.quadraticCurveTo(x * 0.5 - 1.6, y * 0.4, x, y); p.quadraticCurveTo(x * 0.5 + 1.6, y * 0.4, 1.1, 3); p.closePath(); }), k % 2 ? tone(col, '#fffdf0', 0.3) : col, o); }
  }));
});

// Tiere und Fahrzeuge als Faltfiguren: Antilopen, Schafe, Pappautos
export const beastSprites = (epoch) => once('a' + epoch, () => {
  const pal = PALETTES[epoch];
  return Array.from({ length: 6 }, (_, v) => bake(15, 14, S, (c, sc) => {
    const f = v % 2 ? -1 : 1, o = { lift: 1.2, shade: pal.shade, a: 0.45, edge: 0.32 }, X = (pts) => P((p) => poly(p, pts.map(([x, y]) => [x * f, y])));
    c.fillStyle = rgba(pal.shade, 0.34); shadow(c, sc, 0, 0, 2, pal.shade, 0.4); c.beginPath(); c.ellipse(2.4, 7.2, 8, 2.2, 0.12, 0, TAU); c.fill(); noShadow(c);
    if (epoch === 'stamm') {
      const col = ['#b98d63', '#a77c58', '#caa27a'][v % 3], dk = tone(col, pal.shade, 0.34);
      for (const [x, d] of [[-4.4, dk], [3.2, dk], [-5.6, col], [4.4, col]]) piece(c, sc, X([[x - 0.9, 0], [x + 0.9, 0], [x + 0.5, 7], [x - 0.4, 7]]), d, { ...o, lift: 0 });
      piece(c, sc, X([[-7, -2.6], [-4, -4.6], [3.4, -3.8], [6, -1.4], [4.8, 1.6], [-5.6, 1.8]]), col, o);
      c.fillStyle = rgba('#fff8e8', 0.4); c.fill(X([[-6.4, -2.4], [-4, -4.2], [3.4, -3.4], [5.4, -1.6]]));
      piece(c, sc, X([[3.2, -3.4], [7, -8.6], [9, -7.2], [6, -0.8]]), col, { ...o, lift: 0.6 }); piece(c, sc, X([[6.4, -9.4], [9, -9.6], [12.4, -6.6], [11, -5.6], [8, -6.4]]), tone(col, '#fff8e8', 0.25), { ...o, lift: 0.6 });
      c.strokeStyle = pal.shade; c.lineWidth = 0.9; c.lineCap = 'round'; for (const d of [0, 1.4]) { c.beginPath(); c.moveTo((7 + d) * f, -9.4); c.quadraticCurveTo((5.4 + d) * f, -12, (7.4 + d) * f, -13.2); c.stroke(); }
    } else if (epoch === 'mittel') {
      const wool = v % 3 === 2 ? '#8d8794' : '#f7f2e8';
      for (const x of [-3.4, 3]) piece(c, sc, X([[x - 0.8, 2], [x + 0.8, 2], [x + 0.6, 7], [x - 0.6, 7]]), '#4d4658', { ...o, lift: 0 });
      piece(c, sc, P((p) => { for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; p.moveTo(Math.cos(a) * 4.4 + 2.6, -0.6 + Math.sin(a) * 2.6); p.arc(Math.cos(a) * 4.4, -0.6 + Math.sin(a) * 2.6, 2.6, 0, TAU); } p.rect(-4, -3, 8, 5); }), wool, o);
      piece(c, sc, X([[5, -4.4], [8.2, -4.2], [9.6, -1], [7.6, 0.6], [5.2, -1]]), '#4d4658', { ...o, lift: 0.8 });
    } else {
      const col = ['#c9604e', '#5d8fb8', '#e6cf9d'][v % 3];
      piece(c, sc, X([[-9, 1], [-8.4, -2.6], [-4.6, -3], [-2.6, -7], [4, -7], [6, -3], [9.2, -2.2], [9.4, 1], [9.4, 4.6], [-9, 4.6]]), col, { ...o, lift: 2 });
      c.fillStyle = '#e9f3f6'; c.fill(X([[-3.4, -3], [-2, -6], [0.4, -6], [0.4, -3]])); c.fill(X([[1.4, -3], [1.4, -6], [3.6, -6], [4.8, -3]]));
      for (const x of [-5.2, 5.2]) { c.fillStyle = '#23252e'; c.beginPath(); c.arc(x, 4.8, 2.3, 0, TAU); c.fill(); c.fillStyle = '#cfd3da'; c.beginPath(); c.arc(x, 4.8, 0.9, 0, TAU); c.fill(); }
    }
  }));
});
