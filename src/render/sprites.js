// Orte, Menschen, Anführer, Kraftorte und Schilder als gefaltete Papierteile.
// Jedes Teil gibt es in einer Tag- und einer Nachtfassung; beide werden einmal gebacken.
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, makeCanvas, piece, P, poly, blobPath, rectPath, shadow, noShadow, texture } from './paper.js';
import { disc, discShadow, hole, patternOf } from './patterns.js';
import { sectorAt } from './territory.js';
import { glow, bloom } from './light.js';

export const SETTLEMENT_RADIUS = [34, 46, 62];
const SCALE = [1, 2, 3.4];
const ang = (a) => (1 + Math.cos(a - Math.PI * 1.25)) / 2;
export const nightTone = (pal, c, k = 0.7) => tone(c, pal.night, k);

// ---------- Häuser ----------
function houseLayout(s) {
  const R = SETTLEMENT_RADIUS[s.size], count = Math.max(4, Math.min([5, 8, 13][s.size], Math.round(s.pop / 8))), hs = [];
  for (let k = 0; k < count; k++) {
    const a = k * 2.399 + hash2(s.id, k, 1) * 0.6, r = R * (0.42 + 0.5 * Math.sqrt((k + 1) / count));
    hs.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: 10.6 + hash2(s.id, k, 3) * 2.8, rot: hash2(s.id, k, 4) * TAU, v: hash2(s.id, k, 5), k });
  }
  // auseinanderrücken, Mitte frei lassen
  for (let n = 0; n < 40; n++) for (const a of hs) {
    for (const b of hs) {
      if (a === b) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, m = (a.r + b.r) * 1.12;
      if (d < m) { a.x += (dx / d) * (m - d) * 0.3; a.y += (dy / d) * (m - d) * 0.3; }
    }
    const d = Math.hypot(a.x, a.y) || 1, lo = a.r + 11, hi = R - a.r * 0.3;
    const f = d < lo ? lo / d : d > hi ? hi / d : 1; a.x *= f; a.y *= f;
  }
  return hs.sort((a, b) => a.y - b.y);
}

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

// ---------- Orte ----------
const towns = new Map();
let bakes = 0;
export function clearLayoutCache() { towns.clear(); tags.clear(); }
export const resetBakes = () => { bakes = 0; };

