// Glaube: Zielwert mit Aufschlüsselung, Abfall, Ketzerei.
import { FAITH, BUILD, DISCIPLE, HERESY, OMEN, EPOCH_RULES } from './config.js';
import { logMsg, createSplinter } from './state.js';
import { coverage, noCover } from './buildings.js';
import { aidePower } from './disciples.js';
import { inNet } from './network.js';
import { isDark } from './epochrules.js';
import { veiledFor, hasCommandment, mult } from './doctrine.js';
import { makePact } from './diplomacy.js';

// Wohin treibt der Glaube von Kult cid am Ort s? { value, parts: [{ id, label, value }] }
// c: Gebäude-Wirkung aus coverage(); ohne Angabe wird sie berechnet (für die Oberfläche).
export function faithTarget(state, s, cid, c = coverage(state, s)[s.id][cid] || noCover()) {
  const cult = state.cults[cid];
  const parts = [{ id: 'grund', label: 'Grundglaube', value: FAITH.base }];
  const add = (id, label, value) => { if (Math.abs(value) >= 0.05) parts.push({ id, label, value }); };
  add('bauten', 'Heiligtümer', Math.min(BUILD.faithBonusMax, c.altar * BUILD.altar.faith + c.tempel * BUILD.tempel.faith));
  if (inNet(cult, s.id)) add('netz', 'Pilgernetz', FAITH.net);
  add('heiler', 'Heiler', DISCIPLE.heiler.faith * aidePower(state, cult, s.id, 'heiler'));
  add('druck', 'Druck der Rivalen', -rivalPressure(s, cid, c));
  if (isDark(state, s, cid)) add('nacht', 'Dunkle Nacht', -EPOCH_RULES.darkFaith);
  if (cult.isPlayer && state.omens.includes('kalt')) add('kalt', 'Kalte Herzen', -OMEN.faith);
  const sum = parts.reduce((a, p) => a + p.value, 0);
  return { value: Math.max(0, Math.min(100, sum)), parts };
}

// Rivalen mit mehr Anwesenheit drücken den Glauben; Statuen schirmen ab.
function rivalPressure(s, cid, c) {
  const pop = Math.max(1, s.pop);
  let rival = 0;
  for (const o in s.f) if (+o !== cid) rival = Math.max(rival, s.f[o] / pop);
  const shield = Math.min(1, c.statue) * BUILD.statue.shield;
  return FAITH.rivalPressureMax * Math.max(0, Math.min(1, rival - (s.f[cid] || 0) / pop)) * (1 - shield);
}

export function tickFaith(state, s, cid, c, dt) {
  const f = s.faith[cid], d = faithTarget(state, s, cid, c).value - f;
  if (d < 0 && veiledFor(state, s, cid)) return;
  const speed = FAITH.drift * dt * (d < 0 ? mult(state.cults[cid], 'faithLoss') : 1);
  s.faith[cid] = f + Math.sign(d) * Math.min(Math.abs(d), speed);
}

// Lange schwacher Glaube in einer großen Gemeinde führt zur Spaltung.
export function tickHeresy(state, s, dt) {
  for (const k in s.f) {
    const weak = s.f[k] >= HERESY.minFollowers && s.faith[k] < HERESY.faithBelow;
    const t = Math.max(0, (s.heresy[k] || 0) + (weak ? dt : -dt));
    if (weak && t >= HERESY.time * mult(state.cults[k], 'heresyTime')) split(state, state.cults[k], s);
    else if (t > 0) s.heresy[k] = t;
    else delete s.heresy[k];
  }
}

// Ketzerei: Die Hälfte der Gemeinde folgt ab jetzt jemand anderem.
export function split(state, parent, s) {
  delete s.heresy[parent.id];
  const splinter = createSplinter(state, parent, s);
  if (!splinter) return null;
  if (hasCommandment(parent, 'zweifeln')) makePact(state, parent.id, splinter.id, { quiet: true });
  else splinter.ai.grudge = parent.id;
  logMsg(state, parent.isPlayer
    ? `Ketzerei in ${s.name}! ${splinter.leaderName} spaltet die Hälfte deiner Gemeinde ab.`
    : `Spaltung in ${s.name}: ${splinter.leaderName} sagt sich von ${parent.leaderName} los.`, parent.isPlayer ? 'bad' : 'warn');
  state.fx.push({ type: 'schism', x: s.x, y: s.y, cid: splinter.id });
  return splinter;
}
