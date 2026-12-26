// Befehle der Anführer und ihre unmittelbaren Wirkungen.
import { PREACH, LEADER, EPOCH_RULES, META, WORLD, DOCTRINE } from './config.js';
import { rand } from './rng.js';
import { addFollowers, addFaith, unaffiliated, nearestSettlement, tierOf, dominantCult } from './state.js';
import { isNight } from './clock.js';
import { mult, stealFactor } from './doctrine.js';
import { hasBlessing } from './meta.js';
import { isLit, charterBlocks, addScandal } from './epochrules.js';

export { dominantCult };

export function commandMove(state, cid, x, y) {
  const L = state.cults[cid].leader;
  if (L.dead > 0 || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  // Am Kartenrand ist Schluss
  const edge = (v) => Math.max(0, Math.min(WORLD.size, v));
  L.task = { kind: 'move', x: edge(x), y: edge(y) };
  L.channel = 0;
  return true;
}

export function commandPreach(state, cid, sid) {
  const L = state.cults[cid].leader;
  if (L.dead > 0 || !canPreach(state, cid, sid).ok) return false;
  L.task = { kind: 'preach', sid };
  L.channel = 0;
  return true;
}

// Darf der Kult hier predigen (auch Sendungen und Redner)? Mit Begründung.
export function canPreach(state, cid, sid) {
  const s = state.settlements[sid];
  const cult = state.cults[cid];
  if (!s) return { ok: false, reason: 'Diesen Ort gibt es nicht' };
  const top = dominantCult(s);
  if (top !== null && top !== cid && (cult.pacts[top] || 0) > state.time) return { ok: false, reason: `Hier hat dein Paktpartner ${state.cults[top].leaderName} die Mehrheit` };
  if (s.veil && s.veil.until > state.time && s.veil.cid !== cid) return { ok: false, reason: 'Ein Schleier liegt über dem Ort, niemand hört dich' };
  if (charterBlocks(state, s, cid)) return { ok: false, reason: `${state.cults[s.lord.charter].leaderName} besitzt hier den Freibrief von ${s.lord.name}` };
  return { ok: true };
}

export const canPreachAt = (state, cid, sid) => canPreach(state, cid, sid).ok;

// Kraft einer Predigt ohne Ermüdung (Stufe, Segen, Gebote, Nacht)
export function preachPower(state, cid, s) {
  const cult = state.cults[cid];
  let m = tierOf(cult).preach * (cult.preachMult ?? 1) * mult(cult, 'preach');
  if (isNight(state)) {
    if (state.epoch === 'stamm' && isLit(state, s, cid)) m *= EPOCH_RULES.litPreach;
    if (hasBlessing(cult, 'nachtauge')) m *= META.nightPreach;
  }
  return m;
}

// Was eine Predigt hier brächte, ohne etwas zu ändern: { free, steals: {cid: n}, total }
export function preachPlan(state, cid, s, power = 1) {
  const cult = state.cults[cid];
  const tired = 1 + (s.fatigue[cid] || 0);
  const m = (power * preachPower(state, cid, s)) / tired;
  const un = unaffiliated(s);
  // Ausgeruhte Zuhörer: mindestens einer kommt mit
  const free = un > 0 ? Math.min(un, Math.max((power * PREACH.atLeast) / tired, un * PREACH.unaffiliatedRate * m)) : 0;
  const steals = {};
  let total = free;
  const lure = mult(cult, 'preachSteal');
  for (const k in s.f) {
    if (+k === cid || s.f[k] <= 0) continue;
    const n = s.f[k] * Math.min(1, PREACH.stealRate * m * lure * (1 - (s.faith[k] ?? 50) / 100) * stealFactor(state, s, +k, cid));
    if (n > 0) { steals[k] = n; total += n; }
  }
  return { free, steals, total };
}

// Ergebnis einer vollendeten Predigt. power < 1: Sendung oder Redner.
export function doPreach(state, cid, s, power = 1) {
  const cult = state.cults[cid];
  const plan = preachPlan(state, cid, s, power);
  addFollowers(s, cid, plan.total);
  let stolen = 0;
  // Lehre der Glut: Wer zuhört, zweifelt danach am eigenen Kult (wo man abwerben kann, siehe stealFactor)
  const doubt = cult.doctrine === 'glut' ? DOCTRINE.doubt * Math.min(1, power) : 0;
  for (const k in plan.steals) {
    s.f[k] -= plan.steals[k]; stolen += plan.steals[k];
    if (doubt) addFaith(s, +k, -doubt * stealFactor(state, s, +k, cid));
  }
  addFaith(s, cid, PREACH.faithGain * Math.min(1, power));
  s.fatigue[cid] = (s.fatigue[cid] || 0) + Math.min(1, power);
  cult.stats.converted += plan.total;
  cult.stats.stolen = (cult.stats.stolen || 0) + stolen;
  if (stolen > 0) addScandal(state, cid, Math.min(EPOCH_RULES.scandalStealMax, stolen * EPOCH_RULES.scandalPerSteal));
  state.fx.push({ type: 'preach', x: s.x, y: s.y, cid });
  if (plan.total >= 0.5) state.fx.push({ type: 'convert', x: s.x, y: s.y, cid, n: plan.total });
  return plan.total;
}

export function convertWanderer(state, cid, w) {
  const cult = state.cults[cid];
  w.cid = cid;
  w.inn = null;
  const home = nearestSettlement(state, w.x, w.y, (s) => (s.f[cid] || 0) >= 1) || nearestSettlement(state, w.x, w.y);
  w.target = home.id;
  const n = w.n ?? 1;
  cult.stats.converted += n;
  // Lehre des Weges: Jeder zweite bringt einen Begleiter mit
  if (cult.doctrine === 'weg' && w.kind !== 'begleiter' && rand(state) < DOCTRINE.companion) {
    state.wanderers.push({ id: state.nextId++, x: w.x - 14, y: w.y + 10, cid, target: home.id, face: w.face, kind: 'begleiter', n: 1, inn: null });
    cult.stats.converted++;
  }
  state.fx.push({ type: 'convert', x: w.x, y: w.y, cid, n });
}

export const inPreachRange = (L, s) => Math.hypot(L.x - s.x, L.y - s.y) <= LEADER.preachRange;
