// Zeichnet einen Frame. Reihenfolge = Papierstapel: Bögen, Licht des Glaubens mit Löchern,
// aufgestellte Bäume, Orte und Heiligtümer (alles Ruhende liegt in einem Standbild),
// darüber Bewegtes, Effekte, Kastenrand, Schilder.
import { TerrainCache, lodFor } from './terrain.js';
import { Territory } from './territory.js';
import { PALETTES, LIGHT, cultLight, rgba } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles } from './particles.js';
import { LEADER, POWERS } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawPeople, drawKraftort, shineKraftort, drawLeader, drawLeaderTag, drawWanderer, clearLayoutCache, resetBakes, SETTLEMENT_RADIUS } from './sprites.js';
import { drawBuildingBody, drawBuildingLive, drawBuildingGlow, drawBeam, clearBuildingCache, FOOTPRINT } from './structures.js';
import { dayState, glow } from './light.js';
import { eachHole, hole } from './patterns.js';
import { Birds } from './birds.js';
import { buildingStats, siteInfo, reach } from '../core/buildings.js';

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = new Particles();
    this.terrain = null;
    this.dpr = 1;
    this.marker = null;  // Tipp-Markierung {x, y, t}
    this.bolts = [];     // Blitze {x, y, age, seed}
    this.ground = document.createElement('canvas');  // Standbild bei ruhender Kamera
    this.groundKey = '';
    this.gx = this.gy = 0; this.redo = []; this.changed = []; this.sigs = new Map(); this.built = new Map();
    this.birds = new Birds();
    // Bleibt das Bild länger zäh (unter ~33 Bildern/s), entfallen Funkeln und Vögel
    this.slowFor = 0;
    this.lowFx = false;
  }

  setWorld(state) {
    this.terrain = new TerrainCache(state.seed, state.epoch, state.settlements, state.kraftorte);
    this.territory = new Territory(this.terrain);
    this.pal = PALETTES[state.epoch];
    clearLayoutCache();
    clearBuildingCache();
    this.groundKey = ''; this.redo.length = this.changed.length = 0; this.sigs.clear();
    this.particles.list.length = 0; this.particles.scars.length = 0;
  }

  resize(cam) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cam.w = window.innerWidth;
    cam.h = window.innerHeight;
    this.canvas.width = Math.round(cam.w * this.dpr);
    this.canvas.height = Math.round(cam.h * this.dpr);
  }

  // Effekt-Warteschlange der Logik in Papier und Licht übersetzen
  consumeFx(state) {
    const F = this.particles;
    for (const e of state.fx) {
      const cult = e.cid !== undefined ? state.cults[e.cid] : null, color = cult ? cult.color : '#ffcf4a';
      if (e.type === 'convert') {
        F.burst(e.x, e.y, color, Math.min(16, 4 + Math.round(e.n)), 60);
        F.glow(e.x, e.y, color, 60, 0.9);
        F.text(e.x, e.y - 30, `+${Math.max(1, Math.round(e.n))}`, color);
      } else if (e.type === 'preach') {
        if (cult) F.wave(e.x, e.y, cult, LEADER.preachRange, 1.1, false);
        F.glow(e.x, e.y, color, 110, 0.9);
      } else if (e.type === 'ascend') {
        const L = cult.leader;
        F.wave(L.x, L.y, cult, 260, 1.9); F.shafts(L.x, L.y, color, 280, 26, 2); F.glow(L.x, L.y, color, 260, 2); F.burst(L.x, L.y, color, 40, 150, 1.5);
      } else if (e.type === 'build') {
        F.burst(e.x, e.y, color, 18, 80); F.shafts(e.x, e.y, color, 90, 12, 1); F.glow(e.x, e.y, color, 90, 1);
      } else if (e.type === 'power') this.powerFx(state, e, color, cult);
      else if (e.type === 'event' && e.x !== undefined) {
        if (e.kind === 'plague') F.burst(e.x, e.y, '#6f8a4a', 24, 50, 1.6);
        else { F.rise(e.x, e.y, '#ff8a3d', 26); F.glow(e.x, e.y, LIGHT.flame, 110, 1.4); }
      } else if (e.type === 'death') {
        F.burst(e.x, e.y, color, 60, 190, 1.6); F.glow(e.x, e.y, LIGHT.core, 220, 1.2); F.burn(e.x, e.y, 24);
        this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      } else if (e.type === 'respawn') { if (cult) F.wave(e.x, e.y, cult, 120, 1.2); F.glow(e.x, e.y, color, 130, 1.4); F.rise(e.x, e.y, color, 24); }
      else if (e.type === 'schism') { F.burst(e.x, e.y, color, 40, 130, 1.4); if (cult) F.wave(e.x, e.y, cult, 130, 1.2, false); }
      else if (e.type === 'betray') F.glow(cult.leader.x, cult.leader.y, color, 100, 1);
      else if (e.type === 'destroy') { F.burn(e.x, e.y, 30); F.burst(e.x, e.y, '#ff8a3d', 34, 140); F.glow(e.x, e.y, LIGHT.ember, 130, 1.2); }
    }
  }

  powerFx(state, e, color, cult) {
    const F = this.particles;
    if (e.id === 'vision') {
      const R = POWERS.vision.radius;
      F.wave(e.x, e.y, cult, R, 1.7); F.shafts(e.x, e.y, color, R * 1.15, 26, 1.9); F.glow(e.x, e.y, color, R, 1.6);
    } else if (e.id === 'zeichen') {
      F.rain(e.x, e.y, e.radius, state.epoch === 'stamm' ? '#3fc1c9' : color, state.epoch === 'stamm' ? 90 : 60);
      F.shafts(e.x, e.y, color, e.radius * 1.2, 20, 2); F.glow(e.x, e.y, color, e.radius * 1.2, 1.6);
    } else if (e.id === 'zorn') {
      this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      F.burn(e.x, e.y, 34); F.burst(e.x, e.y, '#ff8a3d', 40, 220, 0.9); F.glow(e.x, e.y, LIGHT.core, 200, 0.9);
    }
  }

  // Blitz: gezackter Riss im Papier, aus dem das blanke Licht fällt
  drawBolts(ctx, dt) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.age += dt;
      if (b.age > 0.8) { this.bolts.splice(i, 1); continue; }
      const a = 1 - b.age / 0.8, L = [], R = [];
      for (let k = 0; k <= 10; k++) { const y = b.y - 600 + k * 60, x = b.x + (k < 10 ? Math.sin(b.seed + k * 7.3) * 40 : 0), w = (3 + a * 11) * (1 - k / 12); L.push([x - w, y]); R.unshift([x + w, y - 8]); }
      ctx.beginPath(); [...L, ...R].forEach((q, k) => (k ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath();
      ctx.globalAlpha = Math.min(1, a * 1.8); ctx.lineJoin = 'miter'; ctx.strokeStyle = this.pal.core; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#fffbe8'; ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  // Ring aus gestanzten Punkten statt Linie: Reichweiten, Auswahl, Ziele
  dots(ctx, x, y, r, z, color, turn = 0, size = 2.1) {
    const L = cultLight(color), n = Math.max(10, Math.round((TAU * r * z) / 11)), p = new Path2D(), s = size / z;
    for (let k = 0; k < n; k++) { const a = turn + (k / n) * TAU, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; p.moveTo(u + s, v); p.arc(u, v, s, 0, TAU); }
    ctx.lineWidth = 2.6 / z; ctx.strokeStyle = L.cut; ctx.stroke(p); ctx.fillStyle = L.core; ctx.fill(p);
  }

  drawTargeting(ctx, state, tg, z, t) {
    const L = state.cults[0].leader, p = POWERS[tg.id], ok = Math.hypot(tg.x - L.x, tg.y - L.y) <= p.range, color = ok ? state.cults[0].color : '#e2474b';
    this.dots(ctx, L.x, L.y, p.range, z, '#ffffff', t * 0.05, 1.6);
    ctx.fillStyle = rgba(cultLight(color).warm, 0.34); ctx.beginPath(); ctx.arc(tg.x, tg.y, p.radius, 0, TAU); ctx.fill();
    this.dots(ctx, tg.x, tg.y, p.radius * (1 + Math.sin(t * 5) * 0.02), z, color, -t * 0.2, 2.6);
  }

  // ---------- Standbild ----------
  // Alles Ruhende (Bögen, Licht mit Löchern, Bäume, Orte, Heiligtümer, Lichtkegel) liegt in einer
  // Zwischenfläche mit Rand. Wandert die Kamera, wird sie nur versetzt kopiert; ab und zu rutscht
  // der Inhalt weiter und nur der frei gewordene Streifen wird gemalt. Ändert sich etwas, wird
  // genau dieses Rechteck erneuert.
  paint(rx, ry, rw, rh, state, k, night, dusk, t) {
    if (rw <= 0 || rh <= 0) return;
    const c = this.ground.getContext('2d'), { pal, terrain: T, gx, gy } = this, lod = lodFor(k / this.dpr);
    const v = { x0: (rx + gx) / k, y0: (ry + gy) / k, x1: (rx + rw + gx) / k, y1: (ry + rh + gy) / k };
    const near = (o, r) => o.x > v.x0 - r && o.x < v.x1 + r && o.y > v.y0 - r && o.y < v.y1 + r;
    const screen = () => c.setTransform(1, 0, 0, 1, 0, 0), world = () => c.setTransform(k, 0, 0, k, -gx, -gy);
    c.save(); screen(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip();
    c.globalAlpha = 1; c.fillStyle = pal.deep; c.fillRect(rx, ry, rw, rh);
    T.draw(c, v, k, gx, gy, lod, 'ground');
    if (dusk > 0) { c.globalAlpha = dusk * 0.15; c.fillStyle = '#b0523a'; c.fillRect(rx, ry, rw, rh); }
    if (night > 0) { c.globalAlpha = night * pal.nightA; c.fillStyle = pal.night; c.fillRect(rx, ry, rw, rh); }
    c.globalAlpha = 1;
    world(); this.territory.draw(c, state.settlements.filter((s) => near(s, 260)), k / this.dpr);
    state.kraftorte.forEach((o, i) => near(o, 60) && drawKraftort(c, o, pal, i, night));
    screen(); T.draw(c, v, k, gx, gy, lod, 'decor', night);
    world();
    for (const s of state.settlements) if (near(s, 110) && !drawSettlement(c, state, s, this.territory.look(state, s, t), lod, night)) this.redo.push({ x: s.x - 105, y: s.y - 105, w: 210, h: 210 });
    const bs = state.buildings.filter((b) => near(b, 220)).sort((a, b) => a.y - b.y);
    for (const b of bs) drawBuildingBody(c, state, b, lod, night);
    for (const b of bs) { if (b.type === 'statue') drawBeam(c, state, b, night); if (night > 0) drawBuildingGlow(c, state, b, night); }
    c.restore();
  }

  still(ctx, state, px, py, k, night, dusk, t) {
    const W = this.canvas.width, H = this.canvas.height, M = 56 * this.dpr, G = this.ground, w = W + M * 2, h = H + M * 2;
    const key = `${k},${night},${dusk},${W},${H},${state.epoch}`, all = () => { this.gx = px - M; this.gy = py - M; this.groundKey = key; this.gk = k; this.takeDirty(); this.redo.length = 0; this.paint(0, 0, w, h, state, k, night, dusk, t); };
    if (G.width !== w || G.height !== h) { G.width = w; G.height = h; this.groundKey = ''; }
    if (this.zoomWas !== k) { this.zoomWas = k; this.zoomAt = t; }
    if (key !== this.groundKey) {
      const q = k / (this.gk || k);
      if (this.groundKey && q !== 1 && t - this.zoomAt < 0.14 && q > 0.62 && q < 1.7) {
        // Während des Zoomens: Übersicht darunter, altes Standbild skaliert darüber
        this.terrain.draw(ctx, { x0: px / k, y0: py / k, x1: (px + W) / k, y1: (py + H) / k }, k, px, py, 0, 'ground');
        if (night > 0) { ctx.globalAlpha = night * this.pal.nightA; ctx.fillStyle = this.pal.night; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        ctx.drawImage(G, this.gx * q - px, this.gy * q - py, w * q, h * q);
        return;
      }
      all();
    } else {
      const dx = px - M - this.gx, dy = py - M - this.gy;
      if (Math.abs(dx) > M || Math.abs(dy) > M) {
        if (Math.abs(dx) > W * 0.7 || Math.abs(dy) > H * 0.7) all();
        else {
          const c = G.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(G, -dx, -dy); c.globalCompositeOperation = 'source-over';
          this.gx += dx; this.gy += dy;
          if (dx) this.paint(dx > 0 ? w - dx : 0, 0, Math.abs(dx), h, state, k, night, dusk, t);
          if (dy) this.paint(0, dy > 0 ? h - dy : 0, w, Math.abs(dy), state, k, night, dusk, t);
        }
      }
      for (const r of [...this.takeDirty(), ...this.redo.splice(0)]) {
        const x0 = Math.max(0, Math.floor(r.x * k - this.gx) - 1), y0 = Math.max(0, Math.floor(r.y * k - this.gy) - 1), x1 = Math.min(w, Math.ceil((r.x + r.w) * k - this.gx) + 1), y1 = Math.min(h, Math.ceil((r.y + r.h) * k - this.gy) + 1);
        this.paint(x0, y0, x1 - x0, y1 - y0, state, k, night, dusk, t);
      }
    }
    ctx.drawImage(G, this.gx - px, this.gy - py);
  }
  takeDirty() { return [...this.terrain.dirty.splice(0), ...this.territory.dirty.splice(0), ...this.changed.splice(0)]; }

  // Was sich an Orten und Heiligtümern geändert hat, wird als Rechteck vorgemerkt
  watch(state, seen, t) {
    for (const s of seen.towns) { const sig = this.territory.look(state, s, t).sig + Math.round(s.pop / 8); if (this.sigs.get(s.id) !== sig) { this.sigs.set(s.id, sig); this.changed.push({ x: s.x - 105, y: s.y - 105, w: 210, h: 210 }); } }
    const now = new Map(state.buildings.map((b) => [b.id, `${b.level}|${b.cid}|${b.x}|${b.y}|${b.type === 'statue' ? 190 : 90}`]));
    for (const m of [now, this.built]) for (const [id, v] of m) if (now.get(id) !== this.built.get(id)) { const [, , x, y, r] = v.split('|').map(Number); this.changed.push({ x: x - r, y: y - r, w: r * 2, h: r * 2 }); }
    this.built = now;
  }

  draw(state0, cam, ui, t, dt) {
    // Übergang: neue Gebäudearten leihen sich eine alte Form, bis der neue Zeichner eingebaut ist
    const ALT = { herberge: 'tempel', heilhaus: 'altar', warte: 'statue', speicher: 'altar', schule: 'tempel', thron: 'tempel' };
    const state = { ...state0, buildings: state0.buildings.map((b) => (ALT[b.type] ? { ...b, type: ALT[b.type] } : b)) };
    const { ctx, dpr, pal } = this, z = cam.zoom, lod = lodFor(z), k = dpr * z;
    this.particles.update(dt);
    const ds = dayState(state.time), night = Math.round(ds.night * 16) / 16, dusk = Math.round(ds.dusk * 6) / 6;
    if (!this.lowFx && dt > 0) { this.slowFor = dt > 0.03 ? this.slowFor + dt : Math.max(0, this.slowFor - dt); if (this.slowFor > 4) this.lowFx = true; }

    // Auf Gerätepixel gerastet, damit Standbild und Bewegtes deckungsgleich bleiben
    const px = Math.round(cam.x * k - this.canvas.width / 2), py = Math.round(cam.y * k - this.canvas.height / 2);
    const at = { x: (px + this.canvas.width / 2) / k, y: (py + this.canvas.height / 2) / k, zoom: z, w: cam.w, h: cam.h };
    const v = visibleRect(at, 70), wide = visibleRect(at, 200);
    const inside = (o, r) => o.x > r.x0 && o.x < r.x1 && o.y > r.y0 && o.y < r.y1, inView = (o) => inside(o, v);
    const seen = { towns: state.settlements.filter(inView), lit: state.settlements.filter((s) => inside(s, wide)), buildings: state.buildings.filter(inView).sort((a, b) => a.y - b.y) };

    // Bauschritte je Bild nach der letzten Bilddauer: schnelle Geräte bauen zügig, langsame ruckeln nicht
    const steps = dt < 0.021 ? 5 : dt < 0.036 ? 2 : 1;
    resetBakes();
    this.terrain.prune(wide, lod);
    this.territory.update(state, seen.lit, z, t, night > 0.5); if (this.territory.job) this.territory.work(steps); else this.terrain.work(steps);
    this.watch(state, seen, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    this.still(ctx, state, px, py, k, night, dusk, t);

    const world = () => ctx.setTransform(k, 0, 0, k, -px, -py);
    world();
    this.particles.drawGround(ctx, pal);
    this.breathe(ctx, state, seen, t, night, z);
    state.kraftorte.forEach((o, i) => inView(o) && shineKraftort(ctx, o, t, i, night));
    const sel = state.settlements[ui.selected];
    if (sel) this.dots(ctx, sel.x, sel.y, SETTLEMENT_RADIUS[sel.size] + 12, z, '#ffffff', t * 0.15, 2.4);
    const selB = state.buildings.find((b) => b.id === ui.selBuilding);
    if (selB) this.drawRadius(ctx, state, selB, z, t, true);
    for (const b of seen.buildings) drawBuildingLive(ctx, state, b, t);
    if (z > 0.42) for (const s of seen.towns) drawPeople(ctx, state, s, this.territory.look(state, s, t), t, night);
    if (z > 0.35) for (const w of state.wanderers) if (inView(w)) drawWanderer(ctx, w, state, pal, t, night);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch, night);
    }
    if (!this.lowFx && z > 0.42) this.birds.draw(ctx, pal, v, t, night);
    this.particles.draw(ctx, z, pal);
    this.particles.drawGlows(ctx, night);
    this.drawBolts(ctx, dt);

    // Bedienhilfen und Schrift bleiben bei jeder Tageszeit gut lesbar
    if (ui.build) this.drawBuildPreview(ctx, state, ui.build, z, t);
    if (ui.target) this.drawTargeting(ctx, state, ui.target, z, t);
    this.drawMarker(ctx, t, z);
    for (const s of seen.towns) drawSettlementLabel(ctx, state, s, this.territory.look(state, s, t), pal, z);
    for (const c of state.cults) if (c.alive && inView(c.leader)) drawLeaderTag(ctx, state, c, z);
  }

  // Das Licht lebt: Dorflampen atmen, bei schwachem Glauben flackern sie, einzelne Löcher funkeln
  breathe(ctx, state, seen, t, night, z) {
    const lod = lodFor(z);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of seen.towns) {
      const i = this.territory.look(state, s, t), p = i.parts[0];
      if (!p) continue;
      const f = p.faith / 100, flick = f < 0.5 ? Math.abs(Math.sin(t * 7 + s.id) * Math.sin(t * 3.1)) : 0.7 + 0.3 * Math.sin(t * 1.4 + s.id);
      glow(ctx, s.x, s.y, 26 + 10 * flick, cultLight(state.cults[p.cid].color).deep, (0.3 + night * 0.4) * flick);
      if (this.lowFx || !lod) continue;
      const spots = this.territory.patch(s.id, lod)?.spots;
      if (spots) for (let k = 0; k < spots.length; k += 2) { const w = Math.sin(t * 1.7 + k * 2.3); if (w > 0.6) glow(ctx, spots[k], spots[k + 1], 8 + w * 5, LIGHT.lamp, (w - 0.6) * (1.2 + night)); }
    }
    ctx.globalCompositeOperation = 'source-over';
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
