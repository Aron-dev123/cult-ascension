// Siedlungen, Figuren und Kraftorte im Holzschnitt-Stil (STYLE.md).
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { PALETTES, LIGHT, tone } from './palette.js';
import { TAU, W_BIG, W_SMALL, W_INNER, hatch, solid, blob, rect, inkStroke } from './ink.js';

export const SETTLEMENT_RADIUS = [34, 46, 62];
const SPRITE_SCALE = 2;  // Pixel je Welteinheit im gemerkten Siedlungsbild

const houseCount = (s) => Math.max(2, Math.min(16, Math.round(s.pop / 9)));

function houseLayout(s, count) {
  const R = SETTLEMENT_RADIUS[s.size];
  const houses = [];
  for (let k = 0; k < count; k++) {
    const a = k * 2.399 + hash2(s.id, k, 1) * 0.6;
    const r = R * (0.38 + 0.62 * Math.sqrt((k + 1) / count)) * (0.85 + hash2(s.id, k, 2) * 0.3);
    houses.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: 0.8 + hash2(s.id, k, 3) * 0.5, rot: (hash2(s.id, k, 4) - 0.5) * 0.8, v: hash2(s.id, k, 5) });
  }
  return houses;
}

function drawHouse(ctx, p, epoch, h, id) {
  const { x, y, s: sc, rot } = h;
  if (epoch === 'stamm') {
    // Rundhütte mit Strohkegel
    const r = 9 * sc;
    hatch(ctx, p.ink, () => ctx.arc(x + 4, y + 4, r, 0, TAU));
    solid(ctx, tone(p.soil, p.accent, 0.25), null, 0, () => blob(ctx, x, y, r, id, 10, 0.05));
    ctx.fillStyle = tone(p.soil, p.paper, 0.25);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.95, Math.PI * 0.9, Math.PI * 1.6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = rot * 7 + (i / 8) * TAU; ctx.moveTo(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.stroke();
    ctx.lineWidth = W_BIG; ctx.beginPath(); blob(ctx, x, y, r, id, 10, 0.05); ctx.stroke();
    ctx.fillStyle = p.ink; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
  } else if (epoch === 'mittel') {
    // Haus mit Satteldach, Ziegel oder Stroh
    const w = 17 * sc, hh = 12 * sc, roof = h.v < 0.55 ? p.accent : p.soil;
    hatch(ctx, p.ink, () => rect(ctx, x + 4, y + 4, w, hh, rot));
    solid(ctx, roof, p.ink, W_BIG, () => rect(ctx, x, y, w, hh, rot));
    const c = Math.cos(rot), s = Math.sin(rot);
    ctx.fillStyle = tone(roof, p.paper, 0.25);
    ctx.beginPath(); rect(ctx, x + s * hh / 4, y - c * hh / 4, w - 1.8, hh / 2 - 0.9, rot); ctx.fill();
    ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
    ctx.beginPath(); ctx.moveTo(x - c * w / 2, y - s * w / 2); ctx.lineTo(x + c * w / 2, y + s * w / 2); ctx.stroke();
  } else {
    // Wohnblock mit Flachdach, Brüstung und Dachaufbau
    const w = 15 * sc, r = Math.round(rot * 2) / 4, lift = 4 + h.v * 5;
    hatch(ctx, p.ink, () => rect(ctx, x + lift, y + lift, w, w, r));
    solid(ctx, p.soil, p.ink, W_BIG, () => rect(ctx, x, y, w, w, r));
    ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
    ctx.beginPath(); rect(ctx, x, y, w - 4, w - 4, r); ctx.stroke();
    solid(ctx, p.stone, p.ink, W_INNER, () => rect(ctx, x - w * 0.15, y - w * 0.15, w * 0.3, w * 0.3, r));
  }
}

// Statischer Teil einer Siedlung (Platz, Häuser, Mitte) als Bild gemerkt
const spriteCache = new Map();
export function clearLayoutCache() { spriteCache.clear(); }

function settlementSprite(s, epoch) {
  const count = houseCount(s);
  const hit = spriteCache.get(s.id);
  if (hit && hit.count === count && hit.epoch === epoch) return hit;
  const p = PALETTES[epoch];
  const R = SETTLEMENT_RADIUS[s.size];
  const half = Math.ceil(R * 1.2 + 18);
  const cv = document.createElement('canvas');
  cv.width = cv.height = half * 2 * SPRITE_SCALE;
  const ctx = cv.getContext('2d');
  ctx.setTransform(SPRITE_SCALE, 0, 0, SPRITE_SCALE, half * SPRITE_SCALE, half * SPRITE_SCALE);
  // Getretener Platz mit Kante
  solid(ctx, epoch === 'neu' ? tone(p.soil, p.ink, 0.25) : tone(p.soil, p.paper, 0.5), null, 0, () => blob(ctx, 0, 0, R + 8, s.id, 16, 0.07));
  ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
  if (epoch !== 'neu') ctx.setLineDash([5, 4]);
  ctx.stroke(); ctx.setLineDash([]);
  // Mitte: Feuergrube, Brunnen oder Platz mit Brunnenbecken
  solid(ctx, epoch === 'neu' ? p.stone : tone(p.stone, p.paper, 0.25), p.ink, W_BIG, () => blob(ctx, 0, 0, 9, s.id + 3, 10, 0.06));
  solid(ctx, epoch === 'stamm' ? tone(p.ink, p.stone, 0.5) : p.water, p.ink, W_INNER, () => ctx.arc(0, 0, 5.5, 0, TAU));
  const houses = houseLayout(s, count).sort((a, b) => a.y - b.y);
  houses.forEach((h, k) => drawHouse(ctx, p, epoch, h, s.id * 31 + k));
  const entry = { cv, half, count, epoch };
  spriteCache.set(s.id, entry);
  return entry;
}

export function drawSettlement(ctx, state, s, pal, zoom, t, selected) {
  const sp = settlementSprite(s, state.epoch);
  ctx.drawImage(sp.cv, s.x - sp.half, s.y - sp.half, sp.half * 2, sp.half * 2);
  if (state.epoch === 'stamm') drawFlame(ctx, pal, s.x, s.y + 2, 0.75, t);
  const R = SETTLEMENT_RADIUS[s.size];
  if (s.plague > 0) hatch(ctx, tone(pal.grass, pal.ink, 0.25), () => blob(ctx, s.x, s.y, R + 8, s.id, 16, 0.07));
  if (zoom > 0.35) drawPeople(ctx, state, s, pal, t, zoom);
  drawShareRing(ctx, state, s, R + 14, zoom, selected, t);
}

export function drawFlame(ctx, p, x, y, s, t) {
  const f = 1 + Math.sin(t * 11 + x) * 0.12 + Math.sin(t * 27 + y) * 0.06;
  const h = 10 * s * f, w = 6 * s;
  solid(ctx, LIGHT.ember, p.ink, W_SMALL, () => {
    ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + w, y - h * 0.1, x, y + w * 0.7); ctx.quadraticCurveTo(x - w, y - h * 0.1, x, y - h);
  });
  ctx.fillStyle = LIGHT.flame;
  ctx.beginPath(); ctx.moveTo(x, y - h * 0.45); ctx.quadraticCurveTo(x + w * 0.5, y + w * 0.05, x, y + w * 0.4); ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.05, x, y - h * 0.45); ctx.fill();
}

