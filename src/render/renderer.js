// Zeichnet einen Frame: Gelände, Orte, Gebäude, Figuren, Effekte, Bauvorschau.
import { TerrainCache } from './terrain.js';
import { PALETTES, rgba } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles } from './particles.js';
import { LEADER } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawKraftort, drawLeader, drawWanderer, clearLayoutCache } from './sprites.js';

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
    for (const w of state.wanderers) if (inView(w)) drawWanderer(ctx, w, state, pal, t);

    this.drawMarker(ctx, t, z);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch);
    }
    this.particles.draw(ctx, z);
    for (const s of state.settlements) if (inView(s)) drawSettlementLabel(ctx, state, s, pal, z);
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
