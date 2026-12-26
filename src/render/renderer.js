// Zeichnet einen Frame. Reihenfolge = Papierstapel: Bögen, Straßen, Licht des Glaubens mit Löchern,
// Spuren, aufgestellte Bäume, Orte und Heiligtümer (alles Ruhende liegt in einem Standbild),
// darüber Bewegtes, Effekte, Himmel, Schilder.
//
// ANSCHLÜSSE FÜR ANDERE MODULE: ohne diese Datei zu ändern
//   renderer.layers.still.push(fn)   Ruhendes, wird ins Standbild gemalt (über Orten und Bauwerken).
//                                    Wird je Rechteck gerufen, ctx ist schon beschnitten. Darf nur vom Zustand
//                                    abhängen, nie von t. Ändert sich etwas: renderer.invalidate(x, y, w, h).
//   renderer.layers.ground.push(fn)  je Bild, unter Menschen und Anführern (Bodeneffekte)
//   renderer.layers.live.push(fn)    je Bild, über Figuren, unter Effekten
//   renderer.layers.sky.push(fn)     je Bild, über allen Effekten, unter Bedienhilfen und Schildern
//   Aufruf jeweils fn(ctx, state, info), ctx in Weltkoordinaten, Zustand wird danach zurückgesetzt.
//   info = { view: {x0, y0, x1, y1}, zoom, level: 'weit'|'mittel'|'nah', lod: 0|1|2, night: 0..1 (im Standbild 0 oder 1),
//            dusk, t, dt, epoch, pal, lowFx, k (Gerätepixel je Einheit), renderer }
//   renderer.miracles[id] = (F, m) => …   Ablauf eines Wunders ersetzen (Vorlage: MIRACLES in particles.js)
//   renderer.fx[name] = (F, e, at, cult, state) => …   Effekt der Logik ersetzen oder ergänzen
//   renderer.topInset = CSS-Pixel, die die Kopfzeile verdeckt (für die Finsternisscheibe)
//   renderer.memory() → Megabyte je Zwischenspeicher
import { TerrainCache, lodFor } from './terrain.js';
import { Territory } from './territory.js';
import { PALETTES, LIGHT, WEAR, cultLight, rgba } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles, MIRACLES, gauze } from './particles.js';
import { LEADER, POWERS } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawPeople, drawKraftort, shineKraftort, drawLeader, drawDisciple, drawLeaderTag, drawWanderer, clearLayoutCache, resetBakes, SETTLEMENT_RADIUS } from './sprites.js';
import { drawBuildingBody, drawBuildingLive, drawBuildingGlow, drawBeam, buildingSig, clearBuildingCache, FOOTPRINT } from './structures.js';
import { glow } from './light.js';
import { eachHole, hole, assignPatterns } from './patterns.js';
import { makeCanvas } from './paper.js';
import { Birds } from './birds.js';
import { Scars } from './scars.js';
import { Rise } from './rise.js';
import { installMarvels, clearMarvels } from './marvels.js';
import { skyOf, levelOf, veilOf, isFeast, isLit, isRiot, roadsOf, fixedRoads, placeOf } from './view.js';
import { buildingStats, siteInfo, reach } from '../core/buildings.js';

const TAU = Math.PI * 2;
const NIGHTS = 24, DUSKS = 8, TILE = 160, STRIPS = 10;   // Stufen der Überblendung, Mischkachel, Streifen je Vollbild
const DUSK = [176, 82, 58];

// ---------- Standbild ----------
// Zwischenflächen in Bildschirmgröße plus Rand, ringförmig belegt: Weltpixel (X, Y) liegt immer bei
// (X mod w, Y mod h). Beim Verschieben der Kamera wird deshalb nichts umkopiert, nur der neue Streifen gemalt.
// Ebenen: 0 = Tag, 1 = Nacht, 'mix' = Überblendung, die kachelweise in feinen Stufen nachzieht.
class Still {
  constructor(paint, pool) { this.paint = paint; this.pool = pool; this.layers = new Map(); }
  open(w, h, k, x, y) { this.w = w; this.h = h; this.k = k; this.V = { x0: x, y0: y, x1: x + w, y1: y + h }; return this; }
  canvas() { const i = this.pool.findIndex((c) => c.width === this.w && c.height === this.h); return i >= 0 ? this.pool.splice(i, 1)[0] : makeCanvas(this.w, this.h); }
  layer(n) {
    let L = this.layers.get(n);
    if (!L) {
      const cv = this.canvas(), { V, h } = this, s = Math.ceil(h / STRIPS);
      L = { cv, ctx: cv.getContext('2d', { alpha: false }), todo: [], ready: n === 'mix' };
      // von der Bildmitte nach außen
      if (n !== 'mix') for (let q = 0; q < STRIPS; q++) L.todo.push([V.x0, V.y0 + q * s, V.x1, Math.min(V.y1, V.y0 + (q + 1) * s)]);
      L.todo.sort((a, b) => Math.abs(a[1] + a[3] - V.y0 - V.y1) - Math.abs(b[1] + b[3] - V.y0 - V.y1)); L.left = L.todo.length;
      if (n === 'mix') { this.cols = Math.ceil(this.w / TILE); this.rows = Math.ceil(this.h / TILE); L.at = new Int16Array(this.cols * this.rows).fill(-1); L.next = 0; }
      this.layers.set(n, L);
    }
    return L;
  }
  drop(n) { const L = this.layers.get(n); if (L) { this.layers.delete(n); if (this.pool.length < 1) this.pool.push(L.cv); else L.cv.width = L.cv.height = 0; } }
  free() { for (const n of [...this.layers.keys()]) this.drop(n); }
  ready(n) { return !!this.layers.get(n)?.ready; }

