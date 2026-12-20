// Gelände im Holzschnitt-Stil (STYLE.md): harte Farbflächen, Tuschelinie an der Küste,
// Höhenlinien auf Hügeln, Wellenlinien im Wasser, Papierkorn. Höhe und Feuchte werden
// einmal als Raster berechnet; Kacheln entstehen daraus pro Pixel und werden gemerkt.
import { WORLD } from '../core/config.js';
import { elevation, moisture, terrainAt, T, WATER_LEVEL, HILL_LEVEL } from '../core/world.js';
import { hash2 } from '../core/rng.js';
import { PALETTES, tone, hexToRgb } from './palette.js';
import { visibleRect } from './camera.js';
import { TAU, W_BIG, W_SMALL, W_INNER, hatch, solid, blob } from './ink.js';

const CELL = 6;            // Rasterweite für Höhe und Feuchte
const TILE = 500;          // Weltgröße einer Kachel
const TILE_SCALE = 1;      // Pixel je Welteinheit in Kacheln
const OVERVIEW_SCALE = 1 / 3;
const MAX_TILES = 24;      // ältere Kacheln werden verworfen (Speicher am Handy)
const SAND = WATER_LEVEL + 0.018, HILL = HILL_LEVEL - 0.04, PEAK = 0.76, CONTOUR = 0.03;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Pixelbild über eine Zwischenfläche einsetzen: eine Leinwand, die selbst putImageData
// bekommt, landet im Browser oft im langsamen Speicher und bremst jedes Bild.
let scratch = null;
function blitImage(ctx, img) {
  if (!scratch || scratch.width !== img.width || scratch.height !== img.height) scratch = makeCanvas(img.width, img.height);
  scratch.getContext('2d').putImageData(img, 0, 0);
  ctx.drawImage(scratch, 0, 0);
}

// Farbflächen der Epoche als RGB
function groundTones(p, epoch) {
  const rgb = (h) => hexToRgb(h);
  return {
    furrows: epoch === 'mittel', furrow: rgb(tone(p.soil, p.trees, 0.5)),
    ink: rgb(p.ink), deep: rgb(p.water), shallow: rgb(tone(p.water, p.paper, 0.25)), crest: rgb(tone(p.water, p.paper, 0.5)),
    sand: rgb(tone(p.soil, p.paper, 0.5)), dry: rgb(epoch === 'neu' ? tone(p.grass, p.paper, 0.5) : p.soil), green: rgb(p.grass), forest: rgb(tone(p.grass, p.trees, 0.5)),
    hill: rgb(tone(p.soil, p.stone, 0.5)), peak: rgb(p.paper),
  };
}

class Field {
  constructor(seed) {
    const n = Math.ceil(WORLD.size / CELL) + 2;
    this.n = n;
    this.e = new Float32Array(n * n);
    this.m = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      this.e[j * n + i] = elevation(seed, i * CELL, j * CELL);
      this.m[j * n + i] = moisture(seed, i * CELL, j * CELL);
    }
  }
}

