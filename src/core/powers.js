// Wunder: Freischaltung, Kosten, Ziel, Abklingzeit, Wirkung.
import { POWERS, HERESY, EPOCH_RULES, COMMANDMENT, EVENTS } from './config.js';
import { unaffiliated, addFollowers, addFaith, addFaithEverywhere, addWanderer, addScar, dist, logMsg } from './state.js';
import { destroyBuilding, isUnlocked, intercept, wardedByFaith } from './buildings.js';
import { convertWanderer } from './actions.js';
import { hasPact } from './diplomacy.js';
import { mult, hasCommandment, stealFactor, veiledFor, buildingName } from './doctrine.js';
import { roadDistance } from './world.js';
import { cutPoint } from './movement.js';
import { darkHours } from './clock.js';
import { addScandal } from './epochrules.js';
import { hitThrone, throneShaken } from './rise.js';
import { split } from './faith.js';
import { updateNet } from './network.js';
import { variants } from './rumors.js';

export const POWER_IDS = ['vision', 'fuelle', 'schleier', 'zeichen', 'zorn', 'ruf', 'zwietracht', 'wegbruch'];
export const ATTACKS = ['zorn', 'zwietracht', 'wegbruch'];

export function cooldownLeft(state, cult, id) {
  return Math.max(0, (cult.cd[id] || 0) - state.time);
}

// Kosten in Einfluss, mit Lehre, Geboten und dunklen Stunden
export function powerCost(state, cid, id) {
  const cult = state.cults[cid];
  let cost = POWERS[id].cost;
  if (id === 'zorn') cost *= mult(cult, 'zornCost');
  if (ATTACKS.includes(id)) cost *= mult(cult, 'dreadCost');
  if (darkHours(state)) cost *= POWERS.darkCost;
  return Math.round(cost);
}

export function canUse(state, cid, id) {
  const cult = state.cults[cid];
  if (!isUnlocked(cult, 'powers', id)) return { ok: false, reason: `Erst ab ${POWERS[id].at} Anhängern` };
  if (cult.leader.dead > 0) return { ok: false, reason: 'Du bist tot' };
  if (cooldownLeft(state, cult, id) > 0) return { ok: false, reason: 'Lädt noch' };
  if (cult.influence < powerCost(state, cid, id)) return { ok: false, reason: 'Zu wenig Einfluss' };
  return { ok: true };
}

export function inRange(cult, id, x, y) {
  const r = POWERS[id].range;
  return !r || dist(cult.leader, { x, y }) <= r;
}

// ---------- Zielen ----------

const foe = (state, cid, o) => o !== cid && !hasPact(state, cid, o);

// Träfe ein Angriff am Ort s diesen Kult? (kein Pakt, kein Schleier)
const exposed = (state, cid, s, k) => foe(state, cid, k) && !veiledFor(state, s, k);

// Bei Gleichstand zählt das Letzte: Gebäude stehen oft im Ring, gleich weit vom Ort entfernt.
function nearestIn(list, p, radius) {
  let best = null, bd = radius;
  for (const o of list) { const d = dist(o, p); if (d <= bd) { bd = d; best = o; } }
  return best;
}

// Stärkster fremder Kult am Ort, den ein Angriff träfe
function victimAt(state, cid, s) {
  let best = null;
  for (const k in s.f) if (s.f[k] >= 1 && exposed(state, cid, s, +k) && (best === null || s.f[k] > s.f[best])) best = +k;
  return best;
}

// Trifft das Wunder bei (x, y) etwas? { ok, reason, s?: Ort, b?: Gebäude, r?: Straße, victim?: cid }
export function aim(state, cid, id, x, y) {
  const p = POWERS[id], at = { x, y };
  if (!inRange(state.cults[cid], id, x, y)) return { ok: false, reason: 'Zu weit weg von dir' };
  if (id === 'vision' || id === 'zeichen') return { ok: true };
  if (id === 'wegbruch') {
    let r = null, bd = p.radius;
    for (const o of state.roads) { if (o.cut > state.time) continue; const d = roadDistance(o, x, y); if (d <= bd) { bd = d; r = o; } }
    return r ? { ok: true, r } : { ok: false, reason: 'Hier führt kein Weg vorbei' };
  }
  if (id === 'zorn') {
    const b = nearestIn(state.buildings.filter((o) => foe(state, cid, o.cid)), at, p.radius);
    if (b && throneShaken(state, b)) return { ok: false, reason: 'Der Thron bebt noch vom letzten Treffer, ein neuer prallt ab' };
    if (b) return { ok: true, b };
  }
  if (id === 'zorn' || id === 'zwietracht') {
    const s = nearestIn(state.settlements.filter((o) => victimAt(state, cid, o) !== null), at, p.radius + 20);
    return s ? { ok: true, s, victim: victimAt(state, cid, s) } : { ok: false, reason: 'Hier gibt es keine Rivalen zu treffen' };
  }
  const s = nearestIn(state.settlements, at, p.radius);
  if (!s) return { ok: false, reason: 'Wähle einen Ort' };
  if (id !== 'ruf' && !((s.f[cid] || 0) >= 1)) return { ok: false, reason: 'Dort hast du keine Anhänger' };
  return { ok: true, s };
}