function townSprite(state, s, info, lod, night) {
  const key = `${s.id}:${lod}:${night ? 1 : 0}`, sig = info.parts.map((p) => `${p.cid},${p.share},${Math.round(p.faith / 25)}`).join('|') + Math.round(s.pop / 9);
  const hit = towns.get(key);
  if (hit && hit.sig === sig) return hit;
  if (bakes >= 3) { if (hit) hit.stale = true; return hit; }
  bakes++;
  const ep = state.epoch, pal = PALETTES[ep], R = SETTLEMENT_RADIUS[s.size], half = R + 34;
  const sp = bake(half, half, SCALE[lod], (ctx, S) => {
    // Dorfplatz als eigener Bogen, je Sektor von unten durchleuchtet
    const plaza = ep === 'neu' ? P((p) => { const q = R + 5, c = q * 0.42; poly(p, [[-c, -q], [c, -q], [q, -c], [q, c], [c, q], [-c, q], [-q, c], [-q, -c]]); }) : blobPath(0, 0, R + 6, s.id + 1, ep === 'stamm' ? 22 : 16, ep === 'stamm' ? 0.035 : 0.012);
    piece(ctx, S, plaza, night ? nightTone(pal, pal.plaza, 0.76) : pal.plaza, { lift: 2.2, shade: pal.shade, edge: 0.7, light: night ? nightTone(pal, pal.core, 0.6) : pal.core, tex: texture(ctx, ep === 'stamm' ? 'faser' : ep === 'mittel' ? 'buetten' : 'zeitung', 0.35) });
    ctx.save(); ctx.clip(plaza);
    for (const p of info.parts) {
      const L = cultLight(state.cults[p.cid].color), g = ctx.createRadialGradient(0, 0, 4, 0, 0, R + 6);
      g.addColorStop(0, L.warm); g.addColorStop(0.3, tone(L.deep, L.dark, 0.3)); g.addColorStop(1, tone(L.deep, L.dark, 0.85));
      ctx.globalAlpha = (0.55 + 0.4 * (p.faith / 100)) * Math.min(1, 0.5 + info.sum); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R + 12, p.a0, p.a1); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Lochreihen am Platzrand
    for (const p of info.parts) { const L = cultLight(state.cults[p.cid].color), q = new Path2D(); for (let a = p.a0 + 0.1; a < p.a1 - 0.06; a += 6.5 / R) hole(q, 'punkt', Math.cos(a) * (R + 1.5), Math.sin(a) * (R + 1.5), 1.15, 0); ctx.fillStyle = L.core; ctx.fill(q); }
    if (info.parts.length > 1) for (const p of info.parts) { ctx.strokeStyle = pal.shade; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(p.a0) * (R + 8), Math.sin(p.a0) * (R + 8)); ctx.stroke(); }
    ctx.restore();
    // Mitte: Schacht zur Lampe
    const main = info.parts[0], L0 = main ? cultLight(state.cults[main.cid].color) : null;
    for (const [r, c] of [[10, tone(pal.plaza, pal.shade, 0.35)], [7.4, tone(pal.plaza, pal.shade, 0.6)]]) piece(ctx, S, P((p) => { p.arc(0, 0, r, 0, TAU); p.moveTo(r * 0.72, 0); p.arc(0, 0, r * 0.72, 0, TAU, true); }), night ? nightTone(pal, c, 0.5) : c, { lift: 1.2, shade: pal.shade });
    ctx.fillStyle = L0 ? L0.core : night ? nightTone(pal, pal.deep, 0.5) : pal.deep; ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, TAU); ctx.fill();
    // Häuser: Anteil der Gläubigen = Anteil leuchtender Häuser
    const hs = houseLayout(s);
    for (const h of hs) {
      const p = info.parts.length ? sectorAt(info.parts, Math.atan2(h.y, h.x)) : null;
      const on = p && (hash2(s.id, h.k, 12) < info.sum * 1.05 || hs.filter((o) => sectorAt(info.parts, Math.atan2(o.y, o.x)) === p)[0] === h);
      HOUSE[ep](ctx, S, pal, h, on ? cultLight(state.cults[p.cid].color) : null, night);
    }
  });
  sp.sig = sig; towns.set(key, sp);
  return sp;
}

export function drawSettlement(ctx, state, s, info, lod, night) {
  // false = noch nicht gebacken, der Aufrufer versucht es im nächsten Bild wieder
  let ok = true;
  if (night < 1) { const a = townSprite(state, s, info, lod, false); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; }
  if (night > 0) { ctx.globalAlpha = night; const a = townSprite(state, s, info, lod, true); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; ctx.globalAlpha = 1; }
  return ok;
}

