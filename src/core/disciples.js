// Jünger: Berufung, Entsendung, Wirkung am Ort, Überlaufen.
//
// Jünger = { id, name, trait, sid|null, bid|null, x, y, moving, doubt, t }
//   sid gesetzt = dient an diesem Ort, bid = hält den Thron, beides null = begleitet den Anführer.
import { DISCIPLE, EVENTS, BUILD } from './config.js';
import { TRAITS, TRAIT_IDS } from './data/traits.js';
import { PERSONALITIES } from './data/personalities.js';
import { EPOCHS } from './data/epochs.js';
import { shuffle } from './rng.js';
import { dist, addFollowers, logMsg } from './state.js';
import { ask, waiting, OUTCOMES } from './decisions.js';
import { doPreach, canPreachAt } from './actions.js';
import { isDone, buildingStats } from './buildings.js';
import { stealFactor } from './doctrine.js';
import { moveToward } from './movement.js';

export function discipleSlots(state, cult) {
  const schools = state.buildings.filter((b) => b.cid === cult.id && b.type === 'schule' && isDone(state, b)).length;
  return Math.min(DISCIPLE.max, DISCIPLE.slots[cult.tier] + cult.extraSlots + schools);
}

// ---------- Berufung ----------

function freeNames(state, n) {
  const used = new Set(state.cults.flatMap((c) => c.disciples.map((d) => d.name)));
  const free = shuffle(state, EPOCHS[state.epoch].disciples.filter((o) => !used.has(o)));
  return Array.from({ length: n }, (_, i) => free[i] || `Namenlos ${state.nextId + i}`);
}

export function addDisciple(state, cult, trait, name = freeNames(state, 1)[0]) {
  const L = cult.leader;
  const d = { id: state.nextId++, name, trait, sid: null, bid: null, x: L.x - 20, y: L.y + 16, moving: false, doubt: 0, t: 0 };
  cult.disciples.push(d);
  cult.stats.maxDisciples = Math.max(cult.stats.maxDisciples, cult.disciples.length);
  state.fx.push({ type: 'disciple', kind: 'neu', cid: cult.id, did: d.id, x: d.x, y: d.y });
  return d;
}

// Freier Platz: Drei Kandidaten mit verschiedenen Begabungen stellen sich vor.
function recruit(state, cult) {
  if (state.time < cult.recruitAt || cult.leader.dead > 0 || cult.disciples.length >= discipleSlots(state, cult)) return;
  if (cult.isPlayer && waiting(state, 'juenger')) return;
  cult.recruitAt = state.time + DISCIPLE.recruitPause;
  const has = cult.disciples.map((d) => d.trait);
  const traits = shuffle(state, TRAIT_IDS.filter((t) => !has.includes(t))).slice(0, DISCIPLE.candidates);
  if (!cult.isPlayer) {
    const likes = PERSONALITIES[cult.personality].traits;
    const rank = (t) => (likes.includes(t) ? likes.indexOf(t) : 99);
    addDisciple(state, cult, traits.sort((a, b) => rank(a) - rank(b))[0]);
    return;
  }
  const names = freeNames(state, traits.length);
  ask(state, {
    kind: 'juenger', title: 'Jemand möchte dir folgen',
    text: 'Drei stehen vor dir, einen Platz hast du frei. Wen nimmst du mit?',
    options: traits.map((t, i) => ({ id: t, label: `${names[i]}, ${TRAITS[t].name}`, hint: TRAITS[t].desc, ok: true })),
    fallback: traits[0], data: { names: Object.fromEntries(traits.map((t, i) => [t, names[i]])) },
  }, { time: EVENTS.choiceTime });
}

OUTCOMES.juenger = (state, cid, d, trait) => {
  const cult = state.cults[cid];
  if (cult.disciples.length >= DISCIPLE.max) return;
  addDisciple(state, cult, trait, d.data.names[trait]);
  logMsg(state, `${d.data.names[trait]} folgt dir. ${TRAITS[trait].quip} Entsende ${TRAITS[trait].name} an einen Ort.`, 'good');
};

// ---------- Entsendung ----------

// target: Ortsnummer (sid) oder Kennung des eigenen Throns (bid); null ruft den Jünger zu dir zurück.
export function canSendDisciple(state, cid, did, target) {
  const d = state.cults[cid].disciples.find((o) => o.id === did);
  if (!d) return { ok: false, reason: 'Diesen Jünger hast du nicht' };
  if (target === null) return { ok: true };
  if (state.settlements[target]) return { ok: true };
  const b = state.buildings.find((o) => o.id === target);
  if (!b || b.type !== 'thron' || b.cid !== cid) return { ok: false, reason: 'Jünger dienen an Orten oder an deinem Thron' };
  return { ok: true };
}

export function sendDisciple(state, cid, did, target) {
  const check = canSendDisciple(state, cid, did, target);
  if (!check.ok) return check;
  const d = state.cults[cid].disciples.find((o) => o.id === did);
  const atThrone = target !== null && !state.settlements[target];
  d.sid = target === null || atThrone ? null : target;
  d.bid = atThrone ? target : null;
  d.moving = target !== null;
  d.doubt = 0; d.t = 0;
  state.fx.push({ type: 'disciple', kind: 'los', cid, did, x: d.x, y: d.y });
  return { ok: true };
}

const goalOf = (state, cult, d) => {
  if (d.sid !== null) { const s = state.settlements[d.sid]; return { x: s.x + 34, y: s.y + 26 }; }
  const b = d.bid !== null && state.buildings.find((o) => o.id === d.bid);
  return b ? { x: b.x + 34, y: b.y + 26 } : null;
};

