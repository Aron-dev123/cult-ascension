// Das Gebiet des Glaubens: ein farbiger Bogen, geschnitten nach Art der Epoche, vom Kult
// mit seiner Lochsprache gestanzt. Je Ort entsteht ein Bild (patch) mit
//   body   Bogen, Schnittkanten, Löcher, ausgesparte Straßen (Tag; nachts abgedunkelt)
//   light  kleines, weiches Lichtbild (nur nachts, additiv)
//   open   die offenen Löcher als Pfade (nachts hell nachgezogen)
// Es wird nur neu gebaut, wenn sich Anteile, Glaube, Weihe oder Bauwerke merklich ändern:
// höchstens eines zugleich, in Scheiben. Tag und Nacht teilen sich dasselbe Bild.
import { TOWN_RADIUS } from '../core/config.js';
import { hash2 } from '../core/rng.js';
import { cultLight, rgba, tone, WEAR } from './palette.js';
import { TAU, makeCanvas, shadow, noShadow, castShadow, P, poly, texture } from './paper.js';
import { eachHole, hole, holeNoise } from './patterns.js';
import { lodFor } from './terrain.js';
import { holyOf, heartCults, shareSlots, veilOf } from './view.js';

const RING = 21;                          // Platz für den Anteilsring um den Ortsplatz
const PATCH_SCALE = [0.75, 1.7, 2.6], FINE = [0.75, 1.3, 1.95], LIGHT_SCALE = 0.35, COVER = 0.76;   // FINE: mehr zeigt ein Schirm mit einfacher Pixeldichte nie
const MAX_PIXELS = 4.5e6;                 // alle Gebietsbilder zusammen (18 MB); wächst mit großen Bildschirmen
const LOBE = { altar: 34, tempel: 58, statue: 36, thron: 78 };
const mod = (a, m) => ((a % m) + m) % m;

// Verteilung eines Orts auf Sektoren: [{cid, share, faith, a0, a1, r, w, holy}].
// parts[0] ist immer der Kult mit den meisten Anhängern; er hat den breitesten Winkel und den größten Radius.
export function survey(state, s) {
  const pop = Math.max(1, s.pop), parts = [], holy = holyOf(s);
  const near = state.buildings.filter((b) => Math.hypot(b.x - s.x, b.y - s.y) < 230);
  let sum = 0;
  for (const k in s.f) {
    const share = s.f[k] / pop;
    if (share < 0.03 || !state.cults[k]) continue;
    const q = Math.max(0.05, Math.round(share * 20) / 20), f = s.faith[k] ?? 50;
    // grade: 0 = schwach (<30), 1 = wankend (<45), 2 = fest, 3 = tief (>75)
    parts.push({ cid: +k, n: s.f[k], share: q, faith: Math.round(f / 10) * 10, grade: f < 30 ? 0 : f < 45 ? 1 : f <= 75 ? 2 : 3, holy: holy === +k, tear: (s.heresy?.[k] || 0) > 8 });
  }
  parts.sort((a, b) => b.n - a.n);
  if (parts.length > 1 && parts[0].share <= parts[1].share) parts[0].share = parts[1].share + 0.02;
  for (const p of parts) sum += p.share;
  for (const p of parts) {
    let vx = Math.cos(p.cid * 2.4 + s.id) * 0.2, vy = Math.sin(p.cid * 2.4 + s.id) * 0.2;
    for (const b of near) if (b.cid === p.cid) { const d = Math.hypot(b.x - s.x, b.y - s.y) || 1; vx += (b.x - s.x) / d; vy += (b.y - s.y) / d; }
    p.dir = Math.atan2(vy, vx);
    p.w = p.share / sum;
    // Reichweite wächst mit Anteil und Glaube
    p.r = TOWN_RADIUS[s.size] + RING + 14 + 80 * Math.sqrt(Math.min(1, p.share)) * (0.3 + 0.7 * p.faith / 100);
  }
  if (parts.length) {
    const first = parts[0]; first.r = Math.max(...parts.map((p) => p.r));
    const rest = parts.slice(1).sort((a, b) => mod(a.dir - first.dir, TAU) - mod(b.dir - first.dir, TAU));
    parts.splice(1, parts.length, ...rest);
    let a = first.dir - first.w * Math.PI;
    for (const p of parts) { p.a0 = a; a += p.w * TAU; p.a1 = a; }
  }
  const lobes = near.filter((b) => !state.settlements.some((o) => o !== s && Math.hypot(o.x - b.x, o.y - b.y) < Math.hypot(s.x - b.x, s.y - b.y)))
    .map((b) => ({ cid: b.cid, x: b.x - s.x, y: b.y - s.y, r: (LOBE[b.type] ?? 44) * (1 + b.level * 0.06) }));
  const sig = parts.map((p) => `${p.cid},${p.share},${p.faith},${p.grade}${p.tear ? 't' : ''}${p.holy ? 'h' : ''}`).join('|') + '#' + lobes.map((b) => `${b.cid},${b.x | 0},${b.y | 0},${b.r | 0}`).join('|') + (s.plague > 0 ? '!' : '') + (parts.length > 1 ? `@${Math.round(parts[0].a0 * 20)}` : '');
  return { parts, lobes, sum, sig, plague: s.plague > 0, r: parts.length ? parts[0].r : 0 };
}
export const sectorAt = (parts, ang) => parts.find((p) => mod(ang - p.a0, TAU) < p.a1 - p.a0) ?? parts[0];

