// KI der Rivalen: bewertet Predigtziele, Bauplätze und Wunder nach Nutzwert.
// Sie nutzt dieselben Befehle und Regeln wie der Spieler.
//
// Aufbau zum Erweitern: think() geht zuerst HABITS durch (Dinge nebenbei: bauen, Wunder, Jünger …),
// dann GOALS. Das erste Ziel, das true meldet, bestimmt, was der Anführer tut, und setzt c.ai.intent
// { kind, sid?, cid?, bid? } (Arten und Texte: intentText in info.js).
// Von selbst laufen bei KI-Kulten schon: Gebote, Jünger-Berufung, Entscheidungen, Herzort.
// Noch ungenutzt: neue Gebäude, fuelle/schleier/ruf/zwietracht/wegbruch, Fest, Nachtfeuer, Geschenke, Senden.
import { BUILD, POWERS, DIPLO, DUEL, RISE, OMEN, EVENTS } from './config.js';
import { PERSONALITIES, DIFFICULTY } from './data/personalities.js';
import { rand, range, chance } from './rng.js';
import { unaffiliated, logMsg, dist } from './state.js';
import { commandPreach, commandMove, canPreachAt, preachPlan } from './actions.js';
import { build, canBuild, buildCost, upgrade, upgradeCost, isDone, isUnlocked } from './buildings.js';
import { usePower, canUse, inRange } from './powers.js';
import { hasPact, makePact, acceptChance, canPropose } from './diplomacy.js';
import { canChallenge, power, winChance, autoDuel } from './duel.js';
import { riseClaim, throneOf, throneShaken, canBuildThrone, buildThrone, startRise } from './rise.js';
import { sendDisciple } from './disciples.js';
import { isShy } from './info.js';

export function tickAI(state, dt) {
  for (const c of state.cults) {
    if (!c.alive || c.isPlayer || c.leader.dead > 0) continue;
    c.ai.think -= dt;
    if (c.ai.think > 0) continue;
    c.ai.think = DIFFICULTY[state.difficulty].think * (state.omens.includes('eifer') ? OMEN.think : 1) * range(state, 0.8, 1.2);
    think(state, c);
  }
}

const HABITS = [tryPowers, tryBuild, tryDisciples, tryDiplomacy];
const GOALS = [holdThrone, claimThrone, tryDuel, calmRiot, disturbRise, chooseGoal];

function think(state, c) {
  const P = PERSONALITIES[c.personality];
  for (const habit of HABITS) habit(state, c, P);
  for (const goal of GOALS) if (goal(state, c, P)) return;
}

const intend = (c, kind, more = {}) => { c.ai.intent = { kind, ...more }; };

// ---------- Erhebung ----------

const goTo = (state, c, p, near) => { if (dist(c.leader, p) > near) commandMove(state, c.id, p.x, p.y); else c.leader.task = null; };

function holdThrone(state, c) {
  if (!c.rise) return false;
  const b = throneOf(state, c.id);
  goTo(state, c, b, 60);
  intend(c, 'erheben', { bid: b.id });
  return true;
}

// Ab der Mindestzeit: Thron bauen, hingehen, beginnen.
function claimThrone(state, c, P) {
  if (state.won || state.time < DIFFICULTY[state.difficulty].riseFrom / P.rise || state.time < (c.ai.riseRest || 0) || !riseClaim(state, c.id).ok) return false;
  let b = throneOf(state, c.id);
  if (!b) {
    const heart = state.settlements[c.heart];
    const spots = [...state.kraftorte].sort((p, q) => dist(p, heart) - dist(q, heart));
    const spot = spots.find((k) => canBuildThrone(state, c.id, k.x, k.y).ok);
    if (!spot) return false;
    b = buildThrone(state, c.id, spot.x, spot.y).building;
  }
  goTo(state, c, b, 60);
  intend(c, 'thron', { bid: b.id });
  startRise(state, c.id);
  return true;
}