// ---------- Menschen: gefaltete Papierfiguren ----------
const folk = new Map();
export function figure(epoch, color, night) {
  const key = `${epoch}${color}${night}`;
  let f = folk.get(key);
  if (f) return f;
  const pal = PALETTES[epoch], L = color && cultLight(color), base = L ? tone(L.deep, L.dark, 0.42) : night ? nightTone(pal, '#efe6d8', 0.62) : '#efe6d8';
  f = bake(11, 14, 5, (ctx, S) => {
    ctx.save(); ctx.translate(2.4, 6.4); ctx.scale(1, 0.42); shadow(ctx, S, 0, 0, 2.4, pal.shade, 0.5); ctx.fillStyle = rgba(pal.shade, 0.5); ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, TAU); ctx.fill(); noShadow(ctx); ctx.restore();
    const shade = L ? L.dark : pal.shade, deep = L ? L.paper : tone(base, pal.shade, 0.16);
    // Gläubige heben die Arme ins Licht
    for (const d of [-1, 1]) piece(ctx, S, P((p) => poly(p, L ? [[d * 1.6, -3.4], [d * 5.4, -8.6], [d * 7.2, -7.6], [d * 4.2, 0.6]] : [[d * 1.8, -3], [d * 4.6, -0.6], [d * 5.2, 3.4], [d * 3, 3]])), deep, { lift: 0.8, shade: pal.shade, edge: 0.3 });
    const hem = epoch === 'stamm' ? [[5.2, 6], [3.4, 7.8], [1.8, 6.2], [0, 8.2], [-1.8, 6.2], [-3.4, 7.8], [-5.2, 6]] : epoch === 'mittel' ? [[4.4, 7.4], [-4.4, 7.4]] : [[3.2, 7.6], [0.5, 7.6], [0, 4], [-0.5, 7.6], [-3.2, 7.6]];
    const cloak = P((p) => poly(p, [[-3.6, -2.2], [-1.6, -4], [1.6, -4], [3.6, -2.2], ...hem]));
    piece(ctx, S, cloak, base, { lift: 1.1, shade: pal.shade, edge: 0.35 });
    ctx.save(); ctx.clip(cloak); ctx.fillStyle = rgba(shade, 0.36); ctx.fillRect(0, -6, 8, 16); ctx.restore();
    if (L) { ctx.fillStyle = L.core; ctx.beginPath(); ctx.moveTo(0, -2.6); ctx.lineTo(1.5, 4.6); ctx.lineTo(-1.5, 4.6); ctx.fill(); }
    // Kopf als Maskenblatt, Schmuck je Epoche
    if (epoch === 'stamm') piece(ctx, S, P((p) => { p.moveTo(-0.9, -6.6); p.quadraticCurveTo(-1.6, -10, 0.9, -12.4); p.quadraticCurveTo(2.4, -9.6, 0.9, -6.6); p.closePath(); }), deep, { lift: 0.6, shade: pal.shade, edge: 0.25 });
    if (epoch === 'mittel') piece(ctx, S, P((p) => poly(p, [[-3, -4.6], [0.4, -11], [3, -4.6]])), deep, { lift: 0.6, shade: pal.shade, edge: 0.3 });
    if (epoch === 'neu') piece(ctx, S, P((p) => p.rect(-3, -9.4, 6, 2.6)), deep, { lift: 0.6, shade: pal.shade, edge: 0.3 });
    piece(ctx, S, P((p) => { p.moveTo(-2.6, -5.8); p.quadraticCurveTo(-2.5, -8.1, 0, -8.1); p.quadraticCurveTo(2.5, -8.1, 2.6, -5.8); p.quadraticCurveTo(2.2, -3.4, 0, -2.7); p.quadraticCurveTo(-2.2, -3.4, -2.6, -5.8); p.closePath(); }), L ? L.core : tone(base, '#ffffff', 0.3), { lift: 0.9, shade: pal.shade, edge: 0.3, dark: L ? L.dark : null });
  });
  folk.set(key, f);
  return f;
}

export function drawPeople(ctx, state, s, info, t, night) {
  const R = SETTLEMENT_RADIUS[s.size], free = Math.min(8, Math.ceil(unaffiliated(s) / 9)), list = [];
  const crowd = (cid, n, a0, a1, color) => {
    const seed = (cid ?? 99) * 131 + s.id;
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 3), a = a0 + (a1 - a0) * (0.08 + 0.84 * hash2(seed, g, 7)) + Math.sin(t * 0.12 + g) * 0.05, r = R * (0.5 + hash2(seed, g, 9) * 0.62), j = i % 3;
      list.push([s.x + Math.cos(a) * r + (j === 1 ? 10 : j === 2 ? 5 : 0), s.y + Math.sin(a) * r + (j === 2 ? 7 : 0) + Math.abs(Math.sin(t * 2.4 + i * 1.7)) * -0.7, color]);
    }
  };
  for (const p of info.parts) crowd(p.cid, Math.min(18, Math.ceil(s.f[p.cid] / 4)), p.a0, p.a1, state.cults[p.cid].color);
  crowd(null, free, 0, TAU, null);
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, y, c] of list) figure(state.epoch, c, night > 0.5 && !c).put(ctx, x, y);
}