// ---------- Figuren ----------
// Körper je Epoche: Stamm rund, Mittel mit Kapuze, Neu mit kantigen Schultern.
function bodyPath(ctx, epoch, x, y, r) {
  ctx.moveTo(x + r, y);
  if (epoch === 'neu') ctx.roundRect(x - r, y - r * 0.85, r * 2, r * 1.7, r * 0.35);
  else ctx.arc(x, y, r, 0, TAU);
}
function headPath(ctx, epoch, x, y, r) {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, TAU);
  if (epoch === 'mittel') { ctx.moveTo(x - r * 0.8, y - r * 0.5); ctx.lineTo(x + r * 0.3, y - r * 2.1); ctx.lineTo(x + r * 0.8, y - r * 0.5); }
}

// Viele Figuren einer Farbe in einem Zug: Schatten, Körper, Köpfe
export function drawPawns(ctx, p, epoch, pts, color, r, shadow) {
  if (!pts.length) return;
  if (shadow) hatch(ctx, p.ink, () => { for (const q of pts) { ctx.moveTo(q[0] + r * 1.1 + 2, q[1] + 2.5); ctx.ellipse(q[0] + 2, q[1] + 2.5, r * 1.1, r * 0.75, 0, 0, TAU); } });
  const k = Math.min(1, r / 3.6);
  ctx.lineJoin = 'round';
  ctx.beginPath(); for (const q of pts) bodyPath(ctx, epoch, q[0], q[1], r);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = p.ink; ctx.lineWidth = W_SMALL * k; ctx.stroke();
  ctx.beginPath(); for (const q of pts) headPath(ctx, epoch, q[0], q[1] - r * 0.15, r * 0.48);
  ctx.fillStyle = epoch === 'mittel' ? tone(color, p.ink, 0.25) : tone(p.paper, p.accent, 0.25);
  ctx.fill(); ctx.lineWidth = W_INNER * k; ctx.stroke();
}

