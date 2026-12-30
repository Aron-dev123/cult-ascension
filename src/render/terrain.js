// Gelände als Stapel ausgeschnittener Papierbögen. Höhe und Feuchte liegen einmal als
// Raster vor; daraus werden Schnittkanten (contours.js) und je Ausschnitt gerenderte
// Bodenkacheln. Bäume und Steine sind keine Kacheln, sondern Listen: sie werden beim Malen
// des Standbilds als fertige Bildchen gesetzt (spart die Hälfte des Speichers).
// Wetter und Jahreszeit (setSky, gerufen von weather.js) färben Bäume um und legen Schnee oder Dürre auf den Boden.
import { WORLD, TOWN_RADIUS } from '../core/config.js';
import { elevation, moisture, WATER_LEVEL } from '../core/world.js';
import { hash2 } from '../core/rng.js';
import { PALETTES, tone, rgba } from './palette.js';
import { cutSheets, sheetPaths } from './contours.js';
import { makeCanvas, texture, shadow, noShadow, castShadow, P, poly } from './paper.js';
import { treeSprites, rockSprites, tuftSprites, tinySprites, reedSprites, driftSprites, crackSprites, SNOWY } from './decor.js';
import { Roads } from './roads.js';
import { placeMarks } from './scenery.js';

const CELL = { stamm: 10, mittel: 20, neu: 30 };
// Bodenkacheln: Übersicht als ein Bild, sonst Kacheln (Weltgröße, Pixel je Einheit)
const TILES = [{ scale: 0.6 }, { size: 400, scale: 0.95 }, { size: 300, scale: 1.6 }, { size: 180, scale: 3 }];
export const tileFor = (k) => (k < 0.66 ? 0 : k < 1.25 ? 1 : k < 2.4 ? 2 : 3);  // k = Gerätepixel je Einheit
// Detailstufe für Orte, Bauwerke und Gebiete
export const lodFor = (zoom) => (zoom < 0.45 ? 0 : zoom < 1.2 ? 1 : 2);
const MAX_PIXELS = 7e6;    // Obergrenze aller Kacheln zusammen (28 MB); wächst nur mit sehr großen Bildschirmen
const BLOCK = 300, MAX_BLOCKS = 130, GRID = 20;   // GRID: auf diesem Raster liegen die weichen Schatten der Übersicht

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

export class TerrainCache {
  constructor(seed, epoch, settlements, shafts = [], roads = null) {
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
    this.roads = new Roads(seed, epoch, settlements, roads, (x, y) => this.field.at(this.field.e, x, y));
    this.sets = { rock: rockSprites(epoch), tuft: tuftSprites(epoch), tiny: tinySprites(epoch), reed: reedSprites(epoch) };
    this.sky = { year: 0.3, frost: 0, snow: 0, dry: 0, wet: 0 }; this.redo = [];   // Jahreszeit 0..4, Anteil verschneiter Bäume, Schnee und Dürre am Boden 0..1
    this.grown = new Map(); this.turning = null; this.brisk = false;   // Lage, in der die Bäume eines Blocks auf der Übersicht stehen; Block in Arbeit
    this.marks = placeMarks(this);   // Landmarken: hier stehen keine Bäume
    this.tiles = new Map(); this.blocks = new Map(); this.limit = MAX_PIXELS;
    this.want = new Set(); this.goal = ''; this.source = 0;   // gebrauchte Kacheln, Kennung dieses Bedarfs, lückenlose Stufe
    this.jobs = new Map(); this.dirty = []; this.avoid = [];  // avoid = [{x, y, r}]: hier stehen Bauwerke, keine Bäume
    // Übersicht: einmal komplett. Die Bäume klebt der erste Aufruf von turn() ein, dann ist die Jahreszeit bekannt
    const S = TILES[0].scale; this.overview = makeCanvas(WORLD.size * S, WORLD.size * S);
    const g = this.overview.getContext('2d', { alpha: false }); g.setTransform(S, 0, 0, S, 0, 0);
    for (const _ of this.paintGround(g, 0, 0, WORLD.size, WORLD.size, S, this.pal)) { /* in einem Zug */ }
    this.buildMs = performance.now() - t0;
  }

