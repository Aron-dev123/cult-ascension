// Bäume, Steine und Kleinkram als aufgestellte Papierteile von oben, einmal je Epoche gebacken.
// Bäume gibt es in fünf Fassungen: Frühling, Sommer, Herbst, Spätherbst und verschneit. Alle haben denselben
// Umriss, damit eine neue Fassung die alte in der Übersicht genau überdeckt.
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

const RUST = ['#b3925f', '#a9805f', '#bba56c', '#94926a'], TURN = [(c) => tone(c, '#c6d19c', 0.36), (c) => c, (c, v) => tone(c, RUST[(v * 7 + (v >> 2)) % 4], 0.74), (c, v) => tone(tone(c, RUST[v % 4], 0.4), '#b9b8ae', 0.5), (c) => tone(c, '#7f8b93', 0.34)];
export const SNOWY = 4;
export const treeSprites = (epoch, stage = 1) => once(`t${epoch}${stage}`, () => {
  const pal = PALETTES[epoch], out = [];
  for (let v = 0; v < 12; v++) {
    const col = TURN[stage](pal.trees[v % 4], v), seed = v * 1.37 + 0.4, r = 14;
    out.push(bake(26, 26, S, (c, sc) => {
      if (epoch === 'stamm') { if (v % 3 === 0) stack(c, sc, r, col, pal, seed); else if (v % 3 === 1) rosette(c, sc, r, 9 + (v % 4), col, pal, seed); else leafStar(c, sc, r * 1.12, 7, col, pal, seed); }
      else if (epoch === 'mittel') stack(c, sc, r, col, pal, seed, v % 2 ? 'stern' : 'bogen');
      else if (v % 4 === 3) rosette(c, sc, r, 12, col, pal, seed, 'zack'); else slotTree(c, sc, r * 0.92, col, pal, seed);
      if (stage === 0 && v % 3 === 1) blossom(c, seed, r, ['#ecd3c8', '#f1e8d2'][v % 2]);   // Blütentupfer, klein und ungleich, damit sie nie wie ein Lochmuster aussehen
      if (stage === SNOWY) { // Schneehaube aus Seidenpapier, liegt nur auf dem Baum
        c.globalCompositeOperation = 'source-atop'; const cap = blobPath(-2, -3, r * 0.74, v + 60, 10, 0.2); shadow(c, sc, 1.2, 1.8, 2.2, pal.shade, 0.5); c.fillStyle = '#f3f6f8'; c.fill(cap); noShadow(c); c.fillStyle = rgba('#c3d0dc', 0.7); c.save(); c.clip(cap); c.fill(blobPath(3, 4, r * 0.6, v + 61, 9, 0.2)); c.restore(); c.globalCompositeOperation = 'source-over';
      }
    }));
  }
  return out;
});
function blossom(c, seed, r, col, n = 17) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; for (let k = 0; k < n; k++) { const a = k * 2.4 + seed, d = r * (0.3 + 0.62 * hash2(k, seed * 9, 5)), q = 0.55 + hash2(k, seed * 9, 6) * 0.55; c.beginPath(); c.ellipse(Math.cos(a) * d - 1, Math.sin(a) * d - 1.4, q * 1.3, q, a, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over'; }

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
      else { piece(c, sc, P((p) => p.arc(0, 0, 3.2, 0, TAU)), v % 4 ? '#bdaea4' : '#a3a9ae', o); c.fillStyle = pal.paper; c.beginPath(); c.arc(0, 0, 1.2, 0, TAU); c.fill(); }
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

// Nur ganz nah zu sehen: Blüten und Pilze, in der Neuzeit Zeitungsblätter, Dosen und verlorene Becher
export const tinySprites = (epoch) => once('k' + epoch, () => {
  const pal = PALETTES[epoch];
  return Array.from({ length: 12 }, (_, v) => bake(8, 8, 4, (c, sc) => {
    const o = { lift: 0.9, shade: pal.shade, a: 0.42, edge: 0.22 }, box = (x, y, w, h) => P((p) => p.rect(x, y, w, h));
    if (epoch === 'neu' && v < 8) {
      c.rotate(v * 0.9);
      if (v % 4 === 0) { piece(c, sc, P((p) => poly(p, [[-5, -3], [0.4, -3.6], [5, -2.6], [4.6, 3], [0, 3.6], [-4.8, 3]])), '#ebe8de', o); c.fillStyle = rgba('#1e2232', 0.42); for (let k = 0; k < 4; k++) { c.fillRect(-4, -1.8 + k * 1.2, 3.4, 0.5); c.fillRect(0.8, -1.8 + k * 1.2, 3.2, 0.5); } c.strokeStyle = rgba(pal.shade, 0.35); c.lineWidth = 0.4; c.beginPath(); c.moveTo(0.2, -3.5); c.lineTo(0, 3.5); c.stroke(); }
      else if (v % 4 === 1) { piece(c, sc, box(-2.4, -1.4, 4.8, 2.8), '#b8bcc4', o); c.fillStyle = '#c98f5a'; c.fillRect(-1.2, -1.2, 2.4, 2.4); }
      else if (v % 4 === 2) { piece(c, sc, P((p) => poly(p, [[-2, -2.6], [2, -2], [1.2, 2.4], [-1.6, 2]])), '#f1ece0', o); piece(c, sc, P((p) => p.ellipse(0, -2.4, 2.2, 0.9, 0.15, 0, TAU)), '#a58d6c', { ...o, lift: 0 }); }
      else { piece(c, sc, box(-3.4, -1.7, 6.8, 3.4), '#e6cf9d', o); c.fillStyle = rgba('#1e2232', 0.5); for (let k = 0; k < 6; k++) c.fillRect(0.4 + k * 0.44, -1, 0.24, 2); }
      return;
    }
    if (v % 4 === 3) { // Pilze
      for (const [x, y, r] of [[-1.8, 0.6, 2.2], [2, 1.6, 1.5]]) { piece(c, sc, box(x - 0.55, y, 1.1, 2.6), '#efe6d6', o); piece(c, sc, P((p) => { p.moveTo(x - r, y + 0.5); p.quadraticCurveTo(x, y - r * 1.9, x + r, y + 0.5); p.closePath(); }), ['#a5786a', '#b59a7c', '#8f8794'][v >> 2], o); c.fillStyle = '#fbf3e4'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, 0.42, 0, TAU); c.arc(x + r * 0.35, y - r * 0.12, 0.34, 0, TAU); c.fill(); }
      return;
    }
    const n = 5 + (v % 3), col = { stamm: ['#f0e2c8', '#d9c2c6', '#e9d3ad'], mittel: ['#f6efe0', '#e6c9cc', '#cfd3ea'], neu: ['#f1ede0', '#d7dce0', '#e5d6c0'] }[epoch][v % 3];
    for (const [x, y, k] of v % 2 ? [[0, 0, 1]] : [[-2.4, 0.8, 0.8], [2.2, -1.2, 0.95]]) { piece(c, sc, P((p) => { for (let q = 0; q < n; q++) { const a = (q / n) * TAU + v; p.moveTo(x + (Math.cos(a) * 1.7 + 1.2) * k, y + Math.sin(a) * 1.7 * k); p.arc(x + Math.cos(a) * 1.7 * k, y + Math.sin(a) * 1.7 * k, 1.2 * k, 0, TAU); } }), col, o); c.fillStyle = tone('#c79a4a', pal.shade, 0.15); c.beginPath(); c.arc(x, y, 0.8 * k, 0, TAU); c.fill(); }
  }));
});

// Schilf am Ufer; in der Neuzeit wechseln Schilf und Poller
export const reedSprites = (epoch) => once('s' + epoch, () => {
  const pal = PALETTES[epoch];
  return Array.from({ length: 6 }, (_, v) => bake(12, 16, S, (c, sc) => {
    const o = { lift: 1.3, shade: pal.shade, a: 0.4, edge: 0.26 }, col = tone(pal.trees[v % 4], '#c8b98a', 0.42);
    if (epoch === 'neu' && v % 2) { for (const x of [-4.4, 4.4]) { piece(c, sc, P((p) => p.rect(x - 1.5, -4, 3, 9)), '#8f939b', o); piece(c, sc, P((p) => p.ellipse(x, -4, 2.1, 1.2, 0, 0, TAU)), '#c9ccd2', { ...o, lift: 0.4 }); } c.strokeStyle = '#c9ccd2'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-4.4, -2); c.quadraticCurveTo(0, 2.4, 4.4, -2); c.stroke(); return; }
    for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 2.1, h = 9 + hash2(v, k, 31) * 7, l = (hash2(v, k, 32) - 0.5) * 5; piece(c, sc, P((p) => { p.moveTo(x - 0.7, 7); p.quadraticCurveTo(x + l * 0.2, 7 - h * 0.6, x + l, 7 - h); p.quadraticCurveTo(x + l * 0.3 + 1, 7 - h * 0.5, x + 0.8, 7); p.closePath(); }), k % 2 ? tone(col, '#fffdf0', 0.3) : col, { ...o, lift: 0.8 }); if (k % 3 === 1) piece(c, sc, P((p) => p.ellipse(x + l, 6 - h, 1.1, 2.6, l * 0.06, 0, TAU)), '#8a6a54', { ...o, lift: 0.6 }); }
  }));
});

