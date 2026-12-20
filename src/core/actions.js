// Befehle der Anführer und ihre unmittelbaren Wirkungen.
import { PREACH, LEADER } from './config.js';
import { addFollowers, unaffiliated, nearestSettlement, tierOf } from './state.js';

export function commandMove(state, cid, x, y) {
  const L = state.cults[cid].leader;
  if (L.dead > 0) return;
  L.task = { kind: 'move', x, y };
  L.channel = 0;
}

export function commandPreach(state, cid, sid) {
  const L = state.cults[cid].leader;
  if (L.dead > 0 || !canPreachAt(state, cid, sid)) return false;
  L.task = { kind: 'preach', sid };
  L.channel = 0;
  return true;
}

// Pakte verbieten das Predigen in Orten, in denen der Partner die Mehrheit hat.
export function canPreachAt(state, cid, sid) {
  const s = state.settlements[sid];
  const cult = state.cults[cid];
  for (const other of state.cults) {
    if (other.id === cid || !other.alive) continue;
    if ((cult.pacts[other.id] || 0) > state.time && dominantCult(s) === other.id) return false;
  }
  return true;
}

export function dominantCult(s) {
  let best = null, bn = 0;
  for (const k in s.f) if (s.f[k] > bn) { bn = s.f[k]; best = +k; }
  return best;
}

// Ergebnis einer vollendeten Predigt.
export function doPreach(state, cid, s) {
  const cult = state.cults[cid];
  const fatigue = s.fatigue[cid] || 0;
  const mult = tierOf(cult).preach * (cult.preachMult ?? 1) / (1 + fatigue);
  const free = unaffiliated(s);
  let gained = free > 0 ? Math.min(free, Math.max(1, free * PREACH.unaffiliatedRate * mult)) : 0;
  addFollowers(s, cid, gained);

  for (const k in s.f) {
    const other = +k;
    if (other === cid || s.f[k] <= 0) continue;
    if ((cult.pacts[other] || 0) > state.time) continue;
    const steal = s.f[k] * PREACH.stealRate * mult * (1 - (s.faith[k] ?? 50) / 100);
    s.f[k] -= steal;
    s.f[cid] += steal;
    gained += steal;
  }
  s.faith[cid] = Math.min(100, s.faith[cid] + PREACH.faithGain);
  s.fatigue[cid] = fatigue + 1;
  cult.stats.converted += gained;
  state.fx.push({ type: 'preach', x: s.x, y: s.y, cid });
  if (gained >= 0.5) state.fx.push({ type: 'convert', x: s.x, y: s.y, cid, n: gained });
  return gained;
}

export function convertWanderer(state, cid, w) {
  w.cid = cid;
  const home = nearestSettlement(state, w.x, w.y, (s) => (s.f[cid] || 0) >= 1) || nearestSettlement(state, w.x, w.y);
  w.target = home.id;
  state.cults[cid].stats.converted++;
  state.fx.push({ type: 'convert', x: w.x, y: w.y, cid, n: 1 });
}

export const inPreachRange = (L, s) => Math.hypot(L.x - s.x, L.y - s.y) <= LEADER.preachRange;
