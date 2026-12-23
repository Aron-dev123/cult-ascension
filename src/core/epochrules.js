// Eigene Regeln je Epoche: Feuer und Nacht, Gunst der Herren, Sendung und Skandal.
import { EPOCH_RULES as R, LEADER, EVENTS, BUILD } from './config.js';
import { EPOCHS } from './data/epochs.js';
import { shuffle, rand } from './rng.js';
import { addFaithEverywhere, logMsg } from './state.js';
import { isNight, untilMorning } from './clock.js';
import { isDone, buildingStats } from './buildings.js';
import { doPreach, canPreach } from './actions.js';

export function setupEpoch(state) {
  if (state.epoch !== 'mittel') return;
  const names = shuffle(state, [...EPOCHS.mittel.lords]);
  [...state.settlements].sort((a, b) => b.pop - a.pop || a.id - b.id).slice(0, R.lords).forEach((s, i) => {
    s.lord = { name: names[i], favour: {}, charter: null };
  });
}

export function tickEpoch(state, dt) {
  if (state.epoch === 'mittel') tickLords(state, dt);
  else if (state.epoch === 'neu') tickScandal(state, dt);
}

// ---------- Stammeszeit: Feuer und Nacht ----------

// Hell ist ein Ort im Umkreis einer eigenen Feuerstelle. Ein Nachtfeuer leuchtet für alle.
export function isLit(state, s, cid) {
  if (s.lit > state.time) return true;
  return state.buildings.some((b) => b.type === 'altar' && b.cid === cid && isDone(state, b) && Math.hypot(b.x - s.x, b.y - s.y) < buildingStats(b).radius);
}

// Liegt der Ort für diesen Kult gerade im Dunkeln? (nur Stammeszeit, nur nachts)
export const isDark = (state, s, cid) => state.epoch === 'stamm' && isNight(state) && !isLit(state, s, cid);

export function canLightFire(state, cid, sid) {
  const s = state.settlements[sid], c = state.cults[cid];
  if (state.epoch !== 'stamm') return { ok: false, reason: 'Nachtfeuer gibt es nur in der Stammeszeit' };
  if (!s || !((s.f[cid] || 0) >= 1)) return { ok: false, reason: 'Dort hast du keine Anhänger' };
  if (s.lit > state.time) return { ok: false, reason: 'Dort brennt schon ein Nachtfeuer' };
  if (c.offerings < R.fireCost) return { ok: false, reason: 'Zu wenig Opfergaben' };
  return { ok: true, cost: R.fireCost };
}

export function lightFire(state, cid, sid) {
  const check = canLightFire(state, cid, sid);
  if (!check.ok) return check;
  const s = state.settlements[sid];
  state.cults[cid].offerings -= R.fireCost;
  s.lit = state.time + untilMorning(state);
  state.fx.push({ type: 'fire', cid, sid, x: s.x, y: s.y });
  return { ok: true };
}

// ---------- Mittelalter: Gunst der Herren ----------

export const charterBlocks = (state, s, cid) => !!s.lord && s.lord.charter !== null && s.lord.charter !== cid;

export function canGiveGift(state, cid, sid) {
  const s = state.settlements[sid], c = state.cults[cid];
  if (state.epoch !== 'mittel') return { ok: false, reason: 'Geschenke an Herren gibt es nur im Mittelalter' };
  if (!s?.lord) return { ok: false, reason: 'Hier regiert niemand, der sich beschenken ließe' };
  if (c.leader.dead > 0) return { ok: false, reason: 'Du bist tot' };
  if (Math.hypot(c.leader.x - s.x, c.leader.y - s.y) > LEADER.preachRange * 1.2) return { ok: false, reason: 'Geschenke überreicht man persönlich: Geh hin' };
  if ((s.lord.favour[cid] || 0) >= 100) return { ok: false, reason: `${s.lord.name} liebt dich schon über alles` };
  if (c.offerings < R.giftCost) return { ok: false, reason: 'Zu wenig Opfergaben' };
  return { ok: true, cost: R.giftCost };
}

export function giveGift(state, cid, sid) {
  const check = canGiveGift(state, cid, sid);
  if (!check.ok) return check;
  const s = state.settlements[sid], c = state.cults[cid];
  c.offerings -= R.giftCost;
  c.stats.gifts++;
  addFavour(s.lord, cid, R.giftFavour);
  for (const k in s.lord.favour) if (+k !== cid) addFavour(s.lord, +k, -R.giftOthers);
  state.fx.push({ type: 'gift', cid, sid, x: s.x, y: s.y });
  updateCharter(state, s);
  return { ok: true };
}

export function addFavour(lord, cid, d) {
  lord.favour[cid] = Math.max(0, Math.min(100, (lord.favour[cid] || 0) + d));
}

