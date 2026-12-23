// Simulationsschritt: Uhr, Bewegung, Predigten, Wanderer (30×/s); Glaube, Einkommen und alle
// Regelsysteme (alle 0,5 s in econTick).
import { SIM, LEADER, WORLD, SPREAD, INCOME, BUILD, PREACH, TIERS, FAITH, DOCTRINE, POWERS, COMMANDMENT, EPOCH_RULES } from './config.js';
import { rand, pick } from './rng.js';
import { unaffiliated, followersOf, addFollowers, addFaithEverywhere, dominantCult, nearestSettlement, logMsg, dist } from './state.js';
import { tickClock } from './clock.js';
import { tickAI } from './ai.js';
import { tickDiplomacy, hasPact } from './diplomacy.js';
import { declineChallenge } from './duel.js';
import { doPreach, convertWanderer, inPreachRange, canPreachAt } from './actions.js';
import { coverage, buildingStats, noCover, isDone, checkUnlocks, leaveRuin } from './buildings.js';
import { tickEvents, tickSpot } from './events.js';
import { tickDecisions } from './decisions.js';
import { mult, hasCommandment, offerCommandments } from './doctrine.js';
import { moveDisciples, tickDisciples } from './disciples.js';
import { moveToward, cutSlow } from './movement.js';
import { tickFaith, tickHeresy } from './faith.js';
import { tickNetwork, inNet } from './network.js';
import { tickEpoch, winterNight } from './epochrules.js';
import { tickRise, endRise, leaveBunds } from './rise.js';
import { tickTales } from './rumors.js';
import { POWER_IDS } from './powers.js';

const WANDER_SPEED = 45;
const CONVERTED_SPEED = 75;

export function step(state, dt = SIM.dt) {
  if (state.outcome) return;
  state.time += dt;
  tickClock(state, dt);
  tickAI(state, dt);
  for (const cult of state.cults) {
    if (!cult.alive) continue;
    updateLeader(state, cult, dt);
    if (cult.disciples.length) moveDisciples(state, cult, dt);
  }
  updateWanderers(state, dt);
  tickSpot(state);
  state.econT += dt;
  while (state.econT >= SIM.econInterval) {
    state.econT -= SIM.econInterval;
    econTick(state, SIM.econInterval);
  }
}

// ---------- Anführer ----------

export const leaderSpeed = (state, cult) => LEADER.speed * mult(cult, 'leaderSpeed') * cutSlow(state, cult.leader.x, cult.leader.y);

function updateLeader(state, cult, dt) {
  const L = cult.leader;
  if (L.dead > 0) {
    L.dead -= dt;
    if (L.dead <= 0) respawn(state, cult);
    return;
  }
  const task = L.task;
  if (!task) return;
  const speed = leaderSpeed(state, cult);
  if (task.kind === 'move') {
    if (moveToward(state, L, task.x, task.y, speed, dt)) L.task = null;
    return;
  }
  const s = state.settlements[task.sid];
  if (!inPreachRange(L, s)) {
    // Am Ortsrand stehen bleiben, nicht mitten im Dorf.
    const d = Math.hypot(L.x - s.x, L.y - s.y) || 1;
    const stand = LEADER.preachRange * 0.55;
    moveToward(state, L, s.x + ((L.x - s.x) / d) * stand, s.y + ((L.y - s.y) / d) * stand, speed, dt);
    L.channel = 0;
    return;
  }
  L.channel += dt;
  if (L.channel < LEADER.preachTime) return;
  // Ein inzwischen geschlossener Pakt, Schleier oder Freibrief verhindert die Predigt
  if (canPreachAt(state, cult.id, s.id)) doPreach(state, cult.id, s);
  L.task = null;
  L.channel = 0;
}

// Wiedergeburt am größten eigenen Ort
function respawn(state, cult) {
  const home = [...state.settlements].sort((a, b) => (b.f[cult.id] || 0) - (a.f[cult.id] || 0))[0];
  cult.leader.x = home.x + 30; cult.leader.y = home.y + 30;
  cult.leader.dead = 0;
  state.fx.push({ type: 'respawn', cid: cult.id, x: cult.leader.x, y: cult.leader.y });
  if (cult.isPlayer) logMsg(state, `Du kehrst in ${home.name} zurück!`, 'good');
}

