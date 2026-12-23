// Orte, Menschen, Kraftorte und Schilder auf der Karte. Häuser und Plätze zeichnet villages.js,
// Menschen figures.js, Anführer leaders.js; hier liegen Vorrat, Tag- und Nachtfassung und Verteilung.
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { TAU, bake, makeCanvas, piece, P, poly, shadow, noShadow } from './paper.js';
import { hole, patternOf, HOLE_KIND } from './patterns.js';
import { sectorAt } from './territory.js';
import { glow } from './light.js';
import { Store, nightTone, figureSprite, folkFrame, variantOf, clearFigures, figureMemory, pace } from './figures.js';
import { SETTLEMENT_RADIUS, HOUSE, layoutOf, clearLayouts, drawVillage } from './villages.js';
import { leaderArt, drawLeader, drawDisciple, HALO, clearLeaders, leaderMemory } from './leaders.js';
import { resetWorks, buildingMemory } from './structures.js';

export { nightTone, SETTLEMENT_RADIUS, HOUSE, leaderArt, drawLeader, drawDisciple, HALO, figureSprite };
const SCALE = [1, 2, 3.4];

// ---------- Orte ----------
const towns = new Store(4e6);
// Speicher aller Figuren und Bauwerke in Bytes (Anzeige für den Prüfstand)
export const objectMemory = () => towns.px * 4 + figureMemory() + buildingMemory() + leaderMemory();
let bakes = 0;
export function clearLayoutCache() { towns.clear(); tags.clear(); clearLayouts(); clearFigures(); clearLeaders(); }
export const resetBakes = () => { bakes = 0; resetWorks(); pace.frame(); };

function townSprite(state, s, info, lod, night) {
  const key = `${state.epoch}${s.id}:${lod}:${night ? 1 : 0}`, sig = info.parts.map((p) => `${p.cid},${p.share},${Math.round(p.faith / 25)}`).join('|') + Math.round(s.pop / 9) + '|' + (s.holy ?? '-') + (s.plan ?? '') + (s.landmark ?? '');
  const hit = towns.get(key);
  if (hit && hit.sig === sig) return hit;
  if (bakes >= (lod ? 1 : 2) && !pace.full) { if (hit) hit.stale = true; return hit; }
  bakes++;
  if (hit) { towns.map.delete(key); towns.px -= hit.cv.width * hit.cv.height; }
  const half = SETTLEMENT_RADIUS[s.size] + 26, sp = bake(half, half, SCALE[lod], (ctx, S) => drawVillage(ctx, S, state, s, info, night, lod));
  sp.sig = sig; return towns.set(key, sp);
}

export function drawSettlement(ctx, state, s, info, lod, night) {
  // false = noch nicht gebacken, der Aufrufer versucht es im nächsten Bild wieder
  let ok = true;
  if (night < 1) { const a = townSprite(state, s, info, lod, false); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; }
  if (night > 0) { ctx.globalAlpha = night; const a = townSprite(state, s, info, lod, true); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; ctx.globalAlpha = 1; }
  return ok;
}

// ---------- Menschen ----------
export const figure = (epoch, color, night) => figureSprite(epoch, 0, 'raise', 0, color, night, 5);
const DOING = ['stand', 'stand', 'wave', 'sit', 'raise', 'carry', 'hammer', 'bow', 'hoe', 'point'], FREE = ['stand', 'sit', 'stand', 'hammer', 'carry', 'hoe', 'stand', 'sleep'];
export function drawPeople(ctx, state, s, info, t, night) {
  const { spots } = layoutOf(s), used = new Set(), list = [], res = ctx.getTransform().a > 2.4 ? 3.6 : 2.6, dark = night > 0.5;
  const crowd = (cid, n, mine, color) => {
    for (let q = 0, i = 0; q < spots.length && i < n; q++) {
      if (used.has(q) || !mine(spots[q])) continue;
      used.add(q); const seed = s.id * 53 + q * 7 + (cid ?? 9) * 3, h = hash2(seed, 2, 8); let { x, y } = spots[q], pose = (color ? DOING : FREE)[Math.floor(h * (color ? 10 : 8))], flip = hash2(seed, 3, 8) < 0.5;
      if (h > 0.62 || pose === 'carry') { // geht zwischen zwei freien Stellen hin und her
        const to = spots.find((o, j) => !used.has(j) && Math.hypot(o.x - x, o.y - y) < 24 && mine(o));
        if (to) { used.add(spots.indexOf(to)); const u = (t * 0.045 + hash2(seed, 4, 8)) % 1, v = u < 0.42 ? u / 0.42 : u < 0.5 ? 1 : u < 0.92 ? 1 - (u - 0.5) / 0.42 : 0, go = v > 0 && v < 1, back = u >= 0.5; flip = (to.x < x) !== back; x += (to.x - x) * v; y += (to.y - y) * v; pose = go ? (pose === 'carry' && !back ? 'carry' : 'walk') : 'stand'; } else if (pose === 'carry') pose = 'stand';
      }
      list.push([s.x + x, s.y + y - 5, color, variantOf(seed), pose, folkFrame(pose, t, seed), flip]); i++;
    }
  };
  for (const p of info.parts) crowd(p.cid, Math.min(12, Math.ceil(s.f[p.cid] / 5)), (q) => sectorAt(info.parts, q.a) === p, state.cults[p.cid].color);
  crowd(null, Math.min(5, Math.ceil(unaffiliated(s) / 10)), () => true, null);
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, y, c, v, pose, f, flip] of list) figureSprite(state.epoch, v, pose, f, c, dark, res).put(ctx, x, y, 0.9, flip);
}