// Anhänger stehen in kleinen Gruppen (bis 3) beieinander, je Kult eigene Plätze
function drawPeople(ctx, state, s, pal, t, zoom) {
  const R = SETTLEMENT_RADIUS[s.size];
  const groups = [[null, Math.min(10, Math.ceil(unaffiliated(s) / 10)), pal.paper]];
  for (const k in s.f) if (s.f[k] >= 0.5) groups.push([+k, Math.min(24, Math.ceil(s.f[k] / 4)), state.cults[k].color]);
  for (const [cid, n, color] of groups) {
    const seed = (cid ?? 99) * 131 + s.id;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 3);
      const a = hash2(seed, g, 7) * TAU + t * 0.03 * (hash2(seed, g, 8) - 0.5);
      const r = R * (0.45 + hash2(seed, g, 9) * 0.6);
      const j = i % 3;
      const ox = j === 0 ? 0 : j === 1 ? 8 : 3, oy = j === 2 ? 7 : 0;
      const bob = Math.sin(t * 3 + i * 1.7) * 0.5;
      pts.push([s.x + Math.cos(a) * r + ox, s.y + Math.sin(a) * r + oy + bob]);
    }
    drawPawns(ctx, pal, state.epoch, pts, color, 4, zoom > 0.9);
  }
}

// Anteilsring: Tuscheband, Papier für Ungebundene, Kultfarben im Uhrzeigersinn
function drawShareRing(ctx, state, s, r, zoom, selected, t) {
  const p = PALETTES[state.epoch];
  const lw = Math.min(14, 4.5 / Math.max(zoom, 0.3));
  const pop = Math.max(1, s.pop);
  inkStroke(ctx, p.ink, p.paper, lw, () => ctx.arc(s.x, s.y, r, 0, TAU), 3 / Math.max(zoom, 0.3));
  ctx.lineCap = 'butt';
  ctx.lineWidth = lw;
  let a = -Math.PI / 2;
  for (const k in s.f) {
    const frac = s.f[k] / pop;
    if (frac < 0.005) continue;
    ctx.strokeStyle = state.cults[k].color;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, a, a + frac * TAU); ctx.stroke();
    a += frac * TAU;
  }
  if (selected) {
    ctx.setLineDash([8 / zoom, 6 / zoom]);
    ctx.lineDashOffset = -t * 20 / zoom;
    inkStroke(ctx, p.ink, p.paper, 2 / zoom, () => ctx.arc(s.x, s.y, r + lw + 6 / zoom, 0, TAU));
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
}

const labelFont = (epoch, px) => epoch === 'neu' ? `700 ${px}px 'Trebuchet MS', system-ui, sans-serif` : `700 ${px}px Georgia, serif`;

export function drawSettlementLabel(ctx, state, s, pal, zoom) {
  const R = SETTLEMENT_RADIUS[s.size];
  ctx.font = labelFont(state.epoch, 14 / zoom);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const y = s.y - R - 18 / zoom - 6;
  const mine = Math.floor(s.f[0] || 0);
  const txt = zoom > 0.5 ? `${s.name} · ${mine}/${Math.floor(s.pop)}` : s.name;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4 / zoom; ctx.strokeStyle = pal.paper; ctx.strokeText(txt, s.x, y);
  ctx.fillStyle = pal.ink; ctx.fillText(txt, s.x, y);
}

// Kraftort: Menhire im Kreis, geschnitzte Strahlen, pulsierender Kern
export function drawKraftort(ctx, k, pal, t, i) {
  const pulse = 1 + Math.sin(t * 1.6 + i) * 0.12;
  ctx.strokeStyle = pal.ink; ctx.lineWidth = W_SMALL; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU + i, r = j % 2 ? 15 : 19; ctx.moveTo(k.x + Math.cos(a) * 9, k.y + Math.sin(a) * 9); ctx.lineTo(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r); }
  ctx.stroke();
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + i, x = k.x + Math.cos(a) * 27, y = k.y + Math.sin(a) * 27;
    hatch(ctx, pal.ink, () => rect(ctx, x + 3, y + 3, 7, 9, a));
    solid(ctx, pal.stone, pal.ink, W_SMALL, () => rect(ctx, x, y, 7, 9, a));
  }
  const r = 7 * pulse;
  solid(ctx, pal.paper, pal.ink, W_BIG, () => { ctx.moveTo(k.x, k.y - r); ctx.lineTo(k.x + r * 0.7, k.y); ctx.lineTo(k.x, k.y + r); ctx.lineTo(k.x - r * 0.7, k.y); ctx.closePath(); });
}