// Jeder Schritt: Entsandte laufen los, die übrigen begleiten den Anführer.
export function moveDisciples(state, cult, dt) {
  for (const d of cult.disciples) {
    if (d.moving) {
      const g = goalOf(state, cult, d);
      if (!g) { d.moving = false; d.bid = null; continue; }
      if (moveToward(state, d, g.x, g.y, DISCIPLE.speed, dt)) {
        d.moving = false;
        state.fx.push({ type: 'disciple', kind: 'da', cid: cult.id, did: d.id, x: d.x, y: d.y });
      }
    } else if (d.sid === null && d.bid === null && cult.leader.dead <= 0) {
      const L = cult.leader;
      if (Math.hypot(d.x - L.x, d.y - L.y) > 45) moveToward(state, d, L.x, L.y, DISCIPLE.speed * 1.4, dt);
    }
  }
}

// ---------- Wirkung ----------

// Stärke eines Jüngers: 1, in Reichweite einer eigenen Schule 1,5
export function strengthOf(state, cult, d) {
  const near = state.buildings.some((b) => b.cid === cult.id && b.type === 'schule' && isDone(state, b) && dist(b, d) <= buildingStats(b).radius);
  return near ? BUILD.schule.aide : 1;
}

// Wirkt am Ort sid ein Jünger mit dieser Begabung? 0 = nein, sonst seine Stärke.
export function aidePower(state, cult, sid, trait) {
  for (const d of cult.disciples) if (d.sid === sid && !d.moving && d.trait === trait) return strengthOf(state, cult, d);
  return 0;
}

// Baumeister in 300 Umkreis (dient an einem Ort in der Nähe): seine Stärke, sonst 0
export function builderPower(state, cid, x, y) {
  let best = 0;
  const cult = state.cults[cid];
  for (const d of cult.disciples) {
    if (d.trait !== 'baumeister' || d.moving || d.sid === null || Math.hypot(d.x - x, d.y - y) > DISCIPLE.baumeister.radius) continue;
    best = Math.max(best, strengthOf(state, cult, d));
  }
  return best;
}

// Dient irgendwo ein Jünger mit dieser Begabung?
export const hasAide = (cult, trait) => cult.disciples.some((d) => d.trait === trait && d.sid !== null && !d.moving);

// Alle 0,5 s: Berufung, Arbeit am Ort, Zweifel
export function tickDisciples(state, dt) {
  for (const cult of state.cults) {
    if (!cult.alive) continue;
    recruit(state, cult);
    for (const d of [...cult.disciples]) {
      if (d.moving || d.sid === null) continue;
      work(state, cult, d, dt);
      doubt(state, cult, d, dt);
    }
  }
}

function work(state, cult, d, dt) {
  const s = state.settlements[d.sid];
  if (d.trait === 'redner') {
    d.t += dt;
    if (d.t < DISCIPLE.redner.every) return;
    d.t = 0;
    if (canPreachAt(state, cult.id, s.id)) doPreach(state, cult.id, s, DISCIPLE.redner.power * strengthOf(state, cult, d));
  } else if (d.trait === 'heiler') {
    s.plague = 0;
  } else if (d.trait === 'haendler') {
    cult.offerings += DISCIPLE.haendler.offerings * strengthOf(state, cult, d) * cult.incomeMult * dt;
  } else if (d.trait === 'verfuehrer') {
    const rate = DISCIPLE.verfuehrer.rate * strengthOf(state, cult, d) * dt;
    for (const k in s.f) {
      if (+k === cult.id || s.f[k] <= 0) continue;
      const n = s.f[k] * rate * stealFactor(state, s, +k, cult.id);
      if (n <= 0) continue;
      s.f[k] -= n;
      addFollowers(s, cult.id, n);
      cult.stats.converted += n;
    }
  }
}

// Fällt der Glaube am Einsatzort zu lange unter 25, läuft der Jünger zum stärksten Rivalen dort über.
function doubt(state, cult, d, dt) {
  const s = state.settlements[d.sid];
  const weak = (s.f[cult.id] || 0) >= 1 && s.faith[cult.id] < DISCIPLE.doubtBelow;
  d.doubt = weak ? d.doubt + dt : Math.max(0, d.doubt - dt);
  if (d.doubt < DISCIPLE.doubtTime) return;
  let to = null;
  for (const o of state.cults) if (o.alive && o !== cult && (s.f[o.id] || 0) >= 1 && (!to || s.f[o.id] > s.f[to.id])) to = o;
  if (!to || to.disciples.length >= DISCIPLE.max) return;   // niemand da, der ihn aufnimmt: Er zweifelt weiter
  cult.disciples = cult.disciples.filter((o) => o !== d);
  cult.recruitAt = state.time + DISCIPLE.recruitPause;
  d.doubt = 0; d.t = 0;
  to.disciples.push(d);
  state.fx.push({ type: 'defect', cid: cult.id, to: to.id, did: d.id, x: d.x, y: d.y });
  if (cult.isPlayer) logMsg(state, `${d.name} hat in ${s.name} den Glauben verloren und folgt jetzt ${to.leaderName}!`, 'bad');
  else if (to.isPlayer) logMsg(state, `${d.name} verlässt ${cult.leaderName} und schließt sich dir an!`, 'good');
}

// Thronwache: bester Jünger am Thron. Rückgabe Tempo 0..1.
export function throneGuard(cult, bid) {
  let best = 0;
  for (const d of cult.disciples) if (d.bid === bid && !d.moving) best = Math.max(best, d.trait === 'waechter' ? DISCIPLE.waechter.hold : DISCIPLE.hold);
  return best;
}

