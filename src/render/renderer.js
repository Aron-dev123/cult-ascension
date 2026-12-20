// Zeichnet einen Frame: Gelände, Orte, Gebäude, Figuren, Effekte, Bauvorschau.
import { TerrainCache } from './terrain.js';
import { PALETTES, rgba } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles } from './particles.js';
import { LEADER, POWERS } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawKraftort, drawLeader, drawWanderer, clearLayoutCache } from './sprites.js';
import { drawBuilding, clearBuildingCache } from './structures.js';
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
    this.bolts = [];     // Blitze des Zorns {x, y, age}
    this.ground = document.createElement('canvas');  // Gelände bei ruhender Kamera
    this.groundKey = '';
    this.lastCam = '';
  }

  setWorld(state) {
    this.terrain = new TerrainCache(state.seed, state.epoch, state.settlements);
    this.pal = PALETTES[state.epoch];
    clearLayoutCache();
    clearBuildingCache();
    this.particles.list.length = 0;
  }

  resize(cam) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cam.w = window.innerWidth;
    cam.h = window.innerHeight;
    this.canvas.width = Math.round(cam.w * this.dpr);
    this.canvas.height = Math.round(cam.h * this.dpr);
  }

  // Effekt-Warteschlange der Logik in Partikel übersetzen
  consumeFx(state) {
    const P = this.particles;
    for (const e of state.fx) {
      const color = e.cid !== undefined && state.cults[e.cid] ? state.cults[e.cid].color : '#fff';
      if (e.type === 'convert') {
        P.burst(e.x, e.y, color, Math.min(30, 6 + Math.round(e.n * 2)), 70);
        P.text(e.x, e.y - 30, `+${Math.max(1, Math.round(e.n))}`, color);
      } else if (e.type === 'preach') {
        P.ring(e.x, e.y, color, LEADER.preachRange, 0.9, 6);
      } else if (e.type === 'ascend') {
        const L = state.cults[e.cid].leader;
        P.ring(L.x, L.y, color, 260, 1.4, 10);
        P.ring(L.x, L.y, '#fff', 160, 1.1, 5);
        P.burst(L.x, L.y, color, 60, 160, 1.4);
      } else if (e.type === 'build') {
        P.burst(e.x, e.y, color, 24, 80);
        P.ring(e.x, e.y, color, 70, 0.6, 4);
      } else if (e.type === 'power') {
        this.powerFx(state, e, color);
      } else if (e.type === 'event' && e.x !== undefined) {
        if (e.kind === 'plague') P.burst(e.x, e.y, '#9bd35a', 30, 50, 1.6);
        else P.burst(e.x, e.y, '#ffd35a', 40, 120, 1.2);
      } else if (e.type === 'death') {
        P.burst(e.x, e.y, color, 80, 200, 1.6);
        P.ring(e.x, e.y, '#ffffff', 200, 1.0, 8);
        this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      } else if (e.type === 'respawn') {
        P.ring(e.x, e.y, color, 120, 1.2, 6);
        P.rise(e.x, e.y, color, 40);
      } else if (e.type === 'schism') {
        P.burst(e.x, e.y, color, 50, 130, 1.4);
        P.ring(e.x, e.y, color, 120, 1.0, 6);
      } else if (e.type === 'betray') {
        const L = state.cults[e.cid].leader;
        P.ring(L.x, L.y, '#ff4a3a', 90, 0.9, 6);
      } else if (e.type === 'destroy') {
        P.burst(e.x, e.y, '#ff9a3c', 40, 140);
        P.burst(e.x, e.y, '#555', 20, 60, 1.6);
      }
    }
  }

  powerFx(state, e, color) {
    const P = this.particles;
    if (e.id === 'vision') {
      for (let i = 0; i < 3; i++) P.ring(e.x, e.y, POWERS.vision.radius * (0.6 + i * 0.2), color, 0.8 + i * 0.25, 6);
      P.rise(e.x, e.y, color, 40);
    } else if (e.id === 'zeichen') {
      const ep = state.epoch;
      if (ep === 'stamm') P.streaks(e.x, e.y, e.radius, 'rgba(160,210,255,0.9)', 140, 420);
      else if (ep === 'mittel') { P.rise(e.x, e.y, '#ffe9a0', 60); P.streaks(e.x, e.y, e.radius, 'rgba(255,240,180,0.8)', 60, -300); }
      else P.streaks(e.x, e.y, e.radius, '#3ef0ff', 90, -500);
      P.ring(e.x, e.y, e.radius, color, 1.2, 6);
    } else if (e.id === 'zorn') {
      this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      P.burst(e.x, e.y, '#fff6c0', 50, 220, 0.8);
      P.ring(e.x, e.y, '#ffffff', 140, 0.5, 8);
    }
  }

  drawBolts(ctx, dt, z) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.age += dt;
      if (b.age > 0.6) { this.bolts.splice(i, 1); continue; }
      const a = 1 - b.age / 0.6;
      ctx.strokeStyle = `rgba(255,250,220,${a})`;
      ctx.shadowColor = '#bfe0ff'; ctx.shadowBlur = 20;
      ctx.lineWidth = (2 + a * 4) / Math.max(z, 0.5);
      ctx.beginPath();
      let x = b.x, y = b.y - 600;
      ctx.moveTo(x, y);
      for (let k = 1; k <= 10; k++) {
        y = b.y - 600 + k * 60;
        x = b.x + (k < 10 ? Math.sin(b.seed + k * 7.3) * 40 : 0);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  // Zielhilfe für Wunder: Reichweite um den Anführer und Wirkungsbereich am Ziel
  drawTargeting(ctx, state, tg, z, t) {
    const L = state.cults[0].leader;
    const p = POWERS[tg.id];
    ctx.lineWidth = 2 / z;
    ctx.setLineDash([12 / z, 8 / z]);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(L.x, L.y, p.range, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    const ok = Math.hypot(tg.x - L.x, tg.y - L.y) <= p.range;
    const r = p.radius;
    ctx.fillStyle = ok ? 'rgba(255,230,140,0.15)' : 'rgba(255,90,74,0.15)';
    ctx.strokeStyle = ok ? 'rgba(255,230,140,0.9)' : 'rgba(255,90,74,0.9)';
    ctx.beginPath(); ctx.arc(tg.x, tg.y, r * (1 + Math.sin(t * 5) * 0.03), 0, TAU); ctx.fill(); ctx.stroke();
  }

  draw(state, cam, ui, t, dt) {
    const { ctx, dpr, pal } = this;
    const z = cam.zoom;
    this.particles.update(dt);

    this.drawGround(ctx, cam);

    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (cam.w / 2 - cam.x * z), dpr * (cam.h / 2 - cam.y * z));
    const v = visibleRect(cam, 120);
    const inView = (o) => o.x > v.x0 && o.x < v.x1 && o.y > v.y0 && o.y < v.y1;

    state.kraftorte.forEach((k, i) => inView(k) && drawKraftort(ctx, k, pal, t, i));
    for (const s of state.settlements) if (inView(s)) drawSettlement(ctx, state, s, pal, z, t, ui.selected === s.id);
    const selB = state.buildings.find((b) => b.id === ui.selBuilding);
    if (selB) this.drawRadius(ctx, state, selB, z, t, true);
    for (const b of state.buildings) if (inView(b)) drawBuilding(ctx, state, b, t, z, b === selB);
    for (const w of state.wanderers) if (inView(w)) drawWanderer(ctx, w, state, pal, t);
    if (ui.build) this.drawBuildPreview(ctx, state, ui.build, z, t);
    if (ui.target) this.drawTargeting(ctx, state, ui.target, z, t);

    this.drawMarker(ctx, t, z);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch);
    }
    this.particles.draw(ctx, z);
    this.drawBolts(ctx, dt, z);
    for (const s of state.settlements) if (inView(s)) drawSettlementLabel(ctx, state, s, pal, z);
  }

  // Gelände: bewegt sich die Kamera, direkt zeichnen; ruht sie, einmal in ein Bild
  // rendern und dieses nur noch kopieren. Wartende Kacheln bekommen 4 ms je Bild.
  drawGround(ctx, cam) {
    const T = this.terrain;
    T.work(4);
    const camKey = `${cam.x},${cam.y},${cam.zoom},${cam.w},${cam.h},${this.dpr}`;
    const still = camKey === this.lastCam;
    this.lastCam = camKey;
    const key = camKey + ',' + T.version;
    const paint = (c) => {
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.fillStyle = this.pal.water;
      c.fillRect(0, 0, cam.w, cam.h);
      T.draw(c, cam);
    };
    if (!still) { paint(ctx); return; }
    if (key !== this.groundKey) {
      const g = this.ground;
      if (g.width !== this.canvas.width || g.height !== this.canvas.height) { g.width = this.canvas.width; g.height = this.canvas.height; }
      paint(g.getContext('2d'));
      this.groundKey = key;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.ground, 0, 0);
  }

  // Wirkungskreis mit Linien zu erreichten Orten
  drawRadius(ctx, state, b, z, t, ok) {
    const { radius } = buildingStats(b);
    const color = ok ? state.cults[b.cid].color : '#ff5a4a';
    ctx.fillStyle = rgba(color, 0.08);
    ctx.strokeStyle = rgba(color, 0.7);
    ctx.lineWidth = 2 / z;
    ctx.setLineDash([10 / z, 8 / z]);
    ctx.lineDashOffset = -t * 30 / z;
    ctx.beginPath(); ctx.arc(b.x, b.y, radius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    if (!ok) return;
    for (const { s, w } of reach(state, b)) {
      ctx.strokeStyle = rgba(color, Math.min(0.9, 0.25 + w * 0.6));
      ctx.lineWidth = (1 + w * 3) / z;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
  }

  drawBuildPreview(ctx, state, bp, z, t) {
    const site = siteInfo(state, bp.x, bp.y, 0);
    const ghost = { id: -1, cid: 0, type: bp.type, x: bp.x, y: bp.y, level: 0, kraft: site.kraft, hill: site.hill };
    this.drawRadius(ctx, state, ghost, z, t, site.ok);
    ctx.globalAlpha = 0.55 + Math.sin(t * 6) * 0.15;
    drawBuilding(ctx, state, ghost, t, z, false);
    ctx.globalAlpha = 1;
    // Fadenkreuz
    ctx.strokeStyle = site.ok ? '#fff' : '#ff5a4a';
    ctx.lineWidth = 2 / z;
    const r = 16 / z;
    ctx.beginPath();
    ctx.moveTo(bp.x - r * 2, bp.y); ctx.lineTo(bp.x - r, bp.y); ctx.moveTo(bp.x + r, bp.y); ctx.lineTo(bp.x + r * 2, bp.y);
    ctx.moveTo(bp.x, bp.y - r * 2); ctx.lineTo(bp.x, bp.y - r); ctx.moveTo(bp.x, bp.y + r); ctx.lineTo(bp.x, bp.y + r * 2);
    ctx.stroke();
  }

  drawPreachProgress(ctx, cult, z) {
    const L = cult.leader;
    if (!L.task || L.task.kind !== 'preach' || L.channel <= 0) return;
    const k = L.channel / LEADER.preachTime;
    ctx.lineWidth = 4 / z;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.arc(L.x, L.y, 22, 0, TAU); ctx.stroke();
    ctx.strokeStyle = cult.color;
    ctx.beginPath(); ctx.arc(L.x, L.y, 22, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
  }

  drawMarker(ctx, t, z) {
    const m = this.marker;
    if (!m) return;
    const age = t - m.t;
    if (age > 0.8) { this.marker = null; return; }
    ctx.strokeStyle = rgba('#ffffff', 1 - age / 0.8);
    ctx.lineWidth = 2 / z;
    ctx.beginPath(); ctx.arc(m.x, m.y, 8 + age * 30, 0, TAU); ctx.stroke();
  }
}
