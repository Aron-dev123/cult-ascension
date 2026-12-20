// Zeichnet einen Frame: Gelände, Orte, Gebäude, Figuren, Effekte, Licht, Bauvorschau.
import { TerrainCache } from './terrain.js';
import { PALETTES, LIGHT, rgba, tone } from './palette.js';
import { visibleRect } from './camera.js';
import { Particles } from './particles.js';
import { LEADER, POWERS } from '../core/config.js';
import { drawSettlement, drawSettlementLabel, drawKraftort, drawLeader, drawWanderer, clearLayoutCache, SETTLEMENT_RADIUS } from './sprites.js';
import { drawBuilding, clearBuildingCache } from './structures.js';
import { inkStroke } from './ink.js';
import { dayState, drawTint, Fog, glow } from './light.js';
import { buildingStats, siteInfo, reach } from '../core/buildings.js';

const TAU = Math.PI * 2;

// Lichtquellen der Gebäude bei Nacht: [Radius, Farbe] (null = Kultfarbe)
const BUILDING_LIGHT = {
  stamm: { altar: [70, LIGHT.ember], tempel: [90, null], statue: [40, null] },
  mittel: { altar: [50, LIGHT.flame], tempel: [90, null], statue: [45, null] },
  neu: { altar: [45, LIGHT.lamp], tempel: [95, null], statue: [90, null] },
};
const CENTER_LIGHT = { stamm: LIGHT.ember, mittel: LIGHT.flame, neu: LIGHT.lamp };

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = new Particles();
    this.terrain = null;
    this.dpr = 1;
    this.marker = null;  // Tipp-Markierung {x, y, t}
    this.bolts = [];     // Blitze {x, y, age, seed}
    this.ground = document.createElement('canvas');  // Gelände bei ruhender Kamera
    this.groundKey = '';
    this.lastCam = '';
    this.fog = new Fog();
    // Bleibt das Bild länger zäh (unter ~33 Bildern/s), entfallen Nebel und Laternenschein
    this.slowFor = 0;
    this.lowFx = false;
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
    const P = this.particles, pal = PALETTES[state.epoch];
    for (const e of state.fx) {
      const color = e.cid !== undefined && state.cults[e.cid] ? state.cults[e.cid].color : pal.paper;
      if (e.type === 'convert') {
        P.burst(e.x, e.y, color, Math.min(30, 6 + Math.round(e.n * 2)), 70);
        P.glow(e.x, e.y, color, 45, 0.7);
        P.text(e.x, e.y - 30, `+${Math.max(1, Math.round(e.n))}`, color);
      } else if (e.type === 'preach') {
        P.ring(e.x, e.y, color, LEADER.preachRange, 0.9, 6);
      } else if (e.type === 'ascend') {
        const L = state.cults[e.cid].leader;
        P.rays(L.x, L.y, color, 240, 24, 1.1);
        P.ring(L.x, L.y, color, 260, 1.4, 10);
        P.ring(L.x, L.y, pal.paper, 160, 1.1, 5);
        P.glow(L.x, L.y, color, 240, 1.8);
        P.burst(L.x, L.y, color, 60, 160, 1.4);
      } else if (e.type === 'build') {
        P.burst(e.x, e.y, color, 24, 80);
        P.rays(e.x, e.y, color, 80, 12, 0.7);
        P.glow(e.x, e.y, color, 70, 0.8);
      } else if (e.type === 'power') {
        this.powerFx(state, e, color, pal);
      } else if (e.type === 'event' && e.x !== undefined) {
        if (e.kind === 'plague') P.burst(e.x, e.y, tone(pal.grass, pal.paper, 0.25), 30, 50, 1.6);
        else { P.burst(e.x, e.y, LIGHT.flame, 40, 120, 1.2); P.glow(e.x, e.y, LIGHT.flame, 90, 1.2); }
      } else if (e.type === 'death') {
        P.burst(e.x, e.y, color, 80, 200, 1.6);
        P.ring(e.x, e.y, pal.paper, 200, 1.0, 8);
        P.glow(e.x, e.y, LIGHT.core, 220, 1.2);
        this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      } else if (e.type === 'respawn') {
        P.ring(e.x, e.y, color, 120, 1.2, 6);
        P.glow(e.x, e.y, color, 120, 1.4);
        P.rise(e.x, e.y, color, 40);
      } else if (e.type === 'schism') {
        P.burst(e.x, e.y, color, 50, 130, 1.4);
        P.ring(e.x, e.y, color, 120, 1.0, 6);
      } else if (e.type === 'betray') {
        const L = state.cults[e.cid].leader;
        P.ring(L.x, L.y, pal.accent, 90, 0.9, 6);
      } else if (e.type === 'destroy') {
        P.burst(e.x, e.y, LIGHT.ember, 40, 140);
        P.burst(e.x, e.y, pal.stone, 20, 60, 1.6);
        P.glow(e.x, e.y, LIGHT.ember, 110, 1.1);
      }
    }
  }

  powerFx(state, e, color, pal) {
    const P = this.particles;
    if (e.id === 'vision') {
      const R = POWERS.vision.radius;
      for (let i = 0; i < 3; i++) P.ring(e.x, e.y, color, R * (0.6 + i * 0.2), 0.8 + i * 0.25, 6);
      P.rays(e.x, e.y, color, R * 0.8, 16, 1.2);
      P.glow(e.x, e.y, color, R, 1.4);
      P.rise(e.x, e.y, color, 40);
    } else if (e.id === 'zeichen') {
      const ep = state.epoch;
      if (ep === 'stamm') P.streaks(e.x, e.y, e.radius, tone(pal.water, pal.paper, 0.5), 140, 420);
      else if (ep === 'mittel') { P.rise(e.x, e.y, LIGHT.flame, 60); P.streaks(e.x, e.y, e.radius, LIGHT.core, 60, -300); }
      else P.streaks(e.x, e.y, e.radius, LIGHT.lamp, 90, -500);
      P.ring(e.x, e.y, color, e.radius, 1.2, 6);
      P.glow(e.x, e.y, ep === 'stamm' ? pal.paper : LIGHT.flame, e.radius * 1.1, 1.4);
    } else if (e.id === 'zorn') {
      this.bolts.push({ x: e.x, y: e.y, age: 0, seed: Math.random() * 1000 });
      P.burst(e.x, e.y, LIGHT.core, 50, 220, 0.8);
      P.ring(e.x, e.y, pal.paper, 140, 0.5, 8);
      P.glow(e.x, e.y, LIGHT.core, 180, 0.9);
    }
  }

  // Blitz: Zickzack mit Tusche-Unterlage und hellem Kern
  drawBolts(ctx, dt, z) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.age += dt;
      if (b.age > 0.6) { this.bolts.splice(i, 1); continue; }
      const a = 1 - b.age / 0.6;
      ctx.globalAlpha = Math.min(1, a * 1.5);
      const zc = Math.min(1, Math.max(z, 0.4));
      inkStroke(ctx, this.pal.ink, LIGHT.core, (2.5 + a * 4) / zc, () => {
        let x = b.x, y = b.y - 600;
        ctx.moveTo(x, y);
        for (let k = 1; k <= 10; k++) {
          y = b.y - 600 + k * 60;
          x = b.x + (k < 10 ? Math.sin(b.seed + k * 7.3) * 40 : 0);
          ctx.lineTo(x, y);
        }
      }, 3.2 / zc);
      ctx.globalAlpha = 1;
    }
  }

  // Zielhilfe für Wunder: Reichweite um den Anführer und Wirkungsbereich am Ziel
  drawTargeting(ctx, state, tg, z, t) {
    const L = state.cults[0].leader;
    const p = POWERS[tg.id];
    ctx.setLineDash([12 / z, 8 / z]);
    inkStroke(ctx, this.pal.ink, this.pal.paper, 1.6 / z, () => ctx.arc(L.x, L.y, p.range, 0, TAU), 2.4 / z);
    ctx.setLineDash([]);
    const ok = Math.hypot(tg.x - L.x, tg.y - L.y) <= p.range;
    const color = ok ? state.cults[0].color : this.pal.accent;
    ctx.fillStyle = rgba(color, 0.14);
    ctx.beginPath(); ctx.arc(tg.x, tg.y, p.radius * (1 + Math.sin(t * 5) * 0.03), 0, TAU); ctx.fill();
    inkStroke(ctx, this.pal.ink, color, 2.2 / z, () => ctx.arc(tg.x, tg.y, p.radius * (1 + Math.sin(t * 5) * 0.03), 0, TAU), 2.4 / z);
  }

  // Lichter bei Nacht: Ortsmitten, Gebäude, Kraftorte, Laternen, Anführer
  drawLights(state, ctx, ds, inView, t) {
    const n = ds.night;
    if (n < 0.02) return;
    const ep = state.epoch;
    ctx.globalCompositeOperation = 'lighter';
    for (const s of state.settlements) {
      if (!inView(s)) continue;
      const flick = 0.9 + Math.sin(t * 9 + s.id) * 0.06;
      glow(ctx, s.x, s.y, (40 + SETTLEMENT_RADIUS[s.size]) * flick, CENTER_LIGHT[ep], n * 0.75);
    }
    for (const b of state.buildings) {
      if (!inView(b)) continue;
      const [r, c] = BUILDING_LIGHT[ep][b.type];
      glow(ctx, b.x, b.y, r * (1 + b.level * 0.15), c ?? state.cults[b.cid].color, n * 0.6);
    }
    state.kraftorte.forEach((k, i) => inView(k) && glow(ctx, k.x, k.y, 55 + Math.sin(t * 1.6 + i) * 6, LIGHT.core, n * 0.55));
    if (!this.lowFx) for (const l of this.terrain.lamps) if (inView(l)) glow(ctx, l.x, l.y, 32, LIGHT.lamp, n * 0.8);
    for (const c of state.cults) {
      if (c.alive && c.leader.dead <= 0 && inView(c.leader)) glow(ctx, c.leader.x, c.leader.y, 34 + c.tier * 14, c.color, n * 0.7);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  draw(state, cam, ui, t, dt) {
    const { ctx, dpr, pal } = this;
    const z = cam.zoom;
    this.particles.update(dt);
    const ds = dayState(state.time);
    if (!this.lowFx && dt > 0) {
      this.slowFor = dt > 0.03 ? this.slowFor + dt : Math.max(0, this.slowFor - dt);
      if (this.slowFor > 4) this.lowFx = true;
    }

    this.drawGround(ctx, cam);

    const world = () => ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (cam.w / 2 - cam.x * z), dpr * (cam.h / 2 - cam.y * z));
    world();
    const v = visibleRect(cam, 120);
    const inView = (o) => o.x > v.x0 && o.x < v.x1 && o.y > v.y0 && o.y < v.y1;

    state.kraftorte.forEach((k, i) => inView(k) && drawKraftort(ctx, k, pal, t, i));
    for (const s of state.settlements) if (inView(s)) drawSettlement(ctx, state, s, pal, z, t, ui.selected === s.id);
    const selB = state.buildings.find((b) => b.id === ui.selBuilding);
    if (selB) this.drawRadius(ctx, state, selB, z, t, true);
    for (const b of state.buildings) if (inView(b)) drawBuilding(ctx, state, b, t, z, b === selB);
    for (const w of state.wanderers) if (inView(w)) drawWanderer(ctx, w, state, pal, t);
    for (const c of state.cults) {
      if (!c.alive || !inView(c.leader)) continue;
      this.drawPreachProgress(ctx, c, z);
      drawLeader(ctx, c, pal, t, z, state.epoch);
    }
    this.particles.draw(ctx, z, pal.ink);
    if (!this.lowFx) this.fog.draw(ctx, pal.paper, ds, v, t);

    // Tageszeit: Tönung in Bildschirmkoordinaten, dann Lichter darüber
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTint(ctx, state.epoch, ds, cam.w, cam.h);
    world();
    this.drawLights(state, ctx, ds, inView, t);
    this.particles.drawGlows(ctx, ds.night);
    this.drawBolts(ctx, dt, z);

    // Bedienhilfen und Schrift bleiben bei jeder Tageszeit gut lesbar
    if (ui.build) this.drawBuildPreview(ctx, state, ui.build, z, t);
    if (ui.target) this.drawTargeting(ctx, state, ui.target, z, t);
    this.drawMarker(ctx, t, z);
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
    const color = ok ? state.cults[b.cid].color : this.pal.accent;
    ctx.fillStyle = rgba(color, 0.1);
    ctx.beginPath(); ctx.arc(b.x, b.y, radius, 0, TAU); ctx.fill();
    ctx.setLineDash([10 / z, 8 / z]);
    ctx.lineDashOffset = -t * 30 / z;
    inkStroke(ctx, this.pal.ink, color, 1.8 / z, () => ctx.arc(b.x, b.y, radius, 0, TAU), 2.4 / z);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    if (!ok) return;
    for (const { s, w } of reach(state, b)) {
      ctx.globalAlpha = Math.min(1, 0.4 + w * 0.6);
      inkStroke(ctx, this.pal.ink, color, (1 + w * 3) / z, () => { ctx.moveTo(b.x, b.y); ctx.lineTo(s.x, s.y); });
    }
    ctx.globalAlpha = 1;
  }

  drawBuildPreview(ctx, state, bp, z, t) {
    const site = siteInfo(state, bp.x, bp.y, 0);
    const ghost = { id: -1, cid: 0, type: bp.type, x: bp.x, y: bp.y, level: 0, kraft: site.kraft, hill: site.hill };
    this.drawRadius(ctx, state, ghost, z, t, site.ok);
    ctx.globalAlpha = 0.55 + Math.sin(t * 6) * 0.15;
    drawBuilding(ctx, state, ghost, t, z, false);
    ctx.globalAlpha = 1;
    // Fadenkreuz
    const r = 16 / z;
    inkStroke(ctx, this.pal.ink, site.ok ? this.pal.paper : this.pal.accent, 2 / z, () => {
      ctx.moveTo(bp.x - r * 2, bp.y); ctx.lineTo(bp.x - r, bp.y); ctx.moveTo(bp.x + r, bp.y); ctx.lineTo(bp.x + r * 2, bp.y);
      ctx.moveTo(bp.x, bp.y - r * 2); ctx.lineTo(bp.x, bp.y - r); ctx.moveTo(bp.x, bp.y + r); ctx.lineTo(bp.x, bp.y + r * 2);
    });
  }

  drawPreachProgress(ctx, cult, z) {
    const L = cult.leader;
    if (!L.task || L.task.kind !== 'preach' || L.channel <= 0) return;
    const k = L.channel / LEADER.preachTime;
    inkStroke(ctx, this.pal.ink, this.pal.paper, 3.5 / z, () => ctx.arc(L.x, L.y, 24, 0, TAU));
    ctx.lineCap = 'butt';
    ctx.strokeStyle = cult.color; ctx.lineWidth = 3.5 / z;
    ctx.beginPath(); ctx.arc(L.x, L.y, 24, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
  }

  drawMarker(ctx, t, z) {
    const m = this.marker;
    if (!m) return;
    const age = t - m.t;
    if (age > 0.8) { this.marker = null; return; }
    ctx.globalAlpha = 1 - age / 0.8;
    inkStroke(ctx, this.pal.ink, this.pal.paper, 2 / z, () => ctx.arc(m.x, m.y, 8 + age * 30, 0, TAU));
    ctx.globalAlpha = 1;
  }
}
