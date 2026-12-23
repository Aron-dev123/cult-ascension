// Kleine Papierstadt für Titelbild und Epochenbilder: Häuser und Bäume in groß.
// Eigene Kopie, damit die Oberfläche nicht am Kartenzeichner hängt.
import { hash2 } from '../core/rng.js';
import { PALETTES, tone, rgba } from '../render/palette.js';
import { TAU, bake, piece, P, poly, blobPath, rectPath, shadow, noShadow, texture } from '../render/paper.js';
import { hole } from '../render/patterns.js';

const nightTone = (pal, c, k = 0.7) => tone(c, pal.night, k);

// ---------- Häuser ----------
const facetShade = (ctx, pal, l, k, dark = pal.shade) => { ctx.fillStyle = l > 0.5 ? rgba('#fffdf2', (l - 0.5) * k) : rgba(dark, (0.5 - l) * k * 1.15); };

// Rundhütte als Aufsteller, schräg von oben: Wand, Tür, zwei bis drei Lagen Strohpapier, Stangen
function hut(ctx, S, pal, h, L, night) {
  const { x, y } = h, r = h.r * 1.02, long = h.v > 0.76;
  const base = L ? L.paper : night ? nightTone(pal, h.v < 0.4 ? pal.house : pal.house2) : h.v < 0.4 ? pal.house : pal.house2;
  const wall = L ? tone(L.dark, L.cut, 0.25) : tone(base, pal.shade, 0.42), w = long ? r * 1.5 : r;
  ctx.save(); ctx.translate(x, y + r * 0.35);
  // Schatten nach rechts unten, Lichtteppich vor der Tür
  ctx.fillStyle = rgba(pal.shade, night ? 0.5 : 0.4); shadow(ctx, S, 0, 0, 3, pal.shade, 0.5);
  ctx.beginPath(); ctx.moveTo(-w * 0.6, r * 0.5); ctx.lineTo(w * 0.7, -r * 0.2); ctx.lineTo(w * 1.55, r * 0.5); ctx.lineTo(w * 0.7, r * 0.75); ctx.fill(); noShadow(ctx);
  const dx = (h.k % 3 - 1) * w * 0.2;
  if (L) { const g = ctx.createLinearGradient(0, r * 0.6, 0, r * 1.3); g.addColorStop(0, rgba(L.core, 0.75)); g.addColorStop(1, rgba(L.warm, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(dx - r * 0.2, r * 0.6); ctx.lineTo(dx + r * 0.2, r * 0.6); ctx.lineTo(dx + r * 0.52, r * 1.3); ctx.lineTo(dx - r * 0.52, r * 1.3); ctx.fill(); }
  const body = P((p) => { p.moveTo(-w * 0.94, -r * 0.4); p.lineTo(-w * 0.88, r * 0.44); p.quadraticCurveTo(0, r * (long ? 0.74 : 0.94), w * 0.88, r * 0.44); p.lineTo(w * 0.94, -r * 0.4); p.closePath(); });
  piece(ctx, S, body, wall, { lift: 0, shade: pal.shade, edge: 0.4 });
  const door = P((p) => { p.moveTo(dx - r * 0.2, r * 0.66); p.lineTo(dx - r * 0.18, r * 0.24); p.quadraticCurveTo(dx, r * 0.02, dx + r * 0.18, r * 0.24); p.lineTo(dx + r * 0.2, r * 0.66); p.closePath(); });
  if (L) shadow(ctx, S, 0, 0, 3.4, L.core, 1); ctx.fillStyle = L ? L.core : rgba('#1c1626', 0.75); ctx.fill(door); noShadow(ctx);
  // Dachlagen von unten nach oben, je Lage gefranst und mit eigenem Schatten
  const top = -r * 1.36, tiers = 2, rw = w * (long ? 1.1 : 1.24), ridge = long ? w * 0.52 : 0;
  for (let q = 0; q < tiers; q++) {
    const t = 1 - q * 0.46, ey = top + (r * 1.12) * t, ex = ridge + (rw - ridge) * t, bow = r * 0.34 * t, n = Math.round((long ? 11 : 7) * (0.45 + t * 0.55));
    const rim = Array.from({ length: n * 2 + 1 }, (_, k) => { const u = 1 - k / n, e = k % 2 ? 1 : 0; return [ex * u, ey + bow * Math.sqrt(Math.max(0, 1 - u * u)) + e * r * 0.07 + (hash2(h.k + q, k, 9) - 0.5) * 0.9]; });
    const cone = P((p) => { p.moveTo(-ridge, top); p.lineTo(ridge, top); rim.forEach((v) => p.lineTo(...v)); p.closePath(); });
    piece(ctx, S, cone, q ? tone(base, L ? L.warm : '#fffdf0', L ? 0.3 : 0.24) : L ? tone(L.paper, L.deep, 0.6) : base, { lift: q ? 1.7 : 2.6, shade: pal.shade, a: 0.55, edge: 0.45, light: L ? L.warm : null, tex: texture(ctx, 'faser', 0.22) });
    ctx.save(); ctx.clip(cone);
    for (let k = 0; k < n * 2; k++) {
      const u = 1 - (k + 0.5) / n, l = 0.5 - u * 0.62 + (k % 2 ? 0.1 : -0.06); facetShade(ctx, pal, 1 - l, L ? 0.95 : 0.95, L ? L.dark : pal.shade);
      ctx.beginPath(); ctx.moveTo(ridge * u, top); ctx.lineTo(...rim[k]); ctx.lineTo(...rim[k + 1]); ctx.closePath(); ctx.fill();
    }
    if (L) { const g = ctx.createLinearGradient(0, ey + bow, 0, ey - r * 0.7); g.addColorStop(0, rgba(L.warm, 0.55)); g.addColorStop(1, rgba(L.warm, 0)); ctx.fillStyle = g; ctx.fillRect(-w * 1.4, top, w * 2.8, r * 2.6); }
    ctx.restore();
    { // Schlitzreihe unter der Traufe
      if (q) continue; const cuts = new Path2D(), m = long ? 4 : 3; for (let k = 0; k <= m; k++) { const u = (k / m - 0.5) * 1.35; hole(cuts, 'schlitz', ex * u * 0.82, ey + bow * 0.62 * Math.sqrt(1 - u * u) - r * 0.24, r * 0.1, Math.PI / 2 - u * 0.5); }
      ctx.fillStyle = L ? L.cut : rgba(pal.shade, 0.4); ctx.save(); ctx.translate(-0.3, -0.45); ctx.fill(cuts); ctx.restore(); ctx.fillStyle = L ? '#ffffff' : rgba(pal.shade, 0.3); ctx.fill(cuts);
    }
  }
  const wood = night && !L ? nightTone(pal, '#5d4638') : '#5d4638'; ctx.lineCap = 'round'; ctx.strokeStyle = wood; ctx.lineWidth = 1.5;
  for (const px of long ? [-ridge, 0, ridge] : [0]) for (const d of [-1, 1, 0.2]) { ctx.beginPath(); ctx.moveTo(px - d * r * 0.1, top + r * 0.2); ctx.lineTo(px + d * r * 0.24, top - r * 0.3); ctx.stroke(); }
  ctx.restore();
}

const ROOFS = ['#b8705f', '#6f86a0', '#c99a5a', '#8a7f92'];
// Haus aus Tonpapier: Trauf- oder Giebelseite zum Betrachter, Bogenschindeln, Goldfirst
function gable(ctx, S, pal, h, L, night) {
  const { x, y } = h, r = h.r * 1.05, front = h.k % 3 === 1, w = r * (front ? 1.35 : 2), hh = r * 0.72;
  const roof = L ? L.paper : night ? nightTone(pal, ROOFS[h.k % 4]) : ROOFS[h.k % 4], wall = L ? tone(L.warm, '#fff8e6', 0.35) : night ? nightTone(pal, '#efe8da') : '#efe8da', gilt = night && !L ? nightTone(pal, pal.gilt, 0.5) : pal.gilt;
  ctx.save(); ctx.translate(x, y + r * 0.35);
  ctx.fillStyle = rgba(pal.shade, night ? 0.5 : 0.36); shadow(ctx, S, 0, 0, 3, pal.shade, 0.5); ctx.beginPath(); ctx.moveTo(-w * 0.4, hh * 0.72); ctx.lineTo(w * 0.5, -r * 0.5); ctx.lineTo(w * 0.98, r * 0.35); ctx.lineTo(w * 0.6, hh * 0.9); ctx.fill(); noShadow(ctx);
  if (L) { ctx.fillStyle = rgba(L.core, 0.82); ctx.beginPath(); ctx.moveTo(-r * 0.2, hh * 0.7); ctx.lineTo(r * 0.2, hh * 0.7); ctx.lineTo(r * 0.55, hh * 1.7); ctx.lineTo(-r * 0.55, hh * 1.7); ctx.fill(); }
  const lit = (p) => { ctx.fillStyle = rgba(pal.shade, 0.55); ctx.save(); ctx.translate(-0.35, -0.5); ctx.fill(p); ctx.restore(); if (L) shadow(ctx, S, 0, 0, 2.4, L.core, 1); ctx.fillStyle = L ? '#fffdf2' : rgba(pal.shade, 0.62); ctx.fill(p); noShadow(ctx); };
  const arch = (p, u, v, a, b) => { p.moveTo(u - a, v); p.lineTo(u - a, v - b * 0.6); p.quadraticCurveTo(u - a, v - b, u, v - b * 1.12); p.quadraticCurveTo(u + a, v - b, u + a, v - b * 0.6); p.lineTo(u + a, v); p.closePath(); };
  const scal = (p, x0, x1, yy, n, d) => { for (let k = 0; k < n; k++) p.quadraticCurveTo(x0 + ((x1 - x0) * (k + 0.5)) / n, yy + d, x0 + ((x1 - x0) * (k + 1)) / n, yy); };
  if (front) {
    piece(ctx, S, P((p) => poly(p, [[-w / 2, hh * 0.72], [-w / 2, -r * 0.2], [0, -r * 1.35], [w / 2, -r * 0.2], [w / 2, hh * 0.72]])), wall, { lift: 0, shade: pal.shade, edge: 0.4, tex: texture(ctx, 'buetten', 0.25) });
    lit(P((p) => { arch(p, 0, hh * 0.72, r * 0.17, r * 0.5); arch(p, 0, -r * 0.36, r * 0.13, r * 0.34); }));
    for (const d of [-1, 1]) {
      const b = P((p) => { p.moveTo(0, -r * 1.62); p.lineTo(d * w * 0.68, -r * 0.18); p.lineTo(d * w * 0.5, r * 0.02); p.lineTo(0, -r * 1.2); p.closePath(); });
      piece(ctx, S, b, d < 0 ? tone(roof, '#fffdf0', 0.2) : tone(roof, pal.shade, 0.16), { lift: 1.8, shade: pal.shade, light: gilt, edge: 0.55 });
    }
  } else {
    piece(ctx, S, P((p) => p.rect(-w * 0.45, -r * 0.2, w * 0.9, hh * 0.72 + r * 0.2)), wall, { lift: 0, shade: pal.shade, edge: 0.4, tex: texture(ctx, 'buetten', 0.25) });
    lit(P((p) => { arch(p, 0, hh * 0.72, r * 0.16, r * 0.46); for (const u of [-0.3, 0.3]) arch(p, u * w, hh * 0.5, r * 0.12, r * 0.3); }));
    const T0 = -r * 1.3, B0 = r * 0.02, path = P((p) => { p.moveTo(-w * 0.4, T0); p.lineTo(w * 0.4, T0); p.lineTo(w * 0.56, B0); scal(p, w * 0.56, -w * 0.56, B0, 8, 2.6); p.closePath(); });
    piece(ctx, S, path, roof, { lift: 2.2, shade: pal.shade, a: 0.55, edge: 0.45, tex: texture(ctx, 'buetten', 0.25) });
    ctx.save(); ctx.clip(path); const g = ctx.createLinearGradient(0, T0, 0, B0); g.addColorStop(0, rgba('#fffdf0', 0.34)); g.addColorStop(1, rgba(pal.shade, 0.2)); ctx.fillStyle = g; ctx.fillRect(-w, T0, w * 2, r * 2);
    ctx.lineWidth = 0.8; for (let q = 1; q < 4; q++) { const yy = T0 + ((B0 - T0) * q) / 4; for (const [o, col] of [[0.8, rgba(pal.shade, 0.36)], [0, rgba('#fffdf0', 0.4)]]) { ctx.strokeStyle = col; ctx.beginPath(); const e = (q % 2) * w * 0.06; ctx.moveTo(-w * 0.62 + e, yy + o); scal({ quadraticCurveTo: (...v) => ctx.quadraticCurveTo(...v) }, -w * 0.62 + e, w * 0.62 + e, yy + o, 10, 2.4); ctx.stroke(); } }
    ctx.restore();
    if (L) { const c = new Path2D(); for (const u of [-0.24, 0, 0.24]) hole(c, 'dreieck', u * w, -r * 0.62, r * 0.12, -Math.PI / 2); lit(c); }
    piece(ctx, S, P((p) => p.rect(w * 0.17, -r * 1.7, r * 0.26, r * 0.62)), night && !L ? nightTone(pal, '#d8d0c6') : '#d8d0c6', { lift: 1.2, shade: pal.shade, edge: 0.3 });
    ctx.strokeStyle = gilt; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w * 0.42, T0); ctx.lineTo(w * 0.42, T0); ctx.stroke();
  }
  ctx.restore();
}

const CARDS = [['#c79f6c', 'wellpappe'], ['#e4e1d6', 'zeitung'], ['#5d8fb8', 'blaupause'], ['#d99a86', 'raster']];
function block(ctx, S, pal, h, L, night) {
  const [cc, tx] = CARDS[h.k % 4], w = h.r * 1.85, d = h.r * (1.4 + h.v * 0.5), up = 7 + h.v * 13, col = night ? nightTone(pal, cc, L ? 0.45 : 0.74) : cc;
  const x0 = h.x - w / 2, y0 = h.y - d / 2, rx = -up * 0.28, ry = -up * 0.62;
  shadow(ctx, S, up * 0.55, up * 0.5, 3.5, pal.shade, 0.5); ctx.fillStyle = col; ctx.fillRect(x0, y0, w, d); noShadow(ctx);
  // Wände: rechts und vorn, mit gestanzten Fensterreihen
  const right = P((p) => poly(p, [[x0 + w, y0], [x0 + w, y0 + d], [x0 + w + rx, y0 + d + ry], [x0 + w + rx, y0 + ry]]));
  const front = P((p) => poly(p, [[x0, y0 + d], [x0 + w, y0 + d], [x0 + w + rx, y0 + d + ry], [x0 + rx, y0 + d + ry]]));
  ctx.fillStyle = tone(col, pal.shade, 0.5); ctx.fill(right); ctx.fillStyle = tone(col, pal.shade, 0.28); ctx.fill(front);
  const rows = Math.max(2, Math.round(up / 4.5)), win = new Path2D(), cols = 5;
  for (let q = 0; q < rows; q++) for (let k = 0; k < cols; k++) {
    const t = (q + 0.5) / rows, u = (k + 0.5) / cols; if (hash2(h.k, q, k) < 0.18) continue;
    win.rect(x0 + w * u + rx * t - w * 0.06, y0 + d + ry * t - 1.1, w * 0.12, 1.9);
  }
  ctx.fillStyle = L ? L.core : rgba(pal.shade, night ? 0.7 : 0.5); ctx.fill(win);
  const roof = P((p) => p.rect(x0 + rx, y0 + ry, w, d));
  piece(ctx, S, roof, col, { lift: 0, shade: pal.shade, edge: 0.4, tex: texture(ctx, tx, 0.22) });
  ctx.strokeStyle = rgba(pal.shade, 0.35); ctx.lineWidth = 0.6; ctx.strokeRect(x0 + rx + 1.6, y0 + ry + 1.6, w - 3.2, d - 3.2);
  const px = x0 + rx + w * 0.5, py = y0 + ry + d * 0.5;
  if (h.v > 0.5) piece(ctx, S, rectPath(px - w * 0.18, py - d * 0.1, w * 0.3, d * 0.34), tone(col, '#ffffff', 0.25), { lift: 1.8, shade: pal.shade });
  if (L) { const dots = new Path2D(); for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) hole(dots, 'punkt', px + (k - 0.6) * w * 0.17, py + (q - 0.4) * d * 0.22, 0.6 + q * 0.3, 0); ctx.fillStyle = L.core; ctx.fill(dots); ctx.strokeStyle = L.paper; ctx.lineWidth = 1.5; ctx.strokeRect(x0 + rx, y0 + ry, w, d); }
}
export const HOUSE = { stamm: hut, mittel: gable, neu: block };


// ---------- Bäume ----------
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
