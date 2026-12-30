// Gefaltete Papiervögel. Schwärme sitzen auf Wiesen (in der Neuzeit als Tauben bei den Orten), picken und
// steigen auf, wenn jemand vorbeiläuft oder ein Wunder geschieht; danach landen sie anderswo.
// Über einem Fest kreist ein heller Schwarm, über einer Seuche kreisen Krähen. Weit oben ziehen Keile vorbei,
// in der Neuzeit auch ein Papierflieger. Alle Flügel eines Bildes liegen in vier gemeinsamen Pfaden.
import { hash2 } from '../core/rng.js';
import { WORLD, TOWN_RADIUS } from '../core/config.js';
import { rgba, tone } from './palette.js';
import { P, poly } from './paper.js';
import { oval } from './works.js';
import { land, stamp, inBox, alarmNear, Share } from './scenery.js';
import { isFeast } from './view.js';

const TAU = Math.PI * 2, mod = (a, m) => ((a % m) + m) % m, GROUND = 40, SKY = 20;   // so viele Vögel höchstens am Boden und in der Luft
const KIND = { stamm: { col: '#f3e9d8', s: 9.6, n: 7 }, mittel: { col: '#7f8496', s: 7.4, n: 9 }, neu: { col: '#aeb5c2', s: 7.8, n: 9 } };
const CROW = '#4a4555', WHITE = '#fffdf6';

const seated = (ep, night, peck, flip) => stamp(`vogel${peck}`, ep, night, flip ? [-8, -9, 8, 3] : [-8, -9, 8, 3], (K, g) => {
  const col = KIND[ep].col, k = ep === 'stamm' ? 1.15 : 0.92; g.scale(k, k); g.fillStyle = rgba(K.pal.shade, 0.32); g.fill(oval(0.8, 0.6, 4.4, 1.3)); for (const x of [-0.6, 0.9]) K.line([[x, -1.6], [x, 0.4]], 0.5, '#b8806a');
  K.pc(P((p) => { p.moveTo(-6.6, -2.6); p.quadraticCurveTo(-2, -5.6, 2.4, -4.6); p.quadraticCurveTo(3.6, -2, 0.6, -1.2); p.quadraticCurveTo(-3, -1, -6.6, -2.6); p.closePath(); }), col, { lift: 0.8, edge: 0.3 }); K.pc(P((p) => poly(p, [[-5.4, -2.6], [-0.6, -4], [0.6, -2.2]])), tone(col, K.pal.shade, 0.24), { lift: 0.3, edge: 0.2 });
  const [x, y] = peck ? [4, -1.2] : [2.8, -6]; K.line([[1.6, -3.8], [x, y]], 1.5, tone(col, K.pal.shade, ep === 'neu' ? 0.24 : 0.05)); K.pc(oval(x + 0.2, y, 1.35, 1.2), tone(col, K.pal.shade, ep === 'neu' ? 0.24 : 0.05), { lift: 0.3, edge: 0.2 }); K.pc(P((p) => (peck ? poly(p, [[x, y + 0.8], [x + 1.2, y + 2.4], [x + 1.3, y + 0.4]]) : poly(p, [[x + 1.2, y - 0.6], [x + 3.4, y + 0.3], [x + 1.2, y + 0.7]]))), '#c98f5a', { lift: 0 });
}, { scale: 4, flip });

