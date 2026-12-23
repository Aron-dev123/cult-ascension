// Gelände als Stapel ausgeschnittener Papierbögen. Höhe und Feuchte liegen einmal als
// Raster vor; daraus werden Schnittkanten (contours.js) und je Ausschnitt gerenderte
// Kacheln: unten die Bögen (ground), darüber getrennt Bäume und Steine (decor), damit
// das Licht des Glaubens zwischen beiden liegen kann.
import { WORLD } from '../core/config.js';
import { elevation, moisture, WATER_LEVEL } from '../core/world.js';
import { hash2 } from '../core/rng.js';
import { PALETTES, tone, rgba } from './palette.js';
import { cutSheets, sheetPaths } from './contours.js';
import { makeCanvas, texture, shadow, noShadow, P, poly } from './paper.js';
import { treeSprites, rockSprites, tuftSprites, beastSprites } from './decor.js';

const CELL = { stamm: 10, mittel: 20, neu: 30 };
// Detailstufen: Übersicht als ein Bild, sonst Kacheln (Weltgröße, Pixel je Einheit)
export const LODS = [{ scale: 0.6 }, { size: 300, scale: 1.6 }, { size: 180, scale: 3 }];
export const lodFor = (zoom) => (zoom < 0.45 ? 0 : zoom < 1.2 ? 1 : 2);
const MAX_PIXELS = 30e6;   // Obergrenze für alle Kacheln zusammen

// Reihenfolge der Bögen von unten nach oben
const LAYERS = [
  { id: 'water1', e: 0.33, lift: 2.2 }, { id: 'water2', e: 0.38, lift: 2.2 },
  { id: 'sand', e: WATER_LEVEL, lift: 5.6 }, { id: 'land0', e: 0.442, lift: 3.2 },
  { id: 'land1', e: 0.48, lift: 3.4 }, { id: 'land2', e: 0.52, lift: 3.4 }, { id: 'land3', e: 0.56, lift: 3.4 }, { id: 'land4', e: 0.6, lift: 3.4 },
  { id: 'grass', m: 0.475, lift: 3 }, { id: 'forest', m: 0.555, lift: 3.6 },
  { id: 'hill0', e: 0.64, lift: 5 }, { id: 'hill1', e: 0.675, lift: 5.4 }, { id: 'hill2', e: 0.715, lift: 5.4 }, { id: 'peak', e: 0.757, lift: 5.4 },
];
export const LAND = 3;  // ab diesem Bogen ist fester Boden
const GRASS = 8, FOREST = 9;

const TEX = {
  stamm: { all: 'faser' },
  mittel: { all: 'buetten' },
  neu: { all: 'wellpappe', deep: 'blaupause', water1: 'blaupause', water2: 'blaupause', sand: 'zeitung', grass: 'zeitung', forest: 'raster', hill0: 'zeitung' },
};

