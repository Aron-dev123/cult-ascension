// Kurze Hinweise, einer nach dem anderen und nur im passenden Moment. Jeder zeigt auf ein Ziel:
// sel = Knopf auf dem Schirm (der erste sichtbare gilt), at = Stelle auf der Karte.
// Der Fortschritt liegt im Spielstand (state.tut), die Spiellogik liest ihn nie.
import { BUILD, HOLY, RISE, EPOCH_RULES } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { TRAITS } from '../core/data/traits.js';
import { riseClaim, throneOf } from '../core/info.js';
import { nearest } from '../core/state.js';
import { isDone, isUnlocked } from '../core/buildings.js';
import { isDark, inBroadcastArea } from '../core/epochrules.js';
import { esc, pct } from './dom.js';

const mine = (st) => st.settlements.filter((s) => (s.f[0] || 0) >= 1);
const L = (st) => st.cults[0].leader;
const home = (st) => st.settlements[st.startSettlement];
const rising = (st) => st.cults.find((c) => !c.isPlayer && c.alive && c.rise);
const foe = (st) => st.cults.filter((c) => !c.isPlayer && c.alive && c.leader.dead <= 0).sort((a, b) => Math.hypot(a.leader.x - L(st).x, a.leader.y - L(st).y) - Math.hypot(b.leader.x - L(st).x, b.leader.y - L(st).y))[0];
const next = (st) => nearest(st.settlements.filter((s) => !((s.f[0] || 0) >= 1)), home(st));
const FIRST = 6;   // so viele Anhänger, dann ist Predigen gelernt
const tower = (st) => st.buildings.some((b) => b.cid === 0 && (b.type === 'statue' || b.type === 'warte') && isDone(st, b));

const EPOCH_STEP = {
  stamm: {
    when: (st) => mine(st).some((s) => isDark(st, s, 0)), done: (st) => st.settlements.some((s) => s.lit > st.time), time: 40,
    text: () => 'Nachts sinkt der Glaube im Dunkeln. Zünde im Ort ein <b>Nachtfeuer</b> an.',
    sel: ['[data-act="fire"]'], at: (st) => mine(st).find((s) => isDark(st, s, 0)),
  },
  mittel: {
    when: (st) => mine(st).some((s) => s.lord), done: (st) => st.cults[0].stats.gifts > 0, time: 40,
    text: (E, st) => `${esc(mine(st).find((s) => s.lord).lord.name)} herrscht hier. Ab ${EPOCH_RULES.charterAt} Gunst predigst nur noch du. <b>Schenke</b> etwas.`,
    sel: ['[data-act="gift"]'], at: (st) => mine(st).find((s) => s.lord),
  },
  neu: {
    when: (st) => tower(st) || (isUnlocked(st.cults[0], 'buildings', 'statue') && st.cults[0].offerings >= BUILD.statue.cost), done: (st) => st.cults[0].stats.broadcasts > 0, time: 60,
    text: (E, st) => (tower(st) ? 'Im Sendegebiet kannst du aus der Ferne <b>senden</b>. Das nährt aber den Skandal.' : `Baue eine <b>${E.buildings.statue.name}</b>. Rundherum kannst du dann senden, ohne hinzugehen.`),
    sel: ['[data-act="broadcast"]', '[data-act="build-pick"][data-type="statue"]', '#b-build'], at: (st) => (tower(st) ? st.settlements.find((s) => inBroadcastArea(st, 0, s)) : null),
  },
};