  // Oberster Bogen an einem Punkt (Index in LAYERS, -1 = tiefes Wasser)
  sheetAt(x, y) {
    const F = this.field, e = F.at(F.e, x, y), m = F.at(F.m, x, y);
    let top = -1;
    for (let k = 0; k < LAYERS.length; k++) { const L = LAYERS[k]; if (L.m ? wet(e, m, L.m) >= 0 : e >= L.e) top = k; }
    return top;
  }
  roadDist(x, y) { return this.roads.dist(x, y); }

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
      castShadow(ctx, S, pt.outer, lift * 0.9, lift * 1.5, lift * 2.3, cols.shade, 0.42, x0, y0, w, h);
      ctx.fillStyle = dark;
      if (fine) { ctx.fillStyle = rgba(cols.shade, 0.26); ctx.translate(1.1, 1.9); ctx.fill(pt.outer); ctx.translate(-1.1, -1.9); ctx.fillStyle = dark; }
      ctx.translate(0.7, 1.1); ctx.fill(pt.outer); ctx.translate(-0.7, -1.1);
      ctx.fillStyle = this.pal.gilt && L.lift > 4 ? this.pal.gilt : cols.core; ctx.fill(pt.outer);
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
    this.roads.paint(ctx, x0, y0, w, h, S, cols);
    if (fine) this.paintSnips(ctx, x0, y0, w, h, S, cols);
    yield;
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
    const g = 104, neu = this.epoch === 'neu';
    const inks = neu ? ['#e7e3d8', '#d9a08c', '#6f9cc0', '#e6cf9d'] : ['#d9c17e', '#c7b98c', '#a8b682', '#cfa98a'];
    for (let j = Math.floor((y0 - g) / g); j <= (y0 + h + g) / g; j++) for (let i = Math.floor((x0 - g) / g); i <= (x0 + w + g) / g; i++) {
      const r = (k) => hash2(this.seed + 60 + k, i, j);
      if (r(0) > (neu ? 0.42 : 0.5)) continue;
      const x = (i + 0.5) * g, y = (j + 0.5) * g, rot = neu ? (r(1) < 0.3 ? Math.PI / 4 : 0) : (r(1) - 0.5) * 1.2, fw = 26 + r(2) * 12, fh = 18 + r(3) * 12;
      const c = Math.cos(rot), s = Math.sin(rot), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      const pts = neu ? [[-fw, -fh], [fw, -fh], [fw, fh], [-fw, fh]] : [[-fw, -fh * (0.8 + r(4) * 0.3)], [fw * 0.95, -fh], [fw, fh * (0.8 + r(5) * 0.3)], [-fw * 0.9, fh]];
      const k0 = this.sheetAt(x, y);
      if (k0 < LAND || k0 > GRASS || pts.some(([u, v]) => this.sheetAt(...at(u * 1.12, v * 1.12)) !== k0)) continue;
      if (this.settlements.some((q) => Math.hypot(q.x - x, q.y - y) < 62 + fw + 6) || this.marks.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + fw) || pts.some(([u, v]) => this.roadDist(...at(u, v)) < 12) || this.roadDist(x, y) < fh + 8) continue;
      const path = P((p) => poly(p, pts.map((q) => at(...q)))), ink = inks[Math.floor(r(6) * 4)], col = ink;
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

