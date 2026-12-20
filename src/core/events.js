// Zufallsereignisse: Seuche, Fest, Pilgerzug, Komet, Dürre. Texte je Epoche.
import { EVENTS } from './config.js';
import { range, pick } from './rng.js';
import { logMsg } from './state.js';

const TEXT = {
  stamm: {
    plague: (s) => `Fieber geht um in ${s}! Ein Regenzauber könnte heilen.`,
    fest: (s) => `In ${s} wird das Erntefeuer entzündet. Die Herzen sind offen.`,
    pilger: 'Eine Sippe auf Wanderschaft zieht durchs Land.',
    komet: 'Ein Feuerstern zieht über den Himmel!',
    duerre: 'Dürre! Die Vorräte schrumpfen.',
  },
  mittel: {
    plague: (s) => `Die Seuche wütet in ${s}! Eine Heilquelle könnte helfen.`,
    fest: (s) => `Markttag in ${s}. Die Leute sind gesellig und neugierig.`,
    pilger: 'Ein Pilgerzug kommt über die Pässe.',
    komet: 'Ein Komet steht am Himmel! Man flüstert von Zeichen.',
    duerre: 'Missernte! Die Vorräte schrumpfen.',
  },
  neu: {
    plague: (s) => `Grippewelle in ${s}! Eine Heilungsshow käme gut an.`,
    fest: (s) => `Stadtfest in ${s}. Alle sind draußen.`,
    pilger: 'Ein Bus voller Sinnsucher ist angekommen.',
    komet: 'Ein Komet in allen Nachrichten! Die Leute suchen Antworten.',
    duerre: 'Wirtschaftskrise! Die Spenden brechen ein.',
  },
};

export function scheduleNext(state) {
  state.nextEvent = state.time + range(state, EVENTS.minGap, EVENTS.maxGap);
}

export function tickEvents(state, dt) {
  for (const s of state.settlements) {
    if (s.plague <= 0) continue;
    s.plague = Math.max(0, s.plague - dt);
    const loss = s.pop * EVENTS.plagueLoss * dt;
    // Verlust trifft alle Gruppen anteilig
    const k = loss / s.pop;
    for (const c in s.f) s.f[c] *= 1 - k;
    s.pop -= loss;
    for (const c in s.faith) s.faith[c] = Math.max(0, s.faith[c] - 0.3 * dt);
  }
  if (state.nextEvent === undefined) scheduleNext(state);
  if (state.time < state.nextEvent) return;
  scheduleNext(state);
  fire(state, pick(state, ['plague', 'plague', 'fest', 'fest', 'pilger', 'komet', 'duerre']));
}

export function fire(state, kind) {
  const T = TEXT[state.epoch];
  if (kind === 'plague') {
    const options = state.settlements.filter((s) => s.pop > 30 && s.plague <= 0);
    if (!options.length) return;
    const s = pick(state, options);
    s.plague = EVENTS.plagueDuration;
    logMsg(state, T.plague(s.name), 'warn');
    state.fx.push({ type: 'event', kind, x: s.x, y: s.y });
  } else if (kind === 'fest') {
    const s = pick(state, state.settlements);
    for (const c in s.faith) s.faith[c] = Math.min(100, s.faith[c] + 20);
    for (const c in s.fatigue) s.fatigue[c] = 0;
    logMsg(state, T.fest(s.name), 'info');
    state.fx.push({ type: 'event', kind, x: s.x, y: s.y });
  } else if (kind === 'pilger') {
    const from = pick(state, state.settlements);
    for (let i = 0; i < 6; i++) {
      const to = pick(state, state.settlements);
      state.wanderers.push({ id: state.nextId++, x: from.x + range(state, -40, 40), y: from.y + range(state, -40, 40), cid: null, target: to.id, face: 1 });
    }
    logMsg(state, T.pilger, 'info');
  } else if (kind === 'komet') {
    // Aufgestiegene profitieren, Unbekannte verlieren an Glaubwürdigkeit
    for (const s of state.settlements) {
      for (const c in s.faith) {
        const delta = state.cults[c].tier >= 1 ? 8 : -8;
        s.faith[c] = Math.max(0, Math.min(100, s.faith[c] + delta));
      }
    }
    logMsg(state, T.komet, 'info');
    state.fx.push({ type: 'event', kind });
  } else if (kind === 'duerre') {
    for (const c of state.cults) c.offerings *= 0.8;
    logMsg(state, T.duerre, 'warn');
  }
}
