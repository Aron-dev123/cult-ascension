// Straßen: Geometrie, Brücken, Schnitte und das leuchtende Pilgernetz.
// Der Weg selbst liegt in den Geländekacheln (paint), Risse und Flicken im Standbild (drawStill),
// die wandernden Lichtpunkte des Netzes kommen je Bild als ein einziger gestrichelter Zug (drawNets).
import { TOWN_RADIUS } from '../core/config.js';
import { hash2 } from '../core/rng.js';
import { WATER_LEVEL } from '../core/world.js';
import { cultLight, rgba, tone, LIGHT, WEAR } from './palette.js';
import { TAU, P, poly, bake, piece, shadow, noShadow, texture } from './paper.js';
import { glow } from './light.js';
import { netRoads, roadCut, roadHealed, roadsOf } from './view.js';

const WIDTH = { stamm: 4.6, mittel: 5, neu: 6.5 }, ROUGH = { stamm: 2.6, mittel: 0.8, neu: 0 };
const at = (r, t) => { const u = 1 - t; return [u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, u * u * r.ay + 2 * u * t * r.cy + t * t * r.by]; };

// Ersatz, solange die Logik keine Straßen liefert: jeder Ort mit seinen zwei nächsten Nachbarn
function fallback(seed, settlements, high) {
  const roads = [], seen = new Set();
  for (const a of settlements) {
    const near = settlements.filter((b) => b !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, 2);
    for (const b of near) {
      const key = Math.min(a.id, b.id) * 1000 + Math.max(a.id, b.id), len = Math.hypot(b.x - a.x, b.y - a.y);
      if (seen.has(key) || len > 700) continue;
      seen.add(key);
      const bend = (hash2(seed + 21, a.id, b.id) - 0.5) * 0.35 * len;
      const r = { id: roads.length, a: a.id, b: b.id, ax: a.x, ay: a.y, bx: b.x, by: b.y, len, cx: (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend, cy: (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend };
      let w = 0;
      for (let t = 0.1; t < 0.95; t += 0.05) if (high(...at(r, t)) < WATER_LEVEL) w++;
      if (w <= 1) roads.push(r);
    }
  }
  return roads;
}

export class Roads {
  // list = state.roads oder null; high(x, y) = Geländehöhe
  constructor(seed, epoch, settlements, list, high) {
    this.epoch = epoch; this.w = WIDTH[epoch]; this.settlements = settlements;
    this.list = (list || fallback(seed, settlements, high)).map((q, k) => this.shape(q, seed + k, high));
    this.byId = new Map(this.list.map((r) => [r.id, r]));
  }

  shape(q, seed, high) {
    const r = { id: q.id, a: q.a, b: q.b, ax: q.ax, ay: q.ay, bx: q.bx, by: q.by, cx: q.cx ?? (q.ax + q.bx) / 2, cy: q.cy ?? (q.ay + q.by) / 2, seed };
    const len = Math.hypot(q.bx - q.ax, q.by - q.ay) || 1, n = Math.max(2, Math.ceil(len / 10));
    r.pts = Array.from({ length: n + 1 }, (_, k) => at(r, k / n));
    r.x0 = Math.min(r.ax, r.bx, r.cx) - 14; r.x1 = Math.max(r.ax, r.bx, r.cx) + 14; r.y0 = Math.min(r.ay, r.by, r.cy) - 14; r.y1 = Math.max(r.ay, r.by, r.cy) + 14;
    r.path = this.strip(r.pts, this.w, seed, ROUGH[this.epoch]);
    r.lane = this.strip(r.pts, this.w + 2.6, seed + 5, ROUGH[this.epoch] * 0.6);       // Aussparung im Gebiet
    r.laneRim = this.strip(r.pts, this.w + 4, seed + 5, ROUGH[this.epoch] * 0.9);
    r.line = P((p) => { p.moveTo(r.ax, r.ay); p.quadraticCurveTo(r.cx, r.cy, r.bx, r.by); });
    // Brücken: zusammenhängende Strecken über Wasser, an beiden Ufern etwas verlängert
    r.spans = []; let from = -1;
    for (let k = 0; k <= n + 1; k++) {
      const wet = k <= n && high(...r.pts[k]) < WATER_LEVEL + 0.004;
      if (wet && from < 0) from = k;
      if (!wet && from >= 0) { if (k - from > 1) r.spans.push([Math.max(0, from - 2), Math.min(n, k + 1)]); from = -1; }
    }
    // Netzlinie: der Weg ohne die beiden Ortsplätze, je Richtung ein Pfad
    const ta = Math.min(0.42, ((TOWN_RADIUS[this.settlements[q.a]?.size] ?? 46) + 22) / len), tb = 1 - Math.min(0.42, ((TOWN_RADIUS[this.settlements[q.b]?.size] ?? 46) + 22) / len);
    const [px, py] = at(r, ta), [qx, qy] = at(r, tb), m = [(1 - ta) * ((1 - tb) * r.ax + tb * r.cx) + ta * ((1 - tb) * r.cx + tb * r.bx), (1 - ta) * ((1 - tb) * r.ay + tb * r.cy) + ta * ((1 - tb) * r.cy + tb * r.by)];
    r.go = [[px, py, m[0], m[1], qx, qy], [qx, qy, m[0], m[1], px, py]];
    // Schnittstelle: Mitte der Strecke, auf Brücken deren Mitte
    const mid = r.spans.length ? (r.spans[0][0] + r.spans[0][1]) >> 1 : n >> 1, u = r.pts[Math.max(0, mid - 1)], v = r.pts[Math.min(n, mid + 1)];
    r.cutAt = { x: r.pts[mid][0], y: r.pts[mid][1], rot: Math.atan2(v[1] - u[1], v[0] - u[0]) };
    return r;
  }

  // Papierstreifen entlang der Punkte, Kante je Epoche unruhig
  strip(pts, w, seed, rough) {
    const L = [], R = [];
    pts.forEach((q, k) => {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, j1 = (hash2(seed, k, 1) - 0.5) * rough, j2 = (hash2(seed, k, 2) - 0.5) * rough;
      L.push([q[0] + nx * (w + j1), q[1] + ny * (w + j1)]); R.unshift([q[0] - nx * (w + j2), q[1] - ny * (w + j2)]);
    });
    return P((p) => poly(p, [...L, ...R]));
  }

  near(x0, y0, x1, y1) { return this.list.filter((r) => r.x1 > x0 && r.x0 < x1 && r.y1 > y0 && r.y0 < y1); }
  dist(x, y, list = this.list) {
    let d = 1e9;
    for (const r of list) {
      if (x < r.x0 - 20 || x > r.x1 + 20 || y < r.y0 - 20 || y > r.y1 + 20) continue;
      for (const q of r.pts) { const v = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (v < d) d = v; }
    }
    return Math.sqrt(d);
  }

  // In Kacheln und Übersicht: Streifen, Fahrspur, Brücken
  paint(ctx, x0, y0, w, h, S, pal) {
    const rs = this.near(x0 - 30, y0 - 30, x0 + w + 30, y0 + h + 30), kind = this.epoch === 'stamm' ? 'faser' : this.epoch === 'mittel' ? 'buetten' : 'wellpappe';
    for (const r of rs) { shadow(ctx, S, 0.8, 1.4, 2.2, pal.shade, 0.4); ctx.fillStyle = tone(pal.road, pal.edge, 0.5); ctx.fill(r.path); noShadow(ctx); }
    for (const r of rs) { ctx.fillStyle = pal.road; ctx.fill(r.path); if (S > 1) { ctx.fillStyle = texture(ctx, kind, 0.4); ctx.fill(r.path); } }
    if (S >= 0.9) {
      ctx.strokeStyle = pal.roadMark; ctx.lineCap = 'butt';
      const [lw, dash] = this.epoch === 'stamm' ? [1.1, [2.5, 7]] : this.epoch === 'mittel' ? [1, [5, 4]] : [1.3, [8, 7]];
      ctx.lineWidth = lw; ctx.setLineDash(dash); for (const r of rs) ctx.stroke(r.line); ctx.setLineDash([]);
    }
    for (const r of rs) for (const s of r.spans) this.bridge(ctx, r, s, S, pal);
  }

  bridge(ctx, r, [i, j], S, pal) {
    const pts = r.pts.slice(i, j + 1), ep = this.epoch, w = this.w + (ep === 'neu' ? 2.6 : 2);
    const deck = this.strip(pts, w, r.seed, ep === 'stamm' ? 1.6 : 0), col = { stamm: '#b39a7d', mittel: '#ded6c8', neu: '#8b8f99' }[ep];
    const cross = (off, half, each, a, b) => { ctx.lineWidth = half; ctx.beginPath(); for (let k = 0; k < pts.length - 1; k++) { const [x, y] = pts[k], [u, v] = pts[k + 1], l = Math.hypot(u - x, v - y) || 1, nx = -(v - y) / l, ny = (u - x) / l; for (let q = 0; q < each; q++) { const t = q / each, X = x + (u - x) * t, Y = y + (v - y) * t; ctx.moveTo(X + nx * a, Y + ny * a + off); ctx.lineTo(X + nx * b, Y + ny * b + off); } } ctx.stroke(); };
    const rail = (d, lw, c, off = 0) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, y], k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = x - ((b[1] - a[1]) / l) * d, Y = y + ((b[0] - a[0]) / l) * d + off; k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); };
    ctx.lineCap = 'butt';
    // Pfeiler ragen aus dem Wasser, darüber der Bogen mit weitem Schatten
    ctx.strokeStyle = tone(col, pal.shade, 0.55); cross(5, ep === 'stamm' ? 2 : 4, 1, -w, w);
    shadow(ctx, S, 4, 7, 5, pal.shade, 0.5); ctx.fillStyle = tone(col, pal.shade, 0.45); ctx.fill(deck); noShadow(ctx);
    ctx.save(); ctx.translate(-0.5, -0.8); ctx.fillStyle = col; ctx.fill(deck); ctx.restore();
    if (ep === 'stamm') { ctx.strokeStyle = rgba(pal.shade, 0.42); cross(0, 0.9, 3, -w, w); rail(w, 1.5, '#7a5f49'); rail(-w, 1.5, '#7a5f49'); }
    else if (ep === 'mittel') { ctx.strokeStyle = rgba(pal.shade, 0.14); cross(0, 0.8, 2, -w, w); for (const d of [w, -w]) { rail(d, 3, tone(col, pal.shade, 0.4), 0.8); rail(d, 1.8, '#f6f1e6'); } }
    else { rail(0, 1.2, pal.roadMark); for (const d of [w, -w]) { rail(d, 3.2, '#565a66', 1); rail(d, 1.6, '#d5d8de'); } ctx.strokeStyle = '#d5d8de'; cross(0, 1.4, 1, w - 0.5, w + 5); cross(0, 1.4, 1, -w + 0.5, -w - 5); }
  }

  // ---------- Standbild ----------
  // Zustand aller Straßen als Kurzzeichen: 1 = zerschnitten, 2 = geflickt (für die Änderungswache)
  states(state) { const raw = roadsOf(state), out = new Map(); if (raw) for (const q of raw) if (q.cut) { const v = roadCut(state, q) ? 1 : roadHealed(state, q) ? 2 : 0; if (v) out.set(q.id, v); } return out; }
  box(id, zoom) { const c = this.byId.get(id)?.cutAt, m = 34 * Math.max(1, 0.5 / zoom); return c && { x: c.x - m, y: c.y - m, w: m * 2, h: m * 2 }; }

  drawStill(ctx, state, v, zoom, night, pal) {
    if (night) { ctx.fillStyle = rgba(this.epoch === 'neu' ? '#a9b2dc' : tone(pal.road, '#9fa6d8', 0.4), 0.2); for (const r of this.near(v.x0, v.y0, v.x1, v.y1)) ctx.fill(r.path); }
    for (const [id, how] of this.states(state)) {
      const r = this.byId.get(id); if (!r) continue;
      const c = r.cutAt, k = Math.max(1, 0.5 / zoom); if (c.x < v.x0 - 40 * k || c.x > v.x1 + 40 * k || c.y < v.y0 - 40 * k || c.y > v.y1 + 40 * k) continue;
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(k, k); ctx.rotate(c.rot); (how === 1 ? this.tear : this.tape).call(this, ctx, r, pal, night); ctx.restore();
    }
  }
  // Bruchstelle, bis der Weg wieder frei ist. Stammeszeit: Riss mit Felsbrocken und Astkreuz · Mittelalter: Loch mit
  // geborstenen Bohlen und Schranke · Neuzeit: aufgerissener Asphalt zwischen gestreiften Sperren mit Lampe
  tear(ctx, r, pal, night) {
    const W = this.w + 13, edge = (d, s) => Array.from({ length: 9 }, (_, k) => { const y = -W + (k / 8) * W * 2; return [d * (this.epoch === 'neu' ? 0.62 : 1) * (6.5 - 5 * Math.abs(y / W) ** 2) + (hash2(r.seed + s, k, 3) - 0.5) * 3.4, y]; });
    const gap = P((p) => poly(p, [...edge(-1, 1), ...edge(1, 2).reverse()])), dim = (c) => (night ? tone(c, pal.night, 0.45) : c);
    ctx.lineJoin = 'round'; ctx.strokeStyle = dim(pal.core); ctx.lineWidth = 4.4; ctx.stroke(gap); ctx.fillStyle = tone(pal.shade, '#000000', 0.25); ctx.fill(gap);
    const w = this.w, bar = (x0, y0, x1, y1, col, lw) => { for (const [c, o, q] of [[rgba(pal.shade, 0.4), 1.6, 0], [dim(pal.core), 0, 1.3], [dim(col), 0, 0]]) { ctx.strokeStyle = c; ctx.lineWidth = lw + q; ctx.beginPath(); ctx.moveTo(x0 + o, y0 + o); ctx.lineTo(x1 + o, y1 + o); ctx.stroke(); } };
    if (this.epoch === 'mittel') for (let k = 0; k < 7; k++) { const y = -w - 2 + (k / 6) * (w * 2 + 4), d = k % 2 ? 1 : -1, l = 4 + hash2(r.seed, k, 6) * 6; ctx.lineCap = 'butt'; bar(d * 8, y, d * (8 - l), y + (hash2(r.seed, k, 7) - 0.5) * 5, k % 3 ? '#a3835f' : '#8a6c50', 2.8); }
    if (this.epoch !== 'neu') {
      ctx.lineCap = 'round';
      for (const d of [-1, 1]) {
        if (this.epoch === 'mittel') { bar(d * 17, -w - 5, d * 17, w + 5, '#8a6c50', 3.2); for (const s of [-1, 1]) bar(d * 17 - 4, s * (w + 1) - 3, d * 17 + 4, s * (w + 1) + 3, '#6f5745', 2.2); continue; }
        bar(d * 16 - 4, -w - 4, d * 16 + 4, w + 4, '#8a6a4c', 2.4); bar(d * 16 + 4, -w - 4, d * 16 - 4, w + 4, '#9c7b59', 2.4);
        for (let k = 0; k < 3; k++) { const x = d * (10 + hash2(r.seed, k, 8) * 4), y = (k - 1) * w * 0.8, q = 2.6 + hash2(r.seed, k, 9) * 2; for (const [c, o, e] of [[rgba(pal.shade, 0.45), 1.3, 0], [dim(pal.core), 0, 0.8], [dim(k % 2 ? '#a79a8c' : '#8f8379'), 0, 0]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + o, y + o, q + e, q * 0.8 + e, 0.4 * k, 0, TAU); ctx.fill(); } }
      }
      return;
    }
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(d * 17, 0); ctx.rotate(0.09 * d);
      ctx.fillStyle = rgba(pal.shade, 0.4); ctx.fillRect(-1, -this.w - 4, 6, this.w * 2 + 11);
      ctx.fillStyle = dim('#fbf5e6'); ctx.fillRect(-3, -this.w - 5, 6, this.w * 2 + 10);
      ctx.fillStyle = dim(WEAR.stripe); for (let y = -this.w - 3; y < this.w + 4; y += 5) { ctx.beginPath(); ctx.moveTo(-3, y); ctx.lineTo(3, y - 2); ctx.lineTo(3, y + 0.6); ctx.lineTo(-3, y + 2.6); ctx.fill(); }
      for (const s of [-1, 1]) { ctx.fillStyle = LIGHT.lamp; ctx.strokeStyle = dim(pal.shade); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, s * (this.w + 4), 2.6, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
  }
  // Geheilt: Naht mit Klebestreifen, in der Stammeszeit mit Bast genäht, im Mittelalter gesiegelt
  tape(ctx, r, pal, night) {
    const dim = (c) => (night ? tone(c, pal.night, 0.5) : c), w = this.w + 5;
    ctx.strokeStyle = rgba(pal.shade, 0.55); ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx.lineTo((hash2(r.seed, k, 4) - 0.5) * 4, -w + (k / 6) * w * 2); ctx.stroke();
    if (this.epoch === 'stamm') { ctx.lineCap = 'round'; for (const [c, o, l] of [[rgba(pal.shade, 0.4), 1, 2.6], [dim('#8a6a4c'), 0, 1.9]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); for (let k = 0; k < 5; k++) { const y = -w + 3 + k * (w - 3) * 0.5; ctx.moveTo(-6, y - 1.5 + o); ctx.lineTo(6, y + 1.5 + o); } ctx.stroke(); } return; }
    for (const [y, a] of [[-w * 0.55, 0.12], [w * 0.55, -0.1], [0, 0.03]]) {
      ctx.save(); ctx.translate(0, y); ctx.rotate(a); ctx.fillStyle = rgba(pal.shade, 0.3); ctx.fillRect(-10.4, -1.8, 22, 5.4);
      ctx.fillStyle = dim(WEAR.tape); ctx.fillRect(-11, -2.7, 22, 5.4); ctx.fillStyle = dim(WEAR.tapeEdge); ctx.fillRect(-11, -2.7, 0.9, 5.4); ctx.fillRect(10.1, -2.7, 0.9, 5.4); ctx.restore();
    }
    if (this.epoch === 'mittel') { ctx.fillStyle = dim('#8c5a4a'); ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.fill(); ctx.fillStyle = dim('#c08a72'); ctx.beginPath(); ctx.arc(-0.5, -0.6, 1.9, 0, TAU); ctx.fill(); }
  }

  // ---------- Je Bild ----------
  // Pilgernetz: Lochpunkte aus Licht wandern zum Herzort. Je Kult genau zwei bis drei Striche.
  drawNets(ctx, state, v, zoom, t, night) {
    for (const cult of state.cults) {
      const net = netRoads(state, cult); if (!net.length) continue;
      const path = new Path2D(); let any = false;
      for (const q of net) {
        const r = this.byId.get(q.id); if (!r || r.x1 < v.x0 || r.x0 > v.x1 || r.y1 < v.y0 || r.y0 > v.y1) continue;
        const g = r.go[q.flip ? 1 : 0]; path.moveTo(g[0], g[1]); path.quadraticCurveTo(g[2], g[3], g[4], g[5]); any = true;
      }
      if (!any) continue;
      const L = cultLight(cult.color), s = Math.max(3.5, 2.5 / zoom), gap = Math.max(12, s * 2.5);
      ctx.lineCap = 'round';
      if (night > 0) { ctx.globalAlpha = 0.22 * night; ctx.strokeStyle = L.paper; ctx.lineWidth = s * 2; ctx.stroke(path); ctx.globalAlpha = 1; }
      ctx.setLineDash([0.01, gap]); ctx.lineDashOffset = -((t * 9) % gap);
      ctx.strokeStyle = L.cut; ctx.lineWidth = s * 1.62; ctx.stroke(path); ctx.strokeStyle = L.core; ctx.lineWidth = s; ctx.stroke(path);
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
  }
}

// Laterne am Herzort: steht am rechten Ende des Ortsschilds (labels.js), Fuß bei (0, 0), hängt nach rechts
const lanterns = new Map();
export function lantern(epoch, cult, pal) {
  const key = epoch + cult.color; let e = lanterns.get(key); if (e) return e;
  if (lanterns.size > 24) lanterns.clear();
  const L = cultLight(cult.color);
  e = bake(18, 36, 4, (g, S) => {
    g.lineCap = 'round'; const wood = epoch === 'neu' ? '#5b606c' : epoch === 'mittel' ? '#6d5a49' : '#6a4f3c';
    g.strokeStyle = rgba(pal.shade, 0.4); g.lineWidth = 2.6; g.beginPath(); g.moveTo(1, 1); g.lineTo(11, 5); g.stroke();
    g.strokeStyle = tone(wood, pal.shade, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -29); g.quadraticCurveTo(0, -32, 6, -30); g.stroke();
    g.strokeStyle = wood; g.lineWidth = 1.6; g.stroke();
    const box = epoch === 'neu' ? P((p) => p.rect(1.4, -28, 9.2, 13)) : epoch === 'mittel' ? P((p) => poly(p, [[6, -29.6], [11.4, -25], [10, -15], [2, -15], [0.6, -25]])) : P((p) => p.ellipse(6, -21.4, 5.4, 7, 0, 0, TAU));
    piece(g, S, box, L.paper, { lift: 1.8, shade: pal.shade, a: 0.5, edge: 0.5, light: L.core });
    const cut = P((p) => { for (const x of [3.6, 6, 8.4]) p.rect(x - 0.7, -25.4 + Math.abs(x - 6) * 0.5, 1.4, 7.6 - Math.abs(x - 6)); });
    shadow(g, S, 0, 0, 2.4, L.core, 1); g.fillStyle = LIGHT.core; g.fill(cut); noShadow(g);
    g.fillStyle = L.cut; g.fillRect(2.6, -15.4, 6.8, 1.6); g.fillRect(3.4, -29.6, 5.2, 1.4);
  });
  lanterns.set(key, e); return e;
}
