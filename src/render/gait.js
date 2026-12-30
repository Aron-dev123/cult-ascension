// Spuren und Zeichen der Anführer und Jünger, klinkt sich über renderer.layers und renderer.fx ein:
//   Lochtritte in Kultform, die kurz nachglühen · Papierboot auf Wasser · Absicht eines Rivalen als kleines Zeichen
//   erschöpft nach dem Duell (mood.weary) · Tod: Figur faltet sich zusammen, Laterne bleibt bis zur Wiederkehr
//   Jünger zeigen bei der Arbeit das Zeichen ihrer Begabung
// Reine Darstellung, schreibt nichts in den Spielstand.
import { cultLight, rgba, tone, LIGHT } from './palette.js';
import { hash2 } from '../core/rng.js';
import { isWater } from '../core/world.js';
import { seesIntent } from '../core/info.js';
import { ICONS } from '../ui/icons.js';
import { bake, piece, P, poly } from './paper.js';
import { hole, patternOf, HOLE_KIND } from './patterns.js';
import { Store } from './figures.js';
import { glow } from './light.js';
import { mood, leaderArt, aideSpot, leaderSpot, placeLeaders, figureScale } from './leaders.js';
import { FX } from './effects.js';
import { land } from './scenery.js';

const store = new Store(1.2e6), once = (key, make) => store.get(key) ?? store.set(key, make());
export const clearGait = () => store.clear();
const STEP = 15, GLOW = 7, MAX = 26;   // Schrittweite, Sekunden bis eine Spur verlischt, Tritte je Anführer
const INTENT = { predigen: 'predigen', abwerben: 'zwietracht', wandern: 'pilger', bauen: 'bauen', wunder: 'wunder', staerken: 'glaube', aufstand: 'aufstand', fund: 'fund', thron: 'thron', erheben: 'thron', stoeren: 'zorn', angriff: 'zorn', heilen: 'heilhaus', geschenk: 'geschenk', duell: 'duell' };

// Kleines Papierschild mit gestanztem Symbol, Spitze unten
const sign = (name, color, night) => once(`z${name}${color}${night ? 1 : 0}`, () => bake(15, 18, 4, (g, S) => {
  const L = cultLight(color), N = (c) => (night ? tone(c, '#1c1838', 0.22) : c), p = P((q) => { q.moveTo(-11, -14); q.lineTo(11, -14); q.lineTo(12, 5); q.lineTo(3.6, 5.6); q.lineTo(0, 12); q.lineTo(-3.6, 5.6); q.lineTo(-12, 5); q.closePath(); });
  piece(g, S, p, N('#fffaf0'), { lift: 1.6, shade: '#2a2342', light: L.deep, edge: 0.9 });
  g.save(); g.translate(-8.4, -13); g.scale(0.525, 0.525); g.fillStyle = N(tone(L.deep, '#1c1430', 0.35)); g.fill(new Path2D(ICONS[name] ?? ICONS.unbekannt), 'evenodd'); g.restore();
}));
const boat = (color, night) => once(`b${color}${night ? 1 : 0}`, () => bake(26, 16, 4, (g, S) => {
  const L = cultLight(color), N = (c) => (night ? tone(c, '#1c1838', 0.4) : c), o = { shade: '#24304a', light: '#ffffff', edge: 0.8 };
  piece(g, S, P((q) => poly(q, [[-22, -5], [-12, 8], [12, 8], [22, -5], [9, 0], [0, -4], [-9, 0]])), N('#fff8ea'), { ...o, lift: 2 });
  piece(g, S, P((q) => poly(q, [[-9, 0], [0, -4], [9, 0], [12, 8], [-12, 8]])), N('#e9dcc4'), { ...o, lift: 0.6 });
  g.fillStyle = N(L.deep); for (let k = -1; k <= 1; k++) { const h = new Path2D(); hole(h, HOLE_KIND[k & 3], k * 6, 4.4, 1.5, 0); g.fill(h); }
}));
const lantern = (color, night) => once(`l${color}${night ? 1 : 0}`, () => bake(10, 15, 4, (g, S) => {
  const L = cultLight(color); piece(g, S, P((q) => poly(q, [[-6.4, -8], [6.4, -8], [5, 9], [-5, 9]])), L.cut, { lift: 1.6, shade: '#2a2342', edge: 0.5, light: L.warm }); g.fillStyle = LIGHT.core; g.fillRect(-3.4, -5.4, 6.8, 11.6);
  const h = new Path2D(); hole(h, 'punkt', 0, 0.4, 2.4, 0); g.fillStyle = L.deep; g.fill(h); g.strokeStyle = L.cut; g.lineWidth = 1.2; g.beginPath(); g.arc(0, -9, 3.2, Math.PI, 0); g.stroke();
}));