// ---------- Kanten je Epoche ----------
const rough = (seed, u) => { const i = Math.floor(u), f = u - i, a = hash2(seed, i, 1), b = hash2(seed, i + 1, 1); return a + (b - a) * f * f * (3 - 2 * f) - 0.5; };
// Außenrand als Radius je Winkel
function rim(ep, r, seed) {
  if (ep === 'neu') { const q = TAU / 8, m = Math.cos(q / 2); return (a) => (r * (0.5 + m / 2)) / Math.cos(mod(a, q) - q / 2); }  // Laser: Achteck mit 45°-Ecken
  if (ep === 'mittel') { const n = Math.round((TAU * r) / 46); return (a) => r * (1 + Math.sin(a * 3 + seed) * 0.03) + Math.sin(a * n + seed) * 2.6; }  // Schere: sanfte Bögen
  return (a) => { const u = mod(a, TAU) * r; return r * (1 + Math.sin(a * 3 + seed) * 0.045 + Math.sin(a * 5 - seed * 2) * 0.03) + rough(seed * 7 | 0, u / 11) * 8 + (hash2(seed * 11 | 0, Math.round(u / 3.2), 2) - 0.5) * 2.4; };  // gerissen
}
// Trennfuge zwischen zwei Kulten als Winkelabweichung in Einheiten quer zur Fuge
function seam(ep, seed) {
  if (ep === 'neu') return (r) => (r > 92 ? 7 : r > 85 ? (r - 85) : 0);  // gerade mit 45°-Versatz
  if (ep === 'mittel') return (r) => Math.sin(r / 13 + seed) * 2.6;
  return (r) => rough(seed * 5 | 0, r / 9) * 9 + (hash2(seed * 3 | 0, Math.round(r / 4), 4) - 0.5) * 2;
}

export class Territory {
  constructor(terrain) { this.T = terrain; this.patches = new Map(); this.info = new Map(); this.job = null; this.dirty = []; this.limit = MAX_PIXELS; this.dpr = 2; }
  // Platz und Schärfe passend zum Schirm (Gerätepixel, Pixeldichte)
  fit(pixels, dpr) { this.limit = Math.max(MAX_PIXELS, pixels * 1.5); if (dpr !== this.dpr) for (const p of this.patches.values()) p.sig = ''; this.dpr = dpr; }