class Field {
  constructor(seed, cell) {
    const n = this.n = Math.ceil(WORLD.size / cell) + 1;
    this.cell = cell;
    this.e = new Float32Array(n * n); this.m = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const rim = i === 0 || j === 0 || i === n - 1 || j === n - 1;
      this.e[j * n + i] = rim ? -1 : elevation(seed, i * cell, j * cell);
      this.m[j * n + i] = rim ? -1 : moisture(seed, i * cell, j * cell);
    }
  }
  at(f, x, y) {
    const n = this.n, u = Math.max(0, Math.min(n - 1.001, x / this.cell)), v = Math.max(0, Math.min(n - 1.001, y / this.cell));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * n + i;
    return (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + n] * (1 - a) + f[o + n + 1] * a) * b;
  }
}
const line = (c, a, b) => { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
const wet = (e, m, lvl) => Math.min(m - lvl, (e - 0.452) * 1.4, (0.655 - e) * 1.4);

// ---------- Wege ----------
const bez = (r, t) => { const u = 1 - t; return [u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, u * u * r.ay + 2 * u * t * r.cy + t * t * r.by]; };
function makeRoads(T, settlements) {
  const roads = [], seen = new Set();
  for (const a of settlements) {
    const near = settlements.filter((b) => b !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, 2);
    for (const b of near) {
      const key = Math.min(a.id, b.id) * 1000 + Math.max(a.id, b.id), len = Math.hypot(b.x - a.x, b.y - a.y);
      if (seen.has(key) || len > 700) continue;
      seen.add(key);
      const bend = (hash2(T.seed + 21, a.id, b.id) - 0.5) * 0.35 * len;
      const r = { ax: a.x, ay: a.y, bx: b.x, by: b.y, len, cx: (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend, cy: (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend };
      let w = 0;
      for (let t = 0.1; t < 0.95; t += 0.05) { const [x, y] = bez(r, t); if (T.field.at(T.field.e, x, y) < WATER_LEVEL) w++; }
      if (w > 1) continue;
      r.pts = []; const n = Math.ceil(len / 14);
      for (let k = 0; k <= n; k++) r.pts.push(bez(r, k / n));
      r.x0 = Math.min(a.x, b.x, r.cx); r.x1 = Math.max(a.x, b.x, r.cx); r.y0 = Math.min(a.y, b.y, r.cy); r.y1 = Math.max(a.y, b.y, r.cy);
      roads.push(r);
    }
  }
  return roads;
}

// Weg als aufgeklebter Papierstreifen mit unruhiger Kante
function roadPath(r, w, seed, rough) {
  const L = [], R = [];
  r.pts.forEach((q, k) => {
    const a = r.pts[Math.max(0, k - 1)], b = r.pts[Math.min(r.pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, j1 = (hash2(seed, k, 1) - 0.5) * rough, j2 = (hash2(seed, k, 2) - 0.5) * rough;
    L.push([q[0] + nx * (w + j1), q[1] + ny * (w + j1)]); R.unshift([q[0] - nx * (w + j2), q[1] - ny * (w + j2)]);
  });
  return P((p) => poly(p, [...L, ...R]));
}

export class TerrainCache {
  constructor(seed, epoch, settlements, shafts = []) {
    const t0 = performance.now();
    this.seed = seed; this.epoch = epoch; this.settlements = settlements; this.shafts = shafts;
    this.pal = PALETTES[epoch];
    const cell = CELL[epoch];
    this.field = new Field(seed, cell);
    const { n, e, m } = this.field;
    this.sheets = LAYERS.map((L, k) => {
      let f = e, lvl = L.e;
      if (L.m) { f = new Float32Array(n * n); for (let o = 0; o < f.length; o++) f[o] = wet(e[o], m[o], L.m); lvl = 0; }
      return { ...L, polys: cutSheets(f, n, cell, lvl, epoch, seed + k * 13) };
    });
    this.roads = makeRoads(this, settlements);
    this.roads.forEach((r, k) => {
      r.path = roadPath(r, epoch === 'neu' ? 6.5 : epoch === 'mittel' ? 5 : 4.6, seed + k, epoch === 'stamm' ? 2.6 : epoch === 'mittel' ? 0.8 : 0);
      r.line = P((p) => { p.moveTo(r.ax, r.ay); p.quadraticCurveTo(r.cx, r.cy, r.bx, r.by); });
    });
    this.trees = treeSprites(epoch); this.rocks = rockSprites(epoch); this.tufts = tuftSprites(epoch); this.beasts = beastSprites(epoch);
    this.tiles = new Map(); this.pixels = 0;
    this.jobs = new Map(); this.dirty = [];
    // Übersicht: einmal komplett
    const S = LODS[0].scale, ov = WORLD.size * S;
    this.overview = this.renderRegion(0, 0, WORLD.size, WORLD.size, S, false);
    this.overviewNight = null; this.ov = ov;
    this.buildMs = performance.now() - t0;
  }

  // Oberster Bogen an einem Punkt (Index in LAYERS, -1 = tiefes Wasser)
  sheetAt(x, y) {
    const F = this.field, e = F.at(F.e, x, y), m = F.at(F.m, x, y);
    let top = -1;
    LAYERS.forEach((L, k) => { if (L.m ? wet(e, m, L.m) >= 0 : e >= L.e) top = k; });
    return top;
  }
  roadDist(x, y) {
    let d = 1e9;
    for (const r of this.roads) {
      if (x < r.x0 - 20 || x > r.x1 + 20 || y < r.y0 - 20 || y > r.y1 + 20) continue;
      for (const q of r.pts) { const v = Math.hypot(q[0] - x, q[1] - y); if (v < d) d = v; }
    }
    return d;
  }

  // Schrittweise: malt die Bögen eines Ausschnitts (ctx in Weltkoordinaten, S = Pixel je Einheit)
  *paintGround(ctx, x0, y0, w, h, S, cols, tex = 1) {
    const kinds = TEX[this.epoch], fine = S > 1, m = 24;
    const texOf = (id) => texture(ctx, kinds[id] ?? kinds.all, 0.5);
    // Nur Bögen zeichnen, deren Kante im Ausschnitt liegt; der oberste, der alles bedeckt, ist der Grund
    const F = this.field, ex = F.at(F.e, x0 + w / 2, y0 + h / 2), mx = F.at(F.m, x0 + w / 2, y0 + h / 2);
    const cut = this.sheets.map((L) => sheetPaths(L.polys, x0 - m, y0 - m, x0 + w + m, y0 + h + m));
    let first = -1;
    this.sheets.forEach((L, q) => { if (cut[q] && !cut[q].edge && (L.m ? wet(ex, mx, L.m) >= 0 : ex >= L.e)) first = q; });
    const ground = first < 0 ? 'deep' : this.sheets[first].id;
    ctx.fillStyle = cols[ground]; ctx.fillRect(x0, y0, w, h);
    ctx.globalAlpha = tex; ctx.fillStyle = texOf(ground); ctx.fillRect(x0, y0, w, h); ctx.globalAlpha = 1;
    for (let q = first + 1; q < this.sheets.length; q++) {
      const L = this.sheets[q], pt = cut[q];
      if (!pt || !pt.edge) continue;
      const col = cols[L.id], lift = L.lift, dark = tone(col, cols.edge, 0.5);
      // weiter Schlagschatten, enger Kontaktschatten
      ctx.fillStyle = dark;
      shadow(ctx, S, lift * 0.9, lift * 1.5, lift * 2.3, cols.shade, 0.4); ctx.fill(pt.outer);
      noShadow(ctx);
      if (fine) { ctx.fillStyle = rgba(cols.shade, 0.17); for (const d of [2.1, 1.5]) { ctx.translate(d * 0.6, d); ctx.fill(pt.outer); ctx.translate(-d * 0.6, -d); } ctx.fillStyle = dark; }
      ctx.translate(0.7, 1.1); ctx.fill(pt.outer); ctx.translate(-0.7, -1.1);
      ctx.fillStyle = this.pal.gilt && L.lift > 4 && cols === this.pal ? this.pal.gilt : cols.core; ctx.fill(pt.outer);
      ctx.fillStyle = col; ctx.fill(pt.inner);
      if (this.epoch === 'neu' && fine) {
        // Schnittkante der Wellpappe: Wellen als Strichelung
        ctx.strokeStyle = rgba(cols.edge, 0.6); ctx.lineWidth = 1.5; ctx.setLineDash([1.6, 2]); ctx.stroke(pt.inner); ctx.setLineDash([]);
      }
      ctx.save(); ctx.globalAlpha = tex;
      ctx.fillStyle = texOf(L.id); ctx.fill(pt.inner);
      if (fine && L.m) {
        // Durchschein: die Stufen darunter drücken sich schwach durch
        ctx.clip(pt.inner); ctx.globalAlpha = 0.13; ctx.strokeStyle = cols.shade; ctx.lineWidth = 3;
        for (const id of [4, 5, 6, 7]) if (cut[id]?.edge) ctx.stroke(cut[id].outer);
      }
      ctx.restore();
      yield;
    }
    ctx.fillStyle = texture(ctx, 'wolken', 2.6); ctx.globalAlpha = 0.26 * tex; ctx.fillRect(x0, y0, w, h); ctx.globalAlpha = 1;
    this.paintRoads(ctx, x0, y0, w, h, S, cols);
    if (fine) this.paintSnips(ctx, x0, y0, w, h, S, cols);
    yield;
  }

  paintRoads(ctx, x0, y0, w, h, S, cols) {
    const lit = cols !== this.pal, col = lit ? tone(cols.land0, '#ffffff', 0.5) : this.pal.road;
    const rs = this.roads.filter((r) => r.x1 > x0 - 30 && r.x0 < x0 + w + 30 && r.y1 > y0 - 30 && r.y0 < y0 + h + 30);
    for (const r of rs) {
      shadow(ctx, S, 0.8, 1.4, 2.2, cols.shade, 0.4); ctx.fillStyle = tone(col, cols.edge, 0.5); ctx.fill(r.path); noShadow(ctx);
    }
    for (const r of rs) { ctx.fillStyle = col; ctx.fill(r.path); if (S > 1) { ctx.fillStyle = texture(ctx, TEX[this.epoch].all, 0.4); ctx.fill(r.path); } }
    if (S < 1) return;
    ctx.strokeStyle = lit ? rgba(cols.edge, 0.5) : this.pal.roadMark; ctx.lineCap = 'butt';
    const [lw, dash] = this.epoch === 'stamm' ? [1.1, [2.5, 7]] : this.epoch === 'mittel' ? [1, [5, 4]] : [1.3, [8, 7]];
    ctx.lineWidth = lw; ctx.setLineDash(dash);
    for (const r of rs) ctx.stroke(r.line);
    ctx.setLineDash([]);
  }

  // Kleinteile im Papier: Wellenschnitte im Wasser, dazu Äcker (Mittelalter) und Druckbögen (Neuzeit)
  paintSnips(ctx, x0, y0, w, h, S, cols) {
    const g = 34, slits = new Path2D(), lips = new Path2D();
    for (let j = Math.floor((y0 - g) / g); j <= (y0 + h + g) / g; j++) for (let i = Math.floor((x0 - g) / g); i <= (x0 + w + g) / g; i++) {
      const r1 = hash2(this.seed + 41, i, j), r2 = hash2(this.seed + 42, i, j), r3 = hash2(this.seed + 43, i, j);
      if (r3 > 0.3) continue;
      const x = (i + r1) * g, y = (j + r2) * g;
      if (this.sheetAt(x, y) > 1) continue;
      const l = 8 + r1 * 10, d = 2.6;
      // Halbmond, unten eingeschnitten und aufgebogen
      slits.moveTo(x - l, y); slits.quadraticCurveTo(x, y - l * 0.62, x + l, y); slits.quadraticCurveTo(x, y - l * 0.62 + d * 2, x - l, y); slits.closePath();
      lips.moveTo(x - l, y); lips.quadraticCurveTo(x, y - l * 0.62 + d * 2, x + l, y);
    }
    ctx.fillStyle = rgba(cols.shade, 0.3); ctx.fill(slits);
    ctx.lineCap = 'round'; ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(cols.core, 0.6); ctx.stroke(lips);
    if (this.epoch !== 'stamm') this.paintFields(ctx, x0, y0, w, h, S, cols);
  }

  // Aufgeklebte Stücke: Ackerstreifen mit Furchenschnitten bzw. Fahrscheine, Zeitung und Blaupausen
  paintFields(ctx, x0, y0, w, h, S, cols) {
    const g = 104, neu = this.epoch === 'neu', lit = cols !== this.pal;
    const inks = neu ? ['#e7e3d8', '#d9a08c', '#6f9cc0', '#e6cf9d'] : ['#d9c17e', '#c7b98c', '#a8b682', '#cfa98a'];
    for (let j = Math.floor((y0 - g) / g); j <= (y0 + h + g) / g; j++) for (let i = Math.floor((x0 - g) / g); i <= (x0 + w + g) / g; i++) {
      const r = (k) => hash2(this.seed + 60 + k, i, j);
      if (r(0) > (neu ? 0.42 : 0.5)) continue;
      const x = (i + 0.5) * g, y = (j + 0.5) * g, rot = neu ? (r(1) < 0.3 ? Math.PI / 4 : 0) : (r(1) - 0.5) * 1.2, fw = 26 + r(2) * 12, fh = 18 + r(3) * 12;
      const c = Math.cos(rot), s = Math.sin(rot), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      const pts = neu ? [[-fw, -fh], [fw, -fh], [fw, fh], [-fw, fh]] : [[-fw, -fh * (0.8 + r(4) * 0.3)], [fw * 0.95, -fh], [fw, fh * (0.8 + r(5) * 0.3)], [-fw * 0.9, fh]];
      const k0 = this.sheetAt(x, y);
      if (k0 < LAND || k0 > GRASS || pts.some(([u, v]) => this.sheetAt(...at(u * 1.12, v * 1.12)) !== k0)) continue;
      if (this.settlements.some((q) => Math.hypot(q.x - x, q.y - y) < 62 + fw + 6) || pts.some(([u, v]) => this.roadDist(...at(u, v)) < 12) || this.roadDist(x, y) < fh + 8) continue;
      const path = P((p) => poly(p, pts.map((q) => at(...q)))), ink = inks[Math.floor(r(6) * 4)], col = lit ? tone(cols.land1, ink, 0.3) : ink;
      shadow(ctx, S, 1.2, 2, 3, cols.shade, 0.42); ctx.fillStyle = tone(col, cols.edge, 0.5); ctx.fill(path); noShadow(ctx);
      ctx.fillStyle = tone(col, '#ffffff', 0.6); ctx.fill(path); ctx.save(); ctx.clip(path); ctx.translate(0.6, 0.8); ctx.fillStyle = col; ctx.fill(path);
      if (!neu) {
        // Furchen: angeschnittene, aufgestellte Streifen
        for (let v = -fh; v < fh; v += 5.5) { ctx.lineWidth = 1.9; ctx.strokeStyle = rgba(cols.shade, 0.26); line(ctx, at(-fw, v + 1.4), at(fw, v + 1.4 + (r(7) - 0.5) * 6)); ctx.lineWidth = 1; ctx.strokeStyle = rgba('#fffdf2', 0.55); line(ctx, at(-fw, v), at(fw, v + (r(7) - 0.5) * 6)); }
      } else {
        const kind = Math.floor(r(6) * 4);
        ctx.fillStyle = texture(ctx, ['zeitung', 'raster', 'blaupause', 'wellpappe'][kind], 0.3); ctx.fill(path);
        if (kind === 1 || kind === 3) { // Fahrschein: Abrisskante, Strichcode
          ctx.setLineDash([2, 2.4]); ctx.lineWidth = 1.1; ctx.strokeStyle = rgba(cols.shade, 0.5); line(ctx, at(fw * 0.5, -fh), at(fw * 0.5, fh)); ctx.setLineDash([]);
          for (let q = 0; q < 12; q++) { ctx.lineWidth = 0.6 + hash2(i, q, j) * 1.6; ctx.strokeStyle = rgba(cols.shade, 0.55); line(ctx, at(-fw * 0.8 + q * 3, fh * 0.2), at(-fw * 0.8 + q * 3, fh * 0.75)); }
        }
      }
      ctx.restore();
    }
  }

  // Bäume und Steine als aufgestellte Papierteile; liefert false, wenn nichts da ist
  paintDecor(ctx, x0, y0, w, h, S) {
    const g = 25, pad = 26, list = [], ep = this.epoch;
    for (let j = Math.floor((y0 - pad) / g); j <= (y0 + h + pad) / g; j++) for (let i = Math.floor((x0 - pad) / g); i <= (x0 + w + pad) / g; i++) {
      const r1 = hash2(this.seed + 11, i, j), r2 = hash2(this.seed + 12, i, j), r3 = hash2(this.seed + 13, i, j);
      const clump = hash2(this.seed + 14, Math.floor(i / 4), Math.floor(j / 4));
      const herd = clump > 0.36 && clump < 0.41 && S > 1;
      if (r3 > 0.9 || (clump > 0.3 && r3 > 0.78)) continue;
      const x = (i + r1) * g, y = (j + r2) * g, k = this.sheetAt(x, y);
      if (k < LAND) continue;
      let kind = null, size = 1;
      if (k === FOREST) { if (r3 < 0.74) { kind = 't'; size = 0.8 + r1 * 0.55; } }
      else if (k > FOREST) { if (r3 < 0.13) { kind = 'r'; size = 0.6 + r1 * 0.9; } }
      else if (herd && k !== FOREST && r3 < 0.42) { kind = 'a'; size = 0.86 + r1 * 0.3; }
      else if (r3 < (clump < 0.13 ? 0.3 : clump < 0.3 && k === GRASS ? 0.2 : 0.02)) { kind = 't'; size = 0.66 + r2 * 0.42; }
      else if (r3 < (S > 2 ? 0.3 : 0.15) && S > 1) { kind = 'g'; size = 0.8 + r1 * 0.5; }
      else if (r3 > 0.885) { kind = 'r'; size = 0.4 + r1 * 0.4; }
      if (!kind) continue;
      if (this.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < [34, 46, 62][s.size] + 16) || this.shafts.some((s) => Math.hypot(s.x - x, s.y - y) < 52) || this.roadDist(x, y) < 13) continue;
      list.push([x, y, size, kind, Math.floor(hash2(this.seed + 15, i, j) * 997), k === FOREST]);
    }
    if (!list.length) return false;
    list.sort((a, b) => a[1] - b[1]);
    for (const [x, y, size, kind, v, dense] of list) {
      const set = kind === 't' ? this.trees : kind === 'g' ? this.tufts : kind === 'a' ? this.beasts : this.rocks;
      const sp = set[(dense ? v % Math.ceil(set.length * 0.75) : v) % set.length];
      sp.put(ctx, x, y, size);
    }
    return true;
  }

  // Kompletter Ausschnitt auf einmal (Übersicht)
  renderRegion(x0, y0, w, h, S) {
    const mk = () => { const c = makeCanvas(w * S, h * S), g = c.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); return [c, g]; };
    const [ground, g] = mk(), [decor, d] = mk();
    for (const _ of this.paintGround(g, x0, y0, w, h, S, this.pal)) { /* in einem Zug */ }
    this.paintDecor(d, x0, y0, w, h, S);
    return { ground, decor };
  }

  *buildTile(job) {
    const { size, scale } = LODS[job.lod], x0 = job.ti * size, y0 = job.tj * size;
    const mk = () => { const c = makeCanvas(size * scale, size * scale), g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale); return [c, g]; };
    const [ground, g] = mk();
    yield* this.paintGround(g, x0, y0, size, size, scale, this.pal);
    let [decor, d] = mk();
    if (!this.paintDecor(d, x0, y0, size, size, scale)) decor = null;
    this.tiles.set(job.key, { ground, decor, night: null, px: size * size * scale * scale * (decor ? 3 : 1) });
    this.dirty.push({ x: x0, y: y0, w: size, h: size, lod: job.lod });
  }

  // Baut wartende Kacheln Bogen für Bogen weiter. Begrenzt wird die Zahl der Schritte: das
  // eigentliche Malen erledigt der Browser erst am Bildende, eine Stoppuhr sähe es nicht.
  work(steps) {
    if (!this.jobs.size) return;
    for (const [key, job] of this.jobs) {
      job.gen ??= this.buildTile(job);
      while (!job.gen.next().done) if (--steps <= 0) return;
      this.jobs.delete(key);
      let sum = 0; for (const t of this.tiles.values()) sum += t.px;
      for (const [k, t] of this.tiles) { if (sum < MAX_PIXELS) break; if (k === key) continue; this.tiles.delete(k); sum -= t.px; }
      if (--steps <= 0) return;
    }
  }

  // Nachtfassung der aufgestellten Teile: dunkle Silhouetten
  nightOf(o) {
    if (o.night || !o.decor) return o.night;
    const c = makeCanvas(o.decor.width, o.decor.height), g = c.getContext('2d');
    g.drawImage(o.decor, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rgba(this.pal.night, this.pal.nightA); g.fillRect(0, 0, c.width, c.height);
    return (o.night = c);
  }

  // Zeichnet eine Schicht für den Weltausschnitt v in eine Fläche, deren linke obere Ecke bei
  // (gx, gy) Gerätepixeln liegt; k = Gerätepixel je Welteinheit. which = 'ground' oder 'decor'.
  // Fehlende Kacheln werden bestellt und solange aus der Übersicht ersetzt.
  draw(ctx, v, k, gx, gy, lod, which, night = 0) {
    const S = LODS[0].scale;
    const both = (o, put) => {
      if (which === 'ground') { put(o.ground); return; }
      if (!o.decor) return;
      if (night < 1) put(o.decor);
      if (night > 0) { ctx.globalAlpha = night; put(this.nightOf(o)); ctx.globalAlpha = 1; }
    };
    if (lod === 0) {
      const x0 = Math.max(0, v.x0), y0 = Math.max(0, v.y0), x1 = Math.min(WORLD.size, v.x1), y1 = Math.min(WORLD.size, v.y1);
      both(this.overview, (img) => ctx.drawImage(img, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S, x0 * k - gx, y0 * k - gy, (x1 - x0) * k, (y1 - y0) * k));
      return;
    }
    const { size } = LODS[lod], n = Math.ceil(WORLD.size / size);
    const ti0 = Math.max(0, Math.floor(v.x0 / size)), ti1 = Math.min(n - 1, Math.floor(v.x1 / size));
    const tj0 = Math.max(0, Math.floor(v.y0 / size)), tj1 = Math.min(n - 1, Math.floor(v.y1 / size));
    for (let tj = tj0; tj <= tj1; tj++) for (let ti = ti0; ti <= ti1; ti++) {
      const sx = Math.round(ti * size * k) - gx, sy = Math.round(tj * size * k) - gy, ex = Math.round((ti + 1) * size * k) - gx, ey = Math.round((tj + 1) * size * k) - gy;
      const key = `${lod}:${ti}:${tj}`, t = this.tiles.get(key);
      if (t) {
        this.tiles.delete(key); this.tiles.set(key, t);
        both(t, (img) => ctx.drawImage(img, sx, sy, ex - sx, ey - sy));
      } else {
        if (!this.jobs.has(key)) this.jobs.set(key, { key, lod, ti, tj, gen: null });
        both(this.overview, (img) => ctx.drawImage(img, ti * size * S, tj * size * S, size * S, size * S, sx, sy, ex - sx, ey - sy));
      }
    }
  }

  // Bestellte Kacheln, die nicht mehr gebraucht werden, fallen weg
  prune(v, lod) {
    for (const [key, j] of this.jobs) {
      if (j.gen) continue;
      const s = LODS[j.lod].size, x = j.ti * s, y = j.tj * s;
      if (j.lod !== lod || x > v.x1 || y > v.y1 || x + s < v.x0 || y + s < v.y0) this.jobs.delete(key);
    }
  }
}
