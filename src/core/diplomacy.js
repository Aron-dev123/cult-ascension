// Pakte zwischen Kulten: Angebot, Annahme, Ablauf, Verrat.
import { DIPLO } from './config.js';
import { PERSONALITIES } from './data/personalities.js';
import { rand, range } from './rng.js';
import { logMsg } from './state.js';

export const hasPact = (state, a, b) => (state.cults[a].pacts[b] || 0) > state.time;

// Wie gern nimmt die KI einen Pakt an? Schwächere und friedliche Kulte eher.
export function acceptChance(state, from, to) {
  const a = state.cults[from], b = state.cults[to];
  const p = PERSONALITIES[b.personality];
  const ratio = (a.followers + 5) / (b.followers + 5);
  return Math.max(0.05, Math.min(0.95, p.peace * 0.6 + (ratio - 1) * 0.3));
}

export function makePact(state, a, b) {
  const until = state.time + DIPLO.pactDuration;
  state.cults[a].pacts[b] = until;
  state.cults[b].pacts[a] = until;
  // Ein Intrigant plant vielleicht schon jetzt den Verrat
  for (const [x, y] of [[a, b], [b, a]]) {
    const c = state.cults[x];
    if (c.ai && !c.ai.betray && rand(state) < PERSONALITIES[c.personality].treachery * DIPLO.betrayChance / 0.6) {
      c.ai.betray = { target: y, at: state.time + range(state, 40, DIPLO.pactDuration - 20) };
    }
  }
}

// Spieler bietet an: kostet Einfluss, Antwort sofort.
export function proposePact(state, from, to) {
  const a = state.cults[from];
  if (a.influence < DIPLO.pactCost || hasPact(state, from, to) || !state.cults[to].alive) return null;
  a.influence -= DIPLO.pactCost;
  const yes = rand(state) < acceptChance(state, from, to);
  if (yes) makePact(state, from, to);
  return yes;
}

export function breakPact(state, a, b) {
  delete state.cults[a].pacts[b];
  delete state.cults[b].pacts[a];
}

// Bewusster Wortbruch: der andere grollt, die eigenen Anhänger zweifeln
export function renouncePact(state, a, b) {
  breakPact(state, a, b);
  const other = state.cults[b];
  if (other.ai) other.ai.grudge = a;
  for (const s of state.settlements) if (s.f[a]) s.faith[a] = Math.max(0, s.faith[a] - DIPLO.breakFaith);
}

export function tickDiplomacy(state) {
  for (const c of state.cults) {
    if (!c.alive || !c.ai?.betray) continue;
    const { target, at } = c.ai.betray;
    if (!hasPact(state, c.id, target)) { c.ai.betray = null; continue; }
    if (state.time < at) continue;
    c.ai.betray = null;
    breakPact(state, c.id, target);
    c.ai.grudge = target;
    if (target === 0) logMsg(state, `Verrat! ${c.leaderName} bricht den Pakt und fällt über deine Anhänger her.`, 'bad');
    state.fx.push({ type: 'betray', cid: c.id, target });
  }
}