// Malt die Zeilen py0..py1 des Weltausschnitts ab (x0, y0) mit scale Pixeln je Einheit in img
function paintRows(f, seed, tones, img, x0, y0, scale, py0, py1) {
  const pw = img.width;
  const d = img.data, n = f.n, E = f.e, M = f.m;
  const hw = 0.9 / scale + 0.35;  // halbe Linienbreite in Welteinheiten
  for (let py = py0; py < py1; py++) {
    const y = y0 + (py + 0.5) / scale;
    const gy = Math.min(n - 2, Math.max(0, y / CELL)), j = gy | 0, fy = gy - j;
    for (let px = 0; px < pw; px++) {
      const x = x0 + (px + 0.5) / scale;
      const gx = Math.min(n - 2, Math.max(0, x / CELL)), i = gx | 0, fx = gx - i;
      const o0 = j * n + i;
      const a = E[o0], b = E[o0 + 1], c = E[o0 + n], dd = E[o0 + n + 1];
      const top = a + (b - a) * fx, bot = c + (dd - c) * fx;
      const e = top + (bot - top) * fy;
      const gxv = ((b - a) * (1 - fy) + (dd - c) * fy) / CELL, gyv = (bot - top) / CELL;
      const g = Math.sqrt(gxv * gxv + gyv * gyv) + 1e-6;
      // sanftes Wellen der Grenzen, damit sie geschnitzt statt gerechnet wirken
      const rough = (Math.sin(x * 0.09 + y * 0.031) + Math.sin(y * 0.11 - x * 0.027)) * 0.0007;
      let col;
      if (Math.abs(e - WATER_LEVEL) / g < hw) col = tones.ink;
      else if (e < WATER_LEVEL) {
        const wave = Math.sin(y * 0.21 + Math.sin(x * 0.013) * 3 + e * 40);
        col = WATER_LEVEL - e < 0.025 ? tones.shallow : wave > 0.965 ? tones.crest : tones.deep;
      } else if (e < SAND + rough) {
        col = hash2(seed + 3, x | 0, y | 0) < 0.035 ? tones.ink : tones.sand;
      } else if (e > HILL + rough) {
        const k = (e - HILL) / CONTOUR, fr = k - Math.floor(k);
        if (Math.min(fr, 1 - fr) * CONTOUR / g < hw * 0.8) col = tones.ink;
        else col = e > PEAK ? tones.peak : tones.hill;
      } else {
        const ma = M[o0], mb = M[o0 + 1], mc = M[o0 + n], md = M[o0 + n + 1];
        const mt = ma + (mb - ma) * fx, m = mt + (mc + (md - mc) * fx - mt) * fy + rough * 4;
        col = m > 0.56 ? tones.forest : m > 0.47 ? tones.green : tones.dry;
        if (tones.furrows && col === tones.dry) {
          // Mittelalter: Ackerstücke mit Furchen in eigener Richtung
          const ci = Math.floor(x / 90), cj = Math.floor(y / 90), h = hash2(seed + 31, ci, cj);
          if (h < 0.55) {
            const a = h * 5.7, u = x * Math.cos(a) + y * Math.sin(a);
            const ex = x - ci * 90, ey = y - cj * 90;
            if (ex > 6 && ex < 84 && ey > 6 && ey < 84 && u - Math.floor(u / 7) * 7 < 1.6) col = tones.furrow;
          }
        }
      }
      const grain = 0.955 + hash2(seed + 5, px + (x0 | 0) * 7, py + (y0 | 0) * 7) * 0.09;
      const o = (py * pw + px) * 4;
      d[o] = col[0] * grain; d[o + 1] = col[1] * grain; d[o + 2] = col[2] * grain; d[o + 3] = 255;
    }
  }
}