export function installGait(renderer) {
  let world = null, was = 0; const walks = new Map(), falls = new Map();
  const see = (v, x, y, m) => x > v.x0 - m && x < v.x1 + m && y > v.y0 - m && y < v.y1 + m;
  // Boot auf offenem Wasser; Brücken tragen zu Fuß (wie afloat in people.js)
  const float = (state, id, p) => { const wet = isWater(state.seed, p.x, p.y) && renderer.terrain.roadDist(p.x, p.y) >= 8; if (wet) mood.afloat.add(id); else mood.afloat.delete(id); return wet; };
  // Tritte sammeln: alle STEP Punkte einer, abwechselnd links und rechts
  function track(state) {
    if (world !== state.seed + state.epoch || state.time < was) { world = state.seed + state.epoch; walks.clear(); falls.clear(); mood.weary.clear(); mood.afloat.clear(); } was = state.time;
    for (const c of state.cults) {
      const F = c.leader, id = c.id; if (!c.alive || F.dead > 0) { walks.delete(id); mood.weary.delete(id); mood.afloat.delete(id); continue; }
      const p = leaderSpot(c); let w = walks.get(id); if (!w) { walks.set(id, (w = { x: p.x, y: p.y, n: 0, list: [] })); float(state, id, p); } const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy);
      if (d >= STEP) {
        const a = Math.atan2(dy, dx), s = w.n++ % 2 ? 1 : -1, wet = float(state, id, p); w.x = p.x; w.y = p.y;
        if (!wet && d <= 120) { w.list.push({ x: p.x - Math.sin(a) * s * 4.4, y: p.y + 13 + Math.cos(a) * s * 3, a, t: state.time }); if (w.list.length > MAX) w.list.shift(); }
      }
      while (w.list.length && state.time - w.list[0].t > GLOW) w.list.shift();
      if ((c.duelReady || 0) > state.time && c.tier >= 2) mood.weary.add(id); else mood.weary.delete(id);
    }
  }
  renderer.layers.ground.push(function tritte(c, state, info) {
    placeLeaders(state, info.t, info.zoom); track(state); if (info.level === 'weit') return;
    for (const cult of state.cults) {
      const w = walks.get(cult.id); if (!w?.list.length) continue; const L = cultLight(cult.color), kind = HOLE_KIND[patternOf(cult)], fresh = new Path2D(), old = new Path2D(), edge = new Path2D();
      for (const p of w.list) { if (!see(info.view, p.x, p.y, 10)) continue; const u = (state.time - p.t) / GLOW, s = 3.5 * (1 - u * 0.35); hole(edge, kind, p.x - 0.5, p.y - 0.7, s * 1.16, p.a); hole(u < 0.45 ? fresh : old, kind, p.x, p.y, s, p.a); }
      c.globalAlpha = 0.55; c.fillStyle = L.cut; c.fill(edge); c.globalAlpha = 0.5; c.fillStyle = L.paper; c.fill(old); c.globalAlpha = 1; c.fillStyle = L.core; c.fill(fresh);
    }
    c.globalAlpha = 1;
  });
  renderer.layers.live.push(function zeichen(c, state, info) {
    const { t, zoom: z, view: v } = info, n = info.night > 0.5, k = figureScale(z), wave = (f, a = 0) => (land.calm ? 0 : Math.sin(t * f + a));   // „Weniger Bewegung“: nichts wippt
    for (const cult of state.cults) {
      const F = cult.leader, dead = !cult.alive || F.dead > 0, f = dead ? falls.get(cult.id) : null, { x, y } = f ?? leaderSpot(cult), id = cult.id; if (!see(v, x, y, 60)) continue;
      if (dead) { // Die Figur faltet sich, dann hängt am Ort des Falls die Laterne; ein erloschener Kult kehrt nicht wieder
        const age = f ? t - f.t : 9, u = age / 0.75;
        if (u < 1) { c.save(); c.translate(x, y + 13 * k); c.rotate(u * 0.5); c.scale((F.face < 0 ? -k : k) * (1 + u * 0.3), k * Math.max(0.03, 1 - u * u)); leaderArt(state.epoch, cult).put(c, 0, -13); c.restore(); }
        if (!cult.alive) continue;
        c.globalAlpha = Math.min(1, age * 1.6); c.globalCompositeOperation = 'lighter'; glow(c, x, y + 4, 40 + wave(5) * 2, cultLight(cult.color).paper, 0.4 + info.night * 0.3); c.globalCompositeOperation = 'source-over'; lantern(cult.color, n).put(c, x, y + 4, k); c.globalAlpha = 1; continue;
      }
      if (mood.afloat.has(id) && z > 0.3) {
        const r = wave(1.9, id); c.save(); c.translate(x, y + 12 * k); c.rotate(r * 0.06); c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, 8 * k, (24 + r) * k, 4.6 * k, 0, 0.2, Math.PI - 0.2); c.stroke(); boat(cult.color, n).put(c, 0, 0, k); c.restore();
      }
      // Absicht: nur, wenn Warte oder Späher sie verraten
      const name = !cult.isPlayer && INTENT[cult.ai?.intent?.kind];
      if (name && seesIntent(state, 0, id)) { const R = [30, 32, 40, 52][Math.min(3, cult.tier || 0)] * k, s = Math.max(1, 0.62 / z); sign(name, cult.color, n).put(c, x, y - R - 12 * s + wave(2.2, id) * 1.6, s); }
    }
    // Jünger bei der Arbeit: Alle paar Sekunden steigt das Zeichen ihrer Begabung auf (bei „Weniger Bewegung“ erscheint es nur)
    if (info.level !== 'weit' && !info.lowFx) for (const cult of state.cults) for (const [i, d] of (cult.disciples || []).entries()) {
      if (d.moving || (d.sid === null && d.bid === null) || d.x == null || !see(v, d.x, d.y, 30)) continue;
      const u = ((t + hash2(d.id ?? 0, 3, 3) * 5) % 5) / 1.7, p = aideSpot(cult, d, i, z); if (u >= 1) continue;
      c.globalAlpha = Math.min(1, u * 5, (1 - u) * 3); sign(d.trait, cult.color, n).put(c, p.x, p.y - 30 - (land.calm ? 0.5 : u) * 14, 0.8 * Math.max(1, 0.6 / z)); c.globalAlpha = 1;
    }
  });
  // Fall merken: Ort und Zeit für Faltung und Laterne
  const base = renderer.fx.death ?? FX.death; renderer.fx.death = function (F, e, at, cult, state) { const p = cult ? leaderSpot(cult, at) : at; base.call(this, F, e, p, cult, state); falls.set(e.cid, { x: p.x, y: p.y, t: renderer.t ?? 0 }); };
}
