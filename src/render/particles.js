// Partikel in Weltkoordinaten mit fester Obergrenze, im Holzschnitt-Stil:
// Splitter, Ringe, Strahlen und Striche mit Tusche-Unterlage; Licht ('glow') ohne Kontur.
import { glow } from './light.js';

const MAX = 500;
const TAU = Math.PI * 2;

export class Particles {
  constructor() { this.list = []; }

  add(p) {
    if (this.list.length >= MAX) this.list.shift();
    this.list.push({ life: 1, age: 0, vx: 0, vy: 0, g: 0, size: 3, ...p });
  }

  burst(x, y, color, n, speed = 60, life = 0.9) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.4 + Math.random() * 0.8);
      this.add({ kind: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: speed * 0.6, color, life: life * (0.6 + Math.random() * 0.6), size: 2 + Math.random() * 2.5 });
    }
  }

  ring(x, y, color, radius, life = 0.8, width = 4) {
    this.add({ kind: 'ring', x, y, color, radius, life, width });
  }

  // Regen-/Lichtstriche: kurze Linien entlang der Bewegung
  streaks(x, y, radius, color, n, vy) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * radius;
      this.add({ kind: 'streak', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r - (vy > 0 ? 60 : 0), vy, color, life: 0.4 + Math.random() * 0.8, size: 1.5 });
    }
  }

  // Geschnitzter Strahlenkranz, der sich ausdehnt
  rays(x, y, color, radius, n = 16, life = 0.9) {
    this.add({ kind: 'rays', x, y, color, radius, n, life, rot: Math.random() * TAU });
  }

  // Weicher Lichtschein (wird im Lichtdurchgang gezeichnet)
  glow(x, y, color, radius, life = 0.8) {
    this.add({ kind: 'glow', x, y, color, radius, life });
  }

  text(x, y, text, color) {
    this.add({ kind: 'text', x, y, vy: -28, text, color, life: 1.4 });
  }

  rise(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      this.add({ kind: 'dot', x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40, color, life: 1 + Math.random(), size: 2 + Math.random() * 2 });
    }
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.age += dt;
      if (p.age >= p.life) { this.list.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // Alles außer Licht; ink = Tuschefarbe der Epoche
  draw(ctx, zoom, ink) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const zc = Math.min(1, Math.max(zoom, 0.4)), pad = 2.6 / zc;  // Tusche-Rand bleibt am Bildschirm gleich
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      if (p.kind === 'dot') {
        // Splitter: kleine Raute mit Kontur
        const s = p.size * 1.2;
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.7, p.y); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.7, p.y); ctx.closePath();
        ctx.fillStyle = p.color; ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.7 / zc; ctx.stroke();
      } else if (p.kind === 'streak') {
        ctx.globalAlpha = Math.min(1, k * 2);
        const w = Math.max(p.size, 1.5) / zc;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - p.vy * 0.08);
        ctx.strokeStyle = ink; ctx.lineWidth = w + pad; ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = w; ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = Math.min(1, k * 1.4);
        const w = (p.width * k + 1) / zc;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * (1 - k * k * 0.85), 0, TAU);
        ctx.strokeStyle = ink; ctx.lineWidth = w + pad; ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = w; ctx.stroke();
      } else if (p.kind === 'rays') {
        ctx.globalAlpha = Math.min(1, k * 3);  // bleibt satt und verschwindet erst am Ende
        const r0 = p.radius * (0.12 + 0.55 * (1 - k)), r1 = r0 + p.radius * 0.38 * Math.min(1, k * 1.5);
        ctx.beginPath();
        for (let i = 0; i < p.n; i++) {
          const a = p.rot + (i / p.n) * TAU, e = i % 2 ? 0.7 : 1;
          ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0);
          ctx.lineTo(p.x + Math.cos(a) * (r0 + (r1 - r0) * e), p.y + Math.sin(a) * (r0 + (r1 - r0) * e));
        }
        const w = 3 / zc;
        ctx.strokeStyle = ink; ctx.lineWidth = w + pad; ctx.stroke();
        ctx.strokeStyle = p.color; ctx.lineWidth = w; ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.font = `700 ${17 / Math.max(zoom, 0.4)}px Georgia, serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4 / zoom; ctx.strokeStyle = ink; ctx.fillStyle = p.color;
        ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Lichtscheine additiv; nachts heller (night 0..1)
  drawGlows(ctx, night) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.list) {
      if (p.kind !== 'glow') continue;
      const k = 1 - p.age / p.life;
      glow(ctx, p.x, p.y, p.radius * (0.8 + 0.2 * k), p.color, Math.min(1, p.age * 10) * k * (0.55 + 0.45 * night));
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}