export function drawWanderer(ctx, w, state, pal, t, night) {
  const c = w.cid === null ? null : state.cults[w.cid].color, y = w.y - Math.abs(Math.sin(t * 7 + w.id)) * 1.6;
  figure(state.epoch, c, night > 0.5 && !c).put(ctx, w.x, y, 1.1);
}

// ---------- Anführer ----------
const leaders = new Map();
export function leaderArt(epoch, cult, scale = 5) {
  const key = epoch + cult.color + patternOf(cult) + scale;
  let f = leaders.get(key);
  if (f) return f;
  const pal = PALETTES[epoch], L = cultLight(cult.color);
  f = bake(24, 32, scale, (ctx, S) => {
    ctx.save(); ctx.translate(4, 13); ctx.scale(1, 0.4); shadow(ctx, S, 0, 0, 5, pal.shade, 0.6); ctx.fillStyle = rgba(pal.shade, 0.6); ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill(); noShadow(ctx); ctx.restore();
    const robe = (w, top, bot, col, o = {}) => {
      const p = epoch === 'neu' ? P((q) => poly(q, [[-w * 0.62, bot], [-w * 0.95, top + 3], [-w * 0.6, top], [w * 0.6, top], [w * 0.95, top + 3], [w * 0.62, bot]]))
        : P((q) => { q.moveTo(-w, bot); q.quadraticCurveTo(-w * 0.8, top + 8, -w * 0.34, top); q.lineTo(w * 0.34, top); q.quadraticCurveTo(w * 0.8, top + 8, w, bot);
          const n = epoch === 'stamm' ? 6 : 5; for (let k = n; k > 0; k--) q.quadraticCurveTo(-w + ((k - 0.5) / n) * 2 * w, bot + (epoch === 'stamm' ? 4.4 : 3), -w + ((k - 1) / n) * 2 * w, bot); q.closePath(); });
      piece(ctx, S, p, col, { lift: 1.6, shade: pal.shade, a: 0.55, edge: 0.45, ...o });
      ctx.save(); ctx.clip(p); ctx.fillStyle = rgba(L.cut, 0.3); ctx.fillRect(0, -40, 30, 80); ctx.restore();
    };
    // Stab mit Laterne
    ctx.lineCap = 'round'; ctx.strokeStyle = pal.shade; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(12.6, 13); ctx.lineTo(13.4, -19); ctx.stroke(); ctx.strokeStyle = epoch === 'neu' ? '#cfd3da' : '#a98c6c'; ctx.lineWidth = 1.4; ctx.stroke();
    robe(12.5, -9, 12, L.dark); robe(10, -10, 9.5, L.deep); robe(7.2, -10.5, 6.5, L.paper);
    // Licht im Mantelspalt
    const slit = new Path2D(); slit.moveTo(0, -9); slit.lineTo(2.2, 7.5); slit.lineTo(-2.2, 7.5); slit.closePath();
    shadow(ctx, S, 0, 0, 3, L.core, 0.9); ctx.fillStyle = L.core; ctx.fill(slit); noShadow(ctx);
    // Kragen, Kopfputz, Maske
    piece(ctx, S, P((p) => poly(p, [[-8.4, -5.4], [-5.6, -11.6], [5.6, -11.6], [8.4, -5.4], [4, -7], [0, -4.4], [-4, -7]])), L.paper, { lift: 1.2, shade: pal.shade, edge: 0.4 });
    if (epoch === 'stamm') crest(ctx, S, pal, L, patternOf(cult));
    if (epoch === 'mittel') piece(ctx, S, P((p) => poly(p, [[-6.6, -11], [-5.4, -19], [1.5, -29], [5.6, -19], [6.6, -11]])), L.deep, { lift: 1.2, shade: pal.shade, light: pal.gilt });
    if (epoch === 'neu') piece(ctx, S, P((p) => { p.arc(0, -17, 8.2, Math.PI * 1.1, Math.PI * 1.9); p.arc(0, -17, 5.6, Math.PI * 1.9, Math.PI * 1.1, true); p.closePath(); }), L.deep, { lift: 1, shade: pal.shade });
    const face = P((p) => { p.moveTo(-4.8, -18.5); p.quadraticCurveTo(-4.8, -22, 0, -22); p.quadraticCurveTo(4.8, -22, 4.8, -18.5); p.quadraticCurveTo(4.4, -12, 0, -10.6); p.quadraticCurveTo(-4.4, -12, -4.8, -18.5); p.closePath(); });
    piece(ctx, S, face, '#fbf1df', { lift: 1.4, shade: pal.shade, dark: L.dark });
    ctx.fillStyle = L.cut; ctx.beginPath(); ctx.ellipse(-1.9, -16.8, 1.25, 0.75, 0.25, 0, TAU); ctx.ellipse(1.9, -16.8, 1.25, 0.75, -0.25, 0, TAU); ctx.fill(); ctx.fillRect(-0.4, -16, 0.8, 2.6);
    // Laterne
    piece(ctx, S, P((p) => poly(p, [[10.4, -18], [13.4, -23], [16.4, -18], [15.6, -12.6], [11.2, -12.6]])), L.deep, { lift: 1.2, shade: pal.shade });
    shadow(ctx, S, 0, 0, 3.4, L.core, 1); ctx.fillStyle = L.core; ctx.beginPath(); ctx.ellipse(13.4, -16.2, 1.5, 2.3, 0, 0, TAU); ctx.fill(); noShadow(ctx);
  });
  leaders.set(key, f);
  return f;
}

