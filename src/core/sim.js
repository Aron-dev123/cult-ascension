// Simulationsschritt: Bewegung, Predigten, Wanderer, Glaube, Einkommen.
import { SIM, LEADER, WORLD, FAITH, SPREAD, INCOME, BUILD, PREACH, TIERS, HERESY } from './config.js';
import { terrainAt, T } from './world.js';
import { rand, pick } from './rng.js';
import { unaffiliated, followersOf, logMsg, createSplinter } from './state.js';
import { tickAI } from './ai.js';
import { tickDiplomacy } from './diplomacy.js';
import { declineChallenge } from './duel.js';
import { doPreach, convertWanderer, inPreachRange, canPreachAt } from './actions.js';
import { coverage, buildingStats } from './buildings.js';
import { tickEvents } from './events.js';

const WANDER_SPEED = 45;
const CONVERTED_SPEED = 75;

export function step(state, dt = SIM.dt) {
  if (state.outcome) return;
  state.time += dt;
  tickAI(state, dt);
  for (const cult of state.cults) if (cult.alive) updateLeader(state, cult, dt);
  updateWanderers(state, dt);
  state.econT += dt;
  while (state.econT >= SIM.econInterval) {
    state.econT -= SIM.econInterval;
    econTick(state, SIM.econInterval);
  }
}

function moveToward(state, obj, tx, ty, speed, dt) {
  const dx = tx - obj.x, dy = ty - obj.y;
  const d = Math.hypot(dx, dy);
  const slow = terrainAt(state.seed, obj.x, obj.y) === T.WATER ? SIM.waterSlow : 1;
  const stepLen = speed * slow * dt;
  if (d <= stepLen) { obj.x = tx; obj.y = ty; return true; }
  obj.x += (dx / d) * stepLen;
  obj.y += (dy / d) * stepLen;
  if (Math.abs(dx) > 1) obj.face = dx > 0 ? 1 : -1;
  return false;
}

function updateLeader(state, cult, dt) {
  const L = cult.leader;
  if (L.dead > 0) {
    L.dead -= dt;
    if (L.dead <= 0) respawn(state, cult);
    return;
  }
  const task = L.task;
  if (!task) return;
  if (task.kind === 'move') {
    if (moveToward(state, L, task.x, task.y, LEADER.speed, dt)) L.task = null;
  } else if (task.kind === 'preach') {
    const s = state.settlements[task.sid];
    if (!inPreachRange(L, s)) {
      // Am Ortsrand stehen bleiben, nicht mitten im Dorf.
      const d = Math.hypot(L.x - s.x, L.y - s.y) || 1;
      const stand = LEADER.preachRange * 0.55;
      moveToward(state, L, s.x + ((L.x - s.x) / d) * stand, s.y + ((L.y - s.y) / d) * stand, LEADER.speed, dt);
      L.channel = 0;
      return;
    }
    L.channel += dt;
    if (L.channel >= LEADER.preachTime) {
      // Ein inzwischen geschlossener Pakt verhindert die Predigt
      if (canPreachAt(state, cult.id, s.id)) doPreach(state, cult.id, s);
      L.task = null;
      L.channel = 0;
    }
  }
}

// Wiedergeburt am größten eigenen Ort
function respawn(state, cult) {
  const home = [...state.settlements].sort((a, b) => (b.f[cult.id] || 0) - (a.f[cult.id] || 0))[0];
  cult.leader.x = home.x + 30; cult.leader.y = home.y + 30;
  cult.leader.dead = 0;
  state.fx.push({ type: 'respawn', cid: cult.id, x: cult.leader.x, y: cult.leader.y });
  if (cult.isPlayer) logMsg(state, `Du kehrst in ${home.name} zurück!`, 'good');
}