// Fremde Erhebung ab dem zweiten Akt am Thron stören, je nach Wesen: in Wellen von 45 s,
// dazwischen kümmert sich jeder wieder um die eigenen Leute.
function disturbRise(state, c, P) {
  const foe = state.cults.find((o) => o.alive && o !== c && o.rise?.act >= 1 && !hasPact(state, c.id, o.id));
  if (!foe) { c.ai.disturb = null; return false; }
  const b = throneOf(state, foe.id);
  // disturb = { bid, until }: until steht erst fest, wenn er angekommen ist
  if (c.ai.disturb?.bid !== b.id) {
    if (state.time < (c.ai.disturbRest || 0) || !chance(state, 0.05 * P.disrupt)) return false;
    c.ai.disturb = { bid: b.id, until: 0 };
  }
  const D = c.ai.disturb;
  if (!D.until && dist(c.leader, b) <= RISE.range) D.until = state.time + 45;
  if (D.until && state.time > D.until) { c.ai.disturb = null; c.ai.disturbRest = state.time + 75; return false; }
  goTo(state, c, b, RISE.range * 0.6);
  intend(c, 'stoeren', { cid: foe.id, bid: b.id });
  return true;
}

function calmRiot(state, c) {
  const s = state.settlements.find((o) => o.riot && o.riotCid === c.id && dist(o, c.leader) < 170 * EVENTS.riotTime);
  if (!s) return false;
  goTo(state, c, s, 80);
  intend(c, 'aufstand', { sid: s.id });
  return true;
}

// ---------- Jünger ----------

// Einer an den Thron, die übrigen je an den größten eigenen Ort ohne Jünger
function tryDisciples(state, c) {
  const b = throneOf(state, c.id);
  if (b && c.rise && !c.disciples.some((d) => d.bid === b.id)) {
    const d = c.disciples.find((o) => o.trait === 'waechter') || c.disciples[0];
    if (d) sendDisciple(state, c.id, d.id, b.id);
  }
  for (const d of c.disciples) {
    if (d.sid !== null || d.bid !== null) continue;
    const free = state.settlements.filter((s) => (s.f[c.id] || 0) >= 3 && !c.disciples.some((o) => o.sid === s.id)).sort((p, q) => q.f[c.id] - p.f[c.id])[0];
    if (free) sendDisciple(state, c.id, d.id, free.id);
  }
}

// ---------- Predigen und Wandern ----------

// Was eine Predigt dort brächte (nach den echten Regeln), gewichtet nach Persönlichkeit
function preachValue(state, c, s, P) {
  if (!canPreachAt(state, c.id, s.id)) return 0;
  const plan = preachPlan(state, c.id, s);
  let v = plan.free * P.free;
  const leader = strongestOther(state, c);
  for (const k in plan.steals) {
    if (isShy(state, +k)) continue;
    v += plan.steals[k] * P.steal * (+k === c.ai.grudge ? 2 : 1) * (+k === leader ? 1.3 : 1);
  }
  // Eigene Gemeinden mit schwachem Glauben stärken
  const own = s.f[c.id] || 0;
  if (own > 3 && s.faith[c.id] < 45) v += own * 0.12 * (45 - s.faith[c.id]) / 45;
  // Kurz vor der Weihe lohnt es sich dranzubleiben
  if (s.holy !== c.id && own / s.pop > 0.25) v *= 1.5;
  return v;
}

function strongestOther(state, c) {
  let best = null, n = -1;
  for (const o of state.cults) if (o.alive && o !== c && o.followers > n) { n = o.followers; best = o.id; }
  return best;
}

