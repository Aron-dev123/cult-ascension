// Kurze Hinweise, einer nach dem anderen und nur im passenden Moment. Jeder zeigt auf ein Ziel:
// sel = Knopf auf dem Schirm (der erste sichtbare gilt), at = Stelle auf der Karte.
// Der Fortschritt liegt im Spielstand (state.tut), die Spiellogik liest ihn nie.
import { BUILD, HOLY, RISE, EPOCH_RULES } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { TRAITS } from '../core/data/traits.js';
import { riseClaim, throneOf } from '../core/info.js';
import { nearestSettlement } from '../core/state.js';
import { isDone, isUnlocked } from '../core/buildings.js';
import { isDark, inBroadcastArea } from '../core/epochrules.js';
import { esc, pct } from './dom.js';

const mine = (st) => st.settlements.filter((s) => (s.f[0] || 0) >= 1);
const L = (st) => st.cults[0].leader;
const home = (st) => st.settlements[st.startSettlement];
const rising = (st) => st.cults.find((c) => !c.isPlayer && c.alive && c.rise);
const foe = (st) => st.cults.filter((c) => !c.isPlayer && c.alive && c.leader.dead <= 0).sort((a, b) => Math.hypot(a.leader.x - L(st).x, a.leader.y - L(st).y) - Math.hypot(b.leader.x - L(st).x, b.leader.y - L(st).y))[0];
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

const STEPS = [
  { id: 'predigen', when: () => true, done: (st) => st.cults[0].followers >= 6,
    text: (E, st) => `Tippe auf deinen Ort <b>${esc(home(st).name)}</b> und dann auf <b>Predigen</b>.`, sel: ['[data-act="preach-here"]'], at: home },
  { id: 'bauen', when: (st) => st.cults[0].offerings >= BUILD.altar.cost && st.time > 8, done: (st) => st.cults[0].stats.built > 0,
    text: (E) => `Deine Gaben reichen für das erste Heiligtum: <b>${E.buildings.altar.name}</b>.`, sel: ['[data-act="build-confirm"]', '[data-act="build-pick"][data-type="altar"]', '#b-build'] },
  { id: 'weiter', when: (st) => st.cults[0].stats.built > 0 || (home(st).fatigue[0] || 0) >= 2, done: (st) => mine(st).length >= 2,
    text: () => 'Hier werden die Leute müde. Zieh weiter und predige im <b>nächsten Ort</b>.', sel: ['[data-act="preach-here"]'], at: (st) => nearestSettlement(st, L(st).x, L(st).y, (s) => !((s.f[0] || 0) >= 1)) },
  { id: 'glaube', when: (st) => mine(st).length >= 2 && st.time > 60, done: () => false, time: 13,
    text: () => 'Sinkt der <b>Glaube</b>, laufen Leute weg. Predigten und Heiligtümer heben ihn.', sel: ['.faith'], at: (st) => mine(st).sort((a, b) => a.faith[0] - b.faith[0])[0] },
  { id: 'weihe', when: (st) => mine(st).some((s) => s.f[0] / s.pop > 0.35), done: (st) => st.settlements.some((s) => s.holy === 0), time: 40,
    text: () => `Folgen dir ${pct(HOLY.share)} mit Glaube ${HOLY.faith}, wird der Ort <b>geweiht</b>.`, sel: [], at: (st) => mine(st).sort((a, b) => b.f[0] / b.pop - a.f[0] / a.pop)[0] },
  { id: 'gebot', when: (st) => st.cults[0].commandments.length > 0, done: (st, ui) => ui.sheet === 'me', time: 13,
    text: () => 'Dein Gebot gilt bis zum Ende der Runde. Du findest es unter <b>Ich</b>.', sel: ['#b-me'] },
  { id: 'wunder', when: (st) => st.cults[0].unlocked.powers.length > 0, done: (st) => Object.keys(st.cults[0].stats.powers).length > 0, time: 60,
    text: (E) => `<b>${E.powers.vision.name}</b> ist bereit. Vor eigenem Publikum wirken Wunder stärker.`, sel: ['[data-act="power"]', '#b-powers'] },
  { id: 'juenger', when: (st) => st.cults[0].disciples.length > 0, done: (st) => st.cults[0].disciples.some((d) => d.sid !== null || d.bid !== null), time: 60,
    text: (E, st) => `<b>${esc(st.cults[0].disciples[0].name)}</b> folgt dir. Entsende ${TRAITS[st.cults[0].disciples[0].trait].name} an einen Ort.`, sel: ['[data-act="send-start"]', '[data-act="send-pick"]', '#b-me'] },
  { id: 'netz', when: (st) => st.settlements.filter((s) => s.holy === 0).length >= 2, done: (st) => st.cults[0].net.length >= 4, time: 14,
    text: () => 'Geweihte Orte an Straßen zum <b>Herzort</b> bilden dein Pilgernetz. Es bringt mehr Gaben.', sel: [], at: (st) => st.settlements[st.cults[0].heart] },
  { id: 'epoche' },
  { id: 'rivalen', when: (st) => st.time > 200 || st.settlements.some((s) => (s.f[0] || 0) >= 1 && Object.keys(s.f).some((k) => +k && s.f[k] >= 3)), done: (st, ui) => ui.sheet === 'cults' || ui.selLeader !== null, time: 40,
    text: () => 'Andere werben um dieselben Leute. Unter <b>Kulte</b> siehst du sie und schließt Pakte.', sel: ['#b-cults'] },
  { id: 'stoeren', when: (st) => !!rising(st), done: () => false, time: 15,
    text: (E, st) => `${esc(rising(st).leaderName)} will Gott werden! Stell dich an den <b>Thron</b>, das bremst.`, sel: [], at: (st) => throneOf(st, rising(st).id) },
  { id: 'duell', when: (st) => st.cults[0].tier >= 2 && !!foe(st), done: (st) => st.cults[0].duelReady > 0, time: 14,
    text: () => 'Als Halbgott darfst du Rivalen zum <b>Duell</b> fordern. Geh hin und tippe sie an.', sel: ['[data-act="challenge"]'], at: (st) => foe(st).leader },
  { id: 'anspruch', when: (st) => st.cults[0].tier >= 2, done: (st, ui) => riseClaim(st, 0).ok, time: 15,
    text: () => `Mit ${RISE.places} Orten im Netz und genug Anhängern darfst du dich <b>erheben</b>.`, sel: ['.claim', '#b-me'] },
  { id: 'thron', when: (st) => riseClaim(st, 0).ok, done: (st) => !!throneOf(st, 0),
    text: () => 'Du darfst Gott werden! Baue jetzt den <b>Thron</b> auf einem Kraftort.', sel: ['[data-act="build-confirm"]', '[data-act="build-pick"][data-type="thron"]', '#b-build'] },
  { id: 'erhebung', when: (st) => { const b = throneOf(st, 0); return !!b && isDone(st, b) && riseClaim(st, 0).ok; }, done: (st) => !!st.cults[0].rise || st.won,
    text: () => 'Dein Thron ist fertig. Geh hin, tippe ihn an und beginne die <b>Erhebung</b>.', sel: ['[data-act="rise"]'], at: (st) => throneOf(st, 0) },
  { id: 'halten', when: (st) => !!st.cults[0].rise, done: () => false, time: 14,
    text: () => 'Bleib im Lichtkreis! Störer bremsen dich. Ein <b>Jünger</b> kann den Thron für dich halten.', sel: ['[data-act="throne-guard"]'], at: (st) => throneOf(st, 0) },
];
const GAP = 5;   // Sekunden Ruhe zwischen zwei Hinweisen