function updateWanderers(state, dt) {
  // Nachschub: Ungebundene verlassen ihre Orte und ziehen umher.
  if (state.wanderers.length < WORLD.wanderers && rand(state) < dt * 0.6) {
    const from = pick(state, state.settlements);
    if (unaffiliated(from) >= 6) {
      from.pop -= 1;
      state.wanderers.push({ id: state.nextId++, x: from.x, y: from.y, cid: null, target: randomTarget(state, from), face: 1 });
    }
  }
  const leaders = state.cults.filter((c) => c.alive && c.leader.dead <= 0);
  for (let i = state.wanderers.length - 1; i >= 0; i--) {
    const w = state.wanderers[i];
    if (w.cid === null) {
      for (const c of leaders) {
        if (Math.hypot(c.leader.x - w.x, c.leader.y - w.y) <= LEADER.wandererRange) {
          convertWanderer(state, c.id, w);
          break;
        }
      }
    }
    const s = state.settlements[w.target];
    if (moveToward(state, w, s.x + ((w.id * 37) % 40) - 20, s.y + ((w.id * 53) % 40) - 20, w.cid === null ? WANDER_SPEED : CONVERTED_SPEED, dt)) {
      if (w.cid !== null) {
        s.pop += 1;
        s.f[w.cid] = (s.f[w.cid] || 0) + 1;
        if (s.faith[w.cid] === undefined) s.faith[w.cid] = FAITH.start;
        state.wanderers.splice(i, 1);
      } else if (rand(state) < 0.35) {
        s.pop += 1;
        state.wanderers.splice(i, 1);
      } else {
        w.target = randomTarget(state, s);
      }
    }
  }
}

function randomTarget(state, from) {
  const near = state.settlements.filter((s) => s !== from && Math.hypot(s.x - from.x, s.y - from.y) < 900);
  return (near.length ? pick(state, near) : pick(state, state.settlements)).id;
}

export function econTick(state, dt) {
  tickEvents(state, dt);
  tickDiplomacy(state);
  if (state.pactOffer && (state.time > state.pactOffer.until || !state.cults[state.pactOffer.from].alive)) state.pactOffer = null;
  if (state.challenge && (state.time > state.challenge.until || !state.cults[state.challenge.from].alive)) declineChallenge(state);
  const cov = coverage(state);
  const income = [];
  const inc = (cid) => (income[cid] ||= { off: 0, inf: 0 });

  for (const s of state.settlements) {
    // Ermüdung durch Predigten klingt ab
    for (const k in s.fatigue) s.fatigue[k] = Math.max(0, s.fatigue[k] - PREACH.fatigueDecayPerSec * dt);
    if (s.pop < s.cap) s.pop += s.pop * (SIM.popGrowthPerMin / 60) * dt;

    const free = unaffiliated(s);
    const conv = {};
    let convSum = 0;

    for (const k in s.f) {
      const cid = +k;
      const n = s.f[k];
      if (n <= 0.001) continue;
      const c = cov[s.id][cid] || { altar: 0, tempel: 0, statue: 0 };
      const share = n / s.pop;

      // Glaube treibt auf einen Zielwert; Rivalen mit mehr Anwesenheit drücken ihn.
      let rivalShare = 0;
      for (const o in s.f) if (+o !== cid) rivalShare = Math.max(rivalShare, s.f[o] / s.pop);
      const shield = Math.min(1, c.statue) * BUILD.statue.shield;
      const pressure = FAITH.rivalPressureMax * Math.max(0, Math.min(1, rivalShare - share)) * (1 - shield);
      const bonus = Math.min(BUILD.faithBonusMax, c.altar * BUILD.altar.faith + c.tempel * BUILD.tempel.faith);
      const target = FAITH.base + bonus - pressure;
      const f = s.faith[k];
      s.faith[k] = f + Math.sign(target - f) * Math.min(Math.abs(target - f), FAITH.drift * dt);

      // Abfall bei schwachem Glauben
      if (s.faith[k] < FAITH.defectBelow) {
        s.f[k] -= n * FAITH.defectRate * ((FAITH.defectBelow - s.faith[k]) / FAITH.defectBelow) * dt;
      }

      // Mundpropaganda und Tempel ziehen Ungebundene an
      const wom = free * SPREAD.wordOfMouth * share * (s.faith[k] / 100) * (1 + c.altar * (BUILD.altar.wordOfMouth - 1));
      const temple = free * BUILD.tempel.convert * c.tempel;
      conv[cid] = (wom + temple) * dt;
      convSum += conv[cid];

      // Einkommen aus Hingabe; Statuen zusätzlich je erreichtem Anhänger
      const devotion = s.f[k] * (s.faith[k] / 100);
      inc(cid).off += devotion * INCOME.offeringsPerFollower * dt;
      inc(cid).inf += (devotion * INCOME.influencePerFollower + c.statue * s.f[k] * BUILD.statue.perFollower) * dt;
    }

    const scale = convSum > free ? free / convSum : 1;
    for (const cid in conv) s.f[cid] += conv[cid] * scale;
    checkHeresy(state, s, dt);
  }

  // Grundertrag der Gebäude, einmal je Gebäude
  for (const b of state.buildings) {
    const m = buildingStats(b).mult;
    if (b.type === 'tempel') inc(b.cid).off += BUILD.tempel.offerings * m * dt;
    else if (b.type === 'statue') inc(b.cid).inf += BUILD.statue.influence * m * dt;
  }

  for (const cult of state.cults) {
    if (!cult.alive) continue;
    cult.offerings += inc(cult.id).off * cult.incomeMult;
    cult.influence += (inc(cult.id).inf + INCOME.baseInfluence * dt) * cult.incomeMult * (cult.influenceMult ?? 1);
    cult.followers = followersOf(state, cult.id);
    checkAscension(state, cult);
    cult.stats.peak = Math.max(cult.stats.peak ?? 0, cult.tier);
    // Ein KI-Kult ohne Anhänger zerfällt; der Spieler verliert, wenn seine Gemeinde
    // erlischt, nachdem er schon Prophet war (als Prediger fängt er einfach neu an).
    if (cult.followers < 0.5 && state.time > 90) {
      if (cult.isPlayer) {
        if (!state.outcome && cult.stats.peak >= 1) { state.outcome = 'lose'; state.fx.push({ type: 'defeat', reason: 'empty' }); }
      } else {
        extinguish(state, cult);
      }
    }
  }
}

