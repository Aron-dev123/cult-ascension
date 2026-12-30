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

const CARDS = [['#c79f6c', 'wellpappe'], ['#e4e1d6', 'zeitung'], ['#b0b3b9', 'raster'], ['#d9cbb0', 'wellpappe']];
// Stadthaus als Aufsteller, höher als breit: Vorderseite mit Fensterreihen und Eingang, schmale Seitenwand im Schatten,
// flaches Dach mit Antenne, Wassertank oder Treppenhaus
function block(ctx, S, pal, h, L, night) {
  const r = h.r, [cc, tx] = CARDS[h.k % 4], dim = (c, k = 0.74) => (night ? nightTone(pal, c, L ? 0.45 : k) : c), col = dim(L ? tone(cc, L.warm, 0.3) : cc), cols = h.k % 3 === 1 ? 2 : 3, floors = 3 + Math.round(h.v * 2.4);
  const cell = r * 0.5, w = cols * cell + r * 0.3, fl = r * 0.52, base = r * 0.72, H = floors * fl + base + r * 0.16, d = r * 0.44, up = d * 0.55, x0 = -w / 2 - d * 0.3, x1 = x0 + w, o = { shade: pal.shade, edge: 0.4 };
  ctx.save(); ctx.translate(h.x, h.y + r * 0.95);
  // Schatten nach rechts unten, Lichtteppich vor der Tür
  ctx.fillStyle = rgba(pal.shade, night ? 0.5 : 0.36); shadow(ctx, S, 0, 0, 3, pal.shade, 0.5); ctx.beginPath(); ctx.moveTo(x0 + 2, 0); ctx.lineTo(x1, 0); ctx.lineTo(x1 + d, -up); ctx.lineTo(x1 + d + r * 0.8, r * 0.05); ctx.lineTo(x1 + r * 0.45, r * 0.36); ctx.fill(); noShadow(ctx);
  const dx = x0 + r * 0.15 + cell * (cols === 2 ? 0.5 : 1.5), dw = r * 0.19; if (L) { const g = ctx.createLinearGradient(0, 0, 0, r * 0.62); g.addColorStop(0, rgba(L.core, 0.8)); g.addColorStop(1, rgba(L.warm, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(dx - dw, 0); ctx.lineTo(dx + dw, 0); ctx.lineTo(dx + dw * 2.4, r * 0.62); ctx.lineTo(dx - dw * 2.4, r * 0.62); ctx.fill(); }
  piece(ctx, S, P((p) => poly(p, [[x1 - 0.5, 0], [x1 + d, -up], [x1 + d, -H - up], [x1 - 0.5, -H]])), tone(col, pal.shade, 0.42), { lift: 1.6, ...o });
  piece(ctx, S, P((p) => poly(p, [[x0, -H], [x0 + d, -H - up], [x1 + d, -H - up], [x1, -H]])), tone(col, '#fffdf6', night ? 0.1 : 0.42), { lift: 0, ...o });
  // Dachaufbau
  const mx = (x0 + x1 + d) / 2, my = -H - up * 0.45, line = (pts, b, c) => { ctx.strokeStyle = c; ctx.lineWidth = b; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }, metal = dim('#4d5160', 0.4), kind = h.k % 3;
  if (kind === 0) { line([[mx, my], [mx, my - r * 0.95]], 1.1, metal); line([[mx - r * 0.42, my - r * 0.86], [mx + r * 0.42, my - r * 0.98]], 0.9, metal); for (let i = 0; i < 4; i++) { const u = mx - r * 0.38 + i * r * 0.25, v = my - r * 0.87 - i * r * 0.035; line([[u, v - r * (0.17 - i * 0.02)], [u, v + r * (0.17 - i * 0.02)]], 0.7, metal); } }
  if (kind === 1) { const t = r * 0.4, by = my - r * 0.28; for (const u of [-0.8, 0, 0.8]) line([[mx + u * t, my + (u ? 0 : 1)], [mx + u * t * 0.8, by]], 0.9, metal); piece(ctx, S, P((p) => { p.moveTo(mx - t, by - r * 0.58); p.lineTo(mx - t, by); p.quadraticCurveTo(mx, by + r * 0.16, mx + t, by); p.lineTo(mx + t, by - r * 0.58); p.closePath(); }), dim('#b98f62'), { lift: 1.2, ...o, tex: texture(ctx, 'wellpappe', 0.12) }); piece(ctx, S, P((p) => { p.moveTo(mx - t * 1.18, by - r * 0.54); p.lineTo(mx, by - r * 0.96); p.lineTo(mx + t * 1.18, by - r * 0.54); p.quadraticCurveTo(mx, by - r * 0.38, mx - t * 1.18, by - r * 0.54); p.closePath(); }), dim('#8d8078'), { lift: 0.8, ...o }); }
  if (kind === 2) { piece(ctx, S, P((p) => p.rect(mx - r * 0.5, my - r * 0.42, r * 0.56, r * 0.46)), tone(col, '#fffdf6', 0.2), { lift: 1.2, ...o }); piece(ctx, S, P((p) => p.rect(mx + r * 0.22, my - r * 0.24, r * 0.26, r * 0.26)), metal, { lift: 0.8, ...o }); }
  // Vorderseite, Dachkante, Erdgeschoss
  piece(ctx, S, P((p) => p.rect(x0, -H, w, H)), col, { lift: 0, ...o, tex: texture(ctx, tx, 0.18) });
  ctx.fillStyle = rgba(pal.shade, 0.22); ctx.fillRect(x0 + 0.5, -base, w - 0.8, base - 0.4);
  piece(ctx, S, P((p) => p.rect(x0 - 0.8, -H - 0.8, w + 1.6, r * 0.2)), tone(col, '#fffdf6', night ? 0.16 : 0.5), { lift: 0.8, ...o });
  // Fenster: gestanzt, die meisten hell; unten der Eingang mit Vordach
  const on = new Path2D(), off = new Path2D(), door = P((p) => p.rect(dx - dw, -base * 0.68, dw * 2, base * 0.68)); for (let q = 0; q < floors; q++) for (let k = 0; k < cols; k++) (hash2(h.k + 3, q, k) < 0.24 ? off : on).rect(x0 + r * 0.15 + cell * (k + 0.23), -base - fl * (q + 0.82), cell * 0.54, fl * 0.58);
  for (let k = 0; k < cols; k++) { const u = x0 + r * 0.15 + cell * (k + 0.5); if (Math.abs(u - dx) > dw * 2) on.rect(u - cell * 0.3, -base * 0.62, cell * 0.6, base * 0.36); }
  const cutOut = (p, light) => { ctx.save(); ctx.translate(-0.3, -0.42); ctx.fillStyle = rgba(pal.shade, 0.6); ctx.fill(p); ctx.restore(); if (light) shadow(ctx, S, 0, 0, 2, L.core, 0.9); ctx.fillStyle = light ? '#fffdf2' : rgba(pal.shade, L ? 0.42 : 0.55); ctx.fill(p); noShadow(ctx); };
  cutOut(off, false); cutOut(on, !!L); cutOut(door, !!L); piece(ctx, S, P((p) => poly(p, [[dx - dw * 1.7, -base * 0.7], [dx + dw * 1.7, -base * 0.7], [dx + dw * 2.1, -base * 0.5], [dx - dw * 2.1, -base * 0.5]])), dim('#6b6f7b', 0.5), { lift: 1, ...o });
  ctx.restore();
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
