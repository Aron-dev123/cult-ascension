// Wohin geht der Anführer? Jedes Ziel gibt true zurück, wenn es übernimmt, und setzt die Absicht.
import { AI, DUEL, EVENTS, EPOCH_RULES, HOLY, POWERS, RISE } from '../config.js';
import { DIFFICULTY } from '../data/personalities.js';
import { chance } from '../rng.js';
import { dist } from '../state.js';
import { commandPreach, commandMove, canPreachAt, preachPlan } from '../actions.js';
import { canChallenge, power, winChance, autoDuel } from '../duel.js';
import { canGiveGift, giveGift } from '../epochrules.js';
import { hasPact } from '../diplomacy.js';
import { canUse } from '../powers.js';
import { mult } from '../doctrine.js';
import { throneOf, canBuildThrone, buildThrone, startRise } from '../rise.js';
import { intend, goTo, speedOf, netLoss, warnPlayer, keepOfferings } from './mind.js';

// ---------- Eigene Erhebung ----------

export function holdThrone(state, c) {
  if (!c.rise) return false;
  const b = throneOf(state, c.id);
  goTo(state, c, b, 60);
  intend(c, 'erheben', { bid: b.id });
  return true;
}

// Kraftort nahe am Herzen und fern von fremden Hochburgen
export function throneSite(state, c) {
  const heart = state.settlements[c.heart];
  const score = (k) => {
    let v = dist(k, heart) * 0.3;
    for (const s of state.settlements) { const d = dist(s, k); if (d < 600) v -= (1 - d / 600) * (2 * (s.f[c.id] || 0) - s.pop * 0.5); }
    return v;
  };
  return [...state.kraftorte].sort((p, q) => score(p) - score(q)).find((k) => canBuildThrone(state, c.id, k.x, k.y).ok) || null;
}

export function claimThrone(state, c, P, V) {
  if (state.won || c.rise || !V.claim.ok) return false;
  if (state.time < DIFFICULTY[state.difficulty].riseFrom / P.rise || state.time < (c.ai.riseRest || 0)) return false;
  let b = V.throne;
  if (!b) {
    const spot = throneSite(state, c);
    if (!spot) return false;
    b = buildThrone(state, c.id, spot.x, spot.y).building;
  }
  goTo(state, c, b, 60);
  intend(c, 'thron', { bid: b.id });
  if (startRise(state, c.id).ok) intend(c, 'erheben', { bid: b.id });
  return true;
}

// ---------- Fremde Erhebung ----------

// Ab dem zweiten Akt am Thron stören, je nach Wesen: in Wellen, dazwischen kümmert sich
// jeder wieder um die eigenen Leute. Nie stehen alle zugleich dort.
export function disturbRise(state, c, P, V) {
  const m = V.mem;
  const foe = state.cults.find((o) => V.may[o.id] && o.rise?.act >= 1);
  if (!foe) { m.disturb = null; return false; }
  const b = throneOf(state, foe.id);
  // disturb = { bid, until }: until steht erst fest, wenn er angekommen ist
  if (m.disturb?.bid !== b.id) {
    const there = state.cults.filter((o) => o.ai?.disturb?.bid === b.id).length;
    if (there >= DIFFICULTY[state.difficulty].disturbers || state.time < (m.disturbRest || 0) || !chance(state, AI.disturbChance * P.disrupt * (foe.rise.act === 2 ? 2 : 1))) return false;
    m.disturb = { bid: b.id, until: 0 };
    if (foe.isPlayer) warnPlayer(state, c, `${c.leaderName} macht sich auf den Weg zu deinem Thron. „${P.sayings.drohung}"`);
  }
  const D = m.disturb;
  if (!D.until && dist(c.leader, b) <= RISE.range) D.until = state.time + AI.disturbTime;
  if (D.until && state.time > D.until) { m.disturb = null; m.disturbRest = state.time + AI.disturbRest; return false; }
  goTo(state, c, b, RISE.range * 0.6);
  intend(c, 'stoeren', { cid: foe.id, bid: b.id });
  return true;
}