  base(state, s, now) {
    let i = this.info.get(s.id);
    if (!i || now - i.at > 0.5 || now < i.at) { i = { ...survey(state, s), at: now }; this.info.set(s.id, i); }
    return i;
  }
  // Zustand eines Orts, höchstens zweimal je Sekunde neu gelesen. walls = Grenzen zu Nachbargebieten.
  look(state, s, now) {
    const i = this.base(state, s, now);
    if (!i.walls) {
      i.walls = [];
      if (i.parts.length) for (const o of state.settlements) {
        const dx = o.x - s.x, dy = o.y - s.y, D = Math.hypot(dx, dy); if (o === s || D > 380) continue;
        const j = this.base(state, o, now); if (!j.parts.length || i.r + j.r < D - 6) continue;
        i.walls.push({ a: Math.atan2(dy, dx), d: Math.round((D * i.r) / (i.r + j.r) / 6) * 6 - 2 });
      }
      i.sig += i.walls.map((w) => `/${w.d}`).join('');
    }
    return i;
  }

  update(state, list, zoom, now) {
    const lod = lodFor(zoom);
    for (const s of list) { const p = this.patch(s.id, lod); if (p) p.used = now; }   // zu sehen heißt gebraucht, auch wenn das Standbild ruht
    if (this.job) return;
    let pick = null;
    for (const s of list) {
      const i = this.look(state, s, now), key = `${s.id}:${lod}`;
      if (!i.parts.length && !i.lobes.length) { for (const l of [0, 1, 2]) this.drop(`${s.id}:${l}`); continue; }
      const p = this.patches.get(key);
      if (!p) { pick = s; break; }
      if (p.sig !== i.sig && now - p.at > 1 && !pick) pick = s;
    }
    if (pick) this.job = this.build(state, pick, lod, this.look(state, pick, now), now);
  }
  // Fehlende Übersichtsbilder auf Vorrat bauen, damit das Herauszoomen sofort alles zeigt
  idle(state, now) {
    for (const s of state.settlements) { if (this.patches.has(`${s.id}:0`)) continue; const i = this.look(state, s, now); if (i.parts.length || i.lobes.length) { this.job = this.build(state, s, 0, i, now, true); return; } }
  }
  // Rechteck samt weichem Lichthof, der nachts um m über das Bild hinausragt
  stain(p) { this.dirty.push({ x: p.x - p.m, y: p.y - p.m, w: p.w + p.m * 2, h: p.h + p.m * 2 }); }
  drop(key) { const p = this.patches.get(key); if (p) { this.stain(p); this.patches.delete(key); p.body.width = p.body.height = 0; } }
  work(steps) { while (this.job && steps-- > 0) if (this.job.next().done) this.job = null; }

