// Bauen: welcher Typ fehlt, wo bringt er am meisten, wann lohnt der Ausbau?
import { BUILD } from '../config.js';
import { unaffiliated, dist } from '../state.js';
import { BUILDING_TYPES, build, canBuild, buildCost, upgrade, upgradeCost, isDone, isUnlocked, buildingStats } from '../buildings.js';
import { like, keepOfferings } from './mind.js';

// Wie viele Gebäude je Typ zu dieser Größe passen (vor der Vorliebe)
const NEED = {
  altar: (c, V) => 0.6 + V.places * 0.4,
  tempel: (c) => 0.8 + c.followers / 85,
  statue: (c) => 0.2 + c.followers / 130,
  herberge: (c) => c.followers / 190,
  heilhaus: (c) => c.followers / 230,
  warte: (c, V) => c.followers / 260 + (V.throne ? 0.6 : 0),
  speicher: (c) => (c.net.length >= 2 ? 0.7 + c.net.length / 12 : 0),
  schule: (c) => c.followers / 260,
};

// Was ein Ort von diesem Gebäude hätte. me = eigene Anhänger dort
const VALUE = {
  altar: (s, me, faith) => me * (1.3 - faith / 100) + unaffiliated(s) * 0.15,
  tempel: (s, me, faith) => unaffiliated(s) + me * (1 - faith / 100) * 0.7,
  statue: (s, me) => me,
  herberge: (s, me) => 12 + me * 0.4,
  heilhaus: (s, me) => me + (s.plague > 0 ? 20 : 0),
  warte: (s, me) => me,
  speicher: (s, me, faith) => me * (faith / 100),
  schule: (s, me, faith, c) => me * 0.3 + (c.disciples.some((d) => d.sid === s.id) ? 60 : 0),
};

const RING = Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i * 1.05 + 0.3), y: Math.sin(i * 1.05 + 0.3) }));

// Bester erlaubter Platz: Ring um die eigenen Orte und Kraftorte in der Nähe. null = nirgends
export function bestSite(state, c, type, V) {
  const need = state.settlements.map((s) => {
    const me = s.f[c.id] || 0;
    let v = VALUE[type](s, me, s.faith[c.id] ?? 50, c);
    if (me < 1 && type !== 'herberge') v *= 0.3;
    for (const b of state.buildings) {
      if (b.cid !== c.id || b.type !== type) continue;
      const st = buildingStats(b), d = dist(b, s);
      if (d < st.radius) v /= 1 + 2.5 * (1 - d / st.radius) * st.mult;
    }
    return v;
  });
  const worth = (x, y, m) => {
    const R = BUILD[type].radius;
    let v = 0;
    state.settlements.forEach((s, i) => { const d = Math.hypot(s.x - x, s.y - y); if (d < R) v += (1 - d / R) * need[i]; });
    return v * m;
  };
  const spots = [];
  const add = (p, r, m) => { for (const a of RING) { const x = p.x + a.x * r, y = p.y + a.y * r; spots.push({ x, y, v: worth(x, y, m) }); } };
  const places = [...V.own].sort((a, b) => need[b.id] - need[a.id]).slice(0, 4);
  for (const s of places) add(s, 78, 1);
  for (const k of state.kraftorte) if (V.own.some((s) => dist(s, k) < BUILD.supportRange)) add(k, 52, BUILD.kraftortMult);
  spots.sort((a, b) => b.v - a.v);
  for (const p of spots.slice(0, 14)) if (p.v > 0 && canBuild(state, c.id, type, p.x, p.y).ok) return p;
  return null;
}

// Der Spiegel baut, was der führende Kult hat.
function wanted(state, c, P, V, type) {
  const count = (cid) => state.buildings.reduce((n, b) => n + (b.cid === cid && b.type === type ? 1 : 0), 0);
  const have = count(c.id);
  if (P.copy && V.top) return Math.min(count(V.top.id) + 0.4, NEED[type](c, V) * 1.6 + 0.6) - have;
  return NEED[type](c, V) * like(P.buildings, type) * P.build - have;
}

export function tryBuild(state, c, P, V) {
  const m = V.mem, keep = keepOfferings(V);
  if (c.offerings < BUILD.altar.cost * 0.6) return;
  m.nope ||= {};
  if (!m.wish || (m.nope[m.wish] || 0) > state.time) {
    let best = null, bv = 0.2;
    for (const type of BUILDING_TYPES) {
      if (!isUnlocked(c, 'buildings', type) || (m.nope[type] || 0) > state.time) continue;
      // Bei vollen Kassen darf es immer noch eines mehr sein
      const v = wanted(state, c, P, V, type) + Math.max(0, (c.offerings - keep) / buildCost(state, c.id, type) - 2.5) * 0.4 * like(P.buildings, type);
      if (v > bv) { bv = v; best = type; }
    }
    m.wish = best;
  }
  if (m.wish) {
    if (c.offerings < buildCost(state, c.id, m.wish) + keep) return;
    const p = bestSite(state, c, m.wish, V);
    if (p) build(state, c.id, m.wish, p.x, p.y);
    else m.nope[m.wish] = state.time + 60;
    m.wish = null;
    return;
  }
  // Alles da: Überschuss in den Ausbau
  let best = null, bv = 0;
  for (const b of state.buildings) {
    if (b.cid !== c.id || !isDone(state, b)) continue;
    const cost = upgradeCost(b, state);
    if (cost === null || c.offerings < cost + keep + 25 / P.build) continue;
    const v = (like(P.buildings, b.type) * (b.kraft ? 1.4 : 1)) / cost;
    if (v > bv) { bv = v; best = b; }
  }
  if (best) upgrade(state, c.id, best);
}
