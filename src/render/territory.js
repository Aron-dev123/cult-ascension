// Das Gebiet des Glaubens: Unter dem Papier ist Licht in der Kultfarbe an, und der Kult
// stanzt sein Lochmuster hinein. Je Ort entsteht ein Bild (patch), das nur neu gebaut wird,
// wenn sich Anteile, Glaube oder Gebäude merklich ändern: höchstens eines zugleich, in Scheiben.
import { hash2 } from '../core/rng.js';
import { RELIEF, cultLight, rgba, tone } from './palette.js';
import { TAU, makeCanvas, shadow, noShadow, P } from './paper.js';
import { eachHole, hole, holeNoise } from './patterns.js';
import { lodFor } from './terrain.js';

const RADIUS = [34, 46, 62];
const PATCH_SCALE = [0.7, 1.6, 2.6];
const MAX_PATCHES = 44;
const LOBE = { altar: 40, tempel: 66, statue: 38 };

// Verteilung eines Orts auf Sektoren: [{cid, share, faith, a0, a1, r}], größter zuerst ausgerichtet
export function survey(state, s) {
  const pop = Math.max(1, s.pop), parts = [];
  const near = state.buildings.filter((b) => Math.hypot(b.x - s.x, b.y - s.y) < 230);
  let sum = 0;
  for (const k in s.f) {
    const share = s.f[k] / pop;
    if (share < 0.03 || !state.cults[k]) continue;
    const q = Math.max(0.05, Math.round(share * 20) / 20), faith = Math.round((s.faith[k] ?? 50) / 10) * 10;
    parts.push({ cid: +k, share: q, faith, tear: (s.heresy?.[k] || 0) > 8 });
    sum += q;
  }
  for (const p of parts) {
    let vx = Math.cos(p.cid * 2.4 + s.id) * 0.2, vy = Math.sin(p.cid * 2.4 + s.id) * 0.2;
    for (const b of near) if (b.cid === p.cid) { const d = Math.hypot(b.x - s.x, b.y - s.y) || 1; vx += (b.x - s.x) / d; vy += (b.y - s.y) / d; }
    p.dir = Math.atan2(vy, vx);
    p.w = p.share / sum;
    // Reichweite wächst mit Anteil und Glaube
    p.r = RADIUS[s.size] + 20 + 92 * Math.sqrt(p.share) * (0.3 + 0.7 * p.faith / 100);
  }
  if (parts.length) {
    const first = parts.reduce((a, b) => (b.w > a.w ? b : a));
    const turn = (a) => ((a - first.dir) % TAU + TAU) % TAU;
    parts.sort((a, b) => (a === first ? -1 : b === first ? 1 : turn(a.dir) - turn(b.dir)));
    let a = first.dir - first.w * Math.PI;
    for (const p of parts) { p.a0 = a; a += p.w * TAU; p.a1 = a; }
  }
  const lobes = near.filter((b) => !state.settlements.some((o) => o !== s && Math.hypot(o.x - b.x, o.y - b.y) < Math.hypot(s.x - b.x, s.y - b.y)))
    .map((b) => ({ cid: b.cid, x: b.x - s.x, y: b.y - s.y, r: LOBE[b.type] * (1 + b.level * 0.12) }));
  const sig = parts.map((p) => `${p.cid},${p.share},${p.faith},${p.tear ? 1 : 0}`).join('|') + '#' + lobes.map((b) => `${b.cid},${b.x | 0},${b.y | 0},${b.r | 0}`).join('|') + (s.plague > 0 ? '!' : '');
  return { parts, lobes, sum, sig, plague: s.plague > 0 };
}
export const sectorAt = (parts, ang) => parts.find((p) => { const d = ((ang - p.a0) % TAU + TAU) % TAU; return d < p.a1 - p.a0; }) ?? parts[0];