// ---------- Wanderer ----------
// n = Köpfe der Gruppe, inn = Herberge oder Thron, der sie anzieht, settle = bleibt sicher am Ziel

function updateWanderers(state, dt) {
  // Nachschub: Ungebundene verlassen ihre Orte und ziehen umher.
  if (state.wanderers.length < WORLD.wanderers && rand(state) < dt * 0.6) {
    const from = pick(state, state.settlements);
    if (unaffiliated(from) >= 6) {
      from.pop -= 1;
      state.wanderers.push({ id: state.nextId++, x: from.x, y: from.y, cid: null, target: randomTarget(state, from), face: 1, kind: 'wanderer', n: 1, inn: null });
    }
  }
  const leaders = state.cults.filter((c) => c.alive && c.leader.dead <= 0);
  for (let i = state.wanderers.length - 1; i >= 0; i--) {
    const w = state.wanderers[i];
    if (w.cid === null) {
      const c = leaders.find((o) => Math.hypot(o.leader.x - w.x, o.leader.y - w.y) <= LEADER.wandererRange);
      if (c) convertWanderer(state, c.id, w);
    }
    if (w.inn !== null && w.cid === null) {
      const b = state.buildings.find((o) => o.id === w.inn);
      if (!b) w.inn = null;
      else if (moveToward(state, w, b.x, b.y, CONVERTED_SPEED, dt)) convertWanderer(state, b.cid, w);
      continue;
    }
    const s = state.settlements[w.target];
    const speed = w.cid === null && !w.settle ? WANDER_SPEED : CONVERTED_SPEED;
    if (moveToward(state, w, s.x + ((w.id * 37) % 40) - 20, s.y + ((w.id * 53) % 40) - 20, speed, dt)) arrive(state, w, s, i);
  }
}

function arrive(state, w, s, i) {
  if (w.cid === null && !w.settle && rand(state) >= 0.35) { w.target = randomTarget(state, s); return; }
  s.pop += w.n;
  // Pilger eines inzwischen erloschenen Kults kommen ohne Glauben an
  if (w.cid !== null && state.cults[w.cid].alive) addFollowers(s, w.cid, w.n);
  state.wanderers.splice(i, 1);
}

function randomTarget(state, from) {
  const near = state.settlements.filter((s) => s !== from && dist(s, from) < 900);
  return (near.length ? pick(state, near) : pick(state, state.settlements)).id;
}

// Herbergen ziehen freie Wanderer in ihrem Umkreis an, die nächste gewinnt.
function tickInns(state) {
  const inns = state.buildings.filter((b) => b.type === 'herberge' && isDone(state, b));
  if (!inns.length) return;
  for (const w of state.wanderers) {
    if (w.cid !== null || w.inn !== null || w.settle) continue;
    let best = null, bd = Infinity;
    for (const b of inns) { const d = dist(b, w); if (d < bd && d <= buildingStats(b).radius) { bd = d; best = b; } }
    if (best) w.inn = best.id;
  }
}

// ---------- Wirtschaft, alle 0,5 s ----------

export function econTick(state, dt) {
  tickEvents(state, dt);
  tickDecisions(state);
  tickDiplomacy(state);
  if (state.pactOffer && (state.time > state.pactOffer.until || !state.cults[state.pactOffer.from].alive)) state.pactOffer = null;
  if (state.challenge && !state.cults[state.challenge.from].alive) state.challenge = null;
  else if (state.challenge && state.time > state.challenge.until) declineChallenge(state);
  tickDisciples(state, dt);
  tickInns(state);

  const cov = coverage(state);
  const income = state.cults.map(() => ({ off: 0, inf: 0 }));
  for (const s of state.settlements) tickSettlement(state, s, cov[s.id], income, dt);
  buildingIncome(state, income, dt);

  for (const cult of state.cults) if (cult.alive) tickCult(state, cult, income[cult.id] || { off: 0, inf: 0 }, dt);
  tickNetwork(state, dt);
  tickEpoch(state, dt);
  tickRise(state, dt);
  if (state.scars.some((r) => r.until <= state.time)) state.scars = state.scars.filter((r) => r.until > state.time);
  tickTales(state, dt);
}

