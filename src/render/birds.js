// Gefaltete Papiervögel ziehen über die Karte; reine Zierde, nur im Sichtfeld gezeichnet.
import { hash2 } from '../core/rng.js';
import { rgba, tone } from './palette.js';

export class Birds {
  draw(ctx, pal, v, t, night) {
    const w = v.x1 - v.x0, h = v.y1 - v.y0, body = night > 0.5 ? tone(pal.paper, pal.night, 0.45) : '#ffffff', dark = tone(body, pal.shade, 0.35);
    for (let k = 0; k < 5; k++) {
      // Bahn ist an die Welt gebunden, nicht an die Kamera
      const sp = 20 + hash2(3, k, 1) * 12, W = 1400, x0 = hash2(3, k, 2) * W + t * sp, y0 = hash2(3, k, 3) * W + Math.sin(t * 0.2 + k) * 40;
      const x = v.x0 + (((x0 - v.x0) % W) + W) % W, y = v.y0 + (((y0 - v.y0) % W) + W) % W;
      if (x > v.x0 + w || y > v.y0 + h) continue;
      const f = Math.sin(t * 5 + k * 2) * 0.5 + 0.6, s = 9;
      ctx.fillStyle = rgba(pal.shade, 0.26); ctx.beginPath(); ctx.moveTo(x + 14 + s, y + 26); ctx.lineTo(x + 14 - s * 0.6, y + 26 - s * f); ctx.lineTo(x + 14 - s * 0.2, y + 26); ctx.lineTo(x + 14 - s * 0.6, y + 26 + s * f); ctx.fill();
      ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(x + s * 0.5, y); ctx.lineTo(x - s * 0.7, y - s * 1.25 * f); ctx.lineTo(x - s * 0.35, y); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x + s * 0.5, y); ctx.lineTo(x - s * 0.7, y + s * 1.25 * f); ctx.lineTo(x - s * 0.35, y); ctx.fill();
      ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(x + s * 1.15, y); ctx.lineTo(x, y - 1.6); ctx.lineTo(x - s * 0.95, y - 1.2); ctx.lineTo(x - s * 0.95, y + 1.4); ctx.lineTo(x, y + 1.4); ctx.fill();
    }
  }
}