function chooseGoal(state, c, P) {
  const L = c.leader;
  // Laufende Predigt nicht abbrechen; Wege dürfen neu bewertet werden.
  if (L.task && !(L.task.kind === 'move' && chance(state, 0.3))) return true;
  let best = null, bestScore = 0;
  for (const s of state.settlements) {
    const score = preachValue(state, c, s, P) / (1 + dist(L, s) / 500);
    if (score > bestScore) { bestScore = score; best = { kind: 'preach', sid: s.id }; }
  }
  for (const w of state.wanderers) {
    if (w.cid !== null) continue;
    const d = dist(L, w);
    if (d > 500) continue;
    const score = (1.4 * P.free) / (1 + d / 250);
    if (score > bestScore) { bestScore = score; best = { kind: 'move', x: w.x, y: w.y }; }
  }
  if (state.spot && dist(L, state.spot) < 500 && 6 / (1 + dist(L, state.spot) / 250) > bestScore) {
    commandMove(state, c.id, state.spot.x, state.spot.y);
    intend(c, 'fund');
    return true;
  }
  if (!best) { intend(c, 'warten'); return false; }
  if (best.kind === 'move') { commandMove(state, c.id, best.x, best.y); intend(c, 'wandern'); return true; }
  commandPreach(state, c.id, best.sid);
  const s = state.settlements[best.sid], plan = preachPlan(state, c.id, s);
  const top = Object.keys(plan.steals).sort((p, q) => plan.steals[q] - plan.steals[p])[0];
  if (top !== undefined && plan.steals[top] > plan.free) intend(c, 'abwerben', { sid: s.id, cid: +top });
  else intend(c, (s.f[c.id] || 0) > 3 && s.faith[c.id] < 45 ? 'staerken' : 'predigen', { sid: s.id });
  return true;
}

// ---------- Wunder und Bauen ----------

// Kurz vor der Mindestzeit spart ein Halbgott für den Thron.
const savesForThrone = (state, c) => c.tier === 2 && !throneOf(state, c.id) && state.time > DIFFICULTY[state.difficulty].riseFrom * 0.9;

function tryPowers(state, c, P) {
  const L = c.leader;
  if (savesForThrone(state, c) && c.influence < BUILD.thron.costInfluence + POWERS.zorn.cost) return;
  if (canUse(state, c.id, 'zorn').ok) {
    const target = zornTarget(state, c);
    if (target && usePower(state, c.id, 'zorn', target)) return;
  }
  if (canUse(state, c.id, 'zeichen').ok) {
    let best = null, bv = 8 / P.power;
    for (const s of state.settlements) {
      if (!inRange(c, 'zeichen', s.x, s.y)) continue;
      const v = unaffiliated(s) * POWERS.zeichen.convert * (s.plague > 0 ? 2 : 1);
      if (v > bv) { bv = v; best = s; }
    }
    if (best && usePower(state, c.id, 'zeichen', { x: best.x, y: best.y })) return;
  }
  if (canUse(state, c.id, 'vision').ok) {
    let gain = 0;
    for (const s of state.settlements) if (dist(L, s) <= POWERS.vision.radius) gain += unaffiliated(s) * POWERS.vision.convert;
    if (gain >= 4 / P.power) usePower(state, c.id, 'vision');
  }
}