const stepOf = (st, id) => (id === 'epoche' ? { id, ...EPOCH_STEP[st.epoch] } : STEPS.find((s) => s.id === id));

// Aktueller Hinweis { key, text, sel, at } oder null
export function tutorialTick(state, ui) {
  const t = state.tut?.done ? state.tut : (state.tut = { ...state.tut, done: {}, cur: null, since: 0, rest: 0 });
  if (t.step >= 99 || state.outcome) return null;        // step 999: Prüfwerkzeuge schalten Hinweise ab
  if (t.cur) {
    const s = stepOf(state, t.cur);
    if (s.done(state, ui) || !s.when(state) || (s.time && state.time - t.since > s.time)) { t.done[t.cur] = 1; t.cur = null; t.rest = state.time + GAP; }
  }
  if (!t.cur) {
    if (state.time < t.rest) return null;
    for (const { id } of STEPS) {
      if (t.done[id]) continue;
      const s = stepOf(state, id);
      if (s.done(state, ui)) { t.done[id] = 1; continue; }
      if (s.when(state)) { t.cur = id; t.since = state.time; break; }
    }
    if (!t.cur) return null;
  }
  const s = stepOf(state, t.cur), E = EPOCHS[state.epoch];
  return { key: t.cur, text: s.text(E, state), sel: s.sel || [], at: s.at?.(state) || null };
}
export function dismissHint(state) { const t = state.tut; if (t?.cur) { t.done[t.cur] = 1; t.cur = null; t.rest = state.time + GAP * 2; } }
