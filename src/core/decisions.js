// Entscheidungen des Spielers: eine offene, dazu eine Warteschlange. KI-Kulte entscheiden sofort.
//
// Eine Entscheidung ist reines JSON:
//   { id, kind, title, text, sid?, options: [{ id, label, hint, ok, cost? }], fallback, until, time, data? }
// fallback ist die vorsichtige Wahl, die nach Ablauf der Zeit gilt (immer ausführbar).
// Was eine Wahl bewirkt, trägt jedes Modul in OUTCOMES ein: (state, cid, decision, optionId) => void
import { EVENTS } from './config.js';

export const OUTCOMES = {};

// Dem Spieler vorlegen. urgent drängt sich vor (Letztes Aufbegehren), time = Bedenkzeit.
export function ask(state, decision, { time = EVENTS.decisionTime, urgent = false } = {}) {
  const d = { id: state.nextId++, sid: null, data: null, ...decision, time, until: 0 };
  if (urgent && state.decision) { state.queue.unshift(state.decision); state.decision = null; }
  if (urgent) state.queue.unshift(d); else state.queue.push(d);
  nextDecision(state);
  return d;
}

function nextDecision(state) {
  if (state.decision || !state.queue.length) return;
  const d = state.queue.shift();
  d.until = state.time + d.time;
  state.decision = d;
  state.fx.push({ type: 'decision', kind: d.kind });
}

export const waiting = (state, kind) => state.decision?.kind === kind || state.queue.some((d) => d.kind === kind);

export function dropDecisions(state, test) {
  state.queue = state.queue.filter((d) => !test(d));
  if (state.decision && test(state.decision)) state.decision = null;
  nextDecision(state);
}

export const canPay = (c, cost) => c.offerings >= (cost?.offerings || 0) && c.influence >= (cost?.influence || 0);

// Reichen die Mittel inzwischen (nicht mehr)?
function refresh(state, d) {
  for (const o of d.options) if (o.cost) o.ok = canPay(state.cults[0], o.cost);
}

// Wahl des Spielers. Rückgabe { ok, reason }.
export function choose(state, optionId) {
  const d = state.decision;
  if (!d) return { ok: false, reason: 'Es gibt nichts zu entscheiden' };
  refresh(state, d);
  const o = d.options.find((q) => q.id === optionId);
  if (!o) return { ok: false, reason: 'Diese Möglichkeit gibt es nicht' };
  if (!o.ok) return { ok: false, reason: 'Dafür fehlen dir die Mittel' };
  state.decision = null;
  OUTCOMES[d.kind]?.(state, 0, d, optionId);
  nextDecision(state);
  return { ok: true };
}

export function tickDecisions(state) {
  const d = state.decision;
  if (!d) { nextDecision(state); return; }
  refresh(state, d);
  if (state.time < d.until) return;
  state.decision = null;
  OUTCOMES[d.kind]?.(state, 0, d, d.fallback);
  nextDecision(state);
}