// ---------- Duell ----------

const oddsAgainst = (state, c, o) => winChance(power(state, c), power(state, o), 80);

// Herausfordern, wenn die eigene Siegchance hoch genug ist. Kämpferische Naturen suchen den Gegner auf.
export function tryDuel(state, c, P, V) {
  const m = V.mem;
  if (c.tier < DUEL.minTier || state.duel || state.challenge || state.time < DUEL.aiFrom || c.duelReady > state.time) { m.hunt = null; return false; }
  const wants = (o) => {
    const line = 0.8 - 0.28 * P.duel + (o.isPlayer ? 0.03 : 0) - (o.rise ? 0.12 : 0);
    return oddsAgainst(state, c, o) >= line;
  };
  for (const o of state.cults) {
    if (!V.may[o.id] || !canChallenge(state, c.id, o.id).ok) continue;
    const hunting = m.hunt?.cid === o.id;
    if (!chance(state, hunting ? 0.6 : 0.12 * P.duel) || !wants(o)) continue;
    if (o.isPlayer) {
      // Nicht einer nach dem anderen: Zwischen zwei Forderungen liegt für dich immer eine Pause
      const last = Math.max(...state.cults.map((k) => k.ai?.lastChallenge ?? -1e9));
      if (state.time < last + DUEL.challengeGap) continue;
      m.lastChallenge = state.time;
      state.challenge = { from: c.id, until: state.time + DUEL.challengeTimeout };
      c.leader.task = null;
    } else autoDuel(state, c.id, o.id);
    m.hunt = null;
    intend(c, 'duell', { cid: o.id });
    return true;
  }
  return hunt(state, c, P, V, wants);
}

function hunt(state, c, P, V, wants) {
  const m = V.mem;
  if (m.hunt) {
    const o = state.cults[m.hunt.cid];
    if (state.time > m.hunt.until || !V.may[o.id] || o.duelReady > state.time || o.leader.dead > 0) { m.hunt = null; m.huntRest = state.time + 90; return false; }
    goTo(state, c, o.leader, DUEL.range * 0.7);
    intend(c, 'duell', { cid: o.id });
    return true;
  }
  if (P.duel < 0.5 || c.rise || V.saving || state.time < (m.huntRest || 0) || !chance(state, 0.08 * P.duel)) return false;
  let prey = null, bd = 1400;
  for (const o of state.cults) {
    if (!V.may[o.id] || o.tier < DUEL.minTier || o.duelReady > state.time || o.leader.dead > 0) continue;
    const d = dist(o.leader, c.leader);
    if (d < bd) { bd = d; prey = o; }
  }
  if (!prey || !wants(prey)) return false;
  m.hunt = { cid: prey.id, until: state.time + 45 };
  if (prey.isPlayer) warnPlayer(state, c, `${c.leaderName} sucht dich. „${P.sayings.duell}"`);
  return hunt(state, c, P, V, wants);
}

// ---------- Kleine Wege: Aufstand, Seuche, Fundort, Herren ----------

export function calmRiot(state, c) {
  const s = state.settlements.find((o) => o.riot && o.riotCid === c.id && o.f[c.id] >= 10 && dist(o, c.leader) < speedOf(c) * (o.riot - state.time + 4));
  if (!s) return false;
  goTo(state, c, s, 80);
  intend(c, 'aufstand', { sid: s.id });
  return true;
}

// Seuche im eigenen Ort: in Reichweite gehen, das Zeichen wirkt tryPowers
export function healPlague(state, c, P, V) {
  if (P.care < 0.8 || !canUse(state, c.id, 'zeichen').ok) return false;
  const s = V.own.find((o) => o.plague > 15 && o.f[c.id] >= 25 && dist(o, c.leader) < 1100);
  if (!s || dist(s, c.leader) < POWERS.zeichen.range * 0.9) return false;
  commandMove(state, c.id, s.x, s.y);
  intend(c, 'heilen', { sid: s.id });
  return true;
}