// Kopfputz nach der Lochsprache: Strahlenfedern, Hörner, Flossen, Auge, Zacken, Schuppenfächer
function crest(ctx, S, pal, L, kind) {
  const o = { lift: 0.9, shade: pal.shade, edge: 0.35 }, y0 = -15.5;
  if (kind === 1) { for (const d of [-1, 1]) piece(ctx, S, P((p) => { p.moveTo(d * 2.5, y0 - 3); p.quadraticCurveTo(d * 10.5, y0 - 1, d * 11, y0 - 9); p.quadraticCurveTo(d * 10.8, y0 - 15, d * 5.6, y0 - 14.6); p.quadraticCurveTo(d * 8.6, y0 - 12.4, d * 7.6, y0 - 9.4); p.quadraticCurveTo(d * 6, y0 - 6.4, d * 1.6, y0 - 7); p.closePath(); }), L.warm, o); return; }
  if (kind === 3) { piece(ctx, S, P((p) => { p.moveTo(-11, y0 - 8); p.quadraticCurveTo(0, y0 - 19, 11, y0 - 8); p.quadraticCurveTo(0, y0 + 1, -11, y0 - 8); p.closePath(); }), L.deep, o); ctx.fillStyle = L.core; ctx.beginPath(); ctx.arc(0, y0 - 9.6, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = L.cut; ctx.beginPath(); ctx.arc(0, y0 - 9.6, 1.4, 0, TAU); ctx.fill(); return; }
  const n = kind === 4 ? 3 : 5, step = kind === 4 ? 0.62 : 0.42;
  for (const k of n === 3 ? [-1, 1, 0] : [-2, 2, -1, 1, 0]) {
    const a = -Math.PI / 2 + k * step, l = (kind === 5 ? 11.5 : 14.5) - Math.abs(k) * 1.8, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, y0 + s * u + c * v];
    piece(ctx, S, P((p) => {
      p.moveTo(...at(2, -1.4));
      if (kind === 4) { p.lineTo(...at(l * 0.55, -4.2)); p.lineTo(...at(l, 0)); p.lineTo(...at(l * 0.55, 4.2)); } else if (kind === 5) { p.lineTo(...at(l * 0.7, -3.4)); p.quadraticCurveTo(...at(l * 1.25, 0), ...at(l * 0.7, 3.4)); } else if (kind === 2) { p.bezierCurveTo(...at(l * 0.4, -5), ...at(l * 0.7, 2.4), ...at(l, -2.4)); p.quadraticCurveTo(...at(l * 0.8, 4.6), ...at(2, 1.8)); } else { p.quadraticCurveTo(...at(l * 0.6, -3.4), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.6, 3.4), ...at(2, 1.4)); }
      p.closePath();
    }), k % 2 ? L.warm : L.paper, o);
  }
}

