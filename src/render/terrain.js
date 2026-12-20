// Gelände-Cache: grobes Farbraster + Dekoration (Bäume, Felsen, Wellen),
// als Übersichtsbild für weites Herauszoomen und als Kacheln für die Nähe.
import { WORLD } from '../core/config.js';
import { elevation, moisture, terrainAt, T, WATER_LEVEL, HILL_LEVEL } from '../core/world.js';
import { hash2 } from '../core/rng.js';
import { PALETTES, mix } from './palette.js';
import { visibleRect } from './camera.js';

const CELL = 6;           // Weltgröße einer Rasterzelle
const TILE = 500;         // Weltgröße einer Kachel
const TILE_SCALE = 0.8;   // Pixel je Welteinheit in Kacheln
const OVERVIEW_SCALE = 1 / 3;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function groundColor(pal, seed, x, y) {
  const e = elevation(seed, x, y);
  let c;
  if (e < WATER_LEVEL) {
    c = mix(pal.shallow, pal.deep, clamp01((WATER_LEVEL - e) / 0.14));
  } else if (e < WATER_LEVEL + 0.018) {
    c = pal.sand;
  } else {
    const m = moisture(seed, x, y);
    c = mix(pal.grassDry, pal.grassWet, clamp01((m - 0.35) / 0.3));
    if (m > 0.53) c = mix(c, pal.forest, clamp01((m - 0.53) / 0.06));
    if (e > HILL_LEVEL - 0.04) c = mix(c, pal.hill, clamp01((e - HILL_LEVEL + 0.04) / 0.05));
    if (e > 0.76) c = mix(c, pal.peak, clamp01((e - 0.76) / 0.06));
  }
  const n = 0.95 + hash2(seed + 5, x | 0, y | 0) * 0.1;
  return [c[0] * n, c[1] * n, c[2] * n];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function buildGround(seed, pal) {
  const n = Math.ceil(WORLD.size / CELL);
  const cv = makeCanvas(n, n);
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [r, g, b] = groundColor(pal, seed, i * CELL + CELL / 2, j * CELL + CELL / 2);
      const o = (j * n + i) * 4;
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Wege: jeder Ort mit seinen zwei nächsten Nachbarn, wenn kaum Wasser dazwischen liegt.
// Leicht gebogen, Krümmung aus dem Seed.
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

const ROAD_STYLE = {
  stamm: [{ w: 5, c: 'rgba(120,85,45,0.55)', dash: [9, 6] }],
  mittel: [{ w: 9, c: 'rgba(90,70,45,0.55)' }, { w: 6, c: 'rgba(214,196,150,0.9)' }],
  neu: [{ w: 12, c: 'rgba(8,8,20,0.9)' }, { w: 1.5, c: 'rgba(255,214,90,0.75)', dash: [10, 10] }],
};

let lampGlow = null;   // Lichtkegel einer Laterne, einmal vorgerendert
function lampSprite() {
  if (lampGlow) return lampGlow;
  lampGlow = makeCanvas(36, 36);
  const g = lampGlow.getContext('2d');
  const grad = g.createRadialGradient(18, 18, 0, 18, 18, 18);
  grad.addColorStop(0, 'rgba(255,220,140,0.35)'); grad.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 36, 36);
  g.fillStyle = '#ffe9a8'; g.fillRect(16.5, 16.5, 3, 3);
  return lampGlow;
}

// Nur Wege, deren Hülle den Ausschnitt berührt (Rand m für Linienbreite und Licht)
function drawRoads(ctx, all, epoch, detail, x0, y0, w, h) {
  const m = 20;
  const roads = all.filter((r) => r.x1 >= x0 - m && r.x0 <= x0 + w + m && r.y1 >= y0 - m && r.y0 <= y0 + h + m);
  if (!roads.length) return;
  ctx.lineCap = 'round';
  for (const layer of ROAD_STYLE[epoch]) {
    if (!detail && layer.dash) continue;
    ctx.strokeStyle = layer.c;
    ctx.lineWidth = detail ? layer.w : layer.w * 1.4;
    ctx.setLineDash(layer.dash ?? []);
    ctx.beginPath();
    for (const r of roads) { ctx.moveTo(r.ax, r.ay); ctx.quadraticCurveTo(r.cx, r.cy, r.bx, r.by); }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Neuzeit: Straßenlaternen
  if (epoch === 'neu' && detail) {
    for (const r of roads) {
      for (let t = 0.12; t < 0.9; t += 70 / r.len) {
        const u = 1 - t;
        const x = u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, y = u * u * r.ay + 2 * u * t * r.cy + t * t * r.by;
        if (x < x0 - m || x > x0 + w + m || y < y0 - m || y > y0 + h + m) continue;
        ctx.drawImage(lampSprite(), x - 18, y - 18);
      }
    }
  }
}

// Dekoration in ctx (Ursprung = Welt x0/y0, Maßstab scale). detail=false für die Übersicht.
function drawDecor(ctx, seed, pal, epoch, roads, x0, y0, w, h, scale, detail) {
  const g = 24, pad = 20;
  const i0 = Math.floor((x0 - pad) / g), i1 = Math.ceil((x0 + w + pad) / g);
  const j0 = Math.floor((y0 - pad) / g), j1 = Math.ceil((y0 + h + pad) / g);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-x0, -y0);
  drawRoads(ctx, roads, epoch, detail, x0, y0, w, h);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const r1 = hash2(seed + 11, i, j), r2 = hash2(seed + 12, i, j), r3 = hash2(seed + 13, i, j);
      const x = i * g + r1 * g, y = j * g + r2 * g;
      const t = terrainAt(seed, x, y);
      if (t === T.FOREST && r3 < 0.85) drawTree(ctx, pal, epoch, x, y, 8 + r1 * 6, detail);
      else if (t === T.GRASS && r3 < 0.035) drawTree(ctx, pal, epoch, x, y, 6 + r2 * 4, detail);
      else if (t === T.HILL && r3 < 0.22) drawRock(ctx, pal, x, y, 4 + r1 * 7, r2);
      else if (detail && t === T.GRASS && r3 < 0.12) drawTuft(ctx, pal, x, y);
      else if (detail && t === T.WATER && r3 < 0.05) drawWave(ctx, pal, x, y);
    }
  }
  ctx.restore();
}