export function raceSpot(state, c) {
  const p = state.spot;
  if (!p) return false;
  const d = dist(c.leader, p);
  if (d > 900 || d / speedOf(c) > p.until - state.time) return false;
  // Aussichtslos, wenn ein anderer schon viel näher dran ist und hinläuft
  for (const o of state.cults) if (o !== c && o.alive && o.leader.dead <= 0 && dist(o.leader, p) < d * 0.6 && o.leader.task?.kind === 'move' && dist(o.leader.task, p) < 30) return false;
  goTo(state, c, p, 5);
  intend(c, 'fund');
  return true;
}

// Mittelalter: Welcher Herr lohnt ein Geschenk? { s, n } oder null
export function lordToCourt(state, c, P, V) {
  if (state.epoch !== 'mittel') return null;
  const purse = c.offerings - keepOfferings(V), G = EPOCH_RULES;
  let best = null, bv = 0.35;
  let mine = 0;
  for (const s of state.settlements) if (s.lord?.charter === c.id) mine++;
  for (const s of state.settlements) {
    if (!s.lord) continue;
    const fm = s.lord.favour[c.id] || 0;
    let fo = 0;
    for (const k in s.lord.favour) if (+k !== c.id) fo = Math.max(fo, s.lord.favour[k]);
    const held = s.lord.charter === c.id;
    if (held ? fm > G.charterAt + 8 : mine >= 1 + Math.round(P.generous)) continue;
    const goal = Math.max(G.charterAt + (held ? 15 : 5), fo + 5);
    const n = Math.max(1, Math.ceil((goal - fm) / (G.giftFavour + (fo > 0 ? G.giftOthers : 0))));
    if (purse < n * G.giftCost || goal > 100) continue;
    const share = (s.f[c.id] || 0) / s.pop;
    const v = ((0.4 + 0.6 * P.generous) * (s.pop / 90) * (0.35 + share) * (held ? 1.6 : 1)) / (0.6 + n * 0.2) / (1 + dist(c.leader, s) / 900);
    if (v > bv) { bv = v; best = { s, n }; }
  }
  return best;
}

export function courtLord(state, c, P, V) {
  const m = V.mem;
  if (m.court) {
    const s = state.settlements[m.court.sid];
    if (state.time > m.court.until || m.court.n <= 0) { m.court = null; return false; }
    if (canGiveGift(state, c.id, s.id).ok) { giveGift(state, c.id, s.id); m.court.n--; c.leader.task = null; } else if (c.offerings < EPOCH_RULES.giftCost) { m.court = null; return false; } else goTo(state, c, s, 90);
    intend(c, 'geschenk', { sid: s.id });
    return true;
  }
  if (state.time < (m.courtRest || 0)) return false;
  m.courtRest = state.time + 12;
  const t = lordToCourt(state, c, P, V);
  if (!t) return false;
  m.court = { sid: t.s.id, n: t.n, until: state.time + 40 };
  return courtLord(state, c, P, V);
}

// ---------- Predigen und Wandern ----------