export function drawWanderer(ctx, w, state, pal, t, night) {
  const c = w.cid === null ? null : state.cults[w.cid].color, pose = w.kind === 'fluechtling' ? 'carry' : 'walk';
  figureSprite(state.epoch, variantOf(w.id * 13), pose, folkFrame(pose, t, w.id), c, night > 0.5, ctx.getTransform().a > 2.4 ? 3.6 : 2.6).put(ctx, w.x, w.y, 1.1, w.face < 0);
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
function tag(key, epoch, text, size, { cult = null, shares = null, bg = null, ink = null, gold = false }) {
  let e = tags.get(key);
  if (e) { tags.delete(key); tags.set(key, e); return e; }
  measure ??= makeCanvas(8, 8).getContext('2d');
  measure.font = `700 ${size}px ${FONT}`;
  const pal = PALETTES[epoch], tab = cult ? size + 5 : 0, w = Math.ceil(measure.measureText(text).width) + 16 + tab, h = Math.round(size * 1.45) + (shares ? 5 : 1);
  e = bake(w / 2 + 6, h / 2 + 6, 2, (g, S) => {
    g.translate(-w / 2, -h / 2);
    const st = strip(w, h, epoch, text.length * 7 + text.charCodeAt(0));
    piece(g, S, st, bg ?? pal.paper, { lift: 2, shade: pal.shade, a: 0.55, edge: 0.5, light: '#ffffff' });
    if (gold) { g.strokeStyle = '#8a5f17'; g.lineWidth = 2.6; g.stroke(st); g.strokeStyle = '#f0bb47'; g.lineWidth = 1.7; g.stroke(st); }
    g.save(); g.clip(st);
    if (cult) { const L = cultLight(cult.color); g.fillStyle = L.deep; g.fillRect(-2, -2, tab + 4, h + 4); g.fillStyle = L.cut; g.fillRect(tab + 1.4, -2, 0.9, h + 4); }
    if (shares) { let x = tab + 2.2; const W = w - x + 1; g.fillStyle = tone(pal.paper, pal.shade, 0.32); g.fillRect(x, h - 5, W, 6); for (const [f, c] of shares) { g.fillStyle = cultLight(c).deep; g.fillRect(x, h - 5, W * f, 6); x += W * f; g.fillStyle = pal.paper; g.fillRect(x - 0.4, h - 5, 0.8, 6); } }
    g.restore();
    if (cult) { const L = cultLight(cult.color), q = new Path2D(), cx = tab / 2 + 1.5, kind = HOLE_KIND[patternOf(cult)]; if (kind === 'keil') for (let k = 0; k < 7; k++) hole(q, 'keil', cx + Math.cos((k / 7) * TAU - 1.571) * 3.9, h / 2 + Math.sin((k / 7) * TAU - 1.571) * 3.9, 1.1, (k / 7) * TAU - 1.571); else if (kind === 'punkt') for (let k = 0; k < 7; k++) hole(q, 'punkt', cx + Math.cos(k * 2.4) * k * 0.75, h / 2 + Math.sin(k * 2.4) * k * 0.75, 1.15, 0); else hole(q, kind, cx - (kind === 'sichel' ? 1 : 0), h / 2, kind === 'welle' ? 1.7 : 2.9, kind === 'dreieck' ? -Math.PI / 2 : Math.PI / 2); shadow(g, S, 0, 0, 2.5, L.core, 0.9); g.fillStyle = L.core; g.fill(q); noShadow(g); }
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
  e.put(ctx, s.x, s.y - SETTLEMENT_RADIUS[s.size] - 19 - (near ? 13 : 10) / zoom, 1 / zoom);
}

export function drawLeaderTag(ctx, state, cult, zoom) {
  if (cult.leader.dead > 0 || zoom < 0.45) return;
  const L = cultLight(cult.color), k = Math.max(1.12, 0.54 / zoom), me = cult.isPlayer, name = me ? 'Du' : cult.leaderName;
  tag(`l${state.epoch}${name}${cult.color}${me}`, state.epoch, name, me ? 13 : 12, me ? { bg: '#fff6df', ink: '#4a3208', gold: true } : { bg: L.warm, ink: L.cut }).put(ctx, cult.leader.x, cult.leader.y + 22 * k + 10 / zoom, 1 / zoom);
}
