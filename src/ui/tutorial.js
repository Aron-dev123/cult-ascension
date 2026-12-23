// Einführung in Schritten: Jeder Hinweis erscheint, wenn er passt, und verschwindet,
// sobald der Spieler das Gezeigte getan hat. Der Fortschritt liegt im Spielstand.
import { BUILD, TIERS } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';

const ownBuildings = (st) => st.buildings.filter((b) => b.cid === 0).length;

const STEPS = [
  {
    text: (E, st) => `Tippe zweimal auf deinen Ort <b>${st.settlements[st.startSettlement].name}</b>. Dein Anführer predigt dort und gewinnt Anhänger.`,
    done: (st) => st.cults[0].followers >= 8,
  },
  {
    when: (st) => st.cults[0].offerings >= BUILD.altar.cost,
    text: (E) => `Genug Opfergaben! Tippe auf <b>Bauen</b>, wähle <b>${E.buildings.altar.name}</b> und setze das Gebäude neben deinen Ort. Es hält den Glauben warm, und deine Anhänger erzählen weiter.`,
    target: 'b-build',
    done: (st) => ownBuildings(st) >= 1,
    timeout: 60,
  },
  {
    text: (E) => `Gut. Ziehe weiter zu anderen Orten und predige dort. Ab <b>${TIERS[1].at} Anhängern</b> steigst du zum ${TIERS[1].name} auf.`,
    done: (st) => st.cults[0].tier >= 1,
  },
  {
    text: (E) => `Du bist ${TIERS[1].name}! Unter <b>Wunder</b> wartet <b>${E.powers.vision.name}</b>. Wunder wirken stärker, wenn viele deiner Anhänger zusehen.`,
    target: 'b-powers',
    done: (st) => Object.keys(st.cults[0].cd).length > 0,
  },
  {
    when: (st) => st.settlements.some((s) => (s.f[0] || 0) >= 3),
    text: () => `Der farbige Ring um einen Ort zeigt, wem die Menschen folgen; die Zahl daneben: deine Anhänger / Bewohner. Sinkt der <b>Glaube</b> deiner Anhänger, laufen sie davon. Komm wieder und predige, oder bau ein Heiligtum in der Nähe.`,
    done: () => false,
    timeout: 20,
  },
  {
    text: (E) => `Andere Kulte werben um dieselben Menschen. Unter <b>Kulte</b> siehst du sie und kannst Pakte schließen.`,
    target: 'b-cults',
    done: (st, ui) => ui.cultsMenu,
  },
  {
    when: (st) => st.cults[0].tier >= 2,
    text: () => `Als ${TIERS[2].name} kannst du andere Götter zum Duell fordern: Tippe ihren Anführer an. Verlierst du, kostet es einen Seelenfunken (Flammen oben links).`,
    done: (st) => st.cults[0].duelReady > 0,
    timeout: 40,
  },
];

// Liefert den aktuellen Hinweis {text, target} oder null
export function tutorialTick(state, ui) {
  const t = state.tut ?? (state.tut = { step: 0, since: state.time });
  while (t.step < STEPS.length) {
    const s = STEPS[t.step];
    if (s.done(state, ui) || (s.timeout && state.time - t.since > s.timeout)) {
      t.step++;
      t.since = state.time;
      continue;
    }
    if (s.when && !s.when(state)) { t.since = state.time; return null; }
    return { text: s.text(EPOCHS[state.epoch], state), target: s.target ?? null, key: t.step };
  }
  return null;
}