// Was eine Predigt dort brächte (nach den echten Regeln), gewichtet nach Wesen, Netz und Weihe
export function preachValue(state, c, s, P, V) {
  if (!canPreachAt(state, c.id, s.id)) return 0;
  const plan = preachPlan(state, c.id, s);
  let v = plan.free * P.free;
  for (const k in plan.steals) {
    if (!V.may[k]) continue;
    // Fremde Knoten: Fällt dieser Ort, reißt ein Stück aus dem Netz des Rivalen
    const node = s.holy === +k && P.steal >= 0.8 ? 1 + 0.15 * netLoss(state, state.cults[k], { sid: s.id }) : 1;
    v += plan.steals[k] * P.steal * node * (+k === V.mem.grudge ? 2 : 1) * (+k === V.top?.id ? 1.3 : 1) * (state.cults[k].rise ? 1.5 : 1);
  }
  const own = s.f[c.id] || 0, share = own / s.pop, faith = s.faith[c.id] ?? 50;
  // Eigene Gemeinden mit schwachem Glauben stärken
  const goal = 45 + 10 * P.care;
  if (own > 3 && faith < goal) v += (own * 0.11 * P.care * (goal - faith)) / goal;
  // Viele kleine Orte oder wenige große? Neues Land am liebsten rund um das eigene Herz
  if (own < 3 || share < 0.2) v *= (0.5 + P.spread) / (1 + (dist(s, state.settlements[c.heart]) / (AI.reach * (0.6 + P.spread))) ** 2);
  else v *= 1.35 - 0.5 * P.spread;
  // Lieber einen Ort zur Weihe bringen als überall ein bisschen: Der Reiz wächst bis zur Schwelle
  if (s.holy === c.id) v *= share > HOLY.share + 0.2 ? 0.7 : 1.1;
  else if (s.holy === null || share > 0.3) v *= (1 + 1.8 * Math.min(1, Math.max(0, (share - 0.15) / (HOLY.share - 0.15)))) * (V.linked.has(s.id) ? V.link : 1);
  else v *= 0.45 + 0.25 * P.steal;
  if (P.copy && V.top?.leader.task?.sid === s.id) v *= 1.6;
  if (V.mem.camp?.sid === s.id && V.mem.camp.until > state.time) v *= 1.3;
  return v;
}

export function chooseGoal(state, c, P, V) {
  const L = c.leader, m = V.mem;
  // Laufende Predigt nicht abbrechen; Wege dürfen neu bewertet werden.
  if (L.task && !(L.task.kind === 'move' && chance(state, 0.3))) return true;
  const speed = speedOf(c);
  let best = null, bestScore = 0;
  for (const s of state.settlements) {
    const score = preachValue(state, c, s, P, V) / (3 + dist(L, s) / speed);
    if (score > bestScore) { bestScore = score; best = s; }
  }
  let walk = null;
  const each = 1.1 * P.free * (c.doctrine === 'weg' ? 1.5 : 1);
  for (const w of state.wanderers) {
    if (w.cid !== null) continue;
    const d = dist(L, w);
    if (d > 500) continue;
    const score = each / (0.6 + d / speed);
    if (score > bestScore) { bestScore = score; walk = w; }
  }
  if (walk) { commandMove(state, c.id, walk.x, walk.y); intend(c, 'wandern'); return true; }
  if (!best) { intend(c, V.mem.wish ? 'bauen' : 'warten'); return false; }
  commandPreach(state, c.id, best.id);
  if (m.camp?.sid !== best.id) m.camp = { sid: best.id, until: state.time + AI.camp };
  announce(state, c, P, V, best);
  return true;
}

// Absicht aus dem, was die Predigt wirklich bewirkt
function announce(state, c, P, V, s) {
  const plan = preachPlan(state, c.id, s);
  let top = null;
  for (const k in plan.steals) if (V.may[k] && (top === null || plan.steals[k] > plan.steals[top])) top = +k;
  const lead = Object.keys(s.f).every((k) => s.f[k] <= (s.f[0] || 0));
  const mine = (s.f[0] || 0) >= 20;
  if (top !== null && (plan.steals[top] > plan.free * 0.8 || (top === 0 && lead && plan.steals[0] > 0.5))) {
    if (top === 0 && mine && c.ai.intent.kind !== 'abwerben') warnPlayer(state, c, `${c.leaderName} wirbt in ${s.name} um deine Anhänger. „${P.sayings.drohung}"`);
    intend(c, 'abwerben', { sid: s.id, cid: top });
  } else intend(c, (s.f[c.id] || 0) > 3 && s.faith[c.id] < 45 ? 'staerken' : 'predigen', { sid: s.id });
}