  // Rechteck in Weltpixeln → bis zu vier Stücke der Ringfläche
  split(x0, y0, x1, y1, fn) {
    const { w, h, V } = this; x0 = Math.max(x0, V.x0); y0 = Math.max(y0, V.y0); x1 = Math.min(x1, V.x1); y1 = Math.min(y1, V.y1);
    if (x1 <= x0 || y1 <= y0) return;
    for (let j = Math.floor(y0 / h); j * h < y1; j++) for (let i = Math.floor(x0 / w); i * w < x1; i++) {
      const a = Math.max(x0, i * w), b = Math.max(y0, j * h), c = Math.min(x1, (i + 1) * w), d = Math.min(y1, (j + 1) * h);
      if (c > a && d > b) fn(a - i * w, b - j * h, c - a, d - b, i * w, j * h);
    }
  }
  render(n, r) { const L = this.layers.get(n); this.split(...r, (x, y, w, h, gx, gy) => this.paint(L.ctx, n, x, y, w, h, gx, gy, this.k)); }
  // Meldet ein geändertes Rechteck; was darin liegt oder es schon abdeckt, wird zusammengelegt
  touch(r) {
    const V = this.V; if (r[2] <= V.x0 || r[0] >= V.x1 || r[3] <= V.y0 || r[1] >= V.y1) return;
    const over = (a, b) => a[0] <= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] >= b[3];
    for (const n of [0, 1]) { const L = this.layers.get(n); if (!L || (L.ready && L.todo.some((o) => over(o, r)))) continue; if (L.ready) L.todo = L.todo.filter((o) => !over(r, o)); L.todo.push(r); if (!L.ready) L.left++; }
  }

  // Malt je Ebene bis zu budget wartende Rechtecke
  work(n, budget) {
    const L = this.layer(n);
    while (budget-- > 0 && L.todo.length) { const r = L.todo.shift(); this.render(n, r); if (!L.ready && --L.left <= 0) L.ready = true; else if (L.ready) this.blend(r); }
  }
  // Sichtfenster nachführen: freigewordene Streifen sofort malen
  follow(x0, y0, x1, y1, lead) {
    const { V, w, h } = this, add = (r) => { for (const n of [0, 1]) { const L = this.layers.get(n); if (!L) continue; if (L.ready) this.render(n, r); else { L.todo.push(r); L.left++; } } this.blend(r); };
    if (x1 > V.x1) { const a = V.x1; V.x1 = x1 + lead; V.x0 = Math.max(V.x0, V.x1 - w); add([a, V.y0, V.x1, V.y1]); } else if (x0 < V.x0) { const a = V.x0; V.x0 = x0 - lead; V.x1 = Math.min(V.x1, V.x0 + w); add([V.x0, V.y0, a, V.y1]); }
    if (y1 > V.y1) { const a = V.y1; V.y1 = y1 + lead; V.y0 = Math.max(V.y0, V.y1 - h); add([V.x0, a, V.x1, V.y1]); } else if (y0 < V.y0) { const a = V.y0; V.y0 = y0 - lead; V.y1 = Math.min(V.y1, V.y0 + h); add([V.x0, V.y0, V.x1, a]); }
  }

  // ---------- Überblendung ----------
  blendAt(x, y, w, h) {
    const M = this.layers.get('mix'), q = this.q, d = this.d, D = this.layers.get(0), N = this.layers.get(1), c = M.ctx;
    if (q < NIGHTS && D) c.drawImage(D.cv, x, y, w, h, x, y, w, h);
    if (q > 0 && N) { c.globalAlpha = D ? q / NIGHTS : 1; c.drawImage(N.cv, x, y, w, h, x, y, w, h); c.globalAlpha = 1; }
    if (d) { c.fillStyle = `rgba(${DUSK},${(d / DUSKS) * 0.14})`; c.fillRect(x, y, w, h); }
  }
  blend(r) { if (this.layers.has('mix')) this.split(...r, (x, y, w, h) => this.blendAt(x, y, w, h)); }
  // Stufe setzen (q Nacht 0..24, d Dämmerung 0..8) und einige Kacheln nachziehen; Reihenfolge verstreut, damit nichts wandert
  shade(q, d, budget) {
    this.q = q; this.d = d;
    if ((q === 0 || q === NIGHTS) && !d) return;
    const fresh = !this.layers.has('mix'), M = this.layer('mix'), code = q * 16 + d, n = M.at.length;
    if (fresh) budget = n;
    for (let i = 0; i < n && budget > 0; i++) { M.next = (M.next + 1) % n; const t = (M.next * 61) % n; if (M.at[t] === code) continue; M.at[t] = code; const x = (t % this.cols) * TILE, y = Math.floor(t / this.cols) * TILE; this.blendAt(x, y, Math.min(TILE, this.w - x), Math.min(TILE, this.h - y)); budget--; }
  }
  show(ctx, px, py, W, H, z = 1) {
    const n = (this.q === 0 && !this.d) ? 0 : this.q === NIGHTS && !this.d ? 1 : 'mix', L = this.layers.get(n) ?? this.layers.get(0) ?? this.layers.get(1); if (!L) return;
    if (z === 1) this.split(px, py, px + W, py + H, (x, y, w, h, gx, gy) => ctx.drawImage(L.cv, x, y, w, h, gx + x - px, gy + y - py, w, h));
    else { const V = this.V; this.split(V.x0, V.y0, V.x1, V.y1, (x, y, w, h, gx, gy) => { const a = Math.floor((gx + x) * z - px), b = Math.floor((gy + y) * z - py); ctx.drawImage(L.cv, x, y, w, h, a, b, Math.ceil((gx + x + w) * z - px) - a, Math.ceil((gy + y + h) * z - py) - b); }); }
  }
  bytes() { return this.layers.size * this.w * this.h * 4; }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.particles = new Particles(); this.miracles = { ...MIRACLES }; this.fx = {};
    this.layers = { still: [], ground: [], live: [], sky: [] };
    this.terrain = null; this.territory = null;
    this.dpr = 1; this.topInset = 84;
    this.marker = null;  // Tipp-Markierung {x, y, t}
    this.pool = []; this.front = this.back = null;
    this.changed = []; this.sigs = new Map(); this.built = new Map(); this.lastCut = new Map(); this.walk = new Map();
    this.scars = new Scars(); this.rise = new Rise(); this.birds = new Birds();
    installMarvels(this);
    this.sky = { night: 0, dusk: 0, disc: 0, at: -1 }; this.fullFor = 0;
    // Bleibt das Bild länger zäh (unter ~33 Bildern/s), entfallen Funkeln und Vögel, danach sinkt die Auflösung
    this.slowFor = 0; this.lowFx = false; this.maxDpr = 2;
  }

  worldKey(state) { const r = fixedRoads(state); return `${state.seed}|${state.epoch}|${state.settlements.length}|${r ? r.length : 0}|${state.settlements[0]?.x}`; }
  setWorld(state) {
    this.terrain?.free(); this.territory?.free(); this.front?.free(); this.back?.free(); this.front = this.back = null;
    this.world = this.worldKey(state);
    this.terrain = new TerrainCache(state.seed, state.epoch, state.settlements, state.kraftorte, fixedRoads(state));
    this.territory = new Territory(this.terrain);
    this.pal = PALETTES[state.epoch];
    clearLayoutCache(); clearBuildingCache(); clearMarvels(); assignPatterns(state.cults);
    this.changed.length = 0; this.sigs.clear(); this.built.clear(); this.lastCut.clear(); this.walk.clear();
    this.particles.clear(); this.scars.clear(); this.rise.clear(); this.sky.at = -1;
  }

  resize(cam) {
    this.cam = cam;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    cam.w = window.innerWidth;
    cam.h = window.innerHeight;
    this.canvas.width = Math.round(cam.w * this.dpr);
    this.canvas.height = Math.round(cam.h * this.dpr);
    if (this.terrain) this.terrain.limit = Math.max(7e6, this.canvas.width * this.canvas.height * 5);
    this.front?.free(); this.back?.free(); this.front = this.back = null; this.pool.length = 0;
  }
  invalidate(x, y, w, h) { this.changed.push({ x, y, w, h }); }
  memory() {
    const mb = (b) => +(b / 1048576).toFixed(1), stills = (this.front?.bytes() || 0) + (this.back?.bytes() || 0) + this.pool.reduce((a, c) => a + c.width * c.height * 4, 0);
    const r = { gelaende: mb(this.terrain.bytes()), gebiete: mb(this.territory.bytes()), standbild: mb(stills), leinwand: mb(this.canvas.width * this.canvas.height * 4) };
    r.summe = +Object.values(r).reduce((a, b) => a + b, 0).toFixed(1); return r;
  }

  // ---------- Effekte der Logik ----------
  consumeFx(state) {
    const F = this.particles;
    for (const e of state.fx) {
      const own = this.fx[e.type], cult = e.cid !== undefined && e.cid !== null ? state.cults[e.cid] : null, known = own ?? FX[e.type];
      if (!known) continue;
      const at = placeOf(state, e); if (!at) continue;
      known.call(this, F, e, at, cult, state);
    }
  }
  // Umgebung eines Wunders: Kultfarbe, stärkster Gegner am Ort, Richtung der nächsten Straße
  miracle(state, e, at, cult) {
    const run = this.miracles[e.id]; if (!run || !cult) return;
    let town = null, nd = 1e9, road = null, rd = 1e9;
    for (const s of state.settlements) { const d = Math.hypot(s.x - at.x, s.y - at.y); if (d < nd) { nd = d; town = s; } }
    for (const r of this.terrain?.roads.list ?? []) { const d = Math.hypot(r.cutAt.x - at.x, r.cutAt.y - at.y); if (d < rd) { rd = d; road = r; } }
    let foe = null, most = 0; if (town) for (const k in town.f) if (+k !== cult.id && town.f[k] > most && state.cults[k]) { most = town.f[k]; foe = state.cults[k]; }
    const R = e.radius || POWERS[e.id]?.radius || 160, rot = e.id === 'wegbruch' && road ? road.cutAt.rot : 0.5;
    run(this.particles, { x: at.x, y: at.y, R, cult, color: cult.color, epoch: state.epoch, rot, rival: foe ? foe.color : '#c9bba6', burn: (x, y) => { this.scars.addLocal(state, 'zorn', x, y); } });
  }

  // ---------- Ruhendes ----------
  // Malt ein Rechteck (rx, ry, rw, rh) einer Standbild-Ebene; night ist 0 oder 1
  paint(c, night, rx, ry, rw, rh, gx, gy, k) {
    const { pal, terrain: T, state } = this, zoom = k / this.dpr, lod = lodFor(zoom), level = levelOf(zoom), t = this.t;
    const v = { x0: (rx + gx) / k, y0: (ry + gy) / k, x1: (rx + rw + gx) / k, y1: (ry + rh + gy) / k };
    const near = (o, r) => o.x > v.x0 - r && o.x < v.x1 + r && o.y > v.y0 - r && o.y < v.y1 + r;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip(); c.globalAlpha = 1;
    c.fillStyle = pal.deep; c.fillRect(rx, ry, rw, rh);
    T.draw(c, v, k, gx, gy);
    if (night) { c.globalAlpha = pal.nightA; c.fillStyle = pal.night; c.fillRect(rx, ry, rw, rh); c.globalAlpha = 1; }
    c.setTransform(k, 0, 0, k, -gx, -gy);
    this.terrain.roads.drawStill(c, state, v, zoom, night, pal);
    this.territory.draw(c, state, state.settlements.filter((s) => near(s, 240)), lod, night, t);
    this.scars.drawStill(c, state, v, night, lod);
    state.kraftorte.forEach((o, i) => near(o, 100) && drawKraftort(c, o, pal, i, night));
    if (T.hasDecor(k)) T.drawDecor(c, v, k, night);
    for (const s of state.settlements) if (near(s, 110) && !drawSettlement(c, state, s, this.territory.look(state, s, t), lod, night)) this.invalidate(s.x - 105, s.y - 105, 210, 210);
    const bs = state.buildings.filter((b) => near(b, 220)).sort((a, b) => a.y - b.y);
    for (const b of bs) if (!drawBuildingBody(c, state, b, lod, night, { lazy: true })) this.invalidate(...this.boxOf(b));
    for (const b of bs) { if (b.type === 'statue') drawBeam(c, state, b, night); if (night) drawBuildingGlow(c, state, b, night); }
    this.rise.drawStill(c, state, v, level, night);
    this.each('still', c, { ...this.info, view: v, zoom, level, lod, night, k });
    c.restore();
  }
  // Rechteck, in dem ein Bauwerk samt Lichtkegel Spuren im Standbild hinterlässt
  boxOf(b) { const r = b.type === 'statue' ? 190 : b.type === 'thron' ? 150 : 90; return [b.x - r, b.y - r, r * 2, r * 2]; }
  each(name, ctx, info) { for (const fn of this.layers[name]) { ctx.save(); fn(ctx, this.state, info); ctx.restore(); } }

  // Hält das Standbild aktuell und kopiert es auf den Schirm. Liefert die gezeigte Nachtstufe 0..1.
  still(ctx, px, py, k, sky, steps, t) {
    const W = this.canvas.width, H = this.canvas.height, M = Math.round(48 * this.dpr), w = W + M * 2, h = H + M * 2, lead = M >> 1;
    let q = Math.round(sky.night * NIGHTS); const d = Math.round(sky.dusk * DUSKS), F = this.front;
    if (this.zoomWas !== k) { this.zoomWas = k; this.zoomAt = t; }
    const far = F && (Math.abs(px - M - F.V.x0) > w * 0.6 || Math.abs(py - M - F.V.y0) > h * 0.6), fits = F && F.k === k && !far;
    if (!fits) {
      // Neuer Maßstab oder Sprung: hinter den Kulissen in Streifen aufbauen, solange das alte Bild skaliert zeigen
      if (this.back && (this.back.k !== k || Math.abs(px - M - this.back.V.x0) > M || Math.abs(py - M - this.back.V.y0) > M)) { this.back.free(); this.back = null; }
      if (!this.back && (!F || far || t - this.zoomAt > 0.11)) this.back = new Still((...a) => this.paint(...a), this.pool).open(w, h, k, px - M, py - M);
      const B = this.back;
      if (B) {
        let left = steps * 2; const need = q === 0 ? [0] : q === NIGHTS ? [1] : [0, 1];
        for (const n of need) { while (left > 0 && !B.ready(n)) { B.work(n, 1); left--; } if (!B.ready(n)) break; }
        if (need.every((n) => B.ready(n))) { F?.free(); this.front = B; this.back = null; B.shade(q, d, 1e9); return this.keep(ctx, px, py, W, H, q, d, steps, lead); }
      }
      this.terrain.draw(ctx, { x0: px / k, y0: py / k, x1: (px + W) / k, y1: (py + H) / k }, k, px, py, false);
      if (q > 0) { ctx.globalAlpha = (q / NIGHTS) * this.pal.nightA; ctx.fillStyle = this.pal.night; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (F) F.show(ctx, px, py, W, H, k / F.k);
      return q / NIGHTS;
    }
    if (this.back) { this.back.free(); this.back = null; }
    return this.keep(ctx, px, py, W, H, q, d, steps, lead);
  }
  keep(ctx, px, py, W, H, q, d, steps, lead) {
    const F = this.front, want = q; F.follow(px, py, px + W, py + H, lead);
    // Nacht- bzw. Tagfassung entsteht nebenbei; bis sie fertig ist, bleibt die andere stehen
    if (q > 0 && !F.ready(1)) { F.work(1, F.ready(0) ? 1 : steps * 2); if (!F.ready(1)) q = F.ready(0) ? 0 : q; }
    if (q < NIGHTS && !F.ready(0)) { F.work(0, F.ready(1) ? 1 : steps * 2); if (!F.ready(0) && F.ready(1)) q = NIGHTS; }
    for (const n of [0, 1]) if (F.ready(n)) F.work(n, steps);
    F.shade(q, d, 5 + steps);
    // Was seit Sekunden nicht gebraucht wird, gibt seinen Speicher frei
    const pure = q === want && (q === 0 || q === NIGHTS) && !d; this.fullFor = pure ? this.fullFor + this.dt : 0;
    if (this.fullFor > 3) { if (F.layers.has('mix')) F.drop('mix'); if (F.layers.has(q ? 0 : 1)) F.drop(q ? 0 : 1); if (this.fullFor > 8) for (const c of this.pool.splice(0)) c.width = c.height = 0; }
    F.show(ctx, px, py, W, H);
    return q / NIGHTS;
  }

  // Was sich an Orten, Bauwerken, Straßen, Spuren geändert hat, wird als Rechteck neu gemalt
  watch(state, seen, zoom, t) {
    const mark = (r) => { for (const F of [this.front, this.back]) if (F) F.touch([Math.floor(r.x * F.k) - 1, Math.floor(r.y * F.k) - 1, Math.ceil((r.x + r.w) * F.k) + 1, Math.ceil((r.y + r.h) * F.k) + 1]); };
    for (const s of seen.towns) { const sig = this.territory.look(state, s, t).sig + Math.round(s.pop / 8) + this.territory.ringSig(state, s); if (this.sigs.get(s.id) !== sig) { this.sigs.set(s.id, sig); this.changed.push({ x: s.x - 105, y: s.y - 105, w: 210, h: 210 }); } }
    const now = new Map(state.buildings.map((b) => [b.id, { sig: buildingSig(state, b), box: this.boxOf(b) }]));
    let moved = now.size !== this.built.size;
    for (const m of [now, this.built]) for (const [id, v] of m) if (now.get(id)?.sig !== this.built.get(id)?.sig) { this.invalidate(...v.box); moved = true; }
    this.built = now;
    if (moved) this.terrain.avoid = state.buildings.map((b) => ({ x: b.x, y: b.y, r: (FOOTPRINT[b.type] ?? 30) + 13 }));
    const cuts = this.terrain.roads.states(state);
    for (const m of [cuts, this.lastCut]) for (const [id] of m) if (cuts.get(id) !== this.lastCut.get(id)) { const b = this.terrain.roads.box(id, zoom); if (b) this.changed.push(b); }
    this.lastCut = cuts;
    this.changed.push(...this.scars.watch(state), ...this.rise.watch(state));
    for (const list of [this.terrain.dirty, this.territory.dirty, this.changed]) for (const r of list.splice(0)) mark(r);
  }

  // Tageszeit weich nachführen: Finsternis und lange Nacht kommen in rund drei Sekunden
  weather(state, dt) {
    const w = skyOf(state), s = this.sky, jump = s.at < 0 || Math.abs(state.time - s.at) > 4; s.at = state.time;
    const go = (a, b, v) => (jump ? b : a + Math.max(-dt * v, Math.min(dt * v, b - a)));
    s.night = go(s.night, w.night, 0.4); s.disc = go(s.disc, w.disc, 0.4); s.dusk = w.dusk * (1 - s.night); s.long = w.long;
  }

  draw(state, cam, ui, t, dt) {
    this.state = state; this.t = t; this.dt = dt; this.cam = cam;
    if (this.world !== this.worldKey(state)) this.setWorld(state);
    if (this.cultCount !== state.cults.length) { this.cultCount = state.cults.length; assignPatterns(state.cults); }
    const { ctx, pal } = this, z = cam.zoom;
    this.particles.update(dt); this.weather(state, dt); this.pace(dt, cam);
    const dpr = this.dpr, k = dpr * z, lod = lodFor(z), level = levelOf(z);

    // Auf Gerätepixel gerastet, damit Standbild und Bewegtes deckungsgleich bleiben
    const px = Math.round(cam.x * k - this.canvas.width / 2), py = Math.round(cam.y * k - this.canvas.height / 2);
    const at = { x: (px + this.canvas.width / 2) / k, y: (py + this.canvas.height / 2) / k, zoom: z, w: cam.w, h: cam.h };
    const v = visibleRect(at, 70), wide = visibleRect(at, 200);
    const inside = (o, r) => o.x > r.x0 && o.x < r.x1 && o.y > r.y0 && o.y < r.y1, inView = (o) => inside(o, v);
    const seen = { towns: state.settlements.filter(inView), lit: state.settlements.filter((s) => inside(s, wide)), buildings: state.buildings.filter(inView).sort((a, b) => a.y - b.y) };
    this.info = { view: v, zoom: z, level, lod, night: this.sky.night, dusk: this.sky.dusk, t, dt, epoch: state.epoch, pal, lowFx: this.lowFx, k, renderer: this };

    // Bauschritte je Bild nach der letzten Bilddauer: schnelle Geräte bauen zügig, langsame ruckeln nicht
    const steps = dt < 0.021 ? 3 : dt < 0.036 ? 2 : 1;
    resetBakes();
    this.terrain.prune(wide, k);
    this.territory.update(state, seen.lit, z, t);
    this.frame = (this.frame || 0) + 1; const build = steps > 1 ? steps - 1 : this.frame & 1;   // sehr zäh: nur jedes zweite Bild
    if (this.territory.job) this.territory.work(lod ? build : build * 3); else if (this.terrain.jobs.size) this.terrain.work(build);
    else if (steps > 2 && lod) this.territory.idle(state, t);   // in Ruhe die Übersicht vorbereiten
    this.watch(state, seen, z, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const night = this.info.night = this.still(ctx, px, py, k, this.sky, steps, t);

    ctx.setTransform(k, 0, 0, k, -px, -py);
    const P = this.particles, info = this.info;
    if (P.busy) P.avoid = [...seen.towns.map((s) => ({ x: s.x, y: s.y, r: SETTLEMENT_RADIUS[s.size] + 6 })), ...seen.buildings.map((b) => ({ x: b.x, y: b.y, r: (FOOTPRINT[b.type] ?? 30) * 0.9 }))];
    P.drawGround(ctx, pal, v, night);
    this.terrain.roads.drawNets(ctx, state, v, z, t, night);
    this.scars.drawLive(ctx, state, v, t);
    this.breathe(ctx, state, seen, t, night, lod);
    state.kraftorte.forEach((o, i) => inView(o) && shineKraftort(ctx, o, t, i, night * 0.3));
    this.each('ground', ctx, info);
    const sel = state.settlements[ui.selected];
    if (sel) this.dots(ctx, sel.x, sel.y, SETTLEMENT_RADIUS[sel.size] + 25, z, '#ffffff', t * 0.15, 2.4);
    const selB = state.buildings.find((b) => b.id === ui.selBuilding);
    if (selB) this.drawRadius(ctx, state, selB, z, t, true);
    for (const b of seen.buildings) drawBuildingLive(ctx, state, b, t, night);
    if (level !== 'weit') for (const s of seen.towns) drawPeople(ctx, state, s, this.territory.look(state, s, t), t, night);
    if (level !== 'weit') for (const w of state.wanderers) if (inView(w)) drawWanderer(ctx, w, state, pal, t, night);
    this.drawMarks(ctx, state, seen, night, t, z);
    this.terrain.roads.drawHearts(ctx, state, v, z, t, night, pal);
    if (level !== 'weit') this.drawDisciples(ctx, state, inView, t, z, night);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch, night);
    }
    this.each('live', ctx, info);
    if (!this.lowFx && level !== 'weit') this.birds.draw(ctx, pal, v, t, night);
    P.draw(ctx, z, pal, v, night);
    P.drawGlows(ctx, night, v);
    this.rise.drawLive(ctx, state, v, z, level, t, night);
    this.each('sky', ctx, info);
    if (this.sky.disc > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); this.rise.drawDisc(ctx, this.canvas.width, dpr, this.topInset, this.sky.disc, this.sky.long ? '#c9a0ff' : '#ffcf8a'); ctx.setTransform(k, 0, 0, k, -px, -py); }

    // Bedienhilfen und Schrift bleiben bei jeder Tageszeit gut lesbar
    if (ui.build) this.drawBuildPreview(ctx, state, ui.build, z, t);
    if (ui.target) this.drawTargeting(ctx, state, ui.target, z, t);
    this.drawMarker(ctx, t, z);
    for (const s of seen.towns) drawSettlementLabel(ctx, state, s, this.territory.look(state, s, t), pal, z);
    for (const c of state.cults) if (c.alive && inView(c.leader)) drawLeaderTag(ctx, state, c, z);
  }

  // Jünger: Begleiter fächern sich hinter dem Anführer auf, Entsandte stehen versetzt am Ort. Ob jemand geht, zeigt sein Weg.
  drawDisciples(ctx, state, inView, t, z, night) {
    for (const c of state.cults) if (c.alive) c.disciples?.forEach((d, i) => {
      if (!inView(d)) return;
      const was = this.walk.get(d.id) ?? { x: d.x, y: d.y, at: -9 }; if (Math.hypot(d.x - was.x, d.y - was.y) > 0.05) was.at = t; was.x = d.x; was.y = d.y; this.walk.set(d.id, was);
      // Begleiter halten einen Bogen links hinter dem Anführer, Entsandte stehen je Kult versetzt
      const home = d.sid === null && d.bid === null, L = c.leader; let { x, y } = d;
      if (home) { const a = Math.PI * (0.78 + i * 0.2), r = 50 * Math.max(1, 0.6 / z), near = Math.max(0, 1 - Math.hypot(d.x - L.x, d.y - L.y) / 90); x += (L.x + Math.cos(a) * r - x) * near; y += (L.y + Math.sin(a) * r * 0.62 - y) * near; }
      else { x += Math.cos(c.id * 1.7 + i) * 13; y += Math.sin(c.id * 1.7 + i) * 9; }
      drawDisciple(ctx, state, c, { id: d.id, trait: d.trait, x, y, moving: t - was.at < 0.2 }, t, z, night);
    });
  }

  // Zähes Gerät: erst Zierde weglassen, dann weniger Pixel
  pace(dt, cam) {
    if (dt <= 0) return;
    this.slowFor = dt > 0.03 ? this.slowFor + dt : Math.max(0, this.slowFor - dt);
    if (this.slowFor > 4 && !this.lowFx) { this.lowFx = true; this.slowFor = 0; }
    else if (this.slowFor > 6 && this.maxDpr > 1.5 && this.dpr > 1.5) { this.maxDpr = 1.5; this.slowFor = 0; this.resize(cam); }
  }

  // Das Licht lebt: Dorflampen atmen, bei schwachem Glauben flackern sie, einzelne Löcher funkeln
  breathe(ctx, state, seen, t, night, lod) {
    ctx.globalCompositeOperation = 'lighter'; let n = 0;
    for (const s of seen.towns) {
      const i = this.territory.look(state, s, t), p = i.parts[0];
      if (!p) continue;
      const f = p.faith / 100, flick = f < 0.45 ? Math.abs(Math.sin(t * 7 + s.id) * Math.sin(t * 3.1)) : 0.7 + 0.3 * Math.sin(t * 1.4 + s.id);
      glow(ctx, s.x, s.y, 26 + 10 * flick, cultLight(state.cults[p.cid].color).deep, (0.2 + night * 0.45) * flick);
      if (this.lowFx || !lod) continue;
      const spots = this.territory.patch(s.id, lod)?.spots, speed = f < 0.45 ? 5 : 1.7;
      if (spots) for (let k = 0; k < spots.length && n < 24; k += 2) { const w = Math.sin(t * speed + k * 2.3); if (w > 0.6) { n++; glow(ctx, spots[k], spots[k + 1], 8 + w * 5, LIGHT.lamp, (w - 0.6) * (1 + night)); } }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Einfache Zeichen am Ort: Schleier, Fest, Aufruhr, Nachtfeuer. Reichere Fassungen kommen über layers.
  drawMarks(ctx, state, seen, night, t, z) {
    const pal = this.pal, q = Math.max(1, 0.55 / z);
    for (const s of seen.towns) {
      const R = SETTLEMENT_RADIUS[s.size], veil = veilOf(state, s);
      if (isLit(state, s)) for (let k = 0; k < 4; k++) {
        const a = 0.6 + (k / 4) * TAU, x = s.x + Math.cos(a) * (R + 27), y = s.y + Math.sin(a) * (R + 27), f = 1 + Math.sin(t * 9 + k * 2) * 0.12;
        ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 44 * f * q, LIGHT.ember, 0.2 + night * 0.5); ctx.globalCompositeOperation = 'source-over';
        for (const [c, u] of [[WEAR.ember, 10], [LIGHT.flame, 6.8], [LIGHT.core, 3.4]]) { const w = u * q * f; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - w * 1.5); ctx.quadraticCurveTo(x + w, y - w * 0.2, x + w * 0.5, y + w * 0.5); ctx.lineTo(x - w * 0.5, y + w * 0.5); ctx.quadraticCurveTo(x - w, y - w * 0.2, x, y - w * 1.5); ctx.fill(); }
      }
      if (isFeast(state, s)) {
        const top = this.territory.look(state, s, t).parts[0], L = cultLight(top ? state.cults[top.cid].color : '#ffcf4a'), n = 18, r = R + 27, flags = [new Path2D(), new Path2D()], cord = new Path2D();
        for (let k = 0; k < n; k++) { const a = (k / n) * TAU + t * 0.03, b = a + TAU / n, sag = 9 + Math.sin(t * 2.4 + k) * 2, X = (u, d) => [s.x + Math.cos(u) * (r + d), s.y + Math.sin(u) * (r + d)], [x0, y0] = X(a, 0), [x1, y1] = X(b, 0), [mx, my] = X((a + b) / 2, sag + 5), p = flags[k & 1]; cord.moveTo(x0, y0); cord.lineTo(x1, y1); p.moveTo(x0 * 0.86 + x1 * 0.14, y0 * 0.86 + y1 * 0.14); p.lineTo(mx, my); p.lineTo(x0 * 0.14 + x1 * 0.86, y0 * 0.14 + y1 * 0.86); p.closePath(); }
        ctx.strokeStyle = rgba(pal.shade, 0.7); ctx.lineWidth = 1.3; ctx.stroke(cord); ctx.lineWidth = 0.8; ctx.strokeStyle = L.cut; ctx.fillStyle = L.paper; ctx.fill(flags[0]); ctx.stroke(flags[0]); ctx.fillStyle = pal.paper; ctx.fill(flags[1]); ctx.stroke(flags[1]);
      }
      if (veil !== null && state.cults[veil]) gauze(ctx, s.x, s.y + 2, R + 17, state.cults[veil].color, pal, 1, 0.82 - night * 0.15);
      if (isRiot(state, s)) for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + 0.4, j = Math.sin(t * 13 + k * 4) * 1.6, x = s.x + Math.cos(a) * (R + 14) + j, y = s.y + Math.sin(a) * (R + 10) - 12 * q, w = 8 * q;
        ctx.strokeStyle = pal.shade; ctx.lineWidth = 1.8 * q; ctx.beginPath(); ctx.moveTo(x, y + w); ctx.lineTo(x - j, y + w * 2.6); ctx.stroke();
        ctx.fillStyle = pal.paper; ctx.beginPath(); ctx.moveTo(x - w, y - w * 0.7); ctx.lineTo(x + w * 0.9, y - w * 0.9); ctx.lineTo(x + w, y + w * 0.6); ctx.lineTo(x + w * 0.2, y + w * 0.4); ctx.lineTo(x, y + w); ctx.lineTo(x - w * 0.3, y + w * 0.5); ctx.lineTo(x - w * 0.9, y + w * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b4452f'; ctx.fillRect(x - w * 0.14, y - w * 0.55, w * 0.28, w * 0.65); ctx.fillRect(x - w * 0.14, y + w * 0.2, w * 0.28, w * 0.2);
      }
    }
  }

  // Ring aus gestanzten Punkten statt Linie: Reichweiten, Auswahl, Ziele
  dots(ctx, x, y, r, z, color, turn = 0, size = 2.1) {
    const L = cultLight(color), n = Math.max(10, Math.round((TAU * r * z) / 11)), p = new Path2D(), s = size / z;
    for (let k = 0; k < n; k++) { const a = turn + (k / n) * TAU, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; p.moveTo(u + s, v); p.arc(u, v, s, 0, TAU); }
    ctx.lineWidth = 2.6 / z; ctx.strokeStyle = L.cut; ctx.stroke(p); ctx.fillStyle = L.core; ctx.fill(p);
  }

  drawTargeting(ctx, state, tg, z, t) {
    const L = state.cults[0].leader, p = POWERS[tg.id] ?? {}, range = p.range || 1e9, R = p.radius || 120, ok = Math.hypot(tg.x - L.x, tg.y - L.y) <= range, color = ok ? state.cults[0].color : '#e2474b';
    if (range < 1e9) this.dots(ctx, L.x, L.y, range, z, '#ffffff', t * 0.05, 1.6);
    ctx.fillStyle = rgba(cultLight(color).warm, 0.34); ctx.beginPath(); ctx.arc(tg.x, tg.y, R, 0, TAU); ctx.fill();
    this.dots(ctx, tg.x, tg.y, R * (1 + Math.sin(t * 5) * 0.02), z, color, -t * 0.2, 2.6);
  }

  drawRadius(ctx, state, b, z, t, ok) {
    const { radius } = buildingStats(b), color = ok ? state.cults[b.cid].color : '#e2474b', L = cultLight(color);
    ctx.fillStyle = rgba(L.warm, 0.24); ctx.beginPath(); ctx.arc(b.x, b.y, radius, 0, TAU); ctx.fill();
    this.dots(ctx, b.x, b.y, radius, z, color, t * 0.05);
    if (!ok) return;
    for (const { s, w } of reach(state, b)) {
      // Lichtweg zu erreichten Orten: Schlitze entlang der Strecke
      const d = Math.hypot(s.x - b.x, s.y - b.y), a = Math.atan2(s.y - b.y, s.x - b.x), p = new Path2D(), g = 13 / z;
      for (let r = 24 + ((t * 18) % g); r < d - 20; r += g) hole(p, 'schlitz', b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, (1.3 + w * 1.6) / z, a);
      ctx.lineWidth = 2 / z; ctx.strokeStyle = L.cut; ctx.stroke(p); ctx.fillStyle = L.core; ctx.fill(p);
    }
  }

  drawBuildPreview(ctx, state, bp, z, t) {
    const site = siteInfo(state, bp.x, bp.y, 0), ghost = { id: -1, cid: 0, type: bp.type, x: bp.x, y: bp.y, level: 0, kraft: site.kraft, hill: site.hill };
    this.drawRadius(ctx, state, ghost, z, t, site.ok);
    ctx.globalAlpha = 0.75 + Math.sin(t * 6) * 0.15; drawBuildingBody(ctx, state, ghost, lodFor(z), 0); ctx.globalAlpha = 1;
    this.dots(ctx, bp.x, bp.y, FOOTPRINT[bp.type] + 12, z, site.ok ? '#ffffff' : '#e2474b', -t * 0.3, 2.4);
  }

  drawPreachProgress(ctx, cult, z) {
    const L = cult.leader;
    if (!L.task || L.task.kind !== 'preach' || L.channel <= 0) return;
    // Predigt: die Lochreihen des Kults öffnen sich rundum
    const k = L.channel / LEADER.preachTime, C = cultLight(cult.color), p = new Path2D();
    eachHole(cult, 40, 76, (f, r, a, s, o) => { const u = ((a + Math.PI / 2) % TAU + TAU) % TAU; if (u < k * TAU) hole(p, f, L.x + Math.cos(a) * r, L.y + Math.sin(a) * r, s, a + o); }, 0.9);
    ctx.lineWidth = 1.6; ctx.strokeStyle = C.cut; ctx.stroke(p); ctx.fillStyle = C.core; ctx.fill(p);
  }

  drawMarker(ctx, t, z) {
    const m = this.marker;
    if (!m) return;
    const age = t - m.t;
    if (age > 0.8) { this.marker = null; return; }
    ctx.globalAlpha = 1 - age / 0.8; this.dots(ctx, m.x, m.y, (10 + age * 26) / Math.max(z, 0.5), z, '#ffcf4a', age); ctx.globalAlpha = 1;
  }
}