function tickSettlement(state, s, cover, income, dt) {
  let inn = false;
  for (const k in cover) if (cover[k].herberge > 0) inn = true;
  // Ermüdung durch Predigten klingt ab, nahe einem eigenen Heilhaus doppelt so schnell
  for (const k in s.fatigue) s.fatigue[k] = Math.max(0, s.fatigue[k] - PREACH.fatigueDecayPerSec * (cover[k]?.heilhaus > 0 ? BUILD.heilhaus.fatigue : 1) * dt);
  if (s.pop < s.cap * (inn ? 1 + BUILD.herberge.capBonus : 1)) s.pop += s.pop * (SIM.popGrowthPerMin / 60) * dt;
  winterNight(state, s, dt);

  const free = unaffiliated(s);
  const conv = {};
  let convSum = 0;
  for (const k in s.f) {
    const n = s.f[k];
    if (n <= 0.001) continue;
    const cid = +k, cult = state.cults[cid], c = cover[cid] || noCover();
    const share = n / s.pop;
    tickFaith(state, s, cid, c, dt);

    // Abfall bei schwachem Glauben
    if (s.faith[k] < FAITH.defectBelow) s.f[k] -= n * FAITH.defectRate * ((FAITH.defectBelow - s.faith[k]) / FAITH.defectBelow) * dt;

    // Mundpropaganda und Tempel ziehen Ungebundene an
    const feast = s.feast > state.time && s.feastBy === cid ? DOCTRINE.feast.wordOfMouth : 1;
    const wom = free * SPREAD.wordOfMouth * share * (s.faith[k] / 100) * (1 + c.altar * (BUILD.altar.wordOfMouth - 1)) * mult(cult, 'wordOfMouth') * feast;
    const temple = free * BUILD.tempel.convert * c.tempel * mult(cult, 'templeConvert');
    conv[cid] = (wom + temple) * dt;
    convSum += conv[cid];

    // Einkommen aus Hingabe; Statuen zusätzlich je erreichtem Anhänger
    const devotion = s.f[k] * (s.faith[k] / 100);
    let off = devotion * INCOME.offeringsPerFollower;
    if (inNet(cult, s.id)) off *= INCOME.netOfferings;
    if (s.lord?.charter === cid) off *= EPOCH_RULES.charterOfferings;
    if (s.bounty > state.time && s.bountyBy === cid) off *= POWERS.fuelle.offerings;
    income[cid].off += off * dt;
    income[cid].inf += (devotion * INCOME.influencePerFollower + c.statue * s.f[k] * BUILD.statue.perFollower) * dt;
  }
  const scale = convSum > free ? free / convSum : 1;
  for (const cid in conv) s.f[cid] += conv[cid] * scale;
  tickHeresy(state, s, dt);
}

// Grundertrag der Gebäude, einmal je Gebäude; jeder weitere Speicher bringt nur die Hälfte
function buildingIncome(state, income, dt) {
  const stores = {};
  for (const b of state.buildings) {
    if (!isDone(state, b)) continue;
    if (b.type === 'tempel') income[b.cid].off += BUILD.tempel.offerings * buildingStats(b, state).mult * dt;
    else if (b.type === 'statue') income[b.cid].inf += BUILD.statue.influence * buildingStats(b, state).mult * dt;
    else if (b.type === 'speicher') (stores[b.cid] ||= []).push(buildingStats(b, state).mult);
  }
  for (const cid in stores) {
    stores[cid].sort((a, b) => b - a).forEach((m, i) => {
      income[cid].off += BUILD.speicher.perPlace * state.cults[cid].net.length * m * BUILD.speicher.next ** i * dt;
    });
  }
}

