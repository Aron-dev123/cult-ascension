// Schilder auf der Karte: Papierstreifen mit Kultlasche und Anteilsband für Orte, Namensstreifen für Anführer.
// Sie weichen einander aus: Das Ortsschild rückt nach oben, wenn darunter ein Anführer steht, Namensstreifen
// wechseln die Seite. Wechsel haben Trägheit (Vorrang für die bisherige Lage) und gleiten, damit nichts flackert.
// Weit herausgezoomt bleibt nur dein eigener Streifen: dunkel, mit Zeiger auf die Figur. Rivalen verrät dort die Farbe.
import { TOWN_RADIUS } from '../core/config.js';
import { hash2 } from '../core/rng.js';
import { PALETTES, cultLight, tone } from './palette.js';
import { TAU, bake, makeCanvas, piece, P, poly, shadow, noShadow } from './paper.js';
import { emblem } from './props.js';
import { HALO, leaderSpot } from './leaders.js';
import { lantern } from './roads.js';
import { glow } from './light.js';
import { heartCults } from './view.js';
import { drawSign } from './landmarks.js';
import { landmarkOf } from '../core/data/stories.js';

const FONT = "Barlow, 'Barlow Semi Condensed', 'Bahnschrift', system-ui, sans-serif", PAD = 6;
const tags = new Map(); let measure = null, asked = false;
export const clearTags = () => tags.clear();
// Die Schrift lädt nebenher; ist sie da, werden alle Schilder einmal neu geschnitten
function askFont() { asked = true; document.fonts?.load("700 13px Barlow").then((f) => { if (f.length) tags.clear(); }).catch(() => {}); }

function strip(w, h, epoch, seed) {
  if (epoch === 'neu') return P((p) => { const r = 2.6; p.moveTo(0, 0); p.lineTo(w, 0); p.lineTo(w, h / 2 - r); p.arc(w, h / 2, r, -Math.PI / 2, Math.PI / 2, true); p.lineTo(w, h); p.lineTo(0, h); p.lineTo(0, h / 2 + r); p.arc(0, h / 2, r, Math.PI / 2, -Math.PI / 2, true); p.closePath(); });
  if (epoch === 'mittel') return P((p) => poly(p, [[0, 0], [w, 0], [w - 4, h / 2], [w, h], [0, h], [4, h / 2]]));
  return P((p) => { const top = [], bot = [], n = Math.ceil(w / 7); for (let k = 0; k <= n; k++) { top.push([(k / n) * w, hash2(seed, k, 1) * 1.8]); bot.unshift([(k / n) * w, h - hash2(seed, k, 2) * 1.8]); } poly(p, [...top, [w - 1.6, h * 0.35], [w + 0.6, h * 0.65], ...bot, [1.6, h * 0.7], [-0.6, h * 0.35]]); });
}
// seal = Farbe eines Siegels am rechten Rand (Freibrief), sign = gestanztes Wahrzeichen vor dem Namen.
// Das Zeichen teilt sich den Platz mit den Rändern, damit das Schild kaum breiter wird
function tag(key, epoch, text, size, { cult = null, shares = null, bg = null, ink = null, gold = false, seal = null, sign = null }) {
  const hit = tags.get(key); if (hit) { tags.delete(key); tags.set(key, hit); return hit; }
  if (!asked) askFont();
  measure ??= makeCanvas(8, 8).getContext('2d'); measure.font = `700 ${size}px ${FONT}`;
  const pal = PALETTES[epoch], tab = cult ? size + 5 : 0, mark = sign ? size * 0.92 : 0, left = tab + (sign ? (cult ? 3 : epoch === 'mittel' ? 5.6 : 4) + mark + 2.4 : 8), w = Math.ceil(left + measure.measureText(text).width + (sign ? 5.2 : 8)) + (seal ? 15 : 0), h = Math.round(size * 1.45) + (shares ? 5 : 1);
  const e = bake(w / 2 + PAD, h / 2 + PAD, 2, (g, S) => {
    g.translate(-w / 2, -h / 2);
    const st = strip(w, h, epoch, text.length * 7 + text.charCodeAt(0));
    piece(g, S, st, bg ?? pal.paper, { lift: 2, shade: pal.shade, a: 0.55, edge: 0.5, light: '#ffffff' });
    if (gold) { g.strokeStyle = '#8a5f17'; g.lineWidth = 2.6; g.stroke(st); g.strokeStyle = '#f0bb47'; g.lineWidth = 1.7; g.stroke(st); }
    g.save(); g.clip(st);
    if (cult) { const L = cultLight(cult.color); g.fillStyle = L.deep; g.fillRect(-2, -2, tab + 4, h + 4); g.fillStyle = L.cut; g.fillRect(tab + 1.4, -2, 0.9, h + 4); }
    if (shares) { let x = tab + 2.2; const W = w - x + 1; g.fillStyle = tone(pal.paper, pal.shade, 0.32); g.fillRect(x, h - 5, W, 6); for (const [f, c] of shares) { g.fillStyle = cultLight(c).deep; g.fillRect(x, h - 5, W * f, 6); x += W * f; g.fillStyle = pal.paper; g.fillRect(x - 0.4, h - 5, 0.8, 6); } }
    g.restore();
    if (cult) { const L = cultLight(cult.color); shadow(g, S, 0, 0, 2.5, L.core, 0.9); g.fillStyle = L.core; g.fill(emblem(cult, tab / 2 + 1.5, h / 2)); noShadow(g); }
    if (seal) { const L = cultLight(seal), x = w - 13, y = (h - (shares ? 5 : 0)) / 2 + 0.6; piece(g, S, P((p) => { for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU, r = 5.8 + (k % 2) * 0.7; p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } p.closePath(); }), L.deep, { lift: 1, shade: L.cut, light: L.warm }); g.fillStyle = L.core; g.beginPath(); g.arc(x, y, 2.1, 0, TAU); g.fill(); }
    g.font = `700 ${size}px ${FONT}`; g.textBaseline = 'middle'; g.fillStyle = ink ?? pal.ink; g.fillText(text, left, (h - (shares ? 4 : 0)) / 2 + 0.8);
    if (sign) drawSign(g, sign, left - 2.4 - mark / 2, (h - (shares ? 4.6 : 0)) / 2 + 0.2, mark / 12, tone(pal.ink, pal.paper, 0.14));
  });
  tags.set(key, e); if (tags.size > 140) tags.delete(tags.keys().next().value);
  return e;
}
function townTag(state, s, info, zoom) {
  const near = zoom > 0.5, txt = near ? `${s.name} \u2009${Math.floor(s.f[0] || 0)}/${Math.floor(s.pop)}` : s.name, sign = s.landmark ?? landmarkOf(state, s.id).id, charter = s.lord?.charter ?? null, seal = near && charter !== null ? state.cults[charter]?.color : null;
  const top = info.parts.reduce((a, b) => (!a || b.share > a.share ? b : a), null), shares = info.parts.map((p) => [Math.min(1, p.share), state.cults[p.cid].color]);
  return tag(`${state.epoch}${txt}|${near}|${shares.join()}|${top?.cid}|${seal}|${sign}`, state.epoch, txt, near ? 13 : 11.5, { cult: top ? state.cults[top.cid] : null, shares: shares.length ? shares : null, seal, sign });
}
export function leaderTag(epoch, cult, far = false) {
  const L = cultLight(cult.color), me = cult.isPlayer, name = me ? 'Du' : cult.leaderName;
  if (far) return tag(`l${epoch}${name}weit`, epoch, name, 15, { bg: PALETTES[epoch].shade, ink: '#ffe9b0', gold: true });
  return tag(`l${epoch}${name}${cult.color}${me}`, epoch, name, me ? 13 : 12, me ? { bg: '#fff6df', ink: '#4a3208', gold: true } : { bg: L.warm, ink: L.cut });
}
// Größe, in der leaders.js die Figur zeichnet
const figureScale = (zoom) => Math.max(1.12, 0.54 / zoom);
// Einzelnes Namensschild an fester Stelle (Musterbögen)
export function drawLeaderTag(ctx, state, cult, zoom) { leaderTag(state.epoch, cult).put(ctx, cult.leader.x, cult.leader.y + 22 * figureScale(zoom) + 10 / zoom, 1 / zoom); }

