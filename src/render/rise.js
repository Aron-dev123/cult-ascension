// Die Erhebung im Bild: Akt 0 Lichtwege aus allen Netzorten zum Thron, Akt 1 das Bild des Gottes
// als riesige Lochzeichnung über der Karte, Akt 2 lange Nacht (Dunkelheit kommt aus view.skyOf).
// Der Thron selbst ist ein Bauwerk und wird nicht hier gezeichnet.
import { hash2 } from '../core/rng.js';
import { cultLight, rgba, tone, LIGHT } from './palette.js';
import { TAU, P, bake, makeCanvas } from './paper.js';
import { eachHole, hole } from './patterns.js';
import { glow } from './light.js';
import { risesOf } from './view.js';

const R = 560;   // Radius des Götterbilds in Welteinheiten
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const reveal = (r) => (r.act < 1 ? 0 : r.act > 1 ? 1 : clamp01(0.3 + (r.p - 33) / 22));

// Götterbild aus dem Zeichen des Kults: Strahlenkranz (rays), Ring, Lochband der eigenen Sprache,
// ein ruhiges Gesicht mit geschlossenen Augen, auf der Stirn die Form des Zeichens.
const arts = new Map();
function portrait(cult) {
  const s = cult.sigil, key = `${cult.color}|${s.shape}|${s.rays}|${s.ring}|${s.rot}|${cult.id}`; let e = arts.get(key); if (e) return e;
  if (arts.size > 3) arts.clear();
  const L = cultLight(cult.color), n = 14 + s.rays * 2;
  const crown = P((p) => {
    for (let k = 0; k < n; k++) { const a = s.rot + (k / n) * TAU, long = k % 2; hole(p, 'keil', Math.cos(a) * R * (long ? 0.93 : 0.9), Math.sin(a) * R * (long ? 0.93 : 0.9), long ? 13 : 8, a); }
    eachHole(cult, R * 0.6, R * 0.83, (f, r, a, z, o) => hole(p, f, Math.cos(a) * r, Math.sin(a) * r, z, a + o), 2.7);
    if (s.ring) for (let k = 0; k < 64; k++) hole(p, 'punkt', Math.cos((k / 64) * TAU) * R * 0.565, Math.sin((k / 64) * TAU) * R * 0.565, 4.2, 0);
  });
  const face = P((p) => {
    const q = R * 0.5, slit = (x0, y0, cx, cy, x1, y1, w) => { p.moveTo(x0 * q, y0 * q); p.quadraticCurveTo(cx * q, (cy + w) * q, x1 * q, y1 * q); p.quadraticCurveTo(cx * q, (cy - w) * q, x0 * q, y0 * q); p.closePath(); };
    for (const d of [-1, 1]) {
      slit(d * 0.6, -0.12, d * 0.36, 0.13, d * 0.12, -0.08, 0.075);           // Lid
      for (let k = 0; k < 4; k++) { const u = k / 3, x = d * (0.2 + 0.32 * u); hole(p, 'schlitz', x * q, (0.12 - Math.abs(u - 0.5) * 0.05) * q, 3.2, Math.PI / 2 - d * (u - 0.5) * 0.9); }  // Wimpern
      slit(d * 0.66, -0.36, d * 0.36, -0.56, d * 0.1, -0.3, 0.05);             // Braue
      for (let k = 0; k < 9; k++) { const a = -0.5 + k * 0.25; hole(p, 'punkt', d * Math.cos(a) * 0.86 * q, (0.08 + Math.sin(a) * 0.95) * q, 5.2, 0); }  // Wange
    }
    slit(0, -0.2, 0.1, 0.12, 0, 0.36, 0.03); slit(-0.27, 0.56, 0, 0.72, 0.27, 0.56, 0.06);  // Nase, Lächeln
    // Stirnzeichen nach der Form
    const y = -0.72 * q, z = 0.13 * q; if (s.shape === 0) for (let k = 0; k < 10; k++) hole(p, 'punkt', k ? Math.cos((k / 9) * TAU) * z * 1.15 : 0, y + (k ? Math.sin((k / 9) * TAU) * z * 1.15 : 0), k ? 6.5 : 13, 0); else if (s.shape === 1) hole(p, 'dreieck', 0, y, z * 0.95, -Math.PI / 2); else if (s.shape === 2) hole(p, 'auge', 0, y, z * 0.62, Math.PI / 2); else { p.moveTo(0, y - z * 1.2); p.lineTo(z, y); p.lineTo(0, y + z * 1.2); p.lineTo(-z, y); p.closePath(); }
  });
  // Hinter dem Gesicht ein Bogen Nachtpapier, sonst wäre Licht auf hellem Tagpapier unsichtbar
  const veil = P((p) => { for (let k = 0; k <= 240; k++) { const a = (k / 240) * TAU, r = R * (1.0 + 0.035 * Math.abs(Math.sin((a * n) / 2))); k ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0); } p.closePath(); });
  // Drehender Strahlenkranz der Übersicht
  const wheel = bake(R * 1.06, R * 1.06, 0.4, (g) => { g.lineJoin = 'round'; g.strokeStyle = L.cut; g.lineWidth = 4; g.stroke(crown); g.fillStyle = L.core; g.fill(crown); });
  e = { crown, face, veil, wheel, L }; arts.set(key, e); return e;
}