function tickCult(state, cult, inc, dt) {
  cult.offerings += inc.off * cult.incomeMult * cult.offeringMult * mult(cult, 'offerings');
  // Lehre der Waage: Jeder Pakt bringt beiden etwas ein
  for (const o of state.cults) {
    if (o !== cult && o.alive && hasPact(state, cult.id, o.id) && (cult.doctrine === 'waage' || o.doctrine === 'waage')) cult.offerings += DOCTRINE.pactOfferings * dt;
  }
  cult.influence += (inc.inf + INCOME.baseInfluence * dt) * cult.incomeMult * (cult.influenceMult ?? 1);
  if (hasCommandment(cult, 'wandern')) sendPilgrim(state, cult, dt);
  cult.followers = followersOf(state, cult.id);
  checkAscension(state, cult);
  checkUnlocks(state, cult, POWER_IDS);
  cult.stats.peak = Math.max(cult.stats.peak, cult.tier);
  // Ein KI-Kult ohne Anhänger zerfällt; der Spieler verliert, wenn seine Gemeinde
  // erlischt, nachdem er schon Prophet war (als Prediger fängt er einfach neu an).
  if (cult.followers >= 0.5 || state.time <= 90) return;
  if (!cult.isPlayer) extinguish(state, cult);
  else if (!state.outcome && cult.stats.peak >= 1) { state.outcome = 'lose'; state.fx.push({ type: 'defeat', reason: 'empty' }); }
}

// Gebot „wandern": Aus dem Herzort zieht ein Pilger in den nächsten Ort, der dir nicht folgt.
function sendPilgrim(state, cult, dt) {
  cult.pilgrimT += dt;
  if (cult.pilgrimT < COMMANDMENT.pilgrimEvery) return;
  cult.pilgrimT = 0;
  const home = state.settlements[cult.heart];
  if (!((home.f[cult.id] || 0) >= 1)) return;
  const to = nearestSettlement(state, home.x, home.y, (s) => s !== home && dominantCult(s) !== cult.id);
  if (to) state.wanderers.push({ id: state.nextId++, x: home.x, y: home.y, cid: cult.id, target: to.id, face: 1, kind: 'pilger', n: 1, inn: null });
}

// Stufen bis Halbgott über Anhänger; Gott wird man nur durch die Erhebung (rise.js).
function checkAscension(state, cult) {
  const next = TIERS[cult.tier + 1];
  if (!next || cult.followers < next.at) return;
  cult.tier++;
  // Aufstieg wird gefeiert: Glaube in allen eigenen Orten steigt
  addFaithEverywhere(state, cult.id, 10);
  state.fx.push({ type: 'ascend', cid: cult.id, tier: cult.tier });
  if (cult.commandmentsOffered < cult.tier) offerCommandments(state, cult);
  if (!cult.isPlayer) logMsg(state, `${cult.leaderName} (${cult.name}) ist jetzt ${next.name}.`, 'warn');
}

// Erloschener Kult: Heiligtümer verfallen, Erhebung, Pakte und Groll gegen ihn enden
function extinguish(state, cult) {
  endRise(state, cult, 'erloschen');
  leaveBunds(state, cult.id);
  cult.alive = false;
  cult.disciples = [];
  cult.net = [];
  for (const s of state.settlements) {
    if (s.holy === cult.id) s.holy = null;
    delete s.f[cult.id]; delete s.faith[cult.id];
  }
  for (const b of state.buildings) if (b.cid === cult.id) leaveRuin(state, b);
  state.buildings = state.buildings.filter((b) => b.cid !== cult.id);
  for (const o of state.cults) {
    delete o.pacts[cult.id];
    if (o.ai?.grudge === cult.id) o.ai.grudge = null;
    if (o.ai?.betray?.target === cult.id) o.ai.betray = null;
  }
  if (state.challenge?.from === cult.id) state.challenge = null;
  logMsg(state, `${cult.name} ist erloschen. Seine Heiligtümer verfallen.`, 'info');
}