function drawTree(ctx, pal, epoch, x, y, r, detail) {
  ctx.fillStyle = pal.treeShadow;
  ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.45, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.tree;
  ctx.beginPath();
  if (epoch === 'mittel') {
    // Tuschezeichnung: Krone mit Umriss
    ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(50,40,25,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  if (detail) {
    ctx.fillStyle = pal.treeHi;
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRock(ctx, pal, x, y, r, v) {
  ctx.fillStyle = pal.rock;
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.4);
  ctx.lineTo(x - r * 0.4, y - r * (0.6 + v * 0.4));
  ctx.lineTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r, y + r * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.rockHi;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * (0.6 + v * 0.4));
  ctx.lineTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
}

function drawTuft(ctx, pal, x, y) {
  ctx.strokeStyle = pal.tuft; ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x - 3, y + 2); ctx.lineTo(x - 4, y - 3);
  ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 4);
  ctx.moveTo(x + 3, y + 2); ctx.lineTo(x + 4, y - 3);
  ctx.stroke();
}

function drawWave(ctx, pal, x, y) {
  ctx.strokeStyle = pal.wave; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
}

export class TerrainCache {
  constructor(seed, epoch, settlements) {
    this.seed = seed;
    this.roads = makeRoads(seed, settlements);
    this.epoch = epoch;
    this.pal = PALETTES[epoch];
    this.ground = buildGround(seed, this.pal);
    const ov = Math.round(WORLD.size * OVERVIEW_SCALE);
    this.overview = makeCanvas(ov, ov);
    const octx = this.overview.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.drawImage(this.ground, 0, 0, ov, ov);
    drawDecor(octx, seed, this.pal, epoch, this.roads, 0, 0, WORLD.size, WORLD.size, OVERVIEW_SCALE, false);
    this.tiles = new Map();
  }

  tile(ti, tj) {
    const key = ti * 100 + tj;
    let t = this.tiles.get(key);
    if (t) return t;
    const px = Math.round(TILE * TILE_SCALE);
    t = makeCanvas(px, px);
    const ctx = t.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.ground, (ti * TILE) / CELL, (tj * TILE) / CELL, TILE / CELL, TILE / CELL, 0, 0, px, px);
    drawDecor(ctx, this.seed, this.pal, this.epoch, this.roads, ti * TILE, tj * TILE, TILE, TILE, TILE_SCALE, true);
    this.tiles.set(key, t);
    return t;
  }

  // Zeichnet den sichtbaren Ausschnitt. Pro Bild höchstens wenige neue Kacheln,
  // fehlende werden solange aus der Übersicht ersetzt.
  draw(ctx, cam) {
    const v = visibleRect(cam);
    const z = cam.zoom;
    if (z < 0.45) {
      const s = OVERVIEW_SCALE;
      ctx.drawImage(this.overview, v.x0 * s, v.y0 * s, (v.x1 - v.x0) * s, (v.y1 - v.y0) * s, 0, 0, cam.w, cam.h);
      return;
    }
    let budget = 3;
    const n = Math.ceil(WORLD.size / TILE);
    const ti0 = Math.max(0, Math.floor(v.x0 / TILE)), ti1 = Math.min(n - 1, Math.floor(v.x1 / TILE));
    const tj0 = Math.max(0, Math.floor(v.y0 / TILE)), tj1 = Math.min(n - 1, Math.floor(v.y1 / TILE));
    for (let tj = tj0; tj <= tj1; tj++) {
      for (let ti = ti0; ti <= ti1; ti++) {
        const sx = (ti * TILE - v.x0) * z, sy = (tj * TILE - v.y0) * z, sz = TILE * z;
        const key = ti * 100 + tj;
        if (this.tiles.has(key) || budget-- > 0) {
          ctx.drawImage(this.tile(ti, tj), sx, sy, sz + 0.6, sz + 0.6);
        } else {
          const s = OVERVIEW_SCALE;
          ctx.drawImage(this.overview, ti * TILE * s, tj * TILE * s, TILE * s, TILE * s, sx, sy, sz + 0.6, sz + 0.6);
        }
      }
    }
  }
}