export const HALO = [0, 25, 38, 56];
export function drawLeader(ctx, cult, pal, t, zoom, epoch, night) {
  const F = cult.leader;
  if (F.dead > 0) return;
  const k = Math.max(1.12, 0.54 / zoom), moving = F.task && (F.task.kind === 'move' || F.channel === 0), preach = F.task && F.task.kind === 'preach' && F.channel > 0;
  const L = cultLight(cult.color), x = F.x, y = F.y - (moving ? Math.abs(Math.sin(t * 9)) * 2.4 : 0), hy = y - 8 * k, R = HALO[cult.tier], spin = preach ? 0.9 : 0.22;
  if (R) {
    // Schatten auf dem Boden, Lichtscheibe, darüber gelochte Papierscheiben
    if (zoom > 0.45) { const q = (R * 1.4 + 1) * k; ctx.globalAlpha = 0.46; ctx.drawImage(discShadow(pal.shade), x - q + 3.4 * k, hy - q + 5.5 * k, q * 2, q * 2); ctx.globalAlpha = 1; }
    ctx.fillStyle = L.core; ctx.beginPath(); ctx.arc(x, hy, R * 0.9 * k, 0, TAU); ctx.fill();
    if (cult.tier === 3) disc(cult, 56, { inner: 0.62, k: 0.72, color: L.dark }).put(ctx, x, hy, t * spin * 0.6, k);
    if (cult.tier >= 2) { disc(cult, 38, { inner: 0.58, k: 0.66, color: tone(L.deep, L.dark, 0.35) }).put(ctx, x, hy, -t * spin, k); }
    disc(cult, 25, { inner: 0.3, k: 0.56 }).put(ctx, x, hy, t * spin * 1.4, k);
  } else { ctx.fillStyle = rgba(L.core, 0.8); ctx.beginPath(); ctx.ellipse(x, y + 12 * k, 15 * k, 7 * k, 0, 0, TAU); ctx.fill(); }
  const art = leaderArt(epoch, cult);
  if (F.face < 0) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); art.put(ctx, 0, 0, k); ctx.restore(); } else art.put(ctx, x, y, k);
  bloom(ctx, x + 13 * k * (F.face < 0 ? -1 : 1), y - 16 * k, 14 * k * (1 + Math.sin(t * 7) * 0.08), L, 0.7 + night * 0.3);
}

