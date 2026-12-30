// Spuren auf der Karte: Brandlöcher, Flicken, Schnipselfelder, Sprünge, Enthüllungsblätter.
// Quelle ist state.scars (PLAN.md Abschnitt 4). Kennt die Logik keine Spuren, merkt sich die
// Grafik ihre eigenen (addLocal). Sie liegen im Standbild und altern in wenigen Stufen;
// nur frische Glut wird je Bild gezeichnet.
import { hash2 } from '../core/rng.js';
import { PALETTES, cultLight, rgba, tone, WEAR } from './palette.js';
import { TAU, P, poly, texture } from './paper.js';
import { glow } from './light.js';
import { scarsOf } from './view.js';
import { drawRuin, FOOTPRINT, HEIGHT } from './structures.js';

const REACH = { ruin: 52, zorn: 62, duel: 74, beben: 104, enthuellung: 84 };
// Ruinen echter Bauwerke brauchen Platz für ihr Bild
const reachOf = (s) => (s.kind === 'ruin' && s.type ? Math.max((FOOTPRINT[s.type] ?? 24) + 26, HEIGHT[s.type] ?? 60) : REACH[s.kind] ?? 60);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Scars {
  constructor() { this.local = []; this.seen = new Map(); }
  clear() { this.local.length = 0; this.seen.clear(); }
  addLocal(state, kind, x, y, life = 45, cid) { if (scarsOf(state)) return; this.local.push({ kind, x, y, cid, t: state.time, until: state.time + life }); if (this.local.length > 8) this.local.shift(); }
  all(state) { const s = scarsOf(state); if (s) return s; if (this.local.length) this.local = this.local.filter((o) => o.until > state.time && o.t <= state.time + 1); return this.local; }

  // So weit rücken Bäume und Steine ab, damit nichts im Loch schwebt
  room(s) { return { zorn: 40, duel: 46, beben: 34, enthuellung: 62 }[s.kind] ?? reachOf(s) * 0.62; }

  // Alter 0..1, geflickt ab knapp der Hälfte, danach verblassend in fünf Stufen
  stage(state, s) {
    const forever = !Number.isFinite(s.until) || s.until === null, u = forever ? 0.6 : clamp01((state.time - s.t) / Math.max(1, s.until - s.t));
    return { tape: clamp01(Math.floor((u - 0.3) * 20) / 4), a: forever ? 1 : Math.ceil(clamp01((1 - u) * 4) * 5) / 5 };
  }
  // Rechtecke, die sich seit dem letzten Bild geändert haben
  watch(state) {
    const now = new Map(), out = [], box = (s) => { const r = reachOf(s); return { x: s.x - r, y: s.y - r, w: r * 2, h: r * 2 }; };
    for (const s of this.all(state)) { const q = this.stage(state, s); now.set(`${s.kind}|${Math.round(s.x)}|${Math.round(s.y)}|${s.t}`, { v: `${q.tape}|${q.a}`, b: box(s) }); }
    for (const [k, e] of now) if (this.seen.get(k)?.v !== e.v) out.push(e.b);
    for (const [k, e] of this.seen) if (!now.has(k)) out.push(e.b);
    this.seen = now; return out;
  }

  drawStill(c, state, v, night, lod = 1) {
    const pal = PALETTES[state.epoch];
    for (const s of this.all(state)) {
      const R = reachOf(s); if (s.x + R < v.x0 || s.x - R > v.x1 || s.y + R < v.y0 || s.y - R > v.y1) continue;
      const q = this.stage(state, s); if (q.a <= 0) continue;
      const o = { c, pal, ep: state.epoch, seed: (Math.round(s.x * 3) + Math.round(s.y * 7)) & 4095, tape: q.tape, dim: (h) => (night ? tone(h, pal.night, 0.55) : h), L: s.cid !== undefined && s.cid !== null && state.cults[s.cid] ? cultLight(state.cults[s.cid].color) : null, night };
      c.save(); c.translate(s.x, s.y); c.globalAlpha = q.a; c.lineJoin = 'round'; if (s.kind === 'ruin' && s.type) soot(o); else (DRAW[s.kind] ?? DRAW.zorn)(o); c.restore();
      if (s.kind === 'ruin' && s.type) { drawRuin(c, state.epoch, s, lod, night, q.a); c.save(); c.translate(s.x, s.y); c.globalAlpha = q.a; tapes(o); c.restore(); }
    }
  }
  // Glut in den ersten Sekunden
  drawLive(c, state, v, t) {
    for (const s of this.all(state)) {
      const age = state.time - s.t; if (age < 0 || age > 9 || (s.kind !== 'zorn' && s.kind !== 'ruin') || s.x < v.x0 || s.x > v.x1 || s.y < v.y0 || s.y > v.y1) continue;
      const h = 1 - age / 9; c.globalCompositeOperation = 'lighter'; glow(c, s.x, s.y, 46 + Math.sin(t * 9) * 3, WEAR.ember, 0.5 * h); c.globalCompositeOperation = 'source-over';
      c.lineWidth = 2.2; c.strokeStyle = `rgba(255,${120 + 80 * h | 0},50,${h})`; c.stroke(ringAt(s));
    }
  }
}
const loop = (r, seed, j, n = 34) => P((p) => poly(p, Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, d = r * (1 + Math.sin(a * 3 + seed) * 0.07 + Math.sin(a * 5 - seed) * 0.05 + (hash2(seed, k, 4) - 0.5) * j); return [Math.cos(a) * d, Math.sin(a) * d]; })));
const ringAt = (s) => { const p = new Path2D(), seed = (Math.round(s.x * 3) + Math.round(s.y * 7)) & 4095; p.addPath(loop(s.kind === 'ruin' ? 21 : 27, seed, 0.14), new DOMMatrix().translate(s.x, s.y)); return p; };

