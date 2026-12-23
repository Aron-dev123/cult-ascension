// Wunder: Für jedes der acht das beste Ziel und wie sehr es sich lohnt (1 = seinen Preis wert).
import { POWERS, BUILD, HOLY, RISE, AI } from '../config.js';
import { unaffiliated, dist } from '../state.js';
import { usePower, canUse, inRange, aim, powerCost } from '../powers.js';
import { roadPoint } from '../world.js';
import { throneShaken, throneOf } from '../rise.js';
import { like, netLoss, keepInfluence, warnPlayer } from './mind.js';

export const ATTACKS = ['zorn', 'zwietracht', 'wegbruch'];
const PRICE = { altar: 0.35, tempel: 1, statue: 0.8, herberge: 0.7, heilhaus: 0.6, warte: 0.9, speicher: 0.7, schule: 1.1 };

const foesAt = (s, V, cid) => { let n = 0, best = null; for (const k in s.f) if (+k !== cid && V.may[k]) { n += s.f[k]; if (best === null || s.f[k] > s.f[best]) best = +k; } return { n, best }; };
const better = (best, o) => (o && o.v > (best?.v ?? 0) ? o : best);

// Jede Funktion: (state, c, P, V) => { v, x, y, sid?, cid? } oder null
export const AIMS = {
  vision(state, c, P, V) {
    let gain = 0, lift = 0;
    for (const s of state.settlements) {
      if (dist(c.leader, s) > POWERS.vision.radius) continue;
      gain += unaffiliated(s) * POWERS.vision.convert * 1.3;
      const me = s.f[c.id] || 0;
      if (me > 3) lift += me * Math.max(0, 65 - s.faith[c.id]) / 65;
    }
    for (const w of state.wanderers) if (w.cid === null && dist(w, c.leader) <= POWERS.vision.radius) gain += 1;
    return { v: gain / 4.5 + (lift * P.care) / 30, x: c.leader.x, y: c.leader.y };
  },

  fuelle(state, c, P, V) {
    let best = null;
    for (const s of V.own) {
      if (!inRange(c, 'fuelle', s.x, s.y) || s.bounty > state.time) continue;
      const v = ((s.f[c.id] * s.faith[c.id]) / 100 / 42) * (0.6 + 0.4 * P.generous) * (c.offerings > 300 ? 0.5 : 1);
      best = better(best, { v, x: s.x, y: s.y, sid: s.id });
    }
    return best;
  },

  // Schutz, wenn jemand im eigenen großen Ort wirbt oder der Glaube zu kippen droht
  schleier(state, c, P, V) {
    let best = null;
    for (const s of V.own) {
      const me = s.f[c.id];
      if (me < 20 || !inRange(c, 'schleier', s.x, s.y) || s.veil?.until > state.time) continue;
      let threat = s.faith[c.id] < 40 ? 0.6 : 0;
      for (const o of state.cults) {
        if (!o.alive || o === c || (o.pacts[c.id] || 0) > state.time) continue;
        if (dist(o.leader, s) < 190) threat += 1;
        if (o.disciples.some((d) => d.trait === 'verfuehrer' && d.sid === s.id && !d.moving)) threat += 0.6;
      }
      if (threat) best = better(best, { v: (me / 45) * threat * (s.holy === c.id ? 1.2 : 1), x: s.x, y: s.y, sid: s.id });
    }
    return best;
  },

  zeichen(state, c, P, V) {
    let best = null;
    for (const s of state.settlements) {
      if (!inRange(c, 'zeichen', s.x, s.y)) continue;
      let gain = 0;
      for (const o of state.settlements) {
        if (dist(o, s) > POWERS.zeichen.radius) continue;
        gain += unaffiliated(o) * POWERS.zeichen.convert * 1.4 * (o.plague > 0 ? 2 : 1);
        for (const k in o.f) if (+k !== c.id && V.may[k] && o.faith[k] < 50) gain += o.f[k] * POWERS.zeichen.steal * P.steal;
        if (o.plague > 0) gain += (o.f[c.id] || 0) * 0.08;
        gain += ((o.f[c.id] || 0) * Math.max(0, 60 - (o.faith[c.id] ?? 60))) / 1200;
      }
      best = better(best, { v: gain / 8, x: s.x, y: s.y, sid: s.id });
    }
    return best;
  },

  zorn(state, c, P, V) {
    let best = null;
    for (const b of state.buildings) {
      if (!V.may[b.cid] || !inRange(c, 'zorn', b.x, b.y)) continue;
      if (V.siege && b.cid !== V.siege.id) continue;
      if (b.type === 'thron') {
        if (state.cults[b.cid].rise && !throneShaken(state, b)) best = better(best, { v: 2 + P.disrupt, x: b.x, y: b.y, cid: b.cid, bid: b.id });
        continue;
      }
      best = better(best, { v: (V.siege ? 0.3 : 1) * PRICE[b.type] * BUILD.levelMult[b.level] * (b.kraft ? 1.3 : 1) * (b.cid === V.top?.id ? 1 : 0.7) * 0.75, x: b.x, y: b.y, cid: b.cid });
    }
    for (const s of V.siege ? [] : state.settlements) {
      if (!inRange(c, 'zorn', s.x, s.y)) continue;
      const { n, best: k } = foesAt(s, V, c.id);
      if (n > 18) best = better(best, { v: (n * (0.5 + 0.5 * P.steal)) / 70, x: s.x, y: s.y, sid: s.id, cid: k });
    }
    return best;
  },

  // Wohin rufen? In einen Ort, der dadurch geweiht werden kann, oder wo Tempel die Leute auch behalten
  ruf(state, c, P, V) {
    let best = null;
    for (const s of V.own.slice(0, 6)) {
      const me = s.f[c.id];
      if (!inRange(c, 'ruf', s.x, s.y) || me / s.pop < 0.25) continue;
      let free = 0, mine = 0, all = 0;
      for (const o of state.settlements) {
        if (o === s || dist(o, s) > POWERS.ruf.area) continue;
        free += unaffiliated(o) * POWERS.ruf.move;
        mine += (o.f[c.id] || 0) * POWERS.ruf.move;
        all += o.pop * POWERS.ruf.move;
      }
      for (const w of state.wanderers) if (w.cid === null && !w.settle && dist(w, s) <= POWERS.ruf.area) free += 1;
      const hallows = s.holy !== c.id && s.faith[c.id] >= HOLY.faith && me / s.pop < HOLY.share && (me + mine) / (s.pop + all) >= HOLY.share;
      best = better(best, { v: ((free * (me / s.pop)) / 10 + (hallows ? 1.5 : 0)) * (s.pop > s.cap * 1.3 ? 0.4 : 1), x: s.x, y: s.y, sid: s.id });
    }
    return best;
  },

  zwietracht(state, c, P, V) {
    let best = null;
    for (const s of state.settlements) {
      if (!inRange(c, 'zwietracht', s.x, s.y)) continue;
      const { best: k } = foesAt(s, V, c.id);
      if (k === null || s.f[k] < 25) continue;
      const foe = state.cults[k];
      const breaks = s.f[k] >= POWERS.zwietracht.heresyFrom ? 1.4 : 0.7;
      const holy = s.holy === k ? 0.25 + 0.2 * netLoss(state, foe, { sid: s.id }) : 0;
      best = better(best, { v: ((s.f[k] / 70) * breaks + holy) * (foe.rise ? 1.6 : 1) * (0.5 + 0.4 * P.disrupt), x: s.x, y: s.y, sid: s.id, cid: k });
    }
    return best;
  },

  // Die Straße, deren Bruch das größte fremde Netz am schlimmsten zerreißt
  wegbruch(state, c, P, V) {
    let best = null;
    for (const o of state.cults) {
      if (!V.may[o.id] || o.net.length < 3) continue;
      for (const r of state.roads) {
        if (r.cut > state.time || !o.net.includes(r.a) || !o.net.includes(r.b)) continue;
        const p = roadPoint(r, 0.5);
        if (!inRange(c, 'wegbruch', p.x, p.y)) continue;
        const lost = netLoss(state, o, { rid: r.id });
        if (lost) best = better(best, { v: (lost * (o.rise || o.net.length - lost < RISE.places ? 0.6 : 0.4)) * (0.5 + 0.5 * P.disrupt), x: p.x, y: p.y, sid: r.a, cid: o.id });
      }
    }
    return best;
  },
};

