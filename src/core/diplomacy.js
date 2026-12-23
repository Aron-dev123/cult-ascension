// Pakte zwischen Kulten: Angebot, Annahme, Ablauf, Verrat.
import { DIPLO, META } from './config.js';
import { PERSONALITIES } from './data/personalities.js';
import { rand, range } from './rng.js';
import { logMsg, addFaithEverywhere } from './state.js';
import { mult } from './doctrine.js';
import { hasBlessing } from './meta.js';
import { leaveBunds } from './rise.js';

export const hasPact = (state, a, b) => (state.cults[a].pacts[b] || 0) > state.time;

export const pactCost = (state, cid) => Math.round(DIPLO.pactCost * mult(state.cults[cid], 'pactCost'));

// Dauer eines Pakts: Lehre der Waage und Segen „zunge" verdoppeln je einmal
export function pactTime(state, a, b) {
  const A = state.cults[a], B = state.cults[b];
  return DIPLO.pactDuration * Math.max(mult(A, 'pactTime'), mult(B, 'pactTime')) * (hasBlessing(A, 'zunge') || hasBlessing(B, 'zunge') ? 2 : 1);
}

// Wie gern nimmt die KI einen Pakt an? Schwächere und friedliche Kulte eher.
export function acceptChance(state, from, to) {
  const a = state.cults[from], b = state.cults[to];
  const p = PERSONALITIES[b.personality];
  const ratio = (a.followers + 5) / (b.followers + 5);
  const bonus = hasBlessing(a, 'zunge') ? META.pactBonus : 0;
  return Math.max(0.05, Math.min(0.95, p.peace * 0.6 + (ratio - 1) * 0.3 + bonus));
}

// quiet: Pakt aus Ketzerei, zählt nicht als geschlossen und wird nie verraten
export function makePact(state, a, b, { quiet = false } = {}) {
  const until = state.time + pactTime(state, a, b);
  state.cults[a].pacts[b] = until;
  state.cults[b].pacts[a] = until;
  if (quiet) return;
  // Ein Intrigant plant vielleicht schon jetzt den Verrat
  for (const [x, y] of [[a, b], [b, a]]) {
    const c = state.cults[x];
    c.stats.pacts++;
    if (c.ai && !c.ai.betray && rand(state) < PERSONALITIES[c.personality].treachery * DIPLO.betrayChance / 0.6) {
      c.ai.betray = { target: y, at: state.time + range(state, 40, DIPLO.pactDuration - 20) };
    }
  }
}

export function canPropose(state, from, to) {
  const a = state.cults[from], b = state.cults[to], cost = pactCost(state, from);
  const no = (reason) => ({ ok: false, reason, cost });
  if (!b || !b.alive || from === to) return no('Diesen Kult gibt es nicht mehr');
  if (hasPact(state, from, to)) return no('Ihr habt schon einen Pakt');
  if ([a, b].some((c) => c.rise?.act >= 1)) return no('Gegen die Erhebung besteht ein Bund');
  if (a.influence < cost) return no('Zu wenig Einfluss');
  return { ok: true, cost };
}

// Spieler bietet an: kostet Einfluss, Antwort sofort. null = Angebot nicht möglich.
export function proposePact(state, from, to) {
  const check = canPropose(state, from, to);
  if (!check.ok) return null;
  state.cults[from].influence -= check.cost;
  const yes = state.cults[to].isPlayer ? false : rand(state) < acceptChance(state, from, to);
  if (yes) makePact(state, from, to);
  return yes;
}

export function breakPact(state, a, b) {
  delete state.cults[a].pacts[b];
  delete state.cults[b].pacts[a];
}

// Bewusster Wortbruch: der andere grollt, die eigenen Anhänger zweifeln
export function renouncePact(state, a, b) {
  leaveBunds(state, a);
  breakPact(state, a, b);
  const other = state.cults[b];
  if (other.ai) other.ai.grudge = a;
  state.cults[a].stats.broken++;
  addFaithEverywhere(state, a, -DIPLO.breakFaith);
}

export function tickDiplomacy(state) {
  for (const c of state.cults) {
    if (!c.alive || !c.ai?.betray) continue;
    const { target, at } = c.ai.betray;
    if (!hasPact(state, c.id, target)) { c.ai.betray = null; continue; }
    if (state.time < at) continue;
    c.ai.betray = null;
    leaveBunds(state, c.id);
    breakPact(state, c.id, target);
    c.ai.grudge = target;
    if (target === 0) logMsg(state, `Verrat! ${c.leaderName} bricht den Pakt und fällt über deine Anhänger her.`, 'bad');
    state.fx.push({ type: 'betray', cid: c.id, target });
  }
}