// Belag der Wetterlagen: Schneewehen und Trockenrisse, liegen flach auf dem Boden
export const driftSprites = (epoch) => once('w' + epoch, () => Array.from({ length: 4 }, (_, v) => bake(30, 20, 2, (c, sc) => { const pal = PALETTES[epoch], path = epoch === 'neu' ? P((p) => poly(p, [[-22, 2], [-14, -8], [6, -10], [20, -4], [24, 5], [10, 11], [-12, 10]].map(([x, y], k) => [x * (0.8 + hash2(v, k, 41) * 0.35), y * (0.8 + hash2(v, k, 42) * 0.4)]))) : P((p) => { p.addPath(blobPath(0, 0, 19, v + 80, 12, 0.24), new DOMMatrix([1.15, 0, 0, 0.55, 0, 0])); }); piece(c, sc, path, '#f4f7f9', { lift: 1.6, shade: pal.shade, a: 0.3, edge: 0.7, light: '#ffffff', dark: '#b7c5d2' }); })));
export const crackSprites = (epoch) => once('d' + epoch, () => Array.from({ length: 4 }, (_, v) => bake(26, 18, 2.4, (c) => {
  const pal = PALETTES[epoch], arms = 3 + (v % 2); c.lineCap = c.lineJoin = 'round';
  for (const [col, w, d] of [[rgba('#fff4d8', 0.7), 1.5, 0.9], [rgba(pal.shade, 0.55), 1.2, 0]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let k = 0; k < arms; k++) { let a = (k / arms) * TAU + v, x = 0, y = 0; c.moveTo(d, d); for (let q = 0; q < 4; q++) { a += (hash2(v * 9 + k, q, 51) - 0.5) * 1.3; x += Math.cos(a) * 5.6; y += Math.sin(a) * 3.6; c.lineTo(x + d, y + d); if (q === 1) { c.lineTo(x + Math.cos(a + 1.2) * 5 + d, y + Math.sin(a + 1.2) * 3.4 + d); c.moveTo(x + d, y + d); } } } c.stroke(); }
})));