export class Birds {
  constructor() { this.T = null; this.flocks = []; }
  // Gerufen von wildlife.js vor jedem Bild: Zustand, Bildangaben, Gelände
  see(state, info, T) { this.state = state; this.info = info; if (T !== this.T) this.settle(T); }
  settle(T) {
    this.T = T; this.flocks = []; const S = T.seed + 7001, g = 300, kind = KIND[T.epoch];
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { if (hash2(S, i, j) > 0.55) continue; for (let q = 0; q < 5; q++) { const x = (i + hash2(S + 1, i, j * 7 + q)) * g, y = (j + hash2(S + 2, i, j * 7 + q)) * g; if (!this.ok(x, y)) continue; const id = i * 10 + j; this.flocks.push({ id, x, y, x1: x, y1: y, t0: -99, hop: 0, n: kind.n - (id % 3) }); break; } }
    this.share = new Share(this.flocks);
  }
  ok(x, y) { const T = this.T, k = T.sheetAt(x, y); return x > 60 && y > 60 && x < WORLD.size - 60 && y < WORLD.size - 60 && k >= 3 && k !== 9 && k < 12 && !T.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < TOWN_RADIUS[s.size] + 32) && !T.avoid.some((a) => Math.hypot(a.x - x, a.y - y) < a.r + 8) && !T.marks.some((m) => Math.hypot(m.x - x, m.y - y) < m.r + 4); }
  startle(f) {
    const { state } = this, near = (o, r) => Math.abs(o.x - f.x) < r && Math.abs(o.y - f.y) < r && Math.hypot(o.x - f.x, o.y - f.y) < r;
    if (alarmNear(f.x, f.y, 0.8)) return true; for (const c of state.cults) { if (!c.alive) continue; if (c.leader.dead <= 0 && near(c.leader, 64)) return true; if (c.disciples) for (const d of c.disciples) if (d.moving && near(d, 44)) return true; } for (const w of state.wanderers) if (near(w, 38)) return true; return false;
  }
  // Ein Vogel in die gemeinsamen Pfade: Ort am Boden, Höhe, Flugrichtung, Flügelschlag
  wing(x, y, h, a, flap, s, set) {
    const c = Math.cos(a), n = Math.sin(a) * 0.82, f = 0.42 + 0.72 * Math.abs(flap), Y = y - h, pt = (p, u, w, up, first) => { const X = x + c * u - n * w, V = Y + n * u + c * w * 0.82 - up; first ? p.moveTo(X, V) : p.lineTo(X, V); }, lift = flap * s * 0.42;
    const D = this.dark, X = x + 3 + h * 0.34, V = y + 4, sh = (u, w, first) => { const p = X + c * u - n * w, q = V + n * u + c * w * 0.82; first ? D.moveTo(p, q) : D.lineTo(p, q); };
    sh(s * 0.9, 0, true); sh(s * 0.2, -s * 0.5 * f); sh(-s * 0.3, -s * 1.3 * f); sh(-s * 0.9, 0); sh(-s * 0.3, s * 1.3 * f); sh(s * 0.2, s * 0.5 * f); D.closePath();
    // zwei geknickte Flügel, schlanker Rumpf mit Schwanzfächer
    for (const [p, d] of [[set.a, -1], [set.b, 1]]) { pt(p, s * 0.4, 0, 0, true); pt(p, s * 0.52, d * s * 0.6 * f, lift * 0.7); pt(p, -s * 0.3, d * s * 1.42 * f, lift); pt(p, -s * 0.12, d * s * 0.62 * f, lift * 0.6); pt(p, -s * 0.42, 0, 0); p.closePath(); }
    pt(set.c, s * 0.98, 0, 0, true); pt(set.c, s * 0.5, -s * 0.17, 0); pt(set.c, -s * 0.5, -s * 0.11, 0); pt(set.c, -s * 1.02, -s * 0.3, 0); pt(set.c, -s * 1.02, s * 0.3, 0); pt(set.c, -s * 0.5, s * 0.11, 0); pt(set.c, s * 0.5, s * 0.17, 0); set.c.closePath();
  }
  draw(ctx, pal, v, t, night) {
    const { state, info } = this; if (!state || land.calm) return; const ep = info.epoch, kind = KIND[ep], n = night > 0.5, set = () => ({ a: new Path2D(), b: new Path2D(), c: new Path2D(), any: false }), own = set(), bright = set(), crow = set(); this.dark = new Path2D(); let left = GROUND, high = SKY;
    // Schwärme am Boden und im Umzug
    for (const f of this.share.groups(info, left, (f) => inBox(v, (f.x + f.x1) / 2, (f.y + f.y1) / 2, 190), (f) => (inBox(v, f.x, f.y, -50) ? f.n : 0))) {
      let age = t - f.t0; const T = 5.2;
      if (age > T + 1 || age < 0) { if (f.t0 > 0) { f.x = f.x1; f.y = f.y1; f.t0 = -99; } age = 99; if (this.startle(f)) { f.hop++; f.t0 = t; age = 0; f.x1 = f.x; f.y1 = f.y; for (let q = 0; q < 12; q++) { const a = hash2(f.id, f.hop, q) * TAU, d = 150 + hash2(f.id + 9, f.hop, q) * 130, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d; if (this.ok(x, y) && !state.cults.some((c) => c.alive && Math.hypot(c.leader.x - x, c.leader.y - y) < 110)) { f.x1 = x; f.y1 = y; break; } } } }
      for (let i = 0; i < f.n && left > 0; i++) {
        const a = i * 2.39996 + f.id, d = 7 * Math.sqrt(i + 0.4), ox = Math.cos(a) * d, oy = Math.sin(a) * d * 0.7, u = (age - i * 0.09) / (T - 0.6);
        if (u <= 0 || u >= 1) { const x = (u >= 1 && age < 90 ? f.x1 : f.x) + ox, y = (u >= 1 && age < 90 ? f.y1 : f.y) + oy; if (!inBox(v, x, y, -40)) continue; left--; const q = (t * 0.5 + hash2(f.id, i, 4)) % 1; seated(ep, n, !n && q < 0.4 && Math.sin(q * 30) > 0 ? 1 : 0, hash2(f.id, i + f.hop, 5) < 0.5).put(ctx, x, y, f.on); continue; }
        const at = (w) => { const e = w * w * (3 - 2 * w), r = Math.sin(w * Math.PI) * (44 + i * 2), b = f.id + w * 8 * (f.id & 1 ? 1 : -1); return [f.x + (f.x1 - f.x) * e + ox + Math.cos(b) * r, f.y + (f.y1 - f.y) * e + oy + Math.sin(b) * r * 0.7]; }, [x, y] = at(u), [x2, y2] = at(u + 0.01); left--; own.any = true; this.wing(x, y, Math.sin(u * Math.PI) ** 0.6 * 40, Math.atan2(y2 - y, x2 - x), Math.sin(t * 17 + i * 1.7) * 0.8 + 0.1, kind.s * f.on, own);
      }
    }
    // Kreise über Orten: Fest hell und lebhaft, Seuche dunkel und träge
    for (const s of state.settlements) {
      const feast = isFeast(state, s), sick = s.plague > 0; if (!(feast || sick) || !inBox(v, s.x, s.y, 70)) continue; const P0 = feast ? bright : crow, m = feast ? 13 : 7; P0.any = true;
      for (let i = 0; i < m && high > 0; i++) { high--; const dir = feast ? 1 : -1, w = feast ? 0.75 : 0.34, a = t * w * dir + i * (feast ? 0.3 : 1.05), r = TOWN_RADIUS[s.size] + (feast ? 62 + Math.sin(t * 0.6 + i * 1.7) * 15 : 34 + (i % 3) * 17), x = s.x + Math.cos(a) * r, y = s.y + 22 + Math.sin(a) * r * 0.86; this.wing(x, y, 24 + (i % 3) * 6, a + (Math.PI / 2) * dir, Math.sin(t * (feast ? 13 : 5) + i * 2) * 0.75 + 0.12, feast ? 9.4 : 10.4, P0); }
    }
    // Zugvögel im Keil; die Bahn ist an die Welt gebunden und so lang, dass ihr Umbruch bei keinem Zoom ins Bild fällt
    const { w: wide, h: tall } = info.renderer.cam, W = Math.max(1900, wide / 0.45 + 340), H = Math.max(1900, tall / 0.45 + 340);
    if (!n && land.rain < 0.3 && land.snow < 0.3) for (let q = 0; q < 2; q++) {
      const lone = ep === 'neu' && q === 1, sp = (lone ? 30 : 42) + q * 7, a = 0.22 - q * 0.5, x0 = v.x0 - 120 + mod(hash2(this.T.seed, q, 71) * W + t * sp * Math.cos(a) - v.x0, W), y0 = v.y0 - 120 + mod(hash2(this.T.seed, q, 72) * H + t * sp * Math.sin(a) - v.y0, H); if (x0 > v.x1 + 80 || y0 > v.y1 + 80) continue;
      if (lone) { plane(ctx, pal, x0, y0 + Math.sin(t * 0.8) * 9, a + Math.cos(t * 0.8) * 0.2); continue; }
      for (let i = 0; i < 7 && high > 0; i++) { const k = Math.ceil(i / 2), d = i % 2 ? 1 : -1, x = x0 - Math.cos(a) * k * 15 - Math.sin(a) * k * 11 * d, y = y0 - Math.sin(a) * k * 15 + Math.cos(a) * k * 11 * d; high--; own.any = true; this.wing(x, y, 0, a, Math.sin(t * 5 - k * 0.7) * 0.6 + 0.3, kind.s * 1.12, own); }
    }
    if (!own.any && !bright.any && !crow.any) return;
    ctx.fillStyle = rgba(pal.shade, 0.18); ctx.fill(this.dark);
    for (const [q, col] of [[own, kind.col], [crow, CROW], [bright, WHITE]]) { if (!q.any) continue; const c = n ? tone(col, pal.night, q === bright ? 0.2 : 0.48) : col; ctx.lineJoin = 'round'; ctx.lineWidth = 1.3; ctx.strokeStyle = tone(c, pal.shade, 0.62); ctx.stroke(q.a); ctx.stroke(q.b); ctx.stroke(q.c); ctx.fillStyle = tone(c, pal.shade, 0.24); ctx.fill(q.b); ctx.fillStyle = tone(c, '#ffffff', q === crow ? 0.16 : 0.4); ctx.fill(q.a); ctx.fillStyle = c; ctx.fill(q.c); }
  }
}
// Papierflieger der Neuzeit
function plane(c, pal, x, y, a) {
  const co = Math.cos(a), s = Math.sin(a), tri = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([u, w], k) => { const X = x + co * u - s * w, Y = y + s * u + co * w; k ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); };
  c.save(); c.translate(26, 46); tri([[15, 0], [-10, -9], [-6, 0], [-10, 9]], rgba(pal.shade, 0.2)); c.restore(); tri([[15, 0], [-10, -9], [-7, -1.4]], '#ffffff'); tri([[15, 0], [-10, 9], [-7, 1.4]], '#d9dde4'); tri([[15, 0], [-7, -1.4], [-9, 0.4], [-7, 1.4]], '#b9c0cb');
}