// urgent = drängt sich vor, wenn es gerade zählt; time = so viele Sekunden sichtbar, dann genügt es
const STEPS = [
  { id: 'predigen', when: () => true, done: (st) => st.cults[0].followers >= FIRST,
    text: (E, st, ui) => (st.cults[0].leader.task?.kind === 'preach' ? `Sie hören dir zu. Noch ein paar Predigten, bis dir <b>${FIRST}</b> folgen.`
      : ui.selected === home(st).id ? 'Jetzt <b>predigen</b>. Jede Predigt bringt dir neue Anhänger.' : `Drei Leute in <b>${esc(home(st).name)}</b> glauben dir schon. Tippe den Ort an.`),
    sel: ['[data-act="preach-here"]'], at: home },
  { id: 'bauen', when: (st) => st.cults[0].offerings >= BUILD.altar.cost && st.time > 8, done: (st) => st.cults[0].stats.built > 0,
    text: (E, st, ui) => (ui.build ? 'Ein guter Platz. Tippe auf <b>Hier bauen</b>.' : ui.sheet === 'build' ? `Nimm <b>${E.buildings.altar.name}</b>. ${st.epoch === 'stamm' ? 'Sie' : 'Er'} hält den Glauben wach.` : 'Deine Opfergaben reichen für ein Heiligtum. Öffne <b>Bauen</b>.'),
    sel: ['[data-act="build-confirm"]', '[data-act="build-pick"][data-type="altar"]', '#b-build'] },
  { id: 'weiter', when: (st) => st.cults[0].stats.built > 0 || (home(st).fatigue[0] || 0) >= 2, done: (st) => mine(st).length >= 2,
    text: (E, st, ui) => { const n = next(st); return ui.selected === n?.id ? 'Hier kennt dich noch niemand. <b>Predige</b>, dein Anführer läuft hin.' : `Zu Hause werden sie müde. Tippe auf <b>${esc(n?.name ?? 'den nächsten Ort')}</b> und predige dort.`; },
    sel: ['[data-act="preach-here"]'], only: (st, ui) => ui.selected === next(st)?.id, at: (st) => next(st) },
  { id: 'glaube', when: (st) => mine(st).length >= 2 && st.time > 60, done: () => false, time: 13,
    text: () => 'Sinkt der <b>Glaube</b>, laufen Leute weg. Predigten und Heiligtümer heben ihn.', sel: ['.faith'], at: (st) => mine(st).sort((a, b) => a.faith[0] - b.faith[0])[0] },
  { id: 'weihe', when: (st) => mine(st).some((s) => s.f[0] / s.pop > 0.35), done: (st) => st.settlements.some((s) => s.holy === 0), time: 40,
    text: () => `Folgen dir ${pct(HOLY.share)} mit Glaube ${HOLY.faith}, wird der Ort <b>geweiht</b>.`, sel: [], at: (st) => mine(st).sort((a, b) => b.f[0] / b.pop - a.f[0] / a.pop)[0] },
  { id: 'verlieren', when: (st) => st.cults[0].stats.peak >= 1, done: () => false, time: 13,
    text: () => 'Laufen dir jetzt <b>alle</b> davon, hast du verloren. Auch die Rivalen wollen Gott werden.', sel: ['#r-followers'] },
  { id: 'gebot', when: (st) => st.cults[0].commandments.length > 0, done: (st, ui) => ui.sheet === 'me', time: 13,
    text: () => 'Dein Gebot gilt bis zum Ende der Runde. Du findest es unter <b>Ich</b>.', sel: ['#b-me'] },
  { id: 'wunder', when: (st) => st.cults[0].unlocked.powers.length > 0, done: (st) => Object.keys(st.cults[0].stats.powers).length > 0, time: 60,
    text: (E) => `<b>${E.powers.vision.name}</b> ist bereit. Vor eigenem Publikum wirken Wunder stärker.`, sel: ['[data-act="power"]', '#b-powers'] },
  { id: 'juenger', when: (st) => st.cults[0].disciples.length > 0, done: (st) => st.cults[0].disciples.some((d) => d.sid !== null || d.bid !== null), time: 60,
    text: (E, st) => `<b>${esc(st.cults[0].disciples[0].name)}</b> folgt dir. Entsende den ${TRAITS[st.cults[0].disciples[0].trait].name} an einen Ort.`, sel: ['[data-act="send-start"]', '[data-act="send-pick"]', '#b-me'] },
  { id: 'netz', when: (st) => st.settlements.filter((s) => s.holy === 0).length >= 2, done: (st) => st.cults[0].net.length >= 4, time: 14,
    text: () => 'Geweihte Orte an Straßen zum <b>Herzort</b> bilden dein Pilgernetz. Es bringt mehr Opfergaben.', sel: [], at: (st) => st.settlements[st.cults[0].heart] },
  { id: 'epoche' },
  { id: 'rivalen', when: (st) => st.time > 200 || st.settlements.some((s) => (s.f[0] || 0) >= 1 && Object.keys(s.f).some((k) => +k && s.f[k] >= 3)), done: (st, ui) => ui.sheet === 'cults' || ui.selLeader !== null, time: 40,
    text: () => 'Andere werben um dieselben Leute. Unter <b>Kulte</b> siehst du sie und schließt Pakte.', sel: ['#b-cults'] },
  { id: 'stoeren', urgent: true, when: (st) => !!rising(st), done: () => false, time: 15,
    text: (E, st) => `${esc(rising(st).leaderName)} will Gott werden! Stell dich an den <b>Thron</b>, das bremst.`, sel: [], at: (st) => throneOf(st, rising(st).id) },
  { id: 'duell', when: (st) => st.cults[0].tier >= 2 && !!foe(st), done: (st) => st.cults[0].duelReady > 0, time: 14,
    text: () => 'Als Halbgott darfst du Rivalen zum <b>Duell</b> fordern. Geh hin und tippe sie an.', sel: ['[data-act="challenge"]'], at: (st) => foe(st).leader },
  { id: 'anspruch', when: (st) => st.cults[0].tier >= 2, done: (st, ui) => riseClaim(st, 0).ok, time: 15,
    text: () => `Mit ${RISE.places} Orten im Netz und genug Anhängern darfst du dich <b>erheben</b>.`, sel: ['.claim', '#b-me'] },
  { id: 'thron', urgent: true, when: (st) => riseClaim(st, 0).ok, done: (st) => !!throneOf(st, 0),
    text: () => 'Du darfst Gott werden! Baue jetzt den <b>Thron</b> auf einem Kraftort.', sel: ['[data-act="build-confirm"]', '[data-act="build-pick"][data-type="thron"]', '#b-build'] },
  { id: 'erhebung', urgent: true, when: (st) => { const b = throneOf(st, 0); return !!b && isDone(st, b) && riseClaim(st, 0).ok; }, done: (st) => !!st.cults[0].rise || st.won,
    text: () => 'Dein Thron ist fertig. Geh hin, tippe ihn an und beginne die <b>Erhebung</b>.', sel: ['[data-act="rise"]'], at: (st) => throneOf(st, 0) },
  { id: 'halten', urgent: true, when: (st) => !!st.cults[0].rise, done: () => false, time: 14,
    text: () => 'Bleib im Lichtkreis! Störer bremsen dich. Ein <b>Jünger</b> kann den Thron für dich halten.', sel: ['[data-act="throne-guard"]'], at: (st) => throneOf(st, 0) },
];
const GAP = 5;   // Sekunden Ruhe zwischen zwei Hinweisen