// Zuschauer: eigene Anhänger im Umkreis verstärken das Wunder und beten an.
function spectate(state, cid, x, y) {
  let n = 0;
  for (const s of state.settlements) {
    if (Math.hypot(s.x - x, s.y - y) > POWERS.spectatorRange || !s.f[cid]) continue;
    n += s.f[cid];
    addFaith(s, cid, POWERS.worshipFaith);
  }
  return n >= POWERS.spectatorMin ? POWERS.spectatorMult : 1;
}

function gain(state, cid, s, n) {
  state.cults[cid].stats.converted += n;
  if (n >= 0.5) state.fx.push({ type: 'convert', x: s.x, y: s.y, cid, n });
  return n;
}

function convertFree(state, cid, s, rate) {
  const n = unaffiliated(s) * rate;
  if (n > 0) addFollowers(s, cid, n);
  return Math.max(0, n);
}

// ---------- Wirkung ----------
// Jede Funktion bekommt das Ziel aus aim() und gibt { gained, boosted } zurück.

const EFFECT = {
  vision(state, cid, x, y, p) {
    const m = spectate(state, cid, x, y);
    let gained = 0;
    for (const s of state.settlements) {
      if (Math.hypot(s.x - x, s.y - y) > p.radius) continue;
      gained += gain(state, cid, s, convertFree(state, cid, s, p.convert * m));
      if (s.f[cid]) addFaith(s, cid, p.faith);
    }
    for (const w of [...state.wanderers]) if (w.cid === null && Math.hypot(w.x - x, w.y - y) <= p.radius) convertWanderer(state, cid, w);
    return { gained, boosted: m > 1 };
  },

  fuelle(state, cid, x, y, p, { s }) {
    // Mehr Bewohner, aber kein Ort wächst dadurch grenzenlos
    s.pop = Math.max(s.pop, Math.min(s.pop * (1 + p.pop), s.cap * p.popMax));
    s.bounty = state.time + p.time;
    s.bountyBy = cid;
  },

  schleier(state, cid, x, y, p, { s }) { s.veil = { cid, until: state.time + p.time }; },

  zeichen(state, cid, x, y, p) {
    // Regen vertreibt die Dürre. In der Neuzeit ist es nur eine Show.
    if (state.epoch !== 'neu') { state.wet = state.time + EVENTS.spell; if (state.drought) state.drought.until = Math.min(state.drought.until, state.time + EVENTS.spellEnds); }
    const m = spectate(state, cid, x, y);
    let gained = 0;
    for (const s of state.settlements) {
      if (Math.hypot(s.x - x, s.y - y) > p.radius) continue;
      const healed = s.plague > 0;
      s.plague = 0;
      let n = convertFree(state, cid, s, p.convert * m * (healed ? 2 : 1));
      for (const k in s.f) {
        if (+k === cid || (s.faith[k] ?? 50) >= 50) continue;   // nur Zweifler
        const steal = s.f[k] * p.steal * m * stealFactor(state, s, +k, cid);
        if (steal > 0) { s.f[k] -= steal; addFollowers(s, cid, steal); n += steal; }
      }
      gained += gain(state, cid, s, n);
      if (s.f[cid]) addFaith(s, cid, p.faith);
      if (healed && cid === 0) logMsg(state, variants('geheilt', state, { s: s.name }), 'good');
    }
    return { gained, boosted: m > 1 };
  },

  // Gewalt statt Werben: Lehren und Wächter schützen hier nicht, nur Pakt, Schleier und Warte.
  zorn(state, cid, x, y, p, { s, b }) {
    if (b) {
      if (intercept(state, [b.cid], b.x, b.y)) return { blocked: true };
      if (b.type === 'thron') { hitThrone(state, b, cid); return {}; }
      if (wardedByFaith(state, b)) {
        b.warded = true;
        if (b.cid === 0) logMsg(state, `Deine Wachen retten: ${buildingName(state, b.type)} steht noch.`, 'good');
        return { blocked: true };
      }
      destroyBuilding(state, b, cid);
      return {};
    }
    const victims = Object.keys(s.f).map(Number).filter((k) => s.f[k] > 0 && exposed(state, cid, s, k));
    if (intercept(state, victims, s.x, s.y)) return { blocked: true };
    const m = spectate(state, cid, s.x, s.y);
    let gained = 0;
    for (const k of victims) { const n = s.f[k] * p.steal * m; s.f[k] -= n; addFollowers(s, cid, n); gained += n; }
    addScar(state, 'zorn', s, cid, 90);
    return { gained: gain(state, cid, s, gained), boosted: m > 1 };
  },

  // Aus 700 Umkreis ziehen 6 % der Bewohner jeder Gruppe als Pilgerzug in den Zielort.
  ruf(state, cid, x, y, p, { s }) {
    for (const o of state.settlements) {
      if (o === s || dist(o, s) > p.area) continue;
      const leave = (n, who) => {
        if (n < 0.5) return;
        o.pop -= n;
        if (who !== null) o.f[who] -= n;
        addWanderer(state, o.x, o.y, s.id, 'pilger', { cid: who, n, settle: true });
      };
      leave(unaffiliated(o) * p.move, null);
      for (const k in o.f) leave(o.f[k] * p.move, +k);
    }
    for (const w of state.wanderers) if (w.cid === null && !w.settle && dist(w, s) <= p.area) { w.target = s.id; w.inn = null; w.settle = true; }
  },

  zwietracht(state, cid, x, y, p, { s, victim }) {
    addFaith(s, victim, -p.faith);
    if (s.f[victim] >= p.heresyFrom && s.faith[victim] < HERESY.faithBelow) split(state, state.cults[victim], s);
    else s.heresy[victim] = Math.max(s.heresy[victim] || 0, HERESY.time * 0.5);
    if (victim === 0) logMsg(state, variants('zwietracht', state, { s: s.name, n: p.faith }), 'bad');
  },

  wegbruch(state, cid, x, y, p, { r }) {
    const c = cutPoint(r);
    const others = state.cults.filter((o) => o.alive && foe(state, cid, o.id)).map((o) => o.id);
    if (intercept(state, others, c.x, c.y)) return { blocked: true };
    r.cut = state.time + p.time;
    addScar(state, 'beben', c, cid, p.time);
    state.fx.push({ type: 'cut', rid: r.id, x: c.x, y: c.y, cid, until: r.cut });
    for (const o of state.cults) if (o.alive) updateNet(state, o);
  },
};