const seam = (seed, a, r) => a + Math.sin(r / 15 + seed) * 2.6 / (r + 14) + Math.sin(r / 6.3 + seed * 2) * 1.1 / (r + 14);
function wedge(seed, a0, a1, R) {
  return P((p) => {
    p.moveTo(0, 0);
    for (let r = 6; r < R; r += 5) p.lineTo(Math.cos(seam(seed, a0, r)) * r, Math.sin(seam(seed, a0, r)) * r);
    const e0 = seam(seed, a0, R), e1 = seam(seed, a1, R), n = Math.max(3, Math.ceil((a1 - a0) / 0.2));
    for (let k = 0; k <= n; k++) { const a = e0 + ((e1 - e0) * k) / n; p.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
    for (let r = R - 5; r > 4; r -= 5) p.lineTo(Math.cos(seam(seed, a1, r)) * r, Math.sin(seam(seed, a1, r)) * r);
    p.closePath();
  });
}
const wobble = (seed, a) => 1 + Math.sin(a * 3 + seed) * 0.045 + Math.sin(a * 5 - seed * 2) * 0.035;

export class Territory {
  constructor(terrain) { this.T = terrain; this.patches = new Map(); this.info = new Map(); this.job = null; this.dirty = []; }

  // Zustand eines Orts, höchstens zweimal je Sekunde neu gelesen
  look(state, s, now) {
    let i = this.info.get(s.id);
    if (!i || now - i.at > 0.5 || now < i.at) { i = { ...survey(state, s), at: now }; this.info.set(s.id, i); }
    return i;
  }

  // dark = Nachtfassung: tieferes Papier, gleißende Löcher
  update(state, list, zoom, now, dark) {
    const lod = lodFor(zoom), key = (s) => `${s.id}:${lod}:${dark ? 1 : 0}`;
    this.dark = dark;
    if (this.job) return;
    let pick = null;
    for (const s of list) {
      const i = this.look(state, s, now);
      if (!i.parts.length && !i.lobes.length) { for (const l of [0, 1, 2]) for (const n of [0, 1]) { const q = this.patches.get(`${s.id}:${l}:${n}`); if (q) { this.dirty.push(q); this.patches.delete(`${s.id}:${l}:${n}`); } } continue; }
      const p = this.patches.get(key(s));
      if (!p) { pick = s; break; }
      if (p.sig !== i.sig && now - p.at > 1 && !pick) pick = s;
    }
    if (pick) this.job = { gen: this.build(state, pick, lod, this.look(state, pick, now), now, dark) };
  }

  work(steps) { while (this.job && steps-- > 0) if (this.job.gen.next().done) this.job = null; }

  *build(state, s, lod, info, now, dark) {
    const S = PATCH_SCALE[lod], T = this.T, ep = T.epoch, rel = RELIEF[ep], pad = 46, seed = s.id * 1.7 + 0.3;
    // Kasten um alle Sektoren und Gebäudelichter
    let x0 = -60, y0 = -60, x1 = 60, y1 = 60;
    const add = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
    for (const p of info.parts) for (let a = p.a0; a <= p.a1 + 0.01; a += Math.min(0.3, (p.a1 - p.a0) / 2)) add(Math.cos(a) * p.r, Math.sin(a) * p.r, 10);
    for (const b of info.lobes) add(b.x, b.y, b.r);
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const w = x1 - x0, h = y1 - y0;
    const mk = () => { const c = makeCanvas(w * S, h * S), g = c.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); return [c, g]; };
    // 1. Dieselben Bögen als helles Transparentpapier
    const [relief, rg] = mk();
    rg.translate(-s.x, -s.y);
    yield* T.paintGround(rg, s.x + x0, s.y + y0, w, h, S, rel, 0.75);
    const [out, og] = mk(), [K, kg] = mk(), [M, mg] = mk();
    const full = (g, img, op = 'source-over') => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.drawImage(img, 0, 0); g.restore(); };
    const wipe = (g) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w * S + 2, h * S + 2); g.restore(); };
    const cults = [...new Set([...info.parts.map((p) => p.cid), ...info.lobes.map((b) => b.cid)])];
    const multi = info.parts.length > 1;
    const spots = [];
    for (const cid of cults) {
      const cult = state.cults[cid], L = cultLight(cult.color), p = info.parts.find((q) => q.cid === cid);
      const lobes = info.lobes.filter((b) => b.cid === cid), faith = p ? p.faith / 100 : 0.4;
      const lim = p ? (a) => p.r * wobble(seed + cid, a) : () => 0;
      const shape = P((q) => {
        if (p) { for (let k = 0; k <= 90; k++) { const a = (k / 90) * TAU, r = lim(a); k ? q.lineTo(Math.cos(a) * r, Math.sin(a) * r) : q.moveTo(r, 0); } q.closePath(); }
      });
      const lobePath = P((q) => { for (const b of lobes) { q.moveTo(b.x + b.r, b.y); q.arc(b.x, b.y, b.r, 0, TAU); } });
      const cone = multi && p ? wedge(seed, p.a0, p.a1, 420) : null;
      // Maske mit weichem Rand: Licht läuft unter dem Papier aus
      const mask = (g, blur, color, alpha) => {
        const far = 3000;
        g.save();
        if (lobes.length) { g.save(); shadow(g, 1, far * S, 0, blur * S, color, alpha); g.translate(-far, 0); g.fillStyle = '#000'; g.fill(lobePath); g.restore(); }
        if (p) { if (cone) g.clip(cone); shadow(g, 1, far * S, 0, blur * S, color, alpha); g.translate(-far, 0); g.fillStyle = '#000'; g.fill(shape); }
        g.restore();
      };
      // 2. Lichtschein auf den Nachbarbögen
      mask(og, dark ? 58 : 44, L.deep, (dark ? 0.5 : 0.34) + 0.34 * faith);
      wipe(mg); mask(mg, 15, '#000000', 0.42 + 0.58 * Math.min(1, faith * 1.15));
      yield;
      // 3. Papier in Kultfarbe durchleuchten: heiß über der Lampe, satt zum Rand
      wipe(kg); full(kg, relief);
      kg.globalCompositeOperation = 'multiply';
      const R = p ? p.r : 60, lg = kg.createRadialGradient(0, 0, RADIUS[s.size] * 0.5, 0, 0, R * 1.05);
      lg.addColorStop(0, dark ? L.paper : tone(L.warm, L.paper, 0.35)); lg.addColorStop(0.45, dark ? tone(L.deep, L.dark, 0.3) : L.paper); lg.addColorStop(1, dark ? tone(L.deep, L.dark, 0.95) : L.deep);
      kg.fillStyle = lg; kg.fillRect(x0, y0, w, h);
      kg.globalCompositeOperation = 'screen';
      for (const b of [{ x: 0, y: 0, r: p ? R * 0.8 : 0 }, ...lobes]) {
        if (!b.r) continue;
        const q = kg.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); q.addColorStop(0, rgba(dark ? L.paper : L.warm, 0.5 * (0.4 + 0.6 * faith))); q.addColorStop(1, rgba(L.warm, 0));
        kg.fillStyle = q; kg.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      }
      kg.globalCompositeOperation = 'source-over';
      yield;
      // 4. Stanzen
      const open = new Path2D(), shut = new Path2D(), town = RADIUS[s.size] + 7;
      const density = Math.min(1, 0.16 + faith * 1.05);
      const allowed = (x, y, sz) => {
        const wx = s.x + x, wy = s.y + y, k = T.sheetAt(wx, wy);
        const d = sz * 1.9;
        if (T.sheetAt(wx + d, wy) !== k || T.sheetAt(wx - d, wy) !== k || T.sheetAt(wx, wy + d) !== k || T.sheetAt(wx, wy - d) !== k) return false;
        return T.roadDist(wx, wy) > 7 + sz * 1.6;
      };
      let n = 0;
      const punch = (cx, cy, r0, r1, inside, k) => eachHole(cult, r0, r1, (f, r, a, sz, o) => {
        n++;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (!inside(x, y, r, a)) return;
        const z = sz * (0.74 + 0.3 * faith);
        if (!allowed(x, y, z)) return;
        const on = holeNoise(s.id + cid, n, 1) < density;
        hole(on ? open : shut, f, x, y, z, a + o);
        if (on && lod && holeNoise(s.id, n, 2) < 0.07) spots.push(x, y);
      }, k);
      if (p) punch(0, 0, town, p.r * 1.1, (x, y, r, a) => {
        if (r > lim(a) - 9) return false;
        if (multi) { const q = sectorAt(info.parts, a); if (q !== p) return false; const da = Math.min(Math.abs(Math.sin((a - p.a0) / 2)), Math.abs(Math.sin((a - p.a1) / 2))) * 2 * r; if (da < 9) return false; }
        return !info.lobes.some((b) => Math.hypot(b.x - x, b.y - y) < b.r * (b.cid === cid ? 0.62 : 1));
      }, 1);
      yield;
      // Randperforation wie bei Briefmarken: scharfe Grenze des Gebiets
      if (p) for (let a = p.a0 + 0.04; a < p.a1 - 0.03;) {
        const r = lim(a) - 3; const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (allowed(x, y, 1.2) && !info.lobes.some((b) => Math.hypot(b.x - x, b.y - y) < b.r)) hole(open, 'punkt', x, y, 1.25 + faith * 0.45, 0);
        a += 7.5 / r;
      }
      for (const b of lobes) for (let a = 0; a < TAU; a += 7.5 / b.r) {
        const x = b.x + Math.cos(a) * b.r, y = b.y + Math.sin(a) * b.r;
        if (Math.hypot(x, y) > town && (!p || Math.hypot(x, y) > lim(Math.atan2(y, x)) - 2) && allowed(x, y, 1.2)) hole(open, 'punkt', x, y, 1.6, 0);
      }
      // geschlossene Löcher: nur noch als Prägung sichtbar
      kg.strokeStyle = rgba(L.cut, 0.3); kg.lineWidth = 0.7; kg.stroke(shut);
      kg.save(); kg.translate(-0.6, -0.85); kg.fillStyle = L.cut; kg.fill(open); kg.restore();
      if (dark) { shadow(kg, S, 0, 0, 13, L.paper, 0.95 * faith); kg.fillStyle = L.warm; kg.fill(open); }
      shadow(kg, S, 0, 0, dark ? 4 : 5.5, dark ? L.warm : L.core, 0.35 + faith * 0.6); kg.fillStyle = tone(L.paper, L.core, Math.min(1, 0.55 + faith * 0.5)); kg.fill(open); noShadow(kg);
      yield;
      full(kg, M, 'destination-in');
      full(og, K);
      yield;
    }
    // 5. Schnittfuge zwischen zwei Kulten
    if (multi) for (const p of info.parts) {
      // Schere: offener Schnitt, der nach außen spitz zuläuft, eine Lippe hell aufgebogen
      const slit = (w0, side) => P((q) => { const A = [], B = [], R = p.r * 1.02; for (let r = RADIUS[s.size] * 0.9; r < R; r += 4) { const a = seam(seed, p.a0, r), w = w0 * (1 - r / R) + 0.5, c = Math.cos(a), n = Math.sin(a); A.push([c * r - n * w, n * r + c * w]); B.unshift([c * r + n * w * side, n * r - c * w * side]); } [...A, ...B].forEach((v, k) => (k ? q.lineTo(...v) : q.moveTo(...v))); q.closePath(); });
      og.fillStyle = T.pal.core; og.fill(slit(5.4, 0.9)); og.fillStyle = T.pal.shade; og.fill(slit(3, 1));
    }
    // Ketzerei: das Papier reißt quer durch das Gebiet
    for (const p of info.parts) if (p.tear) {
      const a = (p.a0 + p.a1) / 2, c = Math.cos(a), q = Math.sin(a), up = [], dn = [];
      for (let k = 0; k <= 16; k++) { const r = RADIUS[s.size] * 0.7 + (k / 16) * p.r * 0.6, d = (hash2(s.id, k, 6) - 0.5) * 11, g = Math.sin((k / 16) * Math.PI) * 6; up.push([c * r - q * (d + g), q * r + c * (d + g)]); dn.unshift([c * r - q * (d - g), q * r + c * (d - g)]); }
      const tear = P((t) => { [...up, ...dn].forEach((v, k) => (k ? t.lineTo(...v) : t.moveTo(...v))); t.closePath(); });
      og.lineJoin = 'round'; og.strokeStyle = T.pal.core; og.lineWidth = 6; og.stroke(tear); og.fillStyle = T.pal.shade; og.fill(tear);
    }
    // Seuche: Stockflecken fressen das Papier
    if (info.plague) for (let k = 0; k < 22; k++) {
      const a = hash2(s.id, k, 8) * TAU, r = (RADIUS[s.size] * 0.9 + Math.sqrt(hash2(s.id, k, 9)) * 60), z = 2.5 + hash2(s.id, k, 11) * 6, x = Math.cos(a) * r, y = Math.sin(a) * r;
      const rot = (q) => P((p) => { for (let i = 0; i < 9; i++) { const b = (i / 9) * TAU, d = q * (0.7 + hash2(k, i, 12) * 0.5); i ? p.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d) : p.moveTo(x + Math.cos(b) * d, y + Math.sin(b) * d); } p.closePath(); });
      og.fillStyle = rgba('#4d5a2c', 0.4); og.fill(rot(z * 1.9)); og.fillStyle = '#a9b06a'; og.fill(rot(z * 1.18)); og.fillStyle = '#2a2f22'; og.fill(rot(z));
    }
    const key = `${s.id}:${lod}:${dark ? 1 : 0}`;
    const old = this.patch(s.id, lod); if (old) this.dirty.push(old);
    this.patches.delete(key);
    this.patches.set(key, { sig: info.sig, cv: out, x: s.x + x0, y: s.y + y0, w, h, at: now, spots: spots.map((v, k) => v + (k % 2 ? s.y : s.x)), faith: Math.max(0, ...info.parts.map((p) => p.faith)) });
    if (this.patches.size > MAX_PATCHES) this.patches.delete(this.patches.keys().next().value);
    this.dirty.push(this.patches.get(key));
  }

  // In Weltkoordinaten. Fehlt die passende Detailstufe noch, hilft eine andere aus.
  patch(id, lod) { const n = this.dark ? 1 : 0; for (const m of [n, 1 - n]) for (const l of [lod, 1, 0, 2]) { const p = this.patches.get(`${id}:${l}:${m}`); if (p) return p; } }
  draw(ctx, list, zoom) {
    const lod = lodFor(zoom);
    for (const s of list) { const p = this.patch(s.id, lod); if (p) ctx.drawImage(p.cv, p.x, p.y, p.w, p.h); }
  }
}
