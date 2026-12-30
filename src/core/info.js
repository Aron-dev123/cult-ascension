// Lesehilfen für Oberfläche und KI: ändern nie etwas.
import { BUILD, DISCIPLE, POWERS, META } from './config.js';
import { EPOCHS } from './data/epochs.js';
import { dist } from './state.js';
import { BUILDING_TYPES, unlockLevel, isUnlocked, isDone } from './buildings.js';
import { POWER_IDS } from './powers.js';
import { hasBlessing } from './meta.js';

export { faithTarget } from './faith.js';
export { atThrone, riseClaim, riseStatus, throneOf } from './rise.js';
export { holyStatus, netRoads } from './network.js';
export { knowsNumbers } from './doctrine.js';
export { incomeOf } from './economy.js';

// Was wird als Nächstes frei? { kind: 'buildings'|'powers', id, name, at, left } oder null. only: nur diese Art
export function nextUnlock(state, cid, only = null) {
  const c = state.cults[cid], ep = EPOCHS[state.epoch];
  const next = [
    ...BUILDING_TYPES.map((id) => ({ kind: 'buildings', id, name: ep.buildings[id].name, at: BUILD[id].at })),
    ...POWER_IDS.map((id) => ({ kind: 'powers', id, name: ep.powers[id].name, at: POWERS[id].at })),
  ].filter((o) => (!only || o.kind === only) && !isUnlocked(c, o.kind, o.id)).sort((a, b) => a.at - b.at)[0];
  return next ? { ...next, left: Math.ceil(next.at - unlockLevel(c)) } : null;
}

// Sieht viewer die Absicht von target? Warte (1000 Umkreis), Späher (700) oder ein Spitzel.
export function seesIntent(state, viewer, target) {
  const me = state.cults[viewer], L = state.cults[target].leader;
  if (viewer === target || (me.spies?.[target] || 0) > state.time) return true;
  return state.buildings.some((b) => b.type === 'warte' && b.cid === viewer && isDone(state, b) && dist(b, L) <= BUILD.warte.sight)
    || me.disciples.some((d) => d.trait === 'spaeher' && !d.moving && dist(d, L) <= DISCIPLE.spaeher.radius);
}

// Absicht der KI als kurzer Satz. intent = { kind, sid?, cid?, bid? }
export function intentText(state, cult) {
  const i = cult.ai?.intent;
  if (!i) return '';
  const place = i.sid != null ? state.settlements[i.sid]?.name : null;
  const who = i.cid != null ? (i.cid === 0 ? 'dich' : state.cults[i.cid]?.leaderName) : null;
  switch (i.kind) {
    case 'predigen': return place ? `Will in ${place} predigen` : 'Sucht neue Zuhörer';
    case 'abwerben': return `Will ${who ?? 'Rivalen'} in ${place ?? 'der Nähe'} Anhänger abwerben`;
    case 'wandern': return 'Geht Wanderern nach';
    case 'bauen': return place ? `Will bei ${place} bauen` : 'Sammelt für einen Bau';
    case 'wunder': return place ? `Bereitet ein Wunder bei ${place} vor` : 'Bereitet ein Wunder vor';
    case 'staerken': return `Will den Glauben in ${place ?? 'eigenen Orten'} festigen`;
    case 'aufstand': return `Eilt nach ${place}, um einen Aufstand zu beruhigen`;
    case 'fund': return 'Läuft zum Fundort';
    case 'thron': return 'Strebt die Erhebung an';
    case 'erheben': return 'Hält den Thron';
    case 'stoeren': return `Will ${i.cid === 0 ? 'deine Erhebung' : `die Erhebung von ${who}`} stören`;
    case 'angriff': return `Will ${who ?? 'einen Rivalen'}${place ? ` bei ${place}` : ''} mit einem Wunder treffen`;
    case 'heilen': return `Eilt nach ${place}, um die Seuche zu heilen`;
    case 'geschenk': return `Bringt dem Herrn von ${place} Geschenke`;
    case 'duell': return `Sucht das Duell gegen ${who}`;
    default: return 'Wartet ab';
  }
}

// Segen „unscheinbar": Rivalen lassen diesen Kult anfangs in Ruhe (die KI fragt vor jedem Angriff).
export const isShy = (state, cid) => hasBlessing(state.cults[cid], 'unscheinbar') && state.time < META.shyTime;