// Lohnendstes Wunder nach Vorliebe: { id, v, x, y, … } oder null
export function bestWonder(state, c, P, V, ids = Object.keys(AIMS)) {
  let best = null;
  const purse = c.influence - keepInfluence(V);
  const fury = V.siege && !c.rise && c.unlocked.powers.includes('zorn') ? powerCost(state, c.id, 'zorn') : 0;
  for (const id of ids) {
    if (!canUse(state, c.id, id).ok) continue;
    const cost = powerCost(state, c.id, id), spare = purse - (id === 'zorn' ? 0 : fury);
    if (spare < cost) continue;
    const t = AIMS[id](state, c, P, V);
    if (!t) continue;
    // Volle Kasse und dunkle Stunden machen großzügig
    const v = t.v * like(P.powers, id) * P.power * (POWERS[id].cost / cost) ** 0.5 * (0.8 + Math.min(2.2, spare / 350));
    if (v >= 1 && v > (best?.v ?? 0) && aim(state, c.id, id, t.x, t.y).ok) best = { ...t, id, v };
  }
  return best;
}

export function tryPowers(state, c, P, V) {
  const m = V.mem;
  if (m.plot) { strike(state, c, V); return; }
  // Der Spiegel greift zu dem Wunder, das der führende Kult am liebsten wirkt
  let list = P.powers;
  if (P.copy && V.top) {
    const used = V.top.stats.powers;
    list = [...P.powers].sort((a, b) => (used[b] || 0) - (used[a] || 0));
  }
  const t = bestWonder(state, c, { ...P, powers: list }, V);
  if (!t) return;
  if (!ATTACKS.includes(t.id)) { usePower(state, c.id, t.id, { x: t.x, y: t.y }); return; }
  // Angriffe kündigen sich an: erst Absicht, dann Einschlag
  m.plot = { id: t.id, x: t.x, y: t.y, sid: t.sid ?? null, cid: t.cid, at: state.time + AI.plotTime };
  if (t.cid === 0) {
    const near = t.sid != null ? state.settlements[t.sid] : [...state.settlements].sort((a, b) => dist(a, t) - dist(b, t))[0];
    m.plot.sid = near.id;
    warnPlayer(state, c, `${c.leaderName} sammelt Kraft und blickt nach ${near.name}.`);
  }
}

function strike(state, c, V) {
  const p = V.mem.plot;
  if (state.time < p.at) return;
  V.mem.plot = null;
  if (V.may[p.cid]) usePower(state, c.id, p.id, { x: p.x, y: p.y });
}

export const riserThrone = (state, c) => { for (const o of state.cults) if (o.alive && o !== c && o.rise) return throneOf(state, o.id); return null; };