// Freibrief: mindestens 60 Gunst und mehr als jeder andere. Bei Gleichstand behält ihn der Inhaber.
export function updateCharter(state, s) {
  const L = s.lord;
  let best = null, bv = 0;
  for (const k in L.favour) {
    if (!state.cults[k].alive || L.favour[k] < R.charterAt) continue;
    if (L.favour[k] > bv || (L.favour[k] === bv && L.charter === +k)) { bv = L.favour[k]; best = +k; }
  }
  if (best === L.charter) return;
  const before = L.charter;
  L.charter = best;
  state.fx.push({ type: 'charter', cid: best, sid: s.id, x: s.x, y: s.y });
  if (best === 0) logMsg(state, `${L.name} gibt dir den Freibrief für ${s.name}. Rivalen dürfen dort nicht mehr predigen.`, 'good');
  else if (before === 0) logMsg(state, `Du verlierst den Freibrief für ${s.name}.`, 'bad');
  else if (best !== null) logMsg(state, `${state.cults[best].leaderName} besitzt jetzt den Freibrief für ${s.name}.`, 'warn');
}

function tickLords(state, dt) {
  for (const s of state.settlements) {
    if (!s.lord) continue;
    for (const k in s.lord.favour) addFavour(s.lord, +k, -R.favourLoss * dt);
    updateCharter(state, s);
  }
}

// Turnier: Jeder Herr würfelt seine Gunst neu; wer beliebt war, hat leicht bessere Karten.
export function tournament(state) {
  for (const s of state.settlements) {
    if (!s.lord) continue;
    for (const c of state.cults) {
      if (!c.alive) continue;
      s.lord.favour[c.id] = Math.min(100, Math.round(rand(state) * 75 + (s.lord.favour[c.id] || 0) * 0.25));
    }
    updateCharter(state, s);
  }
}

// ---------- Neuzeit: Sendung und Skandal ----------

// Sendegebiet: Umkreis eigener Leuchtsäulen (statue) und Sendemasten (warte)
export function inBroadcastArea(state, cid, s) {
  return state.buildings.some((b) => b.cid === cid && (b.type === 'statue' || b.type === 'warte') && isDone(state, b)
    && Math.hypot(b.x - s.x, b.y - s.y) <= buildingStats(b).radius);
}

export function canBroadcast(state, cid, sid) {
  const s = state.settlements[sid], c = state.cults[cid];
  if (state.epoch !== 'neu') return { ok: false, reason: 'Senden kann man erst in der Neuzeit' };
  if (!s) return { ok: false, reason: 'Diesen Ort gibt es nicht' };
  if (c.leader.dead > 0) return { ok: false, reason: 'Du bist tot' };
  if (!inBroadcastArea(state, cid, s)) return { ok: false, reason: `Außerhalb deines Sendegebiets (${EPOCHS.neu.buildings.statue.name} oder ${EPOCHS.neu.buildings.warte.name} nötig)` };
  if ((c.cd.senden || 0) > state.time) return { ok: false, reason: `Nächste Sendung in ${Math.ceil(c.cd.senden - state.time)} s` };
  return canPreach(state, cid, sid);
}

export function broadcast(state, cid, sid) {
  const check = canBroadcast(state, cid, sid);
  if (!check.ok) return check;
  const s = state.settlements[sid], c = state.cults[cid];
  c.cd.senden = state.time + R.broadcastCd;
  c.stats.broadcasts++;
  const gained = doPreach(state, cid, s, R.broadcastPower * (state.trend > state.time ? EVENTS.trendMult : 1));
  addScandal(state, cid, R.scandalBroadcast);
  state.fx.push({ type: 'broadcast', cid, sid, x: s.x, y: s.y });
  return { ok: true, gained };
}

// Skandal wächst nur in der Neuzeit, und nicht, solange du trendest.
export function addScandal(state, cid, n) {
  if (state.epoch !== 'neu' || state.trend > state.time) return;
  const c = state.cults[cid];
  c.scandal = Math.max(0, Math.min(100, c.scandal + n));
}

function tickScandal(state, dt) {
  for (const c of state.cults) {
    if (!c.alive) continue;
    if (c.scandal >= 100) expose(state, c);
    else c.scandal = Math.max(0, c.scandal - R.scandalLoss * dt);
  }
}

// Enthüllung: Alle wissen es. Was auch immer es ist.
function expose(state, c) {
  c.scandal = R.exposeRest;
  addFaithEverywhere(state, c.id, -R.exposeFaith);
  for (const s of state.settlements) if (s.f[c.id]) s.f[c.id] *= 1 - R.exposeLoss;
  const L = c.leader;
  state.scars.push({ kind: 'enthuellung', x: L.x, y: L.y, cid: c.id, t: state.time, until: state.time + BUILD.ruinTime });
  state.fx.push({ type: 'scandal', cid: c.id, x: L.x, y: L.y });
  logMsg(state, c.isPlayer
    ? `Enthüllung! Alles kommt heraus, sogar das mit dem Whirlpool. Glaube −${R.exposeFaith}, und ${Math.round(R.exposeLoss * 100)} % deiner Anhänger gehen.`
    : `Enthüllung über ${c.leaderName}! Die Anhänger laufen davon.`, c.isPlayer ? 'bad' : 'info');
}

// Wolfswinter: In dunklen Nächten verlieren Orte Bewohner. Hell ist ein Ort, sobald irgendein
// Kult dort Licht macht.
export function winterNight(state, s, dt) {
  if (!(state.winter > state.time) || !isNight(state)) return;
  if (state.cults.some((c) => c.alive && isLit(state, s, c.id))) return;
  const k = EVENTS.winterLoss * dt;
  for (const c in s.f) s.f[c] *= 1 - k;
  s.pop *= 1 - k;
}