  // ---------- Bäume, Steine, Kleinkram ----------
  // Liste je Block: [x, y, Größe, Sorte, Nummer, ab welcher Auflösung k, Eigensinn 0..1]
  block(bi, bj) {
    const key = bi * 100 + bj; let list = this.blocks.get(key);
    if (list) { this.blocks.delete(key); this.blocks.set(key, list); return list; }
    const g = 25, n = BLOCK / g; list = [];
    const x0 = bi * BLOCK, y0 = bj * BLOCK, towns = this.settlements.filter((s) => s.x > x0 - 160 && s.x < x0 + BLOCK + 160 && s.y > y0 - 160 && s.y < y0 + BLOCK + 160), rs = this.roads.near(x0 - 20, y0 - 20, x0 + BLOCK + 20, y0 + BLOCK + 20);
    const free = (x, y, road) => !(towns.some((s) => Math.hypot(s.x - x, s.y - y) < TOWN_RADIUS[s.size] + 24) || this.shafts.some((s) => Math.hypot(s.x - x, s.y - y) < 66) || this.marks.some((q) => Math.abs(q.x - x) < q.r + 8 && y > q.y - q.r * 0.9 && y < q.y + 36) || this.roads.dist(x, y, rs) < road);
    const open = (x, y) => !towns.some((s) => Math.hypot(s.x - x, s.y - y) < TOWN_RADIUS[s.size] + 92);   // außerhalb möglicher Gebiete
    for (let j = bj * n; j < (bj + 1) * n; j++) for (let i = bi * n; i < (bi + 1) * n; i++) {
      const r1 = hash2(this.seed + 11, i, j), r2 = hash2(this.seed + 12, i, j), r3 = hash2(this.seed + 13, i, j);
      const clump = hash2(this.seed + 14, Math.floor(i / 4), Math.floor(j / 4));
      const x = (i + r1) * g, y = (j + r2) * g, k = this.sheetAt(x, y), v = Math.floor(hash2(this.seed + 15, i, j) * 997);
      // Kleinzeug für die Nahsicht: Blüten auf der Wiese, Pilze im Wald, in der Neuzeit Papier und Dosen
      const u = hash2(this.seed + 16, i, j), patch = hash2(this.seed + 20, Math.floor(i / 3), Math.floor(j / 3)); if (u < (patch < 0.26 ? 0.5 : 0.05) && k >= LAND && k <= FOREST) { const X = (i + hash2(this.seed + 17, i, j)) * g, Y = (j + hash2(this.seed + 18, i, j)) * g, q = v % 12; if (free(X, Y, 11) && open(X, Y)) list.push([X, Y, 0.85 + u, 'tiny', this.epoch === 'neu' ? q : k === FOREST ? 3 + (q % 3) * 4 : q - (q % 4 === 3 ? 1 : 0), 1.7, u]); }
      if (k === LAND - 1) { if (r3 < 0.3 && [[0, 14], [0, -12], [19, 0], [-19, 0]].some(([a, b]) => this.sheetAt(x + a, y + b) < 2) && free(x, y, 12) && open(x, y)) list.push([x, y, 0.8 + r1 * 0.45, 'reed', v % 6, 1, r2]); continue; }
      if (k < LAND || r3 > 0.9 || (clump > 0.3 && r3 > 0.78)) continue;
      let set = null, size = 1, min = 0;
      if (k === FOREST) { if (r3 < 0.74) { set = 'tree'; size = 0.8 + r1 * 0.55; } }
      else if (k > FOREST) { if (r3 < 0.13) { set = 'rock'; size = 0.6 + r1 * 0.9; } }
      else if (r3 < (clump < 0.13 ? 0.3 : clump < 0.3 && k === GRASS ? 0.2 : 0.02)) { set = 'tree'; size = 0.66 + r2 * 0.42; }
      else if (r3 < (this.epoch === 'neu' ? 0.15 : 0.24)) { set = 'tuft'; size = 0.8 + r1 * 0.5; min = r3 < 0.15 ? 1.25 : 2.4; }
      else if (r3 > 0.885) { set = 'rock'; size = 0.4 + r1 * 0.4; }
      if (!set || !free(x, y, 13)) continue;
      const many = set === 'tree' ? 12 : this.sets[set].length;
      list.push([x, y, size, set, (k === FOREST ? v % Math.ceil(many * 0.75) : v) % many, min, hash2(this.seed + 19, i, j)]);
    }
    list.sort((a, b) => a[1] - b[1]);
    this.blocks.set(key, list); if (this.blocks.size > MAX_BLOCKS) this.blocks.delete(this.blocks.keys().next().value);
    return list;
  }
  // Aufgestellte Teile im Weltausschnitt v; k = Gerätepixel je Einheit, night 0 oder 1. m: so weit reicht der größte Baum samt Schatten
  drawDecor(ctx, v, k, night, avoid = this.avoid) {
    const last = Math.ceil(WORLD.size / BLOCK) - 1, m = 36, no = avoid.filter((a) => a.x + a.r > v.x0 - m && a.x - a.r < v.x1 + m && a.y + a.r > v.y0 - m && a.y - a.r < v.y1 + m);
    for (let bj = Math.max(0, Math.floor((v.y0 - m) / BLOCK)); bj <= Math.min(last, Math.floor((v.y1 + m) / BLOCK)); bj++)
      for (let bi = Math.max(0, Math.floor((v.x0 - m) / BLOCK)); bi <= Math.min(last, Math.floor((v.x1 + m) / BLOCK)); bi++)
        for (const [x, y, size, set, nr, min, h] of this.block(bi, bj)) {
          if (k < min || x < v.x0 - m || x > v.x1 + m || y < v.y0 - m || y > v.y1 + m) continue;
          if (no.length && no.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < a.r * a.r)) continue;
          const sp = set === 'tree' ? treeSprites(this.epoch, this.stageOf(h))[nr] : this.sets[set][nr], w = sp.hw * size, z = sp.hh * size;
          ctx.drawImage(night ? this.dusky(sp) : sp.cv, x - w, y - z, w * 2, z * 2);
        }
  }
  // Fassung eines Baums: jeder wechselt zu seiner eigenen Zeit, bei Schnee und Dürre zuerst die eigensinnigen
  stageOf(h, sky = this.sky) { return h < sky.frost ? SNOWY : sky.dry > 0.2 + h * 1.5 ? 2 : Math.floor(sky.year + h * 0.8) & 3; }
  // Neue Lage melden (Werte in groben Stufen); die Übersicht zieht danach Block für Block nach
  setSky(q) {
    const s = this.sky, ground = q.snow !== s.snow || q.dry !== s.dry || q.wet !== s.wet, trees = q.year !== s.year || q.frost !== s.frost || q.dry !== s.dry; if (!ground && !trees) return;
    this.sky = { ...s, ...q }; if (ground) this.dirty.push({ x: 0, y: 0, w: WORLD.size, h: WORLD.size });
    if (trees) for (const nr of this.grown.keys()) if (!this.redo.includes(nr)) this.redo.push(nr);   // wer noch wartet, bleibt vorn
  }
  // Je Aufruf ein Schritt, auf schnellen Geräten zwei (brisk), sichtbare Blöcke zuerst. Angefasst wird nur, wo Bäume ihre Fassung wechseln
  turn(v) {
    if (!this.grown.size) return this.plant();
    if (this.turning) { if (this.turning.next().done || (this.brisk && this.turning.next().done)) this.turning = null; return; }
    for (let n = 0; n < 6 && this.redo.length && !this.turning; n++) {
      const near = this.redo.findIndex((nr) => { const x = Math.floor(nr / 100) * BLOCK, y = (nr % 100) * BLOCK; return x + BLOCK > v.x0 && x < v.x1 && y + BLOCK > v.y0 && y < v.y1; });
      const nr = this.redo.splice(Math.max(0, near), 1)[0], b = this.turned(nr); if (b) this.turning = this.renew(b, nr);
    }
  }
  // Alle Bäume auf einmal in die Übersicht (Beginn einer Runde)
  plant() {
    const n = Math.ceil(WORLD.size / BLOCK); this.drawDecor(this.overview.getContext('2d', { alpha: false }), { x0: 0, y0: 0, x1: WORLD.size, y1: WORLD.size }, 1, 0, []); this.redo.length = 0;
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) this.grown.set(i * 100 + j, this.sky); this.dirty.push({ x: 0, y: j * BLOCK, w: WORLD.size, h: BLOCK }); }
  }
  // Rechteck um alle Bäume eines Blocks, die auf der Übersicht noch in alter Fassung stehen
  turned(nr) {
    const was = this.grown.get(nr); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y, size, set, , , h] of this.block(Math.floor(nr / 100), nr % 100)) if (set === 'tree' && this.stageOf(h) !== this.stageOf(h, was)) { const r = 26 * size; x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
    if (x1 < x0) { this.grown.set(nr, this.sky); return null; }
    const lo = (a) => Math.max(0, Math.floor(a / GRID) * GRID), hi = (a) => Math.min(WORLD.size, Math.ceil(a / GRID) * GRID); return { x0: lo(x0), y0: lo(y0), x1: hi(x1), y1: hi(y1) };
  }
  // Stück der Übersicht neu: erst der Boden, dann alle Bäume. Neue Bäume bloß über die alten zu kleben, würde Schatten auf Schatten legen
  *renew(b, nr) {
    const S = TILES[0].scale, w = b.x1 - b.x0, h = b.y1 - b.y0, cv = makeCanvas(w * S, h * S), g = cv.getContext('2d', { alpha: false });
    g.setTransform(S, 0, 0, S, -b.x0 * S, -b.y0 * S); yield* this.paintGround(g, b.x0, b.y0, w, h, S, this.pal);
    this.drawDecor(g, b, 1, 0, []); this.grown.set(nr, this.sky);
    const o = this.overview.getContext('2d', { alpha: false }); o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(cv, b.x0 * S, b.y0 * S); o.restore(); cv.width = cv.height = 0;
    this.dirty.push({ x: b.x0, y: b.y0, w, h });
  }
  // Schnee und Dürre als dünne Bögen über dem Boden; Wege werden wieder freigelegt, Gebiete liegen ohnehin darüber
  drawCover(ctx, v, k, gx, gy) {
    const { snow, dry, wet } = this.sky; if (!snow && !dry && !wet) return; const bx = [v.x0 - 8, v.y0 - 8, v.x1 + 8, v.y1 + 8], at = (id) => sheetPaths(this.sheets[LAYERS.findIndex((L) => L.id === id)].polys, ...bx), pal = this.pal;
    ctx.save(); ctx.setTransform(k, 0, 0, k, -gx, -gy); const wash = (id, col, a) => { const p = at(id); if (p) { ctx.fillStyle = rgba(col, a); ctx.fill(p.inner); } };
    if (wet) { wash('sand', '#2b3350', 0.13); if (!snow && !dry) { ctx.restore(); return; } }   // Regen macht das Papier dunkler
    if (dry) { wash('land0', '#cdb488', 0.24 * dry); wash('grass', '#cbb48a', 0.72 * dry); wash('forest', '#a8926e', 0.4 * dry); wash('hill0', '#c0a988', 0.2 * dry); }
    if (snow) { wash('sand', '#f2f6fa', 0.4 * snow); wash('land1', '#f7fafc', 0.2 * snow); wash('grass', '#f7fafc', 0.26 * snow); wash('hill0', '#ffffff', 0.3 * snow); }
    for (const r of this.roads.near(...bx)) { ctx.fillStyle = rgba(pal.road, snow ? 0.55 : 0.4); ctx.fill(r.path); }
    if (k > 0.66) { const g = snow ? 74 : 92, set = (snow ? driftSprites : crackSprites)(this.epoch), a = snow || dry; for (let j = Math.floor(bx[1] / g) - 1; j <= bx[3] / g; j++) for (let i = Math.floor(bx[0] / g) - 1; i <= bx[2] / g; i++) { const h = hash2(this.seed + 23, i, j); if (h > 0.72 * a) continue; const x = (i + hash2(this.seed + 24, i, j)) * g, y = (j + hash2(this.seed + 25, i, j)) * g, q = this.sheetAt(x, y); if (q < LAND || (!snow && q > GRASS) || this.roads.dist(x, y) < 26) continue; set[Math.floor(h * 991) % 4].put(ctx, x, y, 0.6 + hash2(this.seed + 26, i, j) * 0.8); } }
    ctx.restore();
  }
  // Nachtfassung eines Bildchens: dieselbe Form, vom Nachtbogen bedeckt
  dusky(sp) {
    if (sp.night) return sp.night;
    const c = makeCanvas(sp.cv.width, sp.cv.height), g = c.getContext('2d');
    g.drawImage(sp.cv, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rgba(this.pal.night, this.pal.nightA * 0.86); g.fillRect(0, 0, c.width, c.height);
    return (sp.night = c);
  }

  // ---------- Kacheln ----------
  *buildTile(job) {
    const { size, scale } = TILES[job.lod], x0 = job.ti * size, y0 = job.tj * size, cv = makeCanvas(size * scale, size * scale), g = cv.getContext('2d', { alpha: false });
    g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    yield* this.paintGround(g, x0, y0, size, size, scale, this.pal);
    this.tiles.set(job.key, { cv, px: cv.width * cv.height });
    this.dirty.push({ x: x0, y: y0, w: size, h: size, lod: job.lod });
  }

  // Baut wartende Kacheln Bogen für Bogen weiter. Begrenzt wird die Zahl der Schritte: das
  // eigentliche Malen erledigt der Browser erst am Bildende, eine Stoppuhr sähe es nicht.
  work(steps) {
    for (const [key, job] of this.jobs) {
      job.gen ??= this.buildTile(job);
      while (!job.gen.next().done) if (--steps <= 0) return;
      this.jobs.delete(key); this.goal = '';
      let sum = 0; for (const t of this.tiles.values()) sum += t.px;
      for (const [k, t] of this.tiles) { if (sum < this.limit) break; if (this.want.has(k)) continue; this.tiles.delete(k); t.cv.width = t.cv.height = 0; sum -= t.px; }
      if (--steps <= 0) return;
    }
  }

  // Kacheln einer Stufe, die den Ausschnitt v berühren
  keys(lod, v) {
    const { size } = TILES[lod], n = Math.ceil(WORLD.size / size) - 1, out = [], to = (a) => Math.max(0, Math.min(n, Math.floor(a / size)));
    for (let tj = to(v.y0); tj <= to(v.y1); tj++) for (let ti = to(v.x0); ti <= to(v.x1); ti++) out.push(`${lod}:${ti}:${tj}`);
    return out;
  }
  // Bestellt den Boden für den Ausschnitt v und, soweit Platz ist, einen Rand von edge Einheiten fürs Schieben. Liefert die Stufe, aus der
  // sich v lückenlos malen lässt: die passende; bis sie fertig ist, eine andere (shown = die gerade gezeigte), notfalls die Übersicht.
  aim(v, k, edge, shown = 0) {
    const lod = tileFor(k), need = lod ? this.keys(lod, v) : [], rim = lod ? this.keys(lod, { x0: v.x0 - edge, y0: v.y0 - edge, x1: v.x1 + edge, y1: v.y1 + edge }) : [];
    const goal = `${need[0]}|${need.at(-1)}|${rim[0]}|${rim.at(-1)}|${lod}|${shown}`; if (goal === this.goal) return this.source; this.goal = goal;
    const full = (keys) => keys.every((q) => this.tiles.has(q)), px = lod ? (TILES[lod].size * TILES[lod].scale) ** 2 : 0, ready = full(need);
    this.source = ready ? lod : [3, 2, 1].find((l) => l !== lod && full(this.keys(l, v))) ?? 0;
    this.want = new Set(need); const far = (q) => { const [, i, j] = q.split(':'), s = TILES[lod].size; return Math.hypot((+i + 0.5) * s - (v.x0 + v.x1) / 2, (+j + 0.5) * s - (v.y0 + v.y1) / 2); };
    if (ready) for (const q of rim.sort((a, b) => far(a) - far(b))) if ((this.want.size + 1) * px < this.limit) this.want.add(q);
    for (const q of this.jobs.keys()) if (!this.want.has(q)) this.jobs.delete(q);
    for (const key of this.want) if (!this.tiles.has(key) && !this.jobs.has(key)) { const [, ti, tj] = key.split(':'); this.jobs.set(key, { key, lod, ti: +ti, tj: +tj, gen: null }); }
    for (const l of new Set([shown, this.source])) if (l && l !== lod) for (const q of this.keys(l, v)) this.want.add(q);   // wird noch gezeigt, also behalten
    return this.source;
  }

  // Boden für den Weltausschnitt v in eine Fläche, deren linke obere Ecke bei (gx, gy) Gerätepixeln
  // liegt; k = Gerätepixel je Welteinheit, lod = Stufe aus aim(). Fehlt am Rand eine Kachel, hilft die Übersicht aus.
  draw(ctx, v, k, gx, gy, lod, cover = true) {
    const S = TILES[0].scale;
    if (lod === 0) {
      // etwas größer als gefragt, sonst zeichnen sich die Ränder der Teilstücke in der Vergrößerung ab
      const x0 = Math.max(0, v.x0 - 5), y0 = Math.max(0, v.y0 - 5), x1 = Math.min(WORLD.size, v.x1 + 5), y1 = Math.min(WORLD.size, v.y1 + 5);
      if (x1 > x0 && y1 > y0) ctx.drawImage(this.overview, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S, x0 * k - gx, y0 * k - gy, (x1 - x0) * k, (y1 - y0) * k);
    } else {
      const { size } = TILES[lod];
      for (const key of this.keys(lod, v)) {
        const [, ti, tj] = key.split(':'), t = this.tiles.get(key);
        const sx = Math.round(ti * size * k) - gx, sy = Math.round(tj * size * k) - gy, ex = Math.round((+ti + 1) * size * k) - gx, ey = Math.round((+tj + 1) * size * k) - gy;
        if (t) { this.tiles.delete(key); this.tiles.set(key, t); ctx.drawImage(t.cv, sx, sy, ex - sx, ey - sy); }
        else ctx.drawImage(this.overview, ti * size * S, tj * size * S, size * S, size * S, sx, sy, ex - sx, ey - sy);
      }
    }
    if (cover) this.drawCover(ctx, v, k, gx, gy);
  }
  hasDecor(k) { return tileFor(k) > 0; }  // in der Übersicht kleben die Bäume schon

  bytes() { let n = this.overview.width * this.overview.height; for (const t of this.tiles.values()) n += t.px; return n * 4; }
  free() { for (const t of this.tiles.values()) t.cv.width = t.cv.height = 0; this.tiles.clear(); this.jobs.clear(); this.blocks.clear(); this.goal = ''; this.overview.width = this.overview.height = 0; }
}
