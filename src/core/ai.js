// KI der Rivalen: bewertet Predigtziele, Bauplätze und Wunder nach Nutzwert.
// Sie nutzt dieselben Befehle und Regeln wie der Spieler.
import { BUILD, POWERS, PREACH, DIPLO, DUEL } from './config.js';
import { PERSONALITIES, DIFFICULTY } from './data/personalities.js';
import { rand, range, chance } from './rng.js';
import { unaffiliated, tierOf, logMsg } from './state.js';
import { commandPreach, commandMove, canPreachAt } from './actions.js';
import { build, canBuild, upgrade, upgradeCost } from './buildings.js';
import { usePower, canUse, inRange } from './powers.js';
import { hasPact, makePact, acceptChance } from './diplomacy.js';
import { canChallenge, power, winChance, autoDuel } from './duel.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function tickAI(state, dt) {
  for (const c of state.cults) {
    if (!c.alive || c.isPlayer || c.leader.dead > 0) continue;
    c.ai.think -= dt;
    if (c.ai.think > 0) continue;
    c.ai.think = DIFFICULTY[state.difficulty].think * range(state, 0.8, 1.2);
    think(state, c);
  }
}

function think(state, c) {
  const P = PERSONALITIES[c.personality];
  tryPowers(state, c, P);
  tryBuild(state, c, P);
  tryDiplomacy(state, c, P);
  if (tryDuel(state, c, P)) return;
  const task = c.leader.task;
  // Laufende Predigt nicht abbrechen; Wege dürfen neu bewertet werden.
  if (!task || (task.kind === 'move' && chance(state, 0.3))) chooseGoal(state, c, P);
}

// Was eine Predigt dort brächte (grob wie doPreach, gewichtet nach Persönlichkeit)
function preachValue(state, c, s, P) {
  if (!canPreachAt(state, c.id, s.id)) return 0;
  const mult = tierOf(c).preach / (1 + (s.fatigue[c.id] || 0));
  const free = unaffiliated(s);
  let v = Math.min(free, Math.max(free > 0 ? 1 : 0, free * PREACH.unaffiliatedRate * mult)) * P.free;
  const leader = strongestOther(state, c);
  for (const k in s.f) {
    const o = +k;
    if (o === c.id || hasPact(state, c.id, o)) continue;
    let w = P.steal * (o === c.ai.grudge ? 2 : 1) * (o === leader ? 1.3 : 1);
    v += s.f[k] * PREACH.stealRate * mult * (1 - (s.faith[k] ?? 50) / 100) * w;
  }
  // Eigene Gemeinden mit schwachem Glauben stärken
  const own = s.f[c.id] || 0;
  if (own > 3 && s.faith[c.id] < 45) v += own * 0.12 * (45 - s.faith[c.id]) / 45;
  return v;
}

function strongestOther(state, c) {
  let best = null, n = -1;
  for (const o of state.cults) if (o.alive && o !== c && o.followers > n) { n = o.followers; best = o.id; }
  return best;
}

function chooseGoal(state, c, P) {
  const L = c.leader;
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
  if (!best) return;
  if (best.kind === 'preach') commandPreach(state, c.id, best.sid);
  else commandMove(state, c.id, best.x, best.y);
}

function tryPowers(state, c, P) {
  const L = c.leader;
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
  const enemies = (cid) => cid !== c.id && !hasPact(state, c.id, cid);
  const b = state.buildings
    .filter((o) => enemies(o.cid) && o.type !== 'altar' && inRange(c, 'zorn', o.x, o.y))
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

  if (type && c.offerings >= BUILD[type].cost + 5) {
    const spot = findSpot(state, c, type);
    if (spot) { build(state, c.id, type, spot.x, spot.y); return; }
  }
  // Überschuss in Ausstattung stecken (Baumeister früher)
  const b = mine.find((o) => upgradeCost(o) !== null && c.offerings >= upgradeCost(o) + 120 / P.build);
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
    if (!canChallenge(state, c.id, o.id).ok) continue;
    // Gegen andere KI-Götter vorsichtiger als gegen dich
    const threshold = 0.82 - 0.25 * P.duel + (o.isPlayer ? 0 : 0.08);
    const odds = winChance(power(state, c), power(state, o), 120);
    if (odds < threshold || !chance(state, 0.06 * P.duel)) continue;
    if (o.isPlayer) {
      if (state.time < (c.ai.lastChallenge || 0) + DUEL.challengeGap) continue;
      c.ai.lastChallenge = state.time;
      state.challenge = { from: c.id, until: state.time + DUEL.challengeTimeout };
      c.leader.task = null;
    } else {
      autoDuel(state, c.id, o.id);
    }
    return true;
  }
  return false;
}

function tryDiplomacy(state, c, P) {
  if (state.time < c.ai.pactOffer || P.peace < 0.5 || c.influence < DIPLO.pactCost + 20) return;
  if (!chance(state, 0.04 * P.peace)) return;
  c.ai.pactOffer = state.time + DIPLO.offerGap;
  c.influence -= DIPLO.pactCost;
  const partners = state.cults.filter((o) => o.alive && o !== c && !hasPact(state, c.id, o.id));
  if (!partners.length) return;
  const o = partners[Math.floor(rand(state) * partners.length)];
  if (o.isPlayer) {
    if (!state.pactOffer) state.pactOffer = { from: c.id, until: state.time + 25 };
  } else if (chance(state, acceptChance(state, c.id, o.id))) {
    makePact(state, c.id, o.id);
    logMsg(state, `${c.leaderName} und ${o.leaderName} schließen einen Pakt.`, 'info');
  }
}