  *build(state, s, lod, info, now, quiet = false) {
    const T = this.T, ep = T.epoch, pal = T.pal, S = Math.min(PATCH_SCALE[lod], FINE[lod] * this.dpr), seed = s.id * 1.7 + 0.3, far = lod === 0, town = TOWN_RADIUS[s.size] + RING;
    const { parts, lobes } = info, multi = parts.length > 1, cut = seam(ep, seed);
    const wall = (a) => { let d = 1e9; for (const w of info.walls) { const c = Math.cos(a - w.a); if (c > 0.05) d = Math.min(d, w.d / c); } return d; };
    const rims = new Map(parts.map((p) => { const f = rim(ep, p.r, seed + p.cid); return [p, (a) => Math.max(town - 6, Math.min(f(a), wall(a)))]; }));
    // Vieleck eines Sektors, um ins nach innen versetzt
    const step = ep === 'stamm' ? 3 : 4;
    const outline = (p, ins) => {
      const lim = rims.get(p), pts = [], j = (r) => ins * (ep === 'stamm' ? 0.55 + 0.9 * hash2(p.cid, Math.round(r), 5) : 1);
      if (!multi) { const n = Math.ceil((TAU * p.r) / step); for (let k = 0; k < n; k++) { const a = (k / n) * TAU, r = lim(a) - j(k); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return pts; }
      const side = (a, d) => { const out = [], R = lim(a) - ins; for (let r = 8; r < R; r += step) { const q = a + (cut(r) + d * (1.3 + j(r))) / Math.max(12, r); out.push([Math.cos(q) * r, Math.sin(q) * r]); } return out; };
      pts.push(...side(p.a0, 1));
      const u = (a, d) => a + (cut(lim(a)) + d * (1.3 + ins)) / lim(a), e0 = u(p.a0, 1), e1 = u(p.a1, -1), n = Math.max(2, Math.ceil(((e1 - e0) * p.r) / step));
      for (let k = 0; k <= n; k++) { const a = e0 + ((e1 - e0) * k) / n, r = lim(a) - j(k); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      pts.push(...side(p.a1, -1).reverse());
      return pts;
    };
    const lobePath = (q, b, ins) => { const r = b.r - ins, n = ep === 'neu' ? 8 : 40; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU, d = r + (ep === 'stamm' ? (hash2(b.x | 0, k, 6) - 0.5) * 3 : ep === 'mittel' ? Math.sin(a * 10) * 1.2 : r * 0.05); const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; k ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath(); };
    // Lichtinseln fremder oder außen liegender Bauwerke
    const inside = (b) => { const p = parts.length ? sectorAt(parts, Math.atan2(b.y, b.x)) : null; return p && p.cid === b.cid && Math.hypot(b.x, b.y) + b.r * 0.6 < rims.get(p)(Math.atan2(b.y, b.x)); };
    const own = lobes.filter((b) => !inside(b));
    const cids = [...new Set([...parts.map((p) => p.cid), ...own.map((b) => b.cid)])];
    const sheets = cids.map((cid) => {
      const p = parts.find((q) => q.cid === cid), mine = own.filter((b) => b.cid === cid), L = cultLight(state.cults[cid].color);
      const form = (ins) => P((q) => { if (p) poly(q, outline(p, ins)); for (const b of mine) lobePath(q, b, ins); });
      const w = ep === 'stamm' ? 2.2 : ep === 'mittel' ? 1.7 : 1.9;
      return { cid, p, mine, L, cult: state.cults[cid], faith: p ? p.faith / 100 : 0.5, grade: p ? p.grade : 2, outer: form(0), inner: form(far ? w * 1.4 : w), open: new Path2D() };
    });
    // Kasten um alles
    let x0 = -60, y0 = -60, x1 = 60, y1 = 60;
    const add = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
    for (const p of parts) { const lim = rims.get(p), n = 24; for (let k = 0; k <= n; k++) { const a = p.a0 + ((p.a1 - p.a0) * k) / n, r = lim(a) + 4; add(Math.cos(a) * r, Math.sin(a) * r, 4); } }
    for (const b of own) add(b.x, b.y, b.r + 4);
    const pad = 12; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const w = x1 - x0, h = y1 - y0, body = makeCanvas(w * S, h * S), g = body.getContext('2d');
    g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); g.lineJoin = 'round';
    yield;

    // 1. Kontaktschatten und schmaler Lichtsaum, danach die Kanten freigeschnitten
    for (const q of sheets) { castShadow(g, S, q.outer, 0, 0, 9, q.L.paper, 0.9, x0, y0, w, h); castShadow(g, S, q.outer, 1.6, 2.6, 4, pal.shade, 0.6, x0, y0, w, h); }
    const erase = (path) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(path); g.globalCompositeOperation = 'source-over'; };
    for (const q of sheets) erase(q.outer);
    yield;
    // 2. Papierkante, dann der durchleuchtete Bogen mit etwa drei Vierteln Deckung
    for (const q of sheets) {
      const { L } = q;
      g.fillStyle = pal.core; g.fill(q.outer);
      if (ep === 'mittel') { g.strokeStyle = pal.gilt; g.lineWidth = 0.9; g.stroke(q.outer); }
      erase(q.inner);
      const R = q.p ? q.p.r : 70, c = g.createRadialGradient(0, 0, town, 0, 0, R * 1.05);
      c.addColorStop(0, tone(L.sheet, L.warm, 0.34)); c.addColorStop(0.5, L.sheet); c.addColorStop(1, tone(L.sheet, L.deep, 0.6));
      g.save(); g.clip(q.inner); g.globalAlpha = COVER; g.fillStyle = c; g.fillRect(x0, y0, w, h);
      g.globalAlpha = 0.6; g.fillStyle = texture(g, ep === 'stamm' ? 'faser' : ep === 'mittel' ? 'buetten' : 'raster', 0.4); g.fillRect(x0, y0, w, h);
      // dunkler Falz innen an der Kante: der Bogen liegt eine Lage tiefer
      g.globalAlpha = 0.3; g.strokeStyle = L.cut; g.lineWidth = 3.4; g.translate(-0.5, -0.8); g.stroke(q.inner); g.restore(); g.globalAlpha = 1;
      if (ep === 'neu') { g.strokeStyle = rgba(L.cut, 0.75); g.lineWidth = far ? 1.2 : 0.7; g.stroke(q.inner); }
    }
    yield;
    // 3. Straßen bleiben als Schneise frei
    const rs = T.roads.near(s.x + x0, s.y + y0, s.x + x1, s.y + y1), clear = (x, y, d) => { const a = s.x + x, b = s.y + y; for (const r of rs) { if (a < r.x0 - 14 || a > r.x1 + 14 || b < r.y0 - 14 || b > r.y1 + 14) continue; for (const q of r.pts) if ((q[0] - a) ** 2 + (q[1] - b) ** 2 < d * d) return false; } return true; };
    g.save(); g.translate(-s.x, -s.y);
    g.globalCompositeOperation = 'source-atop'; for (const r of rs) { g.save(); g.translate(0.8, 1.1); g.fillStyle = rgba(pal.shade, 0.5); g.fill(r.laneRim); g.restore(); g.fillStyle = pal.core; g.fill(r.laneRim); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const r of rs) g.fill(r.lane);
    g.restore(); g.globalCompositeOperation = 'source-over';

    // 4. Stanzen
    const spots = [], lane = T.roads.w + 3, K = far ? 1.55 : 1;
    for (const q of sheets) {
      const { p, L, cult, faith, grade, open } = q, shut = new Path2D();
      const free = (x, y, z) => clear(x, y, lane + z * 1.5) && !lobes.some((b) => Math.hypot(b.x - x, b.y - y) < b.r * (b.cid === q.cid ? 0.86 : 1.04) + z);
      const edge = grade === 3 ? 19 : 12.5, dense = [0.2, 0.6, 0.97, 1][grade];
      const wide = (a, r) => !multi || Math.min(mod(a - p.a0, TAU), mod(p.a1 - a, TAU)) * r;
      if (p) {
        const lim = rims.get(p); let n = 0;
        eachHole(cult, town - 2, p.r * 1.12, (f, r, a, z, o) => {
          n++;
          if (r > lim(a) - edge * (far ? 1.25 : 1)) return;
          if (multi && (sectorAt(parts, a) !== p || wide(a, r) < 9 * K)) return;
          const x = Math.cos(a) * r, y = Math.sin(a) * r, u = z * (0.7 + 0.36 * faith);
          if (!free(x, y, u) || T.sheetAt(s.x + x + u, s.y + y + u) !== T.sheetAt(s.x + x - u, s.y + y - u)) return;
          const on = holeNoise(s.id + q.cid, n, 1) < dense;
          hole(on ? open : shut, f, x, y, u, a + o);
          if (on && !far && holeNoise(s.id, n, 2) < 0.06) spots.push(s.x + x, s.y + y);
        }, K);
        // Randkranz: schwach = Lücken, fest = feine Perforation, geweiht = geschlossener, kräftiger Kranz
        const along = (ins, gap, size, keep) => { let i = 0; for (let a = p.a0 + (multi ? 0.05 : 0); a < p.a1 - (multi ? 0.03 : 0.02); i++) { const r = lim(a) - ins, x = Math.cos(a) * r, y = Math.sin(a) * r; if (keep(i) && (!multi || wide(a, r) > 4) && free(x, y, size)) hole(open, 'punkt', x, y, size, 0); a += gap / r; } };
        if (p.holy) along(6.2, far ? 9.5 : 7.4, far ? 3.1 : 2.4, () => true);
        else if (grade >= 2) along(5.6, far ? 11 : 7.2, far ? 1.9 : 1.25, () => true);
        else if (grade === 1) along(5.6, far ? 11 : 7.2, far ? 1.7 : 1.1, (i) => i % 7 < 4);
        if (grade === 3) along(12.6, far ? 8 : 4.6, far ? 1.2 : 0.8, () => true);
      }
      for (const b of q.mine) for (let a = 0; a < TAU; a += (far ? 11 : 7) / b.r) { const x = b.x + Math.cos(a) * (b.r - 5.4), y = b.y + Math.sin(a) * (b.r - 5.4); if (Math.hypot(x, y) > town && clear(x, y, lane + 1)) hole(open, 'punkt', x, y, far ? 1.9 : 1.35, 0); }
      g.strokeStyle = rgba(L.cut, 0.32); g.lineWidth = 0.8; g.stroke(shut);   // nur geprägt
      g.strokeStyle = rgba(L.cut, 0.5); g.lineWidth = far ? 1.5 : 0.9; g.stroke(open); g.save(); g.translate(-0.75, -1.1); g.fillStyle = L.cut; g.fill(open); g.restore();
      g.fillStyle = tone(L.core, '#ffffff', faith * 0.5); g.fill(open);
      // zugeklebte Stellen bei schwachem Glauben
      if (p && grade < 2) for (let k = 0; k < (grade ? 2 : 5); k++) {
        const a = p.a0 + (p.a1 - p.a0) * (0.12 + 0.76 * hash2(s.id + q.cid, k, 21)), r = town + 6 + (rims.get(p)(a) - town - 20) * hash2(s.id + q.cid, k, 22), x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (r < town || !clear(x, y, lane + 10)) continue;
        g.save(); g.translate(x, y); g.rotate(a + 0.6 * (hash2(k, s.id, 23) - 0.5)); const u = 11 + 7 * hash2(k, s.id, 24), v = 5.5 + 3 * hash2(k, s.id, 25);
        g.fillStyle = rgba(pal.shade, 0.35); g.fillRect(-u + 1.2, -v + 1.8, u * 2, v * 2); g.fillStyle = pal.land1; g.fillRect(-u, -v, u * 2, v * 2); g.fillStyle = texture(g, ep === 'neu' ? 'zeitung' : 'faser', 0.3); g.fillRect(-u, -v, u * 2, v * 2);
        g.fillStyle = WEAR.tape; for (const d of [-1, 1]) g.fillRect(d * u - 2.2, -v * 0.6, 4.4, v * 1.2); g.restore();
      }
      yield;
    }
    // Ketzerei: das Papier reißt quer durch den Sektor
    for (const p of parts) if (p.tear) {
      const a = (p.a0 + p.a1) / 2, c = Math.cos(a), q = Math.sin(a), up = [], dn = [], len = rims.get(p)(a) - town + 6;
      for (let k = 0; k <= 16; k++) { const r = town - 8 + (k / 16) * len, d = (hash2(s.id, k, 6) - 0.5) * 11, z = Math.sin((k / 16) * Math.PI) * 5; up.push([c * r - q * (d + z), q * r + c * (d + z)]); dn.unshift([c * r - q * (d - z), q * r + c * (d - z)]); }
      const tear = P((t) => poly(t, [...up, ...dn])); g.strokeStyle = pal.core; g.lineWidth = 5; g.stroke(tear); g.fillStyle = pal.shade; g.fill(tear);
    }
    // Seuche: Stockflecken fressen das Papier
    if (info.plague) for (let k = 0; k < 20; k++) {
      const a = hash2(s.id, k, 8) * TAU, r = town + Math.sqrt(hash2(s.id, k, 9)) * 50, z = 2.5 + hash2(s.id, k, 11) * 5.5, x = Math.cos(a) * r, y = Math.sin(a) * r;
      const rot = (q) => P((p) => poly(p, Array.from({ length: 9 }, (_, i) => { const b = (i / 9) * TAU, d = q * (0.7 + hash2(k, i, 12) * 0.5); return [x + Math.cos(b) * d, y + Math.sin(b) * d]; })));
      g.fillStyle = rgba('#4d5a2c', 0.4); g.fill(rot(z * 1.9)); g.fillStyle = '#a9b06a'; g.fill(rot(z * 1.18)); g.fillStyle = '#2a2f22'; g.fill(rot(z));
    }
    // 5. Lichtbild für die Nacht: weicher Hof und Schein der Löcher, klein und billig
    const LS = LIGHT_SCALE, m = 30, light = makeCanvas((w + m * 2) * LS, (h + m * 2) * LS), l = light.getContext('2d'), off = 4000;
    l.setTransform(LS, 0, 0, LS, (m - x0) * LS, (m - y0) * LS);
    const cast = (path, blur, col, a) => { shadow(l, LS, off, 0, blur, col, a); l.save(); l.translate(-off, 0); l.fillStyle = '#000'; l.fill(path); l.restore(); noShadow(l); };
    for (const q of sheets) cast(q.outer, 34, q.L.deep, 0.5 + 0.35 * q.faith);
    l.globalCompositeOperation = 'destination-out'; l.fillStyle = 'rgba(0,0,0,0.86)'; for (const q of sheets) l.fill(q.outer); l.globalCompositeOperation = 'source-over';
    for (const q of sheets) cast(q.open, 7, q.L.deep, 0.25 + 0.45 * q.faith);

    const key = `${s.id}:${lod}`, old = this.patch(s.id, lod); if (old && !quiet) this.stain(old);
    const patch = { sig: info.sig, body, light, m, at: now, used: now, x: s.x + x0, y: s.y + y0, w, h, ox: s.x, oy: s.y, r: info.r, town, spots, sheets: sheets.map((q) => ({ inner: q.inner, open: q.open, L: q.L, faith: q.faith })), faith: parts.length ? parts[0].faith : 0 };
    this.patches.delete(key); this.patches.set(key, patch);
    let sum = 0; for (const p of this.patches.values()) sum += p.body.width * p.body.height;
    for (const [k, p] of [...this.patches].sort((a, b) => a[1].used - b[1].used)) { if (sum < this.limit || now - p.used < 2) break; if (k.endsWith(':0')) continue; sum -= p.body.width * p.body.height; this.patches.delete(k); p.body.width = p.body.height = 0; }
    if (!quiet) this.stain(patch);
  }

