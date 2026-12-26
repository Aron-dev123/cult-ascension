// Wirtschaft: Was ein Ort, ein Gebäude und ein Kult je Sekunde bringen. Nur Rechnen, nichts ändern.
// Die Simulation (sim.js) und die Anzeige (incomeOf in info.js) benutzen dieselben Formeln.
import { SPREAD, INCOME, BUILD, FAITH, DOCTRINE, POWERS, EPOCH_RULES, DISCIPLE } from './config.js';
import { unaffiliated } from './state.js';
import { coverage, buildingStats, isDone, noCover } from './buildings.js';
import { mult, stealFactor } from './doctrine.js';
import { strengthOf } from './disciples.js';
import { hasPact } from './diplomacy.js';
import { inNet } from './network.js';

// Anteil der Gemeinde, der bei schwachem Glauben je Sekunde geht
export const defectRate = (faith) => (faith < FAITH.defectBelow ? FAITH.defectRate * ((FAITH.defectBelow - faith) / FAITH.defectBelow) : 0);

// Ungebundene, die Mundpropaganda und Tempel dieses Kults hier je Sekunde gewinnen.
// c: Gebäude-Wirkung am Ort aus coverage()
export function conversion(state, s, cid, c, free = unaffiliated(s)) {
  const cult = state.cults[cid];
  const feast = s.feast > state.time && s.feastBy === cid ? DOCTRINE.feast.wordOfMouth : 1;
  const talk = free * SPREAD.wordOfMouth * (s.f[cid] / s.pop) * (s.faith[cid] / 100) * (1 + c.altar * (BUILD.altar.wordOfMouth - 1)) * mult(cult, 'wordOfMouth') * feast;
  return talk + free * BUILD.tempel.convert * c.tempel * mult(cult, 'templeConvert');
}

// Opfergaben und Einfluss aus der Hingabe eines Orts; Statuen zusätzlich je erreichtem Anhänger
export function placeIncome(state, s, cid, c) {
  const devotion = s.f[cid] * (s.faith[cid] / 100);
  let off = devotion * INCOME.offeringsPerFollower;
  if (inNet(state.cults[cid], s.id)) off *= INCOME.netOfferings;
  if (s.lord?.charter === cid) off *= EPOCH_RULES.charterOfferings;
  if (s.bounty > state.time && s.bountyBy === cid) off *= POWERS.fuelle.offerings;
  return { off, inf: devotion * INCOME.influencePerFollower + c.statue * s.f[cid] * BUILD.statue.perFollower };
}

// Grundertrag der Gebäude je Kult: { cid: { off, inf } }. Jeder weitere Speicher bringt nur die Hälfte
export function buildingIncome(state) {
  const sum = {}, stores = {};
  const of = (cid) => (sum[cid] ||= { off: 0, inf: 0 });
  for (const b of state.buildings) {
    if (!isDone(state, b)) continue;
    if (b.type === 'tempel') of(b.cid).off += BUILD.tempel.offerings * buildingStats(b, state).mult;
    else if (b.type === 'statue') of(b.cid).inf += BUILD.statue.influence * buildingStats(b, state).mult;
    else if (b.type === 'speicher') (stores[b.cid] ||= []).push(buildingStats(b, state).mult);
  }
  for (const cid in stores) {
    stores[cid].sort((a, b) => b - a).forEach((m, i) => {
      of(cid).off += BUILD.speicher.perPlace * state.cults[cid].net.length * m * BUILD.speicher.next ** i;
    });
  }
  return sum;
}

// Aus dem Grundertrag wird, was wirklich in der Kasse landet (Schwierigkeit, Segen, Lehre, Pakte)
export function cultIncome(state, cult, base) {
  let offerings = base.off * cult.incomeMult * cult.offeringMult * mult(cult, 'offerings');
  // Lehre der Waage: Jeder Pakt bringt beiden etwas ein
  for (const o of state.cults) {
    if (o !== cult && o.alive && hasPact(state, cult.id, o.id) && (cult.doctrine === 'waage' || o.doctrine === 'waage')) offerings += DOCTRINE.pactOfferings;
  }
  return { offerings, influence: (base.inf + INCOME.baseInfluence) * cult.incomeMult * (cult.influenceMult ?? 1) };
}

// Händler an seinem Einsatzort
export const traderIncome = (state, cult, d) => DISCIPLE.haendler.offerings * strengthOf(state, cult, d) * cult.incomeMult;

// Fremde Anhänger, die ein Verführer je Sekunde von Kult victim herüberzieht
export const seduction = (state, cult, d, s, victim) => s.f[victim] * DISCIPLE.verfuehrer.rate * strengthOf(state, cult, d) * stealFactor(state, s, victim, cult.id);

// Laufende Änderung je Sekunde: { offerings, influence, followers }. Ohne einmalige Dinge wie Predigten,
// Wanderer und Wunder. followers = Mundpropaganda, Tempel und Verführer minus Abfall.
export function incomeOf(state, cid) {
  const cult = state.cults[cid];
  if (!cult?.alive) return { offerings: 0, influence: 0, followers: 0 };
  const cov = coverage(state), built = buildingIncome(state)[cid];
  const base = { off: built?.off ?? 0, inf: built?.inf ?? 0 };
  let followers = 0;
  for (const s of state.settlements) {
    const n = s.f[cid] || 0, c = cov[s.id];
    if (n <= 0.001) continue;
    const inc = placeIncome(state, s, cid, c[cid] || noCover());
    base.off += inc.off; base.inf += inc.inf;
    followers += conversion(state, s, cid, c[cid] || noCover()) - n * defectRate(s.faith[cid]);
  }
  const sum = cultIncome(state, cult, base);
  for (const o of state.cults) {
    for (const d of o.disciples) {
      if (d.moving || d.sid === null) continue;
      const s = state.settlements[d.sid];
      if (o === cult && d.trait === 'haendler') sum.offerings += traderIncome(state, cult, d);
      if (d.trait !== 'verfuehrer') continue;
      if (o === cult) { for (const k in s.f) if (+k !== cid) followers += seduction(state, o, d, s, +k); } else if (s.f[cid] > 0) followers -= seduction(state, o, d, s, cid);
    }
  }
  return { ...sum, followers };
}