// Anführer: doppelt so groß wie Anhänger, Stab, Ring in Kultfarbe; Strahlen zeigen die Stufe
export function drawLeader(ctx, cult, pal, t, zoom, epoch) {
  const L = cult.leader;
  if (L.dead > 0) return;
  // Weit herausgezoomt wächst der Anführer mit, damit man ihn findet
  const k = Math.max(1, 0.5 / zoom);
  if (k > 1) { ctx.save(); ctx.translate(L.x, L.y); ctx.scale(k, k); ctx.translate(-L.x, -L.y); }
  const moving = L.task && (L.task.kind === 'move' || L.channel === 0);
  const bob = moving ? Math.abs(Math.sin(t * 10)) * 2 : 0;
  const x = L.x, y = L.y - bob;
  const preaching = L.task && L.task.kind === 'preach' && L.channel > 0;
  const rays = [0, 0, 8, 16][cult.tier] || 0;
  if (rays) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.3);
    inkStroke(ctx, pal.ink, cult.color, 2, () => {
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU, r1 = (i % 2 ? 22 : 26) + cult.tier * 2;
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      }
    });
    ctx.restore();
  }
  inkStroke(ctx, pal.ink, cult.color, cult.tier ? 3 : 1.6, () => ctx.arc(x, y, 15, 0, TAU));
  hatch(ctx, pal.ink, () => ctx.ellipse(L.x + 4, L.y + 5, 9, 6, 0, 0, TAU));
  // Stab
  const sx = x + 10 * L.face, top = y - (preaching ? 22 : 14);
  inkStroke(ctx, pal.ink, epoch === 'neu' ? pal.stone : tone(pal.accent, pal.ink, 0.25), 1.6, () => { ctx.moveTo(x + 8 * L.face, y + 6); ctx.lineTo(sx, top); });
  drawPawns(ctx, pal, epoch, [[x, y]], cult.color, 7, false);
  if (preaching) solid(ctx, cult.color, pal.ink, W_SMALL, () => ctx.arc(sx, top - 2, 3 + Math.sin(t * 12) * 0.8, 0, TAU));
  if (zoom > 0.45 && !cult.isPlayer) {
    ctx.font = labelFont(epoch, 12 / zoom);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5 / zoom; ctx.strokeStyle = pal.ink; ctx.fillStyle = cult.color;
    ctx.strokeText(cult.leaderName, L.x, L.y + 20); ctx.fillText(cult.leaderName, L.x, L.y + 20);
  }
  if (k > 1) ctx.restore();
}

// Fragezeichen-Blase einmal je Palette vorgerendert (Text setzen ist teuer)
const bubbles = new Map();
function bubble(p) {
  let c = bubbles.get(p);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext('2d');
    g.setTransform(4, 0, 0, 4, 0, 0);
    solid(g, p.paper, p.ink, W_INNER, () => { g.ellipse(6, 5.5, 5.2, 4.7, 0, 0, TAU); g.moveTo(3.2, 9.2); g.lineTo(1.5, 11.5); g.lineTo(5.6, 9.9); });
    g.font = '700 8px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = p.ink; g.fillText('?', 6, 6);
    bubbles.set(p, c);
  }
  return c;
}

// Wanderer: Figur mit Bündel; Ungebundene tragen eine Fragezeichen-Blase
export function drawWanderer(ctx, w, state, pal, t) {
  const bob = Math.abs(Math.sin(t * 8 + w.id)) * 1.5;
  const x = w.x, y = w.y - bob;
  solid(ctx, tone(pal.soil, pal.ink, 0.25), pal.ink, W_INNER, () => rect(ctx, x - 3.5, y + 2, 4.5, 4.5, 0.3));
  drawPawns(ctx, pal, state.epoch, [[x, y]], w.cid === null ? pal.paper : state.cults[w.cid].color, 4.2, true);
  if (w.cid === null) ctx.drawImage(bubble(pal), x + 2, y - 19, 12, 12);
}