function zornTarget(state, c) {
  const enemies = (cid) => cid !== c.id && !hasPact(state, c.id, cid) && !isShy(state, cid);
  // Wer sich erhebt, ist das wichtigste Ziel
  const throne = state.buildings.find((o) => o.type === 'thron' && enemies(o.cid) && state.cults[o.cid].rise && !throneShaken(state, o) && inRange(c, 'zorn', o.x, o.y));
  if (throne) return { x: throne.x, y: throne.y };
  const b = state.buildings
    .filter((o) => enemies(o.cid) && !['altar', 'thron'].includes(o.type) && inRange(c, 'zorn', o.x, o.y))
    .sort((a, b2) => (b2.level - a.level) || (dist(c.leader, a) - dist(c.leader, b2)))[0];
  if (b) return { x: b.x, y: b.y };
  let best = null, bn = 20;
  for (const s of state.settlements) {
    if (!inRange(c, 'zorn', s.x, s.y)) continue;
    let n = 0;
    for (const k in s.f) if (enemies(+k)) n += s.f[k];
    if (n > bn) { bn = n; best = s; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function tryBuild(state, c, P) {
  const mine = state.buildings.filter((b) => b.cid === c.id);
  const count = (t) => mine.filter((b) => b.type === t).length;
  const f = c.followers;
  let type = null;
  if (count('tempel') < 1 + Math.floor((f * P.build) / 90)) type = 'tempel';
  else if (count('statue') < Math.floor((f * P.build) / 110) + (f > 30 ? 1 : 0)) type = 'statue';
  else if (count('altar') < Math.floor((f * P.build) / 60)) type = 'altar';

  if (type && isUnlocked(c, 'buildings', type) && c.offerings >= buildCost(state, c.id, type) + 5 + (savesForThrone(state, c) ? BUILD.thron.cost : 0)) {
    const spot = findSpot(state, c, type);
    if (spot) { build(state, c.id, type, spot.x, spot.y); return; }
  }
  // Überschuss in Ausstattung stecken (Baumeister früher)
  const saving = savesForThrone(state, c) ? BUILD.thron.cost : 0;
  const b = mine.find((o) => isDone(state, o) && upgradeCost(o, state) !== null && c.offerings >= upgradeCost(o, state) + 120 / P.build + saving);
  if (b) upgrade(state, c.id, b);
}

// Bauplatz: Kraftort nahe eigener Anhänger, sonst Ring um die stärksten eigenen Orte.
function findSpot(state, c, type) {
  for (const k of state.kraftorte) {
    for (let a = 0; a < 6.28; a += 1.05) {
      const x = k.x + Math.cos(a) * 35, y = k.y + Math.sin(a) * 35;
      if (canBuild(state, c.id, type, x, y).ok) return { x, y };
    }
  }
  const own = state.settlements.filter((s) => (s.f[c.id] || 0) >= 3).sort((a, b) => b.f[c.id] - a.f[c.id]).slice(0, 3);
  for (const s of own) {
    const covered = state.buildings.some((b) => b.cid === c.id && b.type === type && dist(b, s) < BUILD[type].radius * 0.6);
    if (covered) continue;
    const a0 = rand(state) * 6.28;
    for (let i = 0; i < 10; i++) {
      const a = a0 + i * 0.63, r = 75 + (i % 3) * 20;
      const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (canBuild(state, c.id, type, x, y).ok) return { x, y };
    }
  }
  return null;
}

// Herausfordern, wenn die eigene Siegchance hoch genug ist (Eiferer eher).
function tryDuel(state, c, P) {
  if (c.tier < DUEL.minTier || state.duel || state.challenge || state.time < DUEL.aiFrom) return false;
  for (const o of state.cults) {
    if (!canChallenge(state, c.id, o.id).ok || isShy(state, o.id)) continue;
    // Gegen andere KI-Götter vorsichtiger als gegen dich
    const threshold = 0.82 - 0.25 * P.duel + (o.isPlayer ? 0 : 0.08);
    const odds = winChance(power(state, c), power(state, o), 120);
    if (odds < threshold || !chance(state, 0.06 * P.duel)) continue;
    if (o.isPlayer) {
      if (state.time < (c.ai.lastChallenge || 0) + DUEL.challengeGap) continue;
      c.ai.lastChallenge = state.time;
      state.challenge = { from: c.id, until: state.time + DUEL.challengeTimeout };
      c.leader.task = null;
      intend(c, 'duell', { cid: 0 });
    } else {
      autoDuel(state, c.id, o.id);
    }
    return true;
  }
  return false;
}

function tryDiplomacy(state, c, P) {
  if (state.time < c.ai.pactOffer || P.peace < 0.5 || c.influence < DIPLO.pactCost + 20 || c.rise) return;
  if (!chance(state, 0.04 * P.peace)) return;
  c.ai.pactOffer = state.time + DIPLO.offerGap;
  const partners = state.cults.filter((o) => canPropose(state, c.id, o.id).ok);
  if (!partners.length) return;
  const o = partners[Math.floor(rand(state) * partners.length)];
  c.influence -= canPropose(state, c.id, o.id).cost;
  if (o.isPlayer) {
    if (!state.pactOffer) state.pactOffer = { from: c.id, until: state.time + DIPLO.offerTime };
  } else if (chance(state, acceptChance(state, c.id, o.id))) {
    makePact(state, c.id, o.id);
    logMsg(state, `${c.leaderName} und ${o.leaderName} schließen einen Pakt.`, 'info');
  }
}