function strip(o, x, y, rot, w, h, u = 1) {
  if (u <= 0) return; const { c, pal, dim } = o; c.save(); c.translate(x, y); c.rotate(rot); w *= u;
  c.fillStyle = rgba(pal.shade, 0.32); c.fillRect(-w / 2 + 1.4, -h / 2 + 2, w, h); c.fillStyle = dim(WEAR.tape); c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = dim(WEAR.tapeEdge); c.fillRect(-w / 2, -h / 2, 1.1, h); c.fillRect(w / 2 - 1.1, -h / 2, 1.1, h); c.fillStyle = rgba('#ffffff', o.night ? 0.05 : 0.3); c.fillRect(-w / 2, -h / 2, w, h * 0.24); c.restore();
}
function scraps(o, n, r0, r1, big = 6, print = false) {
  const { c, pal, dim, seed } = o;
  for (let k = 0; k < n; k++) {
    const a = hash2(seed, k, 11) * TAU, r = r0 + (r1 - r0) * Math.sqrt(hash2(seed, k, 12)), w = big * (0.5 + hash2(seed, k, 13)), h = w * (0.5 + 0.5 * hash2(seed, k, 14));
    c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.9); c.rotate(hash2(seed, k, 15) * TAU);
    const p = P((q) => poly(q, [[-w, -h], [w * 0.8, -h * 0.9], [w, h * 0.7], [w * 0.1, h], [-w * 0.9, h * 0.8]])); c.save(); c.translate(1, 1.6); c.fillStyle = rgba(pal.shade, 0.4); c.fill(p); c.restore();
    c.fillStyle = dim(WEAR.scrap[k & 3]); c.fill(p); if (print) { c.fillStyle = rgba(pal.shade, 0.5); for (let q = 0; q < 3; q++) c.fillRect(-w * 0.7, -h * 0.5 + q * h * 0.45, w * (q === 2 ? 0.8 : 1.3), Math.max(0.7, h * 0.14)); } c.restore();
  }
}
function slash(o, rot, len, wide, u) {
  const { c, pal, dim, seed } = o, n = 14, pts = Array.from({ length: n + 1 }, (_, k) => [(k / n - 0.5) * len, (hash2(seed + rot * 10, k, 5) - 0.5) * 5]), w = (k) => wide * (1 - u * 0.75) * Math.sin((k / n) * Math.PI);
  c.save(); c.rotate(rot); const p = P((q) => poly(q, [...pts.map(([x, y], k) => [x, y - w(k)]), ...pts.map(([x, y], k) => [x, y + w(k)]).reverse()]));
  c.strokeStyle = dim(pal.core); c.lineWidth = 3.6; c.stroke(p); c.fillStyle = tone(pal.shade, '#000000', 0.25); c.fill(p); c.restore();
}
const soot = ({ c, seed }) => { const a = c.globalAlpha; c.fillStyle = WEAR.soot; c.globalAlpha = a * 0.26; c.fill(loop(38, seed, 0.18)); c.globalAlpha = a * 0.6; c.fill(loop(25, seed, 0.2)); c.globalAlpha = a; };
const tapes = (o) => { strip(o, -4, 6, 0.32, 52, 7, clamp01(o.tape * 1.6)); strip(o, 5, 3, -0.4, 46, 7, clamp01(o.tape * 1.6 - 0.5)); };
const DRAW = {
  // Brandloch durch alle Bögen, später mit Klebestreifen geflickt
  zorn(o) {
    const { c, pal, seed, dim, tape } = o, r = 31, a = c.globalAlpha;
    c.fillStyle = WEAR.soot; c.globalAlpha = a * 0.22; c.fill(loop(r * 1.7, seed, 0.16)); c.globalAlpha = a * 0.45; c.fill(loop(r * 1.36, seed, 0.14)); c.globalAlpha = a; c.fill(loop(r * 1.13, seed, 0.16));
    const h = loop(r * 0.87, seed, 0.14); // nach unten wird es dunkler, nie blau: Es soll kein Teich sein
    c.fillStyle = dim(tone(pal.land4, WEAR.soot, 0.3)); c.fill(h); c.save(); c.clip(h); for (const [q, k] of [[0.74, 0.55], [0.55, 0.78], [0.34, 0.95]]) { c.translate(1.8, 2.8); c.fillStyle = rgba(pal.core, 0.22); c.fill(loop(r * q + 1.2, seed, 0.12)); c.fillStyle = dim(tone(pal.hill2, WEAR.soot, k)); c.fill(loop(r * q, seed, 0.12)); } c.restore();
    scraps(o, 6, 26, 50, 3.4);
    for (let k = 0; k < 3; k++) strip(o, (k - 1) * 3, (k - 1) * r * 0.62, [0.12, -0.06, 0.09][k], r * 2.5, r * 0.46, clamp01(tape * 1.8 - k * 0.4));
  },
  // Verkohlter Grundriss, stehengebliebene Wandreste, Schutt, Absperrband
  ruin(o) {
    const { c, pal, seed, dim } = o; soot(o);
    scraps(o, 14, 8, 40, 4.6);
    for (let k = 0; k < 5; k++) { const q = (k / 5) * TAU + seed, x = Math.cos(q) * 19, y = Math.sin(q) * 14, h = 11 + hash2(seed, k, 8) * 13, w = 7;
      const p = P((s) => poly(s, [[x - w, y], [x - w, y - h * 0.7], [x - w * 0.4, y - h], [x, y - h * 0.62], [x + w * 0.5, y - h * 0.86], [x + w, y - h * 0.3], [x + w, y]])); c.save(); c.translate(3, 2.4); c.fillStyle = rgba(pal.shade, 0.4); c.fill(p); c.restore();
      c.fillStyle = dim(tone(pal.house, WEAR.ash, 0.45)); c.fill(p); c.strokeStyle = WEAR.soot; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - w, y - h * 0.7); c.lineTo(x - w * 0.4, y - h); c.lineTo(x, y - h * 0.62); c.lineTo(x + w * 0.5, y - h * 0.86); c.lineTo(x + w, y - h * 0.3); c.stroke(); }
    tapes(o);
  },
  // Zwei Schnitte über Kreuz, ringsum Fetzen beider Umhänge
  duel(o) { slash(o, 0.55, 104, 5, o.tape); slash(o, -0.7, 88, 4, o.tape); scraps(o, 18, 16, 62, 4.2); if (o.L) { const { c, L, seed } = o; for (let k = 0; k < 7; k++) { const a = hash2(seed, k, 31) * TAU, r = 20 + hash2(seed, k, 32) * 40; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a * 3); c.fillStyle = o.dim(L.paper); c.fillRect(-4, -1.6, 8, 3.2); c.restore(); } } strip(o, 14, 10, 0.55 + 1.57, 26, 8, o.tape * 1.4); strip(o, -16, -9, 0.55 + 1.4, 24, 8, o.tape * 1.4 - 0.4); },
  // Langer Sprung mit Seitenästen, an drei Stellen geklebt
  // Wegbruch: Stammeszeit = Risse im Boden · Mittelalter = verstreute Bohlen und Splitter · Neuzeit = Hütchen, Zettel, Reifenspur
  beben(o) {
    const { c, pal, dim, seed } = o;
    if (pal === PALETTES.mittel) {
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + hash2(seed, k, 41), r = 20 + hash2(seed, k, 42) * 34, l = 9 + hash2(seed, k, 43) * 11; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.8); c.rotate(a * 2.3); c.fillStyle = rgba(pal.shade, 0.35); c.fillRect(-l / 2 + 1.2, -1, l, 5); c.fillStyle = dim(k % 2 ? '#a3835f' : '#8a6c50'); c.fillRect(-l / 2, -2.4, l, 4.8); c.strokeStyle = dim(pal.core); c.lineWidth = 0.7; c.strokeRect(-l / 2, -2.4, l, 4.8); c.restore(); }
      scraps(o, 8, 16, 46, 2.8); return;
    }
    if (pal === PALETTES.neu) {
      for (const s of [-1, 1]) { c.strokeStyle = rgba(pal.shade, 0.32); c.lineWidth = 2.6; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(-44, 20 + s * 4); c.quadraticCurveTo(-8, 26 + s * 4, 26, 44 + s * 4); c.stroke(); c.setLineDash([]); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5, x = Math.cos(a) * (30 + hash2(seed, k, 44) * 12), y = Math.sin(a) * (24 + hash2(seed, k, 45) * 10); c.fillStyle = rgba(pal.shade, 0.35); c.beginPath(); c.ellipse(x + 1.4, y + 1, 5.4, 2.4, 0, 0, TAU); c.fill(); c.fillStyle = dim('#e06a2c'); c.fill(P((q) => poly(q, [[x - 4.2, y], [x - 1, y - 10], [x + 1, y - 10], [x + 4.2, y]]))); c.fillStyle = dim('#fdf6ea'); c.fill(P((q) => poly(q, [[x - 2.9, y - 4], [x - 2, y - 6.8], [x + 2, y - 6.8], [x + 2.9, y - 4]]))); }
      scraps(o, 7, 20, 52, 3, true); return;
    }
    slash(o, 0.32, 190, 6, o.tape * 0.6); for (const [x, y, r, l] of [[-46, -16, 1.35, 46], [30, 12, -0.9, 52], [58, 20, 1.2, 34]]) { o.c.save(); o.c.translate(x, y); slash({ ...o, seed: o.seed + l }, r, l, 3, o.tape * 0.6); o.c.restore(); } [-52, 4, 54].forEach((d, k) => strip(o, d * 0.95, d * 0.31, 0.32 + 1.57 + (k - 1) * 0.14, 34, 11, clamp01(o.tape * 1.8 - k * 0.35)));
  },
  // Verstreute Druckbögen; mittendrin ein zerrissenes Bild des Kults
  enthuellung(o) {
    const { c, pal, dim, L, seed } = o; scraps(o, 17, 12, 74, 8, true);
    for (const d of [-1, 1]) { c.save(); c.translate(d * 9, d * 2); c.rotate(d * 0.16); const e = Array.from({ length: 7 }, (_, k) => [-d * (3 + hash2(seed, k, 41) * 5), -20 + (k / 6) * 40]), p = P((q) => poly(q, [[d * 15, -20], ...e, [d * 15, 20]])); c.save(); c.translate(1.6, 2.6); c.fillStyle = rgba(pal.shade, 0.45); c.fill(p); c.restore(); c.fillStyle = dim('#f6f0e2'); c.fill(p); c.clip(p); c.translate(-d * 9, 0); c.fillStyle = dim(L ? L.deep : pal.hill1); c.beginPath(); c.arc(0, -4, 10, 0, TAU); c.fill(); c.fillStyle = dim(L ? L.core : pal.paper); c.beginPath(); c.arc(0, -4, 5, 0, TAU); c.fill(); c.fillStyle = rgba(pal.shade, 0.6); c.fillRect(-13, 10, 26, 2); c.fillRect(-13, 14, 20, 2); c.restore(); }
    strip(o, 0, 0, -0.5, 40, 8, clamp01(o.tape * 1.5));
  },
};
