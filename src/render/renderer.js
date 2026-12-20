// Zeichnet einen Frame: Gelände, Orte, Gebäude, Figuren, Effekte, Bauvorschau.
import { TerrainCache } from './terrain.js';
import { PALETTES, rgba } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles } from './particles.js';
import { LEADER } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawKraftort, drawLeader, drawWanderer, drawBuilding, clearLayoutCache } from './sprites.js';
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
  }

  setWorld(state) {
    this.terrain = new TerrainCache(state.seed, state.epoch);
    this.pal = PALETTES[state.epoch];
    clearLayoutCache();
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
      } else if (e.type === 'destroy') {
        P.burst(e.x, e.y, '#ff9a3c', 40, 140);
        P.burst(e.x, e.y, '#555', 20, 60, 1.6);
      }
    }
  }

  draw(state, cam, ui, t, dt) {
    const { ctx, dpr, pal } = this;
    const z = cam.zoom;
    this.particles.update(dt);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = `rgb(${pal.deep.join(',')})`;
    ctx.fillRect(0, 0, cam.w, cam.h);
    this.terrain.draw(ctx, cam);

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

    this.drawMarker(ctx, t, z);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch);
    }
    this.particles.draw(ctx, z);
    for (const s of state.settlements) if (inView(s)) drawSettlementLabel(ctx, state, s, pal, z);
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