// ---------- Effekte der Logik (state.fx) ----------
// Jeder Eintrag: (F = Effektkasten, e = Effekt, at = Ort, cult, state), this = Renderer. Unbekanntes wird überhört.
const gold = '#ffcf4a', col = (cult) => (cult ? cult.color : gold);
const FX = {
  convert(F, e, at, cult) { const c = col(cult), n = e.n || 1; F.burst(at.x, at.y, c, Math.min(12, 4 + Math.round(n)), 60); F.glow(at.x, at.y, c, 56, 0.8); F.text(at.x, at.y - 30, `+${Math.max(1, Math.round(n))}`, c); },
  preach(F, e, at, cult) { if (cult) F.wave(at.x, at.y, cult, LEADER.preachRange, 1.1, false); F.glow(at.x, at.y, col(cult), 84, 0.8); },
  ascend(F, e, at, cult) { if (!cult) return; const L = cult.leader; F.tension(L.x, L.y, 200, { color: cult.color, life: 0.5 }); F.fold(L.x, L.y, 74, { delay: 0.35, color: cult.color, n: 12, life: 1.7 }); F.wave(L.x, L.y, cult, 250, 1.9, true, 0.4); F.shafts(L.x, L.y, cult.color, 260, 16, 2, 0.4); F.glow(L.x, L.y, cult.color, 230, 1.8, 0.4); F.burst(L.x, L.y, cult.color, 28, 150, 1.4, 0.4); },
  build(F, e, at, cult) { F.fold(at.x, at.y, 34, { color: col(cult), n: 7, life: 1.1 }); F.burst(at.x, at.y, col(cult), 12, 70); F.glow(at.x, at.y, col(cult), 80, 0.9); },
  power(F, e, at, cult, state) { this.miracle(state, e, at, cult); },
  event(F, e, at) { if (e.kind === 'plague') F.burst(at.x, at.y, '#6f8a4a', 20, 50, 1.5); else { F.rise(at.x, at.y, '#ff8a3d', 18); F.glow(at.x, at.y, LIGHT.flame, 84, 1.2); } },
  death(F, e, at, cult, state) { F.bolt(at.x, at.y); F.tear(at.x, at.y, 0.4, 120, { color: col(cult), life: 1.6, width: 16 }); F.burst(at.x, at.y, col(cult), 44, 180, 1.5); F.glow(at.x, at.y, LIGHT.flame, 170, 1); F.rain(at.x, at.y, 90, '#c9bba6', 16, 2.4, 'zettel', 0.4); this.scars.addLocal(state, 'duel', at.x, at.y, 60, e.cid); },
  respawn(F, e, at, cult) { if (cult) F.wave(at.x, at.y, cult, 120, 1.2, false); F.fold(at.x, at.y, 40, { color: col(cult), n: 8 }); F.glow(at.x, at.y, col(cult), 110, 1.2); F.rise(at.x, at.y, col(cult), 18); },
  schism(F, e, at, cult) { F.tear(at.x, at.y, 0.9, 130, { color: col(cult) }); F.burst(at.x, at.y, col(cult), 26, 130, 1.4); if (cult) F.wave(at.x, at.y, cult, 130, 1.2, false, 0.3); },
  betray(F, e, at, cult) { F.zigzag(at.x, at.y, 0.4, 90, { colors: [col(cult), '#c9bba6'], life: 1.4 }); },
  destroy(F, e, at, cult, state) { this.scars.addLocal(state, 'ruin', at.x, at.y, 60, e.cid); F.burst(at.x, at.y, WEAR.ember, 26, 140); F.rain(at.x, at.y, 60, '#3a2a2a', 14, 2.4, 'asche', 0.3); F.glow(at.x, at.y, LIGHT.ember, 110, 1); },
  // neue Namen aus PLAN.md Abschnitt 4
  ruin(F, e, at, cult, state) { FX.destroy.call(this, F, e, at, cult, state); },
  holy(F, e, at, cult) { if (!cult) return; F.wave(at.x, at.y, cult, 170, 1.6, false); F.fold(at.x, at.y, 84, { color: cult.color, n: 14, life: 1.5 }); F.glow(at.x, at.y, cult.color, 120, 1.4); },
  unholy(F, e, at) { F.crack(at.x, at.y, 0.6, 150, { life: 5 }); F.rain(at.x, at.y, 70, '#c9bba6', 12, 1.6, 'zettel'); },
  netlink(F, e, at, cult) { F.beckon(at.x, at.y, 150, col(cult), { life: 1.8, n: 9 }); F.glow(at.x, at.y, col(cult), 80, 1); },
  cut(F, e, at) { F.burst(at.x, at.y, '#c9bba6', 18, 120, 1); F.rain(at.x, at.y, 40, '#c9bba6', 8, 1.4, 'zettel', 0.2); },
  disciple(F, e, at, cult) { F.fold(at.x, at.y, 26, { color: col(cult), n: 6, life: 1.1 }); F.glow(at.x, at.y, col(cult), 66, 1); },
  defect(F, e, at, cult) { F.zigzag(at.x, at.y, 0.2, 76, { colors: [col(cult), '#c9bba6'], life: 1.3 }); F.burst(at.x, at.y, col(cult), 14, 90, 1); },
  gift(F, e, at) { F.rain(at.x, at.y, 54, '#d9b25a', 16, 1.6, 'blatt'); F.glow(at.x, at.y, gold, 70, 1); },
  charter(F, e, at, cult) { F.fold(at.x, at.y, 58, { color: col(cult), n: 10 }); F.rain(at.x, at.y, 60, '#f2ead9', 10, 1.6, 'zettel'); },
  broadcast(F, e, at, cult) { F.drums(at.x, at.y, 190, { color: col(cult), beats: 3, life: 1.8 }); },
  scandal(F, e, at, cult, state) { F.tear(at.x, at.y, -0.4, 130, { color: col(cult), life: 1.8 }); F.rain(at.x, at.y, 110, '#f2ead9', 34, 2.6, 'zettel'); this.scars.addLocal(state, 'enthuellung', at.x, at.y, 70, e.cid); },
  feast(F, e, at, cult) { F.drums(at.x, at.y, 150, { color: col(cult), beats: 4, life: 2.4 }); F.burst(at.x, at.y, col(cult), 30, 120, 1.5); F.rain(at.x, at.y, 90, '#d9b25a', 18, 2, 'blatt', 0.3); },
  fire(F, e, at) { F.rise(at.x, at.y, WEAR.ember, 18); F.glow(at.x, at.y, LIGHT.ember, 110, 1.4); },
  spot(F, e, at) { F.shafts(at.x, at.y, gold, 60, 8, 1.6); F.glow(at.x, at.y, gold, 66, 1.4); },
  spotTaken(F, e, at, cult) { F.burst(at.x, at.y, gold, 18, 90, 1); F.glow(at.x, at.y, col(cult), 60, 0.8); },
  rise(F, e, at, cult) { if (!cult) return; F.tension(at.x, at.y, 240, { color: cult.color }); F.wave(at.x, at.y, cult, 300, 2.2, true, 0.5); F.shafts(at.x, at.y, cult.color, 300, 18, 2.4, 0.5); F.glow(at.x, at.y, cult.color, 260, 2, 0.5); },
  riseAct(F, e, at, cult) { if (!cult) return; F.wave(at.x, at.y, cult, 420, 2.6, false); F.fold(at.x, at.y, 96, { color: cult.color, n: 16, life: 1.8 }); F.glow(at.x, at.y, cult.color, 240, 2); },
  riseHit(F, e, at) { F.crack(at.x, at.y, 0.8, 120, { life: 6 }); F.burst(at.x, at.y, WEAR.ember, 22, 150, 1); F.glow(at.x, at.y, LIGHT.ember, 120, 0.9); },
  riseEnd(F, e, at, cult) { if (e.win ?? e.won) { FX.rise.call(this, F, e, at, cult); return; } F.tear(at.x, at.y, 0.5, 200, { color: col(cult), width: 18 }); F.rain(at.x, at.y, 150, col(cult), 40, 3, 'zettel', 0.2); },
};