const stepOf = (st, id) => (id === 'epoche' ? { id, ...EPOCH_STEP[st.epoch] } : STEPS.find((s) => s.id === id));
// Unter diesem Namen merkt sich das Gerät, was schon gelernt ist (jede Epoche hat ihre eigene Regel)
const lesson = (st, id) => (id === 'epoche' ? `epoche-${st.epoch}` : id);

// Aktueller Hinweis { key, text, sel, at } oder null.
// learned = Lektionen aus früheren Runden (werden ergänzt), visible = der Hinweis war zuletzt wirklich zu sehen
export function tutorialTick(state, ui, { learned = null, visible = true } = {}) {
  let t = state.tut;
  if (!t?.done) {
    t = state.tut = { ...t, done: {}, cur: null, seen: 0, last: state.time, rest: 0 };
    if (learned) for (const { id } of STEPS) if (learned[lesson(state, id)]) t.done[id] = 1;
  }
  if (t.step >= 99 || state.outcome) return null;        // step 999: Prüfwerkzeuge schalten Hinweise ab
  const finish = (id, rest) => { t.done[id] = 1; if (learned) learned[lesson(state, id)] = 1; if (t.cur === id) t.cur = null; t.rest = state.time + rest; };
  const open = (id) => { const s = stepOf(state, id); if (t.done[id]) return false; if (s.done(state, ui)) { finish(id, 0); return false; } return s.when(state); };
  if (visible) t.seen = (t.seen || 0) + Math.max(0, state.time - (t.last ?? state.time));
  t.last = state.time;
  if (t.cur) {
    const s = stepOf(state, t.cur);
    if (s.done(state, ui) || (s.time && t.seen > s.time)) finish(t.cur, GAP);
    else if (!s.when(state)) t.cur = null;               // der Moment ist vorbei, vielleicht kommt er wieder
  }
  // Was drängt, kommt sofort. Alles andere wartet eine kleine Pause ab.
  const hot = !stepOf(state, t.cur)?.urgent && STEPS.find((s) => s.urgent && open(s.id));
  const id = hot ? hot.id : t.cur || (state.time < t.rest ? null : STEPS.find((s) => open(s.id))?.id);
  if (!id) return null;
  if (id !== t.cur) { t.cur = id; t.seen = 0; }
  const s = stepOf(state, id), E = EPOCHS[state.epoch];
  return { key: id, text: s.text(E, state, ui), sel: s.only && !s.only(state, ui) ? [] : s.sel || [], at: s.at?.(state) || null };
}
// ✕ legt nur diesen Hinweis weg. Rückgabe: true beim ersten Mal (dann verrät eine Meldung, wo man alle abschaltet)
export function dismissHint(state, learned = null) {
  const t = state.tut; if (!t?.cur) return false;
  t.done[t.cur] = 1; if (learned) learned[lesson(state, t.cur)] = 1; t.cur = null; t.rest = state.time + GAP * 2;
  const first = !t.told; t.told = true; return first;
}