// ---------- Kraftort: Schacht durch alle Bögen bis zur Lampe ----------
const shafts = new Map();
export function drawKraftort(ctx, k, pal, i, night) {
  const key = pal.deep + (i % 3) + (night > 0.5 ? 1 : 0);
  let sp = shafts.get(key);
  if (!sp) {
    const N = night > 0.5, c = (h) => (N ? nightTone(pal, h, 0.5) : h);
    sp = bake(52, 52, 3, (g, S) => {
      const cols = [pal.land2, pal.hill0, pal.hill1, pal.hill2, pal.water1, pal.water2];
      // Strahlenschlitze rings um den Schacht
      const rays = new Path2D(); for (let k = 0; k < 16; k++) hole(rays, 'keil', Math.cos((k / 16) * TAU + i) * 40.5, Math.sin((k / 16) * TAU + i) * 40.5, k % 2 ? 2 : 3, (k / 16) * TAU + i);
      g.save(); g.translate(-0.7, -1); g.fillStyle = pal.shade; g.fill(rays); g.restore(); shadow(g, S, 0, 0, 5, LIGHT.lamp, 1); g.fillStyle = LIGHT.core; g.fill(rays); noShadow(g);
      const star = (r, q) => P((p) => { const n = 7, pts = []; for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU + i, d = r * (k % 2 ? 0.8 : 1.06) * (0.965 + hash2(i + q, k, 6) * 0.07); pts.push([Math.cos(a) * d, Math.sin(a) * d]); } poly(p, pts); });
      cols.forEach((col, q) => {
        const r = 33 - q * 4.1, out = q ? star(r + 4.1, q - 1) : star(r + 3.4, 0), inn = star(r, q);
        g.save(); if (q) g.clip(out);
        g.fillStyle = q ? c(col) : c(pal.core); g.fill(out); if (!q) { g.fillStyle = c(col); g.fill(star(r + 2.2, 0)); }
        g.clip(inn); g.fillStyle = q === cols.length - 1 ? LIGHT.core : c(cols[q + 1]); g.fill(inn);
        // Schatten der Schnittkante fällt nach unten in den Schacht
        shadow(g, S, 2.6, 3.8, 4.4, pal.shade, 0.85); const rim = new Path2D(); rim.rect(-70, -70, 140, 140); rim.addPath(inn); g.fillStyle = pal.shade; g.fill(rim, 'evenodd'); noShadow(g); g.restore();
        g.strokeStyle = c(tone(col, pal.core, 0.6)); g.lineWidth = 0.7; g.stroke(inn);
      });
      const heart = star(10.5, 6), l = g.createRadialGradient(0, 0, 0, 0, 0, 12); l.addColorStop(0, '#ffffff'); l.addColorStop(1, LIGHT.lamp); shadow(g, S, 0, 0, 6, LIGHT.core, 1); g.fillStyle = l; g.fill(heart); noShadow(g);
    });
    shafts.set(key, sp);
  }
  sp.put(ctx, k.x, k.y);
  if (night > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, k.x, k.y, 92, LIGHT.lamp, night * 0.75); ctx.globalCompositeOperation = 'source-over'; }
}
export function shineKraftort(ctx, k, t, i, night) {
  const pulse = 0.8 + Math.sin(t * 1.6 + i) * 0.2;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, k.x, k.y, 34 * (0.9 + pulse * 0.2), LIGHT.lamp, (0.6 + night * 0.4) * pulse); ctx.globalCompositeOperation = 'source-over';
}