// Lange schwacher Glaube in einer großen Gemeinde führt zur Spaltung.
function checkHeresy(state, s, dt) {
  for (const k in s.f) {
    const weak = s.f[k] >= HERESY.minFollowers && s.faith[k] < HERESY.faithBelow;
    s.heresy[k] = weak ? (s.heresy[k] || 0) + dt : Math.max(0, (s.heresy[k] || 0) - dt);
    if (s.heresy[k] < HERESY.time) continue;
    s.heresy[k] = 0;
    const parent = state.cults[k];
    const splinter = createSplinter(state, parent, s);
    if (!splinter) continue;
    logMsg(state, parent.isPlayer
      ? `Ketzerei in ${s.name}! ${splinter.leaderName} spaltet die Hälfte deiner Gemeinde ab.`
      : `Spaltung in ${s.name}: ${splinter.leaderName} sagt sich von ${parent.leaderName} los.`, parent.isPlayer ? 'bad' : 'warn');
    state.fx.push({ type: 'schism', x: s.x, y: s.y, cid: splinter.id });
  }
}

function checkAscension(state, cult) {
  const next = TIERS[cult.tier + 1];
  if (next && cult.followers >= next.at) {
    cult.tier++;
    // Aufstieg wird gefeiert: Glaube in allen eigenen Orten steigt
    for (const s of state.settlements) if (s.f[cult.id]) s.faith[cult.id] = Math.min(100, s.faith[cult.id] + 10);
    state.fx.push({ type: 'ascend', cid: cult.id, tier: cult.tier });
    if (cult.isPlayer && cult.tier === TIERS.length - 1 && !state.won) {
      state.won = true;
      state.fx.push({ type: 'victory' });
    }
    if (!cult.isPlayer) logMsg(state, `${cult.leaderName} (${cult.name}) ist jetzt ${next.name}.`, 'warn');
  }
}

// Erloschener Kult: Heiligtümer verfallen, Pakte und Groll gegen ihn enden
function extinguish(state, cult) {
  cult.alive = false;
  state.buildings = state.buildings.filter((b) => b.cid !== cult.id);
  for (const o of state.cults) {
    delete o.pacts[cult.id];
    if (o.ai?.grudge === cult.id) o.ai.grudge = null;
    if (o.ai?.betray?.target === cult.id) o.ai.betray = null;
  }
  if (state.challenge?.from === cult.id) state.challenge = null;
  logMsg(state, `${cult.name} ist erloschen. Seine Heiligtümer verfallen.`, 'info');
}