  // In Weltkoordinaten. Fehlt die passende Detailstufe noch, hilft eine andere aus.
  patch(id, lod) { for (const l of [lod, 1, 0, 2]) { const p = this.patches.get(`${id}:${l}`); if (p) return p; } }

  // Reicht das Gebiet eines Orts samt Lichthof in den Ausschnitt v? Lichtinseln ferner Heiligtümer ragen weit hinaus
  hits(id, lod, v) { const p = this.patch(id, lod); return !!p && p.x - p.m < v.x1 && p.x + p.w + p.m > v.x0 && p.y - p.m < v.y1 && p.y + p.h + p.m > v.y0; }

  // Gebiete ins Standbild; night 0 oder 1
  draw(ctx, state, list, lod, night, now) {
    const pal = this.T.pal;
    for (const s of list) {
      const p = this.patch(s.id, lod);
      if (p) {
        p.used = now;
        ctx.drawImage(p.body, p.x, p.y, p.w, p.h);
        if (night) {
          ctx.save(); ctx.translate(p.ox, p.oy);
          for (const q of p.sheets) { const c = ctx.createRadialGradient(0, 0, p.town * 0.6, 0, 0, p.r * 1.05), d = tone(q.L.dark, pal.night, 0.35); c.addColorStop(0, rgba(d, 0.4)); c.addColorStop(0.45, rgba(d, 0.66)); c.addColorStop(1, rgba(d, 0.84)); ctx.fillStyle = c; ctx.fill(q.inner); }
          ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(p.light, p.x - p.ox - p.m, p.y - p.oy - p.m, p.w + p.m * 2, p.h + p.m * 2); ctx.globalCompositeOperation = 'source-over';
          for (const q of p.sheets) { ctx.fillStyle = tone(q.L.warm, q.L.core, 0.35 + q.faith * 0.6); ctx.fill(q.open); }
          ctx.restore();
        }
      }
      this.ring(ctx, state, s, lod, night);
    }
  }

