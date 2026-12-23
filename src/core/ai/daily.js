// Nebenbei, ohne dass der Anführer dafür laufen muss: Jünger, Feste, Feuer, Senden, Pakte.
import { AI, DIPLO, DOCTRINE, EPOCH_RULES, EVENTS } from '../config.js';
import { rand, chance } from '../rng.js';
import { unaffiliated, logMsg, dist } from '../state.js';
import { preachPlan } from '../actions.js';
import { sendDisciple } from '../disciples.js';
import { holdFeast, canFeast, stealFactor } from '../doctrine.js';
import { lightFire, canLightFire, isDark, broadcast, canBroadcast } from '../epochrules.js';
import { hasPact, makePact, acceptChance, canPropose } from '../diplomacy.js';
import { keepOfferings, keepInfluence } from './mind.js';

// ---------- Jünger ----------

// Wie gut passt diese Begabung an diesen Ort?
export function aideValue(state, c, trait, s, V) {
  const me = s.f[c.id] || 0, faith = s.faith[c.id] ?? 50, free = unaffiliated(s);
  // Unter schwachem Glauben laufen Jünger über
  if (me >= 1 && faith < 32 && trait !== 'heiler') return 0;
  switch (trait) {
    case 'redner': return me >= 1 ? free + me * 0.2 : free * 0.7;
    case 'heiler': return me * (1.4 - faith / 100) + (s.plague > 0 ? me * 0.5 : 0);
    case 'waechter': {
      let foes = 0;
      for (const o of state.cults) if (V.may[o.id] && dist(o.leader, s) < 700) foes++;
      return me * (0.6 + 0.4 * foes);
    }
    case 'baumeister': return me * 0.2 + 20 * state.buildings.filter((b) => b.cid === c.id && dist(b, s) < 300).length;
    case 'spaeher': return me >= 3 && V.top ? 60 / (1 + dist(s, V.top.leader) / 700) : 0;
    case 'haendler': return me >= 5 ? me * (faith / 100) : 0;
    case 'verfuehrer': {
      let n = 0;
      for (const k in s.f) if (V.may[k]) n += s.f[k] * stealFactor(state, s, +k, c.id);
      return n;
    }
    default: return me;
  }
}

// Wächter (oder wer da ist) an den Thron, die übrigen dorthin, wo ihre Begabung am meisten bringt
export function tryDisciples(state, c, P, V) {
  const m = V.mem;
  if (V.throne && c.rise && !c.disciples.some((d) => d.bid === V.throne.id)) {
    const d = c.disciples.find((o) => o.trait === 'waechter') || c.disciples.find((o) => !['heiler', 'haendler'].includes(o.trait)) || c.disciples[0];
    if (d) { sendDisciple(state, c.id, d.id, V.throne.id); return; }
  }
  const idle = c.disciples.find((d) => d.sid === null && d.bid === null);
  if (!idle && state.time < (m.sendAt || 0)) return;
  if (!idle) m.sendAt = state.time + 45;
  for (const d of idle ? [idle] : c.disciples) {
    if (d.moving || d.bid !== null) continue;
    let best = null, bv = 0;
    for (const s of state.settlements) {
      if (c.disciples.some((o) => o !== d && o.sid === s.id)) continue;
      const v = aideValue(state, c, d.trait, s, V) * (d.sid === s.id ? 1.5 : 1);
      if (v > bv) { bv = v; best = s; }
    }
    if (best && best.id !== d.sid) { sendDisciple(state, c.id, d.id, best.id); return; }
  }
}

// ---------- Fest, Nachtfeuer, Sendung ----------

export function tryFeast(state, c, P, V) {
  if (c.doctrine !== 'fest' || state.time < (V.mem.feastAt || 0) || c.offerings < DOCTRINE.feast.cost + keepOfferings(V)) return;
  const s = V.own.find((o) => o.f[c.id] >= 14 && canFeast(state, c.id, o.id).ok
    && (o.faith[c.id] < 40 + 14 * P.generous || (o.fatigue[c.id] || 0) > 2 || (P.generous > 1 && unaffiliated(o) > 25)));
  // Je größer die Gemeinde, desto öfter: So bleibt auch zum Bauen etwas übrig
  if (s && holdFeast(state, c.id, s.id).ok) V.mem.feastAt = state.time + Math.max(20, AI.feastEvery / c.followers / P.generous);
}

export function tryFires(state, c, P, V) {
  if (state.epoch !== 'stamm' || c.offerings < EPOCH_RULES.fireCost * 2 + keepOfferings(V)) return;
  const s = V.own.find((o) => o.f[c.id] >= 14 && o.faith[c.id] < 70 && isDark(state, o, c.id) && canLightFire(state, c.id, o.id).ok);
  if (s) lightFire(state, c.id, s.id);
}

// Senden, solange der Skandal es verträgt. Harte Naturen gehen näher an die Kante.
export function tryBroadcast(state, c, P, V) {
  if (state.epoch !== 'neu' || (c.cd.senden || 0) > state.time) return;
  const trend = state.trend > state.time;
  if (!trend && c.scandal > (P.mood === 'hart' ? 72 : P.mood === 'schlau' ? 58 : 45)) return;
  let best = null, bv = trend ? 0.4 : 0.9;
  for (const s of state.settlements) {
    if ((s.f[c.id] || 0) < 1 && unaffiliated(s) < 15) continue;
    const plan = preachPlan(state, c.id, s, EPOCH_RULES.broadcastPower * (trend ? EVENTS.trendMult : 1));
    let v = plan.free * P.free;
    for (const k in plan.steals) if (V.may[k]) v += plan.steals[k] * P.steal;
    if (v > bv && canBroadcast(state, c.id, s.id).ok) { bv = v; best = s; }
  }
  if (best) broadcast(state, c.id, best.id);
}

// ---------- Pakte ----------

export function tryDiplomacy(state, c, P, V) {
  const m = V.mem;
  if (state.time < m.pactOffer || P.peace < 0.4 || c.rise) return;
  if (c.influence - keepInfluence(V) < DIPLO.pactCost * 1.5 || !chance(state, 0.05 * P.peace)) return;
  m.pactOffer = state.time + DIPLO.offerGap;
  // Am liebsten mit dem, der am nächsten dran oder am stärksten ist
  let best = null, bv = 0;
  for (const o of state.cults) {
    if (!canPropose(state, c.id, o.id).ok || o.rise || m.grudge === o.id) continue;
    if (o.isPlayer && (state.pactOffer || state.cults.some((k) => (k.ai?.askedYou || -1e9) + AI.offerPause > state.time))) continue;
    const v = (0.4 + rand(state)) * (V.top === o ? 1.5 : 1) / (1 + dist(o.leader, c.leader) / 1500);
    if (v > bv) { bv = v; best = o; }
  }
  if (!best) return;
  c.influence -= canPropose(state, c.id, best.id).cost;
  if (best.isPlayer) {
    m.askedYou = state.time;
    state.pactOffer = { from: c.id, until: state.time + DIPLO.offerTime };
  } else if (!hasPact(state, c.id, best.id) && rand(state) < acceptChance(state, c.id, best.id)) {
    makePact(state, c.id, best.id);
    logMsg(state, `${c.leaderName} und ${best.leaderName} schließen einen Pakt.`, 'info');
  }
}
