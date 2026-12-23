// Lehre und Gebote: Faktoren, Schutz vor Abwerbung, Wahl eines Gebots, Aktion „Fest".
import { DOCTRINE_MODS, COMMANDMENT_MODS, DOCTRINE, COMMANDMENT, DISCIPLE, EVENTS } from './config.js';
import { COMMANDMENTS, COMMANDMENT_IDS } from './data/doctrines.js';
import { PERSONALITIES } from './data/personalities.js';
import { EPOCHS } from './data/epochs.js';
import { shuffle } from './rng.js';
import { addFaith, logMsg } from './state.js';
import { ask, OUTCOMES } from './decisions.js';
import { hasBlessing } from './meta.js';
import { aidePower } from './disciples.js';

// Produkt aller Faktoren aus Lehre und Geboten, z. B. mult(cult, 'wordOfMouth')
export function mult(cult, key) {
  let m = DOCTRINE_MODS[cult.doctrine]?.[key] ?? 1;
  for (const id of cult.commandments) m *= COMMANDMENT_MODS[id]?.[key] ?? 1;
  return m;
}

export const hasCommandment = (cult, id) => cult.commandments.includes(id);

// Lehre des Schleiers: Fremde kennen deine Zahlen nicht (Anzeige und KI fragen hier nach).
export const knowsNumbers = (state, viewer, target) => viewer === target || state.cults[target].doctrine !== 'schleier';

// Wie gut kann thief am Ort s Anhänger von victim abwerben? 0 = gar nicht, 1 = ungeschützt.
// Gilt für alles Werben (Predigt, Sendung, Zeichen, Verführer). Zorn ist Gewalt, den hält nur
// ein Pakt oder der Schleier über dem Ort auf (siehe powers.js).
export function stealFactor(state, s, victim, thief) {
  const v = state.cults[victim];
  if ((state.cults[thief].pacts[victim] || 0) > state.time) return 0;
  if (veiledFor(state, s, victim)) return 0;
  if (v.doctrine === 'schleier' && (s.faith[victim] ?? 0) >= DOCTRINE.veilFaith) return 0;
  let k = 1;
  if (v.doctrine === 'wurzel' && s.holy === victim) k *= DOCTRINE.rootShield;
  if (hasCommandment(v, 'schweigen')) k *= COMMANDMENT.silence;
  k *= Math.max(0, 1 - DISCIPLE.waechter.block * aidePower(state, v, s.id, 'waechter'));
  return k;
}

export const veiledFor = (state, s, cid) => !!s.veil && s.veil.until > state.time && s.veil.cid === cid;

// ---------- Gebote ----------

// Beim ersten Aufstieg zum Propheten und zum Halbgott: eines aus drei zufälligen Geboten.
export function offerCommandments(state, cult) {
  cult.commandmentsOffered++;
  const n = COMMANDMENT.choices + (hasBlessing(cult, 'viertes') ? 1 : 0);
  const ids = shuffle(state, COMMANDMENT_IDS.filter((id) => !hasCommandment(cult, id))).slice(0, n);
  if (!cult.isPlayer) {
    const likes = PERSONALITIES[cult.personality].commandments;
    const rank = (id) => (likes.includes(id) ? likes.indexOf(id) : 99);
    addCommandment(state, cult, ids.sort((a, b) => rank(a) - rank(b))[0]);
    return;
  }
  ask(state, {
    kind: 'gebot', title: cult.commandmentsOffered === 1 ? 'Dein erstes Gebot' : 'Ein weiteres Gebot',
    text: 'Was sollen die Menschen in deinem Namen tun? Das Gebot gilt bis zum Ende der Runde.',
    options: ids.map((id) => ({ id, label: COMMANDMENTS[id].name, hint: COMMANDMENTS[id].desc, ok: true })),
    fallback: ids[0],
  }, { time: EVENTS.choiceTime });
}

export function addCommandment(state, cult, id) {
  if (!COMMANDMENTS[id] || hasCommandment(cult, id)) return false;
  cult.commandments.push(id);
  state.fx.push({ type: 'commandment', cid: cult.id, id });
  if (cult.isPlayer) logMsg(state, `„${COMMANDMENTS[id].name}." So sei es.`, 'good');
  return true;
}

OUTCOMES.gebot = (state, cid, d, id) => { addCommandment(state, state.cults[cid], id); };

// ---------- Aktion „Fest" (Lehre des Festes) ----------

export function canFeast(state, cid, sid) {
  const c = state.cults[cid], s = state.settlements[sid];
  if (c.doctrine !== 'fest') return { ok: false, reason: 'Nur die Lehre des Festes kann feiern' };
  if (!s || !((s.f[cid] || 0) >= 1)) return { ok: false, reason: 'Dort hast du keine Anhänger' };
  if (s.feast > state.time && s.feastBy === cid) return { ok: false, reason: 'Dort wird schon gefeiert' };
  if (c.offerings < DOCTRINE.feast.cost) return { ok: false, reason: 'Zu wenig Opfergaben' };
  return { ok: true, cost: DOCTRINE.feast.cost };
}

export function holdFeast(state, cid, sid) {
  const check = canFeast(state, cid, sid);
  if (!check.ok) return check;
  const c = state.cults[cid], s = state.settlements[sid], F = DOCTRINE.feast;
  c.offerings -= F.cost;
  s.feast = state.time + F.time;
  s.feastBy = cid;
  s.fatigue[cid] = 0;
  addFaith(s, cid, F.faith);
  c.stats.feasts++;
  state.fx.push({ type: 'feast', cid, sid, x: s.x, y: s.y });
  return { ok: true };
}

// Namen der Epoche für Texte
export const powerName = (state, id) => EPOCHS[state.epoch].powers[id].name;
export const buildingName = (state, type) => EPOCHS[state.epoch].buildings[type].name;