// Wege: jeder Ort mit seinen zwei nächsten Nachbarn, wenn kaum Wasser dazwischen liegt.
function makeRoads(seed, settlements) {
  const roads = [], seen = new Set();
  for (const a of settlements) {
    const near = settlements.filter((b) => b !== a)
      .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, 2);
    for (const b of near) {
      const key = Math.min(a.id, b.id) * 1000 + Math.max(a.id, b.id);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (seen.has(key) || len > 700) continue;
      seen.add(key);
      const bend = (hash2(seed + 21, a.id, b.id) - 0.5) * 0.35 * len;
      const cx = (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend, cy = (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend;
      let wet = 0;
      for (let t = 0.1; t < 0.95; t += 0.05) {
        const u = 1 - t;
        if (terrainAt(seed, u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y) === T.WATER) wet++;
      }
      if (wet <= 1) {
        roads.push({ ax: a.x, ay: a.y, cx, cy, bx: b.x, by: b.y, len,
          x0: Math.min(a.x, b.x, cx), x1: Math.max(a.x, b.x, cx), y0: Math.min(a.y, b.y, cy), y1: Math.max(a.y, b.y, cy) });
      }
    }
  }
  return roads;
}

const bez = (r, t) => { const u = 1 - t; return [u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, u * u * r.ay + 2 * u * t * r.cy + t * t * r.by]; };

// Laternen der Neuzeit am Straßenrand (auch für das Nachtlicht)
function makeLamps(roads) {
  const lamps = [];
  for (const r of roads) {
    for (let t = 0.12; t < 0.9; t += 70 / r.len) {
      const [x, y] = bez(r, t), [x2, y2] = bez(r, t + 0.01);
      const l = Math.hypot(x2 - x, y2 - y) || 1;
      lamps.push({ x: x - ((y2 - y) / l) * 10, y: y + ((x2 - x) / l) * 10 });
    }
  }
  return lamps;
}

// Wegebau je Epoche: [Breite, Farbe, Strichmuster]; die erste Lage ist die Tuschekante
function roadLayers(p, epoch) {
  if (epoch === 'stamm') return [[9, p.ink], [6.4, tone(p.soil, p.paper, 0.5)], [1, tone(p.soil, p.ink, 0.5), [3, 7]]];
  if (epoch === 'mittel') return [[11, p.ink], [8.4, tone(p.stone, p.paper, 0.25)], [1.2, tone(p.stone, p.ink, 0.5), [2, 4]]];
  return [[14, p.ink], [11.4, tone(p.ink, p.stone, 0.25)], [1.3, p.paper, [8, 8]]];
}

function drawRoads(ctx, all, p, epoch, lamps, detail, x0, y0, w, h) {
  const m = 20;
  const roads = all.filter((r) => r.x1 >= x0 - m && r.x0 <= x0 + w + m && r.y1 >= y0 - m && r.y0 <= y0 + h + m);
  if (!roads.length) return;
  ctx.lineCap = 'round';
  for (const [lw, color, dash] of roadLayers(p, epoch)) {
    if (!detail && dash) continue;
    ctx.strokeStyle = color;
    ctx.lineWidth = detail ? lw : lw * 1.6;
    ctx.setLineDash(dash ?? []);
    ctx.beginPath();
    for (const r of roads) { ctx.moveTo(r.ax, r.ay); ctx.quadraticCurveTo(r.cx, r.cy, r.bx, r.by); }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (!detail) return;
  for (const l of lamps) {
    if (l.x < x0 - m || l.x > x0 + w + m || l.y < y0 - m || l.y > y0 + h + m) continue;
    solid(ctx, p.stone, p.ink, W_SMALL, () => ctx.arc(l.x, l.y, 2.6, 0, TAU));
  }
}

function drawTree(ctx, p, epoch, x, y, r, seed, detail) {
  if (detail) hatch(ctx, p.ink, () => ctx.arc(x + r * 0.5, y + r * 0.5, r, 0, TAU));
  solid(ctx, p.trees, p.ink, detail ? W_BIG : W_BIG * 1.6, () => blob(ctx, x, y, r, seed, epoch === 'neu' ? 12 : 9, epoch === 'neu' ? 0.03 : 0.12));
  if (detail) {
    ctx.fillStyle = tone(p.grass, p.paper, 0.25);
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.42, 0, TAU); ctx.fill();
  }
}

function drawRock(ctx, p, x, y, r, v, detail) {
  if (detail) hatch(ctx, p.ink, () => ctx.ellipse(x + 3, y + 3, r, r * 0.7, 0, 0, TAU));
  const top = y - r * (0.6 + v * 0.4);
  solid(ctx, p.stone, p.ink, W_SMALL, () => { ctx.moveTo(x - r, y + r * 0.4); ctx.lineTo(x - r * 0.4, top); ctx.lineTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x + r, y + r * 0.4); ctx.closePath(); });
  if (detail) {
    ctx.fillStyle = tone(p.stone, p.paper, 0.5);
    ctx.beginPath(); ctx.moveTo(x - r * 0.4 + 0.8, top + 1.2); ctx.lineTo(x + r * 0.5 - 0.8, y - r * 0.5 + 0.6); ctx.lineTo(x, y - 0.5); ctx.closePath(); ctx.fill();
  }
}

// Dekoration in ctx (Ursprung = Welt x0/y0, Maßstab scale). detail=false für die Übersicht.
function drawDecor(ctx, seed, p, epoch, roads, lamps, x0, y0, w, h, scale, detail) {
  const g = 24, pad = 20;
  const i0 = Math.floor((x0 - pad) / g), i1 = Math.ceil((x0 + w + pad) / g);
  const j0 = Math.floor((y0 - pad) / g), j1 = Math.ceil((y0 + h + pad) / g);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-x0, -y0);
  drawRoads(ctx, roads, p, epoch, lamps, detail, x0, y0, w, h);
  const trees = [], rocks = [];
  ctx.beginPath();
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const r1 = hash2(seed + 11, i, j), r2 = hash2(seed + 12, i, j), r3 = hash2(seed + 13, i, j);
      const x = i * g + r1 * g, y = j * g + r2 * g;
      const t = terrainAt(seed, x, y);
      if (t === T.FOREST && r3 < 0.85) trees.push([x, y, 8 + r1 * 6, i * 7 + j]);
      else if (t === T.GRASS && r3 < 0.035) trees.push([x, y, 6 + r2 * 4, i * 7 + j]);
      else if (t === T.HILL && r3 < 0.22) rocks.push([x, y, 4 + r1 * 7, r2]);
      else if (detail && t === T.GRASS && r3 < 0.12) {
        // Grasbüschel als kleines Tusche-V
        ctx.moveTo(x - 2.5, y - 2.5); ctx.lineTo(x, y + 1); ctx.lineTo(x + 2.5, y - 2.5);
      }
    }
  }
  ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER; ctx.lineJoin = 'miter'; ctx.stroke();
  for (const [x, y, r, v] of rocks) drawRock(ctx, p, x, y, r, v, detail);
  for (const [x, y, r, s] of trees) drawTree(ctx, p, epoch, x, y, r, s, detail);
  ctx.restore();
}