// Goldener Papierzeiger vom Streifen (x1, y1) zum Rand der Figur (Mitte x0, y0, Halbmesser r)
function pointer(ctx, x0, y0, r, x1, y1, z) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, u = (x1 - x0) / l, v = (y1 - y0) / l, at = (d, s) => [(x0 + u * d - v * s) / z, (y0 + v * d + u * s) / z];
  for (const [b, o, c] of [[7.4, -1.6, '#5a3c10'], [5.4, 0.6, '#f0bb47']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(...at(r + o, 0)); ctx.lineTo(...at(l, b)); ctx.lineTo(...at(l, -b)); ctx.closePath(); ctx.fill(); }
}

const cover = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];

// Gerechnet wird in CSS-Pixeln relativ zur Welt (Weltmaß × Zoom); Lagen bleiben je Schild gemerkt.
export class Labels {
  // signs und people = Lage aller Schilder und Figuren im letzten Bild, denen die Sprechblasen ausweichen
  constructor() { this.town = new Map(); this.lead = new Map(); this.signs = []; this.people = []; }
  clear() { this.town.clear(); this.lead.clear(); this.signs = []; this.people = []; }
  // Abstand einer Kartenstelle zum Namensstreifen eines Anführers in Bildpunkten: Der Streifen gehört zur Figur, auch wenn er ausgewichen ist
  gap(id, x, y, z) { const b = this.lead.get(id)?.box; return b ? Math.hypot(Math.max(b[0] - x * z, 0, x * z - b[2]), Math.max(b[1] - y * z, 0, y * z - b[3])) : Infinity; }

