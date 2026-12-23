// Effekte aus Papier und Licht: Schnipsel, Lochwellen, klappende Bögen, Lichtschäfte,
// Papierregen, Brandlöcher mit Flicken. Weltkoordinaten, feste Obergrenze.
import { glow } from './light.js';
import { cultLight, rgba, tone } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, P, poly, makeCanvas, shadow, noShadow } from './paper.js';
import { hole } from './patterns.js';

const MAX = 360;
const KIND = ['keil', 'punkt', 'welle', 'auge', 'dreieck', 'sichel'];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Particles {
  constructor() { this.list = []; this.scars = []; }
  add(p) { if (this.list.length >= MAX) this.list.shift(); this.list.push({ life: 1, age: 0, vx: 0, vy: 0, g: 0, size: 3, seed: Math.random() * 1000, ...p }); }

  // Papierschnipsel, die sich beim Fallen drehen
  burst(x, y, color, n, speed = 60, life = 0.9) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.4 + Math.random() * 0.8); this.add({ kind: 'snip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: speed * 0.6, color, life: life * (0.6 + Math.random() * 0.6), size: 2.2 + Math.random() * 2.6 }); }
  }
  // Lochwelle: das Muster des Kults läuft nach außen, Bögen klappen auf und wieder zu
  wave(x, y, cult, radius, life = 1.4, flaps = true) { this.add({ kind: 'wave', x, y, color: cult.color, pat: cult.id % 6, radius, life, flaps }); }
  shafts(x, y, color, radius, n, life) { this.add({ kind: 'shafts', x, y, color, radius, n, life }); }
  glow(x, y, color, radius, life = 0.8) { this.add({ kind: 'glow', x, y, color, radius, life }); }
  text(x, y, text, color) { this.add({ kind: 'text', x, y, vy: -26, text, color, life: 1.5 }); }
  // Papierregen: Tropfen an der Schnur, die beim Aufschlag ein Lichtloch stanzen
  rain(x, y, radius, color, n, life = 2.2) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * radius; this.add({ kind: 'drop', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, color, life: 0.75, age: -Math.random() * (life - 0.75), size: 3.4 + Math.random() * 2.4 }); }
  }
  rise(x, y, color, n) { for (let i = 0; i < n; i++) this.add({ kind: 'snip', x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 40, vy: -26 - Math.random() * 44, color, life: 1 + Math.random(), size: 2 + Math.random() * 2 }); }
  // Brandloch: bleibt eine Weile und wird dann mit Papierstreifen geflickt
  burn(x, y, r) { this.scars.push({ x, y, r, age: 0, seed: Math.floor(Math.random() * 1000) }); if (this.scars.length > 6) this.scars.shift(); }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.age += dt; if (p.age >= p.life) { this.list.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = this.scars.length - 1; i >= 0; i--) if ((this.scars[i].age += dt) > 40) this.scars.splice(i, 1);
  }

  // Unter Häusern und Figuren: Brandlöcher, klappende Bögen, laufende Löcher
  drawGround(ctx, pal) {
    for (const s of this.scars) this.scar(ctx, s, pal);
    for (const p of this.list) if (p.kind === 'wave') this.drawWave(ctx, p, pal);
  }

  drawWave(ctx, p, pal) {
    const k = p.age / p.life, L = cultLight(p.color), front = p.radius * (1 - (1 - k) * (1 - k)), band = p.radius * 0.36, fade = clamp01((1 - k) * 2.6);
    if (p.flaps) {
      // Sechseckige Bögen klappen auf: Rückseite hell, darunter Licht
      const g = 30, h = g * 0.866, under = new Path2D(), shade = new Path2D(), flap = new Path2D(), lip = new Path2D();
      const n = Math.ceil(p.radius / h) + 1;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const x = (i + (j & 1) / 2) * g, y = j * h, d = Math.hypot(x, y);
        if (d < 16 || d > p.radius || d > front + 6 || d < front - band) continue;
        const u = clamp01((front + 6 - d) / band), a = Math.atan2(y, x), open = Math.sin(u * Math.PI), c = Math.cos(a), s = Math.sin(a), w = g * 0.44 * Math.min(1, open * 2.4), ox = p.x + x, oy = p.y + y;
        const at = (q, v) => [ox + c * q - s * v, oy + s * q + c * v];
        poly(under, [at(-w, -w * 0.62), at(0, -w), at(w, -w * 0.62), at(w, w * 0.62), at(0, w), at(-w, w * 0.62)]);
        // Klappe hängt an der Außenkante und schlägt nach außen um
        const e = w + Math.max(0.12, open) * w * 1.35;
        poly(shade, [at(w, -w * 0.62), at(e + 3, -w * 0.5), at(e + 4, w * 0.8), at(w, w * 0.7)]);
        poly(flap, [at(w, -w * 0.62), at(e, -w * (0.55 + open * 0.2)), at(e, w * (0.55 + open * 0.2)), at(w, w * 0.62)]);
        lip.moveTo(...at(e, -w * (0.55 + open * 0.2))); lip.lineTo(...at(e, w * (0.55 + open * 0.2)));
      }
      ctx.globalAlpha = fade; ctx.fillStyle = L.core; ctx.fill(under); ctx.lineWidth = 1.2; ctx.strokeStyle = L.dark; ctx.stroke(under);
      ctx.fillStyle = rgba(pal.shade, 0.35); ctx.fill(shade); ctx.fillStyle = L.paper; ctx.fill(flap); ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 1.3; ctx.stroke(lip);
    }
    // Vorläufer: Löcher des Kults rasen voraus
    const cut = new Path2D(), kind = KIND[p.pat];
    for (let q = 0; q < 4; q++) { const r = front + 9 + q * 13; if (r > p.radius * 1.12) break; const n = Math.max(8, Math.floor((TAU * r) / 21)); for (let i = 0; i < n; i++) { const a = p.seed + ((i + (q % 2) / 2) / n) * TAU; hole(cut, kind, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, (3.9 - q * 0.7) * fade, a); } }
    ctx.globalAlpha = fade; ctx.fillStyle = L.cut; ctx.save(); ctx.translate(-0.7, -1); ctx.fill(cut); ctx.restore(); ctx.fillStyle = L.core; ctx.fill(cut); ctx.globalAlpha = 1;
  }

  scar(ctx, s, pal) {
    const g = Math.min(1, s.age / 0.9), out = clamp01((40 - s.age) / 4), heat = clamp01(1 - s.age / 9), r = s.r * (0.25 + 0.75 * g);
    const ring = (rr, j) => P((p) => poly(p, Array.from({ length: 34 }, (_, k) => { const a = (k / 34) * TAU, d = rr * (1 + Math.sin(a * 3 + s.seed) * 0.07 + Math.sin(a * 5 - s.seed) * 0.05 + (hash2(s.seed, k, 4) - 0.5) * j); return [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d]; })));
    // Ruß, verkohlter Rand, Glutkante, dahinter der offene Kasten
    ctx.globalAlpha = out * 0.28; ctx.fillStyle = '#2a1712'; ctx.fill(ring(r * 1.75, 0.16)); ctx.globalAlpha = out * 0.5; ctx.fill(ring(r * 1.42, 0.14)); ctx.globalAlpha = out;
    ctx.fillStyle = '#170c0d'; ctx.fill(ring(r * 1.16, 0.16)); const hole2 = ring(r * 0.86, 0.14);
    ctx.fillStyle = tone(pal.hill2, '#1c0f16', 0.45); ctx.fill(hole2);
    ctx.save(); ctx.clip(hole2); ctx.translate(r * 0.1, r * 0.16); ctx.fillStyle = pal.water1; ctx.fill(ring(r * 0.74, 0.1)); ctx.translate(r * 0.06, r * 0.08); ctx.fillStyle = heat > 0.2 ? '#fff3cf' : '#e9ddc0'; ctx.fill(ring(r * 0.46, 0.12)); ctx.restore();
    if (heat > 0) { ctx.lineWidth = 2.6; ctx.strokeStyle = `rgba(255,${110 + 70 * heat | 0},36,${heat})`; ctx.stroke(hole2); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(255,232,160,${heat})`; ctx.stroke(hole2); }
    // Flicken: drei helle Papierstreifen über Kreuz
    for (let k = 0; k < 3; k++) {
      const u = clamp01((s.age - 10 - k * 0.5) * 3); if (!u) continue;
      ctx.save(); ctx.translate(s.x, s.y + (k - 1) * r * 0.5); ctx.rotate(-0.5 + k * 0.55); const w = r * 2.9 * u, h = r * 0.52;
      ctx.fillStyle = rgba(pal.shade, 0.35); ctx.fillRect(-w / 2 + 1.6, -h / 2 + 2.4, w, h); ctx.fillStyle = k === 1 ? pal.paper : pal.sand; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = rgba(pal.shade, 0.22); for (let q = 0; q < 4; q++) ctx.fillRect(-w / 2 + (q + 0.5) * w / 4, -h / 2, 0.8, h); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Über allem: Schnipsel, Tropfen, Schäfte, Zahlen
  draw(ctx, zoom, pal) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const p of this.list) {
      if (p.age < 0) continue;
      const u = p.age / p.life, k = 1 - u;
      if (p.kind === 'snip') {
        const s = p.size, c = Math.cos(p.seed + p.age * 7), w = s * Math.abs(c) + 0.5;
        ctx.globalAlpha = Math.min(1, k * 1.8); ctx.fillStyle = rgba(pal.shade, 0.35); ctx.fillRect(p.x - w + 1.6, p.y - s * 0.6 + 2.6, w * 2, s * 1.2);
        ctx.fillStyle = c > 0 ? cultLight(p.color).paper : cultLight(p.color).core; ctx.fillRect(p.x - w, p.y - s * 0.6, w * 2, s * 1.2);
      } else if (p.kind === 'drop') {
        const land = 0.62, L = cultLight(p.color);
        if (u < land) {
          const y = p.y - (1 - u / land) * 190, s = p.size;
          ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(p.x, y - s * 1.8); ctx.lineTo(p.x, y - s * 1.8 - 34); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.fillStyle = L.dark; ctx.beginPath(); drop(ctx, p.x + 0.9, y + 1.2, s); ctx.fill(); ctx.fillStyle = L.warm; ctx.beginPath(); drop(ctx, p.x, y, s); ctx.fill(); ctx.fillStyle = L.core; ctx.beginPath(); drop(ctx, p.x - s * 0.2, y + s * 0.15, s * 0.5); ctx.fill();
        } else {
          const v = (u - land) / (1 - land); ctx.globalAlpha = 1 - v; ctx.fillStyle = L.core; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (0.6 + v * 0.9), p.size * (0.4 + v * 0.6), 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = L.deep; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (1 + v * 2.6), p.size * (0.7 + v * 1.7), 0, 0, TAU); ctx.stroke();
        }
      } else if (p.kind === 'text') {
        const L = cultLight(p.color), px = 17 / Math.max(zoom, 0.4);
        ctx.globalAlpha = Math.min(1, k * 2); ctx.font = `800 ${px}px 'Avenir Next','Bahnschrift','Segoe UI',Roboto,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = px * 0.24; ctx.strokeStyle = L.cut; ctx.fillStyle = L.core; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Licht zum Schluss, additiv
  drawGlows(ctx, night) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.list) {
      const u = p.age / p.life, k = 1 - u;
      if (p.kind === 'glow') glow(ctx, p.x, p.y, p.radius * (0.8 + 0.2 * k), p.color, Math.min(1, p.age * 10) * k * (0.5 + 0.5 * night));
      else if (p.kind === 'shafts') {
        // Schäfte steigen aus den Löchern zur Kamera, also vom Zentrum weg
        const img = shaftSprite(p.color), a0 = clamp01(u * 5) * clamp01(k * 2.2) * (0.55 + night * 0.35);
        for (let i = 0; i < p.n; i++) {
          const a = hash2(p.seed | 0, i, 1) * TAU, r = p.radius * (0.16 + 0.6 * Math.sqrt(hash2(p.seed | 0, i, 2))), l = p.radius * (0.35 + 0.5 * hash2(p.seed | 0, i, 3)) * clamp01(u * 4), w = 9 + 20 * hash2(p.seed | 0, i, 4);
          ctx.save(); ctx.translate(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); ctx.rotate(a); ctx.globalAlpha = a0 * (0.5 + 0.5 * hash2(p.seed | 0, i, 5)); ctx.drawImage(img, 0, -w / 2, l, w); ctx.restore();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}

function drop(c, x, y, s) { c.moveTo(x, y - s * 1.8); c.quadraticCurveTo(x + s * 1.1, y, x + s * 0.8, y + s * 0.5); c.arc(x, y + s * 0.5, s * 0.8, 0, Math.PI); c.quadraticCurveTo(x - s * 1.1, y, x, y - s * 1.8); }

const shaftCache = new Map();
function shaftSprite(color) {
  let c = shaftCache.get(color);
  if (!c) {
    c = makeCanvas(128, 32); const g = c.getContext('2d'), L = cultLight(color), q = g.createLinearGradient(0, 0, 128, 0);
    q.addColorStop(0, rgba(L.core, 0.95)); q.addColorStop(0.3, rgba(L.warm, 0.5)); q.addColorStop(1, rgba(L.paper, 0));
    g.fillStyle = q; shadow(g, 1, 0, 0, 3, L.warm, 0.4); g.beginPath(); g.moveTo(0, 12); g.lineTo(128, 2); g.lineTo(128, 30); g.lineTo(0, 20); g.fill(); noShadow(g);
    shaftCache.set(color, c);
  }
  return c;
}