export class Rise {
  constructor() { this.sig = ''; this.old = []; this.edge = null; }
  clear() { this.sig = ''; this.old = []; arts.clear(); }

  // Änderungswache für das Standbild: Götterbilder in fünf Enthüllungsstufen
  watch(state) {
    const rs = risesOf(state).filter((r) => r.act > 0), sig = rs.map((r) => `${r.cult.id}|${r.x | 0}|${r.y | 0}|${Math.round(reveal(r) * 5)}`).join(';');
    if (sig === this.sig) return []; const box = (r) => ({ x: r.x - R * 1.06, y: r.y - R * 1.06, w: R * 2.12, h: R * 2.12 }), out = [...this.old, ...rs.map(box)]; this.sig = sig; this.old = rs.map(box); return out;
  }
  // Das Bild liegt im Papier des Bodens: über dem Gelände, unter Gebieten, Orten und Figuren. So bleibt minutenlang
  // alles lesbar. Als Pfad gezeichnet, damit die Schnitte in jeder Nähe scharf sind.
  drawStill(c, state, v) {
    for (const r of risesOf(state)) {
      if (r.act < 1 || r.x + R < v.x0 || r.x - R > v.x1 || r.y + R < v.y0 || r.y - R > v.y1) continue;
      const u = Math.round(reveal(r) * 5) / 5; if (u <= 0) continue; const e = portrait(r.cult);
      c.save(); c.translate(r.x, r.y); if (u < 1) { c.beginPath(); c.arc(0, 0, R * 1.06 * u, 0, TAU); c.clip(); }
      c.fillStyle = 'rgba(24,18,46,0.5)'; c.fill(e.veil); c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = e.L.cut;
      for (const p of [e.crown, e.face]) { c.stroke(p); c.save(); c.translate(-1.6, -2.2); c.fillStyle = e.L.cut; c.fill(p); c.restore(); c.fillStyle = e.L.core; c.fill(p); }
      c.restore();
    }
  }
  // Je Bild, unter den Figuren: Lichtwege aus allen Netzorten zum Thron, ein gestrichelter Zug je Kult
  drawPaths(c, state, v, zoom, t, night) {
    for (const r of risesOf(state)) {
      const L = cultLight(r.cult.color), p = new Path2D(), from = (r.cult.net?.length ? r.cult.net : r.cult.heart !== undefined && r.cult.heart !== null ? [r.cult.heart] : []);
      for (const sid of from) { const s = state.settlements[sid]; if (!s) continue; const dx = r.x - s.x, dy = r.y - s.y, d = Math.hypot(dx, dy) || 1, b = (hash2(sid, 7, 7) - 0.5) * 0.3 * d; if (Math.max(s.x, r.x) < v.x0 || Math.min(s.x, r.x) > v.x1 || Math.max(s.y, r.y) < v.y0 || Math.min(s.y, r.y) > v.y1) continue; p.moveTo(s.x + (dx / d) * 74, s.y + (dy / d) * 74); p.quadraticCurveTo((s.x + r.x) / 2 - (dy / d) * b, (s.y + r.y) / 2 + (dx / d) * b, r.x - (dx / d) * 62, r.y - (dy / d) * 62); }
      const w = Math.max(4, 2.6 / zoom), g = w * 4.4, a = 0.55 + 0.45 * clamp01(r.p / 40);
      c.save(); c.lineCap = 'butt'; c.globalAlpha = a; if (night > 0) { c.globalAlpha = 0.3 * night; c.strokeStyle = L.paper; c.lineWidth = w * 3; c.stroke(p); c.globalAlpha = a; }
      c.setLineDash([g * 0.6, g * 0.4]); c.lineDashOffset = -((t * 26) % g); c.strokeStyle = L.cut; c.lineWidth = w * 1.9; c.stroke(p); c.strokeStyle = L.core; c.lineWidth = w; c.stroke(p); c.restore();
    }
  }
  // Je Bild, über den Figuren: Schein am Thron, in der Übersicht ein leiser, drehender Strahlenkranz
  drawLive(c, state, v, zoom, level, t, night) {
    for (const r of risesOf(state)) {
      if (level === 'weit' && r.act > 0 && r.x + R > v.x0 && r.x - R < v.x1 && r.y + R > v.y0 && r.y - R < v.y1 && reveal(r) > 0.9) { c.save(); c.globalAlpha = 0.2; c.translate(r.x, r.y); c.rotate(t * 0.02); portrait(r.cult).wheel.put(c, 0, 0); c.restore(); }
      c.globalCompositeOperation = 'lighter'; glow(c, r.x, r.y, (70 + r.p * 0.5) * (1 + Math.sin(t * 1.3) * 0.04), cultLight(r.cult.color).paper, 0.22 + 0.2 * night); c.globalCompositeOperation = 'source-over';
    }
  }
  // Finsternis und lange Nacht: helle Scheibenkante am oberen Bildrand (Gerätepixel, top = Höhe der Kopfzeile)
  drawDisc(c, W, dpr, top, a, color) {
    if (a <= 0) return; const key = `${W}|${color}`;
    if (this.edge?.key !== key) {
      const h = Math.round(74 * dpr), cv = makeCanvas(W, h), g = cv.getContext('2d'), r = Math.min(W * 0.85, 290 * dpr), cy = 26 * dpr - r, cx = W / 2;
      const q = g.createRadialGradient(cx, cy, r * 0.985, cx, cy, r + 38 * dpr); q.addColorStop(0, rgba(LIGHT.core, 0.85)); q.addColorStop(0.12, rgba(color, 0.5)); q.addColorStop(1, rgba(color, 0)); g.fillStyle = q; g.fillRect(0, 0, W, h);
      const rays = new Path2D(); for (let k = -16; k <= 16; k++) { const b = Math.PI / 2 + k * 0.055; hole(rays, 'keil', cx + Math.cos(b) * (r + (k % 2 ? 13 : 16) * dpr), cy + Math.sin(b) * (r + (k % 2 ? 13 : 16) * dpr), (k % 2 ? 2.2 : 3.6) * dpr, b); } g.fillStyle = rgba(LIGHT.core, 0.8); g.fill(rays);
      g.fillStyle = '#0b0a1a'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = LIGHT.core; g.lineWidth = 2.6 * dpr; g.stroke(); g.strokeStyle = tone('#0b0a1a', '#6a5a7a', 0.5); g.lineWidth = dpr; g.beginPath(); g.arc(cx, cy, r - 5 * dpr, 0, TAU); g.stroke();
      this.edge = { key, cv };
    }
    c.globalAlpha = a; c.drawImage(this.edge.cv, 0, Math.round(top * dpr)); c.globalAlpha = 1;
  }
}