// ---------- Schilder: Papierstreifen mit Kultlasche und Anteilsband ----------
const tags = new Map();
const FONT = "'Avenir Next','Bahnschrift','Segoe UI',Roboto,sans-serif";
function strip(w, h, epoch, seed) {
  if (epoch === 'neu') return P((p) => { const r = 2.6; p.moveTo(0, 0); p.lineTo(w, 0); p.lineTo(w, h / 2 - r); p.arc(w, h / 2, r, -Math.PI / 2, Math.PI / 2, true); p.lineTo(w, h); p.lineTo(0, h); p.lineTo(0, h / 2 + r); p.arc(0, h / 2, r, Math.PI / 2, -Math.PI / 2, true); p.closePath(); });
  if (epoch === 'mittel') return P((p) => poly(p, [[0, 0], [w, 0], [w - 4, h / 2], [w, h], [0, h], [4, h / 2]]));
  return P((p) => { const top = [], bot = [], n = Math.ceil(w / 7); for (let k = 0; k <= n; k++) { top.push([(k / n) * w, hash2(seed, k, 1) * 1.8]); bot.unshift([(k / n) * w, h - hash2(seed, k, 2) * 1.8]); } poly(p, [...top, [w - 1.6, h * 0.35], [w + 0.6, h * 0.65], ...bot, [1.6, h * 0.7], [-0.6, h * 0.35]]); });
}
let measure = null;
function tag(key, epoch, text, size, { cult = null, shares = null, bg = null, ink = null }) {
  let e = tags.get(key);
  if (e) { tags.delete(key); tags.set(key, e); return e; }
  measure ??= makeCanvas(8, 8).getContext('2d');
  measure.font = `700 ${size}px ${FONT}`;
  const pal = PALETTES[epoch], tab = cult ? size + 5 : 0, w = Math.ceil(measure.measureText(text).width) + 16 + tab, h = Math.round(size * 1.45) + (shares ? 5 : 1);
  e = bake(w / 2 + 6, h / 2 + 6, 2, (g, S) => {
    g.translate(-w / 2, -h / 2);
    const st = strip(w, h, epoch, text.length * 7 + text.charCodeAt(0));
    piece(g, S, st, bg ?? pal.paper, { lift: 2, shade: pal.shade, a: 0.55, edge: 0.5, light: '#ffffff' });
    g.save(); g.clip(st);
    if (cult) { const L = cultLight(cult.color); g.fillStyle = L.deep; g.fillRect(-2, -2, tab + 4, h + 4); g.fillStyle = L.cut; g.fillRect(tab + 1.4, -2, 0.9, h + 4); }
    if (shares) { let x = tab + 2.2; const W = w - x + 1; g.fillStyle = tone(pal.paper, pal.shade, 0.32); g.fillRect(x, h - 5, W, 6); for (const [f, c] of shares) { g.fillStyle = cultLight(c).deep; g.fillRect(x, h - 5, W * f, 6); x += W * f; g.fillStyle = pal.paper; g.fillRect(x - 0.4, h - 5, 0.8, 6); } }
    g.restore();
    if (cult) { const L = cultLight(cult.color), q = new Path2D(), cx = tab / 2 + 1.5, kind = ['keil', 'punkt', 'welle', 'auge', 'dreieck', 'sichel'][patternOf(cult)]; if (kind === 'keil') for (let k = 0; k < 6; k++) hole(q, 'keil', cx + Math.cos((k / 6) * TAU) * 3.9, h / 2 + Math.sin((k / 6) * TAU) * 3.9, 1.15, (k / 6) * TAU); else if (kind === 'punkt') for (let k = 0; k < 7; k++) hole(q, 'punkt', cx + Math.cos(k * 2.4) * k * 0.75, h / 2 + Math.sin(k * 2.4) * k * 0.75, 1.15, 0); else hole(q, kind, cx - (kind === 'sichel' ? 1 : 0), h / 2, kind === 'welle' ? 1.7 : 2.9, kind === 'dreieck' ? -Math.PI / 2 : Math.PI / 2); shadow(g, S, 0, 0, 2.5, L.core, 0.9); g.fillStyle = L.core; g.fill(q); noShadow(g); }
    g.font = `700 ${size}px ${FONT}`; g.textBaseline = 'middle'; g.fillStyle = ink ?? pal.ink; g.fillText(text, tab + 8, (h - (shares ? 4 : 0)) / 2 + 0.8);
  });
  tags.set(key, e);
  if (tags.size > 140) tags.delete(tags.keys().next().value);
  return e;
}

export function drawSettlementLabel(ctx, state, s, info, pal, zoom) {
  const near = zoom > 0.5, txt = near ? `${s.name}  ${Math.floor(s.f[0] || 0)}/${Math.floor(s.pop)}` : s.name;
  const top = info.parts.reduce((a, b) => (!a || b.share > a.share ? b : a), null), shares = info.parts.map((p) => [Math.min(1, p.share), state.cults[p.cid].color]);
  const e = tag(`${state.epoch}${txt}|${near}|${shares.join()}|${top?.cid}`, state.epoch, txt, near ? 13 : 11.5, { cult: top ? state.cults[top.cid] : null, shares: shares.length ? shares : null });
  e.put(ctx, s.x, s.y - SETTLEMENT_RADIUS[s.size] - (near ? 20 : 15) / zoom - 5, 1 / zoom);
}

export function drawLeaderTag(ctx, state, cult, zoom) {
  if (cult.leader.dead > 0 || zoom < 0.45) return;
  const L = cultLight(cult.color), k = Math.max(1.12, 0.54 / zoom);
  tag(`l${state.epoch}${cult.leaderName}${cult.color}`, state.epoch, cult.leaderName, 12, { bg: L.warm, ink: L.cut }).put(ctx, cult.leader.x, cult.leader.y + 20 * k + 10 / zoom, 1 / zoom);
}