  // ---------- Gestanzter Anteilsring um den Ortsplatz ----------
  ringSig(state, s) { return shareSlots(s, 36).join('|') + '~' + heartCults(state, s.id).map((c) => c.id).join() + '~' + (veilOf(state, s) ?? ''); }
  ring(ctx, state, s, lod, night) {
    const n = lod ? 36 : 24, slots = shareSlots(s, n); if (!slots.length) return;
    const pal = this.T.pal, ep = this.T.epoch, r0 = TOWN_RADIUS[s.size] + (ep === 'neu' ? 9.5 : 8.5), wide = lod ? 8.6 : 12.5, r1 = r0 + wide, gap = lod ? 0.9 : 1.1;
    const hearts = heartCults(state, s.id);
    ctx.save(); ctx.translate(s.x, s.y);
    const band = (a, b) => P((p) => { p.arc(0, 0, b, 0, TAU); p.moveTo(a, 0); p.arc(0, 0, a, 0, TAU, true); });
    ctx.fillStyle = rgba(pal.shade, night ? 0.5 : 0.35); ctx.save(); ctx.translate(1.3, 2); ctx.fill(band(r0 - 2, r1 + 2.4)); ctx.restore();
    ctx.fillStyle = night ? tone(pal.paper, pal.night, 0.45) : pal.core; ctx.fill(band(r0 - 2, r1 + 2.2));
    ctx.fillStyle = tone(pal.shade, pal.night, 0.4); ctx.fill(band(r0 - 0.8, r1 + 0.8));
    // Felder ab oben im Uhrzeigersinn: größter Kult zuerst, Ungebundene in Papierweiß
    let k = 0; const u = TAU / n;
    for (const [cid, f] of slots) {
      const p = new Path2D(), L = cid === null ? null : cultLight(state.cults[cid].color);
      for (let i = 0; i < f; i++, k++) { const a = -Math.PI / 2 + k * u, d0 = gap / r0, d1 = gap / r1; p.moveTo(Math.cos(a + d0) * r0, Math.sin(a + d0) * r0); p.arc(0, 0, r1, a + d1, a + u - d1); p.arc(0, 0, r0, a + u - d0, a + d0, true); p.closePath(); }
      ctx.fillStyle = L ? tone(L.color, L.core, night ? 0.3 : 0.12) : night ? tone(pal.paper, pal.night, 0.4) : '#fffdf5'; ctx.fill(p);
    }
    // Herzort: zweiter, gezackter Kranz außen
    hearts.forEach((c, i) => { const L = cultLight(c.color), r = r1 + 6.5 + i * 5, m = Math.round((TAU * r) / 9), p = new Path2D(); for (let q = 0; q < m; q++) hole(p, 'dreieck', Math.cos((q / m) * TAU) * r, Math.sin((q / m) * TAU) * r, lod ? 2.1 : 2.8, (q / m) * TAU); ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.strokeStyle = L.cut; ctx.stroke(p); ctx.fillStyle = L.core; ctx.fill(p); });
    ctx.restore();
  }
  bytes() { let n = 0; for (const p of this.patches.values()) n += p.body.width * p.body.height + p.light.width * p.light.height; return n * 4; }
  free() { this.job = null; for (const p of this.patches.values()) p.body.width = p.body.height = 0; this.patches.clear(); this.info.clear(); this.dirty.length = 0; }
}