  draw(ctx, state, towns, cults, look, z, t, dt, night = 0) {
    const ease = (u, to, v) => (dt > 0 ? u + (to - u) * Math.min(1, dt * v) : to), k = figureScale(z) * z, seenT = new Set(), seenL = new Set();
    const people = cults.map((c) => { const at = leaderSpot(c), x = at.x * z, y = at.y * z, r = Math.max(17, (HALO[c.tier] ?? 0) * 0.8) * k; return { c, x, y, box: [x - r, y - Math.max(30 * k, r), x + r, y + 15 * k] }; }), signs = [];
    for (const s of towns) {
      const e = townTag(state, s, look(s), z), w = e.hw - PAD, h = e.hh - PAD, x = s.x * z, y = (s.y - TOWN_RADIUS[s.size] - 19) * z - (z > 0.5 ? 13 : 10);
      let m = this.town.get(s.id); const fresh = !m; if (fresh) this.town.set(s.id, (m = { up: 0 })); seenT.add(s.id);
      // Wie weit muss das Schild hoch, damit jede Figur darunter frei bleibt? Wer schon ausweicht, bleibt etwas länger oben.
      let want = 0; const far = 34 + 48 * k, slack = m.up > 1 ? 9 : 1;
      for (let i = 0; i < 3; i++) for (const p of people) if (cover(grow([x - w, y - want - h, x + w, y - want + h], slack), p.box)) { const up = y + h + 3 - p.box[1]; if (up > want && up <= far) want = up; }
      m.up = fresh ? want : ease(m.up, want, 9); if (Math.abs(m.up - want) < 0.3) m.up = want;
      e.put(ctx, s.x, (y - m.up) / z, 1 / z);
      const hearts = heartCults(state, s.id), q = Math.max(1, 0.62 / z); signs.push([x - w, y - m.up - h, x + w + hearts.length * 14 * q * z, y - m.up + h]);
      hearts.forEach((c, i) => { const u = (x + w + 1) / z + i * 14 * q, v = (y - m.up + h) / z; ctx.globalCompositeOperation = 'lighter'; glow(ctx, u + 6 * q, v - 21 * q, (17 + Math.sin(t * 2.3 + s.id) * 1.4) * q, cultLight(c.color).paper, 0.35 + night * 0.45); ctx.globalCompositeOperation = 'source-over'; lantern(state.epoch, c, PALETTES[state.epoch]).put(ctx, u, v, q); });
    }
    // Namensstreifen: unten, rechts, links, oben; der eigene zuerst
    const far = z < 0.45, named = far ? people.filter((p) => p.c.isPlayer) : [...people].sort((a, b) => (b.c.isPlayer ? 1 : 0) - (a.c.isPlayer ? 1 : 0) || a.c.id - b.c.id);
    for (const p of named) {
      const e = leaderTag(state.epoch, p.c, far), w = e.hw - PAD, h = e.hh - PAD, r = Math.max(17, (HALO[p.c.tier] ?? 0) * 1.12) * k, up = 6 * k, side = far ? r + w + 9 : 19 * k + w + 3;
      const spots = far ? [[0, r + h + 9 - up], [side, -up], [-side, -up], [0, -r - h - 9 - up], [0, r + h * 3 + 9 - up]] : [[0, 22 * k + 10], [side, 2], [-side, 2], [0, -Math.max(32 * k, (HALO[p.c.tier] ?? 0) * k) - h - 3], [0, 22 * k + 12 + h * 2]];
      const box = ([dx, dy]) => [p.x + dx - w, p.y + dy - h, p.x + dx + w, p.y + dy + h], cost = (o, i) => { const b = grow(box(o), 1), area = 4 * w * h; let c = [0, 0.09, 0.1, 0.13, 0.16][i]; for (const r of signs) c += cover(b, r) / area; for (const q of people) if (q !== p) c += (0.7 * cover(b, q.box)) / area; return c; };
      const all = spots.map(cost); let best = 0; all.forEach((c, i) => { if (c < all[best]) best = i; });
      let m = this.lead.get(p.c.id); const fresh = !m; if (fresh) this.lead.set(p.c.id, (m = { at: best, since: t, dx: spots[best][0], dy: spots[best][1] })); seenL.add(p.c.id);
      if (best !== m.at && all[m.at] - all[best] > 0.12 && (t - m.since > 0.6 || t < m.since)) { m.at = best; m.since = t; }
      m.dx = ease(m.dx, spots[m.at][0], 11); m.dy = ease(m.dy, spots[m.at][1], 11);
      if (far) pointer(ctx, p.x, p.y - up, r + 1, p.x + m.dx, p.y + m.dy, z);
      signs.push((m.box = box([m.dx, m.dy]))); e.put(ctx, (p.x + m.dx) / z, (p.y + m.dy) / z, 1 / z);
    }
    this.signs = signs; this.people = people;
    for (const id of this.town.keys()) if (!seenT.has(id)) this.town.delete(id);
    for (const id of this.lead.keys()) if (!seenL.has(id)) this.lead.delete(id);
  }
}