// target: {x, y}; ohne Ziel wirkt das Wunder beim Anführer. Rückgabe: Erfolg.
// Warum es nicht geht, sagen canUse (Mittel) und aim (Ziel).
export function usePower(state, cid, id, target = null) {
  if (!EFFECT[id] || !canUse(state, cid, id).ok) return false;
  const cult = state.cults[cid], p = POWERS[id];
  const { x, y } = target || cult.leader;
  const hit = aim(state, cid, id, x, y);
  if (!hit.ok) return false;
  cult.influence -= powerCost(state, cid, id);
  cult.cd[id] = state.time + p.cd;
  cult.stats.powers[id] = (cult.stats.powers[id] || 0) + 1;
  const r = EFFECT[id](state, cid, x, y, p, hit) || {};
  if (ATTACKS.includes(id)) {
    addScandal(state, cid, EPOCH_RULES.scandalAttack);
    if (hasCommandment(cult, 'fuerchten')) addFaithEverywhere(state, cid, -COMMANDMENT.dreadFaith);
  }
  const at = hit.r ? cutPoint(hit.r) : hit.b ?? hit.s ?? { x, y };   // der Effekt sitzt dort, wo es trifft, nicht am Finger
  state.fx.push({ type: 'power', id, x: at.x, y: at.y, cid, radius: p.radius, gained: r.gained || 0, boosted: !!r.boosted, blocked: !!r.blocked });
  return true;
}
