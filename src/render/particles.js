// Partikel in Weltkoordinaten mit fester Obergrenze.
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

  draw(ctx, zoom) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      if (p.kind === 'dot') {
        ctx.globalAlpha = k;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (p.kind === 'streak') {
        ctx.globalAlpha = k * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - p.vy * 0.08); ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width * k + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * (1 - k * k * 0.85), 0, TAU); ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.font = `bold ${16 / Math.max(zoom, 0.4)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3 / zoom; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.fillStyle = p.color;
        ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}