export class TerrainCache {
  constructor(seed, epoch, settlements) {
    this.seed = seed;
    this.epoch = epoch;
    this.pal = PALETTES[epoch];
    this.tones = groundTones(this.pal, epoch);
    this.field = new Field(seed);
    this.roads = makeRoads(seed, settlements);
    this.lamps = epoch === 'neu' ? makeLamps(this.roads) : [];
    const ov = Math.round(WORLD.size * OVERVIEW_SCALE);
    this.overview = makeCanvas(ov, ov);
    const octx = this.overview.getContext('2d');
    const img = new ImageData(ov, ov);
    paintRows(this.field, seed, this.tones, img, 0, 0, OVERVIEW_SCALE, 0, ov);
    blitImage(octx, img);
    drawDecor(octx, seed, this.pal, epoch, this.roads, this.lamps, 0, 0, WORLD.size, WORLD.size, OVERVIEW_SCALE, false);
    this.tiles = new Map();
    this.jobs = new Map();   // Kacheln im Bau: {ti, tj, img, row}
    this.version = 0;        // steigt, wenn eine Kachel fertig wird
  }

  // Baut wartende Kacheln zeilenweise weiter, bis das Zeitbudget verbraucht ist
  work(budgetMs) {
    const end = performance.now() + budgetMs;
    for (const [key, job] of this.jobs) {
      const px = job.img.width;
      while (job.row < px) {
        const next = Math.min(px, job.row + 25);
        paintRows(this.field, this.seed, this.tones, job.img, job.ti * TILE, job.tj * TILE, TILE_SCALE, job.row, next);
        job.row = next;
        if (performance.now() > end) return;
      }
      const t = makeCanvas(px, px);
      const ctx = t.getContext('2d');
      blitImage(ctx, job.img);
      drawDecor(ctx, this.seed, this.pal, this.epoch, this.roads, this.lamps, job.ti * TILE, job.tj * TILE, TILE, TILE, TILE_SCALE, true);
      this.jobs.delete(key);
      this.tiles.set(key, t);
      this.version++;
      if (this.tiles.size > MAX_TILES) this.tiles.delete(this.tiles.keys().next().value);
      if (performance.now() > end) return;
    }
  }

  // Zeichnet den sichtbaren Ausschnitt. Fehlende Kacheln werden in kleinen Schritten
  // über mehrere Bilder gebaut und solange aus der Übersicht ersetzt.
  draw(ctx, cam) {
    const v = visibleRect(cam);
    const z = cam.zoom;
    if (z < 0.45) {
      const s = OVERVIEW_SCALE;
      ctx.drawImage(this.overview, v.x0 * s, v.y0 * s, (v.x1 - v.x0) * s, (v.y1 - v.y0) * s, 0, 0, cam.w, cam.h);
      return;
    }
    const n = Math.ceil(WORLD.size / TILE);
    const ti0 = Math.max(0, Math.floor(v.x0 / TILE)), ti1 = Math.min(n - 1, Math.floor(v.x1 / TILE));
    const tj0 = Math.max(0, Math.floor(v.y0 / TILE)), tj1 = Math.min(n - 1, Math.floor(v.y1 / TILE));
    for (let tj = tj0; tj <= tj1; tj++) {
      for (let ti = ti0; ti <= ti1; ti++) {
        const sx = (ti * TILE - v.x0) * z, sy = (tj * TILE - v.y0) * z, sz = TILE * z;
        const key = ti * 100 + tj;
        const t = this.tiles.get(key);
        if (t) {
          // zuletzt benutzt ans Ende, damit die ältesten zuerst gehen
          this.tiles.delete(key); this.tiles.set(key, t);
          ctx.drawImage(t, sx, sy, sz + 0.6, sz + 0.6);
        } else {
          if (!this.jobs.has(key)) { const px = Math.round(TILE * TILE_SCALE); this.jobs.set(key, { ti, tj, img: new ImageData(px, px), row: 0 }); }
          const s = OVERVIEW_SCALE;
          ctx.drawImage(this.overview, ti * TILE * s, tj * TILE * s, TILE * s, TILE * s, sx, sy, sz + 0.6, sz + 0.6);
        }
      }
    }
  }
}
