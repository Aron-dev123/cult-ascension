// Wunder und Fähigkeiten: Kosten, Abklingzeit, Wirkung.
import { POWERS } from './config.js';
import { unaffiliated, addFollowers, logMsg } from './state.js';
import { destroyBuilding } from './buildings.js';
import { convertWanderer } from './actions.js';

export const POWER_IDS = ['vision', 'zeichen', 'zorn'];

export function cooldownLeft(state, cult, id) {
  return Math.max(0, (cult.cd[id] || 0) - state.time);
}

export function canUse(state, cid, id) {
  const cult = state.cults[cid];
  const p = POWERS[id];
  if (cult.tier < p.tier) return { ok: false, reason: 'Stufe zu niedrig' };
  if (cult.leader.dead > 0) return { ok: false, reason: 'Du bist tot' };
  if (cooldownLeft(state, cult, id) > 0) return { ok: false, reason: 'Lädt noch' };
  if (cult.influence < p.cost) return { ok: false, reason: 'Zu wenig Einfluss' };
  return { ok: true };
}

export function inRange(cult, id, x, y) {
  const r = POWERS[id].range;
  return !r || Math.hypot(cult.leader.x - x, cult.leader.y - y) <= r;
}

// Zuschauer: eigene Anhänger im Umkreis verstärken das Wunder und beten an.
function spectate(state, cid, x, y) {
  let n = 0;
  for (const s of state.settlements) {
    if (Math.hypot(s.x - x, s.y - y) > POWERS.spectatorRange || !s.f[cid]) continue;
    n += s.f[cid];
    s.faith[cid] = Math.min(100, s.faith[cid] + POWERS.worshipFaith);
  }
  return n >= POWERS.spectatorMin ? POWERS.spectatorMult : 1;
}

function convertIn(state, cid, s, freeRate, stealRate, faithBelow = 50) {
  const free = unaffiliated(s);
  let gained = free * freeRate;
  if (gained > 0) addFollowers(s, cid, gained);
  for (const k in s.f) {
    if (+k === cid || (state.cults[cid].pacts[k] || 0) > state.time) continue;
    if ((s.faith[k] ?? 50) >= faithBelow) continue;
    const steal = s.f[k] * stealRate;
    if (steal <= 0) continue;
    s.f[k] -= steal; addFollowers(s, cid, steal); gained += steal;
  }
  state.cults[cid].stats.converted += gained;
  if (gained >= 0.5) state.fx.push({ type: 'convert', x: s.x, y: s.y, cid, n: gained });
  return gained;
}

// target: {x, y} für Zeichen, {x, y} nahe Gebäude/Ort für Zorn. Rückgabe: Erfolg.
export function usePower(state, cid, id, target = null) {
  const check = canUse(state, cid, id);
  if (!check.ok) return false;
  const cult = state.cults[cid];
  const L = cult.leader;
  const p = POWERS[id];
  let x = L.x, y = L.y;
  if (target) { x = target.x; y = target.y; }
  if (!inRange(cult, id, x, y)) return false;
  let gained = 0, mult = 1;

  if (id === 'vision') {
    mult = spectate(state, cid, x, y);
    for (const s of state.settlements) {
      if (Math.hypot(s.x - x, s.y - y) > p.radius) continue;
      gained += convertIn(state, cid, s, p.convert * mult, 0);
      if (s.f[cid]) s.faith[cid] = Math.min(100, s.faith[cid] + p.faith);
    }
    for (const w of state.wanderers) if (w.cid === null && Math.hypot(w.x - x, w.y - y) <= p.radius) convertWanderer(state, cid, w);
  } else if (id === 'zeichen') {
    mult = spectate(state, cid, x, y);
    for (const s of state.settlements) {
      if (Math.hypot(s.x - x, s.y - y) > p.radius) continue;
      const healed = s.plague > 0;
      s.plague = 0;
      gained += convertIn(state, cid, s, p.convert * mult * (healed ? 2 : 1), p.steal * mult);
      if (s.f[cid]) s.faith[cid] = Math.min(100, s.faith[cid] + p.faith);
      if (healed && cid === 0) logMsg(state, `${s.name} ist geheilt. Die Menschen jubeln dir zu!`, 'good');
    }
  } else if (id === 'zorn') {
    const b = state.buildings
      .filter((o) => o.cid !== cid && !((cult.pacts[o.cid] || 0) > state.time))
      .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
    if (b && Math.hypot(b.x - x, b.y - y) <= p.radius) {
      destroyBuilding(state, b, cid);
    } else {
      const s = zornSettlement(state, cid, x, y);
      if (!s) return false;
      mult = spectate(state, cid, s.x, s.y);
      gained = convertIn(state, cid, s, 0, p.steal * mult, 101);
    }
  }
  cult.influence -= p.cost;
  cult.cd[id] = state.time + p.cd;
  state.fx.push({ type: 'power', id, x, y, cid, radius: p.radius, gained, boosted: mult > 1 });
  return true;
}

// Ort im Zorn-Radius mit fremden (nicht verbündeten) Anhängern
function zornSettlement(state, cid, x, y) {
  const cult = state.cults[cid];
  return state.settlements
    .filter((o) => Math.hypot(o.x - x, o.y - y) <= POWERS.zorn.radius + 20 &&
      Object.keys(o.f).some((k) => +k !== cid && o.f[k] >= 1 && !((cult.pacts[k] || 0) > state.time)))
    .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0] || null;
}
