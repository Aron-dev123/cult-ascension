// Karte eines Orts: Anteile, Glaube, Weihe und nur die Handlungen, die gerade Sinn haben.
import { HOLY, EPOCH_RULES, DOCTRINE, CLOCK } from '../core/config.js';
import { faithTarget, holyStatus, knowsNumbers } from '../core/info.js';
import { EPOCHS } from '../core/data/epochs.js';
import { TRAITS } from '../core/data/traits.js';
import { unaffiliated, dominantCult } from '../core/state.js';
import { canPreach, preachPlan } from '../core/actions.js';
import { canLightFire, canGiveGift, canBroadcast, inBroadcastArea, isLit } from '../core/epochrules.js';
import { canFeast } from '../core/doctrine.js';
import { canSetHeart, inNet } from '../core/network.js';
import { dayPhase, isNight } from '../core/clock.js';
import { landmarkOf, townStory } from '../core/data/stories.js';
import { esc, tile, tag, head, pct, sign, dec, cost } from './dom.js';
import { icon } from './icons.js';
import { cultSigil } from './sigil.js';

export const SIZE_NAMES = ['Weiler', 'Dorf', 'Stadt'];
export const NEUTRAL = { sigil: { shape: 0, rays: 0, rot: 0, ring: false }, color: '#b9aea4' };
export const who = (c) => (c.isPlayer ? 'Du' : esc(c.leaderName));

// Anteilsleiste: jede Gruppe als durchleuchteter Streifen
export function sharesHtml(state, s) {
  const pop = Math.max(1, s.pop), list = Object.keys(s.f).filter((k) => s.f[k] >= 0.5).map((k) => ({ c: state.cults[k], n: s.f[k] })).sort((a, b) => (b.c.isPlayer - a.c.isPlayer) || b.n - a.n);
  const free = unaffiliated(s);
  return `<div class="shares" role="img" aria-label="Anteile">${list.map(({ c, n }) => `<i style="width:${((n / pop) * 100).toFixed(1)}%;--c:${c.color}"></i>`).join('')}<i class="free" style="width:${((free / pop) * 100).toFixed(1)}%"></i></div>
    <div class="legend">${list.slice(0, 4).map(({ c, n }) => `<span>${cultSigil(c, 0)}${who(c)} <b>${knowsNumbers(state, 0, c.id) ? Math.floor(n) : 'verborgen'}</b></span>`).join('')}<span>${icon('anhaenger', 'ink')}Freie <b>${Math.floor(free)}</b></span></div>`;
}

function chips(state, s) {
  const me = state.cults[0], t = state.time, P = EPOCHS[state.epoch].powers, out = [];
  if (me.heart === s.id) out.push(tag('herz', 'Herzort', 'gold'));
  if (s.holy === 0) out.push(inNet(me, s.id) ? tag('netz', 'im Pilgernetz', 'gold') : tag('weihe', 'geweiht, ohne Anschluss', 'warn'));
  else if (s.holy !== null) out.push(tag('weihe', `geweiht von ${esc(state.cults[s.holy].leaderName)}`));
  if (s.riot > t) out.push(tag('aufstand', `Aufstand, noch ${Math.ceil(s.riot - t)} s`, 'bad'));
  if (s.plague > 0) out.push(tag('plague', `Seuche, noch ${Math.ceil(s.plague)} s`, 'bad'));
  if (s.veil?.until > t) out.push(tag('schleier', `${P.schleier.name}, noch ${Math.ceil(s.veil.until - t)} s`, s.veil.cid === 0 ? 'good' : 'bad'));
  if (s.bounty > t) out.push(tag('fuelle', `${P.fuelle.name}, noch ${Math.ceil(s.bounty - t)} s`, 'good'));
  if (s.feast > t) out.push(tag('fest', `Fest, noch ${Math.ceil(s.feast - t)} s`, 'good'));
  if (state.epoch === 'stamm' && (s.f[0] || 0) >= 1 && isNight(state)) out.push(isLit(state, s, 0) ? tag('nachtfeuer', 'hell, Predigt stärker', 'gold') : tag('o_naechte', 'dunkel, Glaube sinkt', 'warn'));
  for (const d of me.disciples) if (d.sid === s.id) out.push(tag(d.trait, `${esc(d.name)}${d.moving ? ' ist unterwegs' : ''}`));
  return out.length ? `<div class="tags">${out.join('')}</div>` : '';
}

// Glaube mit Ziel; aufgeklappt steht, woraus sich das Ziel zusammensetzt
function faithHtml(state, s, open) {
  if (!((s.f[0] || 0) >= 0.5)) return '';
  const f = s.faith[0], { value, parts } = faithTarget(state, s, 0), dir = Math.abs(value - f) < 1 ? 'bleibt' : value > f ? `steigt auf ${Math.round(value)}` : `sinkt auf ${Math.round(value)}`;
  const h = holyStatus(state, s, 0), need = [];
  if (h.share < HOLY.share) need.push(`${pct(HOLY.share)} der Bewohner (jetzt ${Math.floor(h.share * 100)} %)`);
  if (h.faith < HOLY.faith) need.push(`Glaube ${HOLY.faith} (jetzt ${Math.floor(h.faith)})`);
  const holy = h.holy ? '' : `<div class="line">${icon('weihe', 'ink')}<span>${h.ok ? `Weihe in ${Math.ceil((1 - h.progress) * HOLY.time)} s` : `Zur Weihe braucht es ${need.join(' und ')}`}</span>${h.progress > 0 ? `<span class="perf" style="--p:${h.progress.toFixed(2)}"></span>` : ''}</div>`;
  return `<button class="faith" data-act="toggle" data-id="faith" aria-expanded="${open}"><span>${icon('glaube', 'ink')}Glaube <b>${Math.round(f)}</b> ${dir}</span>${icon('auf', `ink chev${open ? ' up' : ''}`)}
      <span class="meter"><i style="width:${f.toFixed(0)}%"></i><u style="left:${value.toFixed(0)}%"></u><s style="left:${HOLY.faith}%"></s></span></button>
    ${open ? `<ul class="parts">${parts.map((p) => `<li><span>${p.label}</span><b class="${p.value < 0 ? 'bad' : ''}">${sign(p.value)}</b></li>`).join('')}<li class="sum"><span>Ziel</span><b>${dec(value, 0)}</b></li></ul>` : ''}${holy}`;
}

function lordHtml(state, s) {
  if (!s.lord) return '';
  const L = s.lord, mine = Math.round(L.favour[0] || 0), c = L.charter === null ? null : state.cults[L.charter];
  return `<div class="line">${icon('gunst', 'ink')}<span>${esc(L.name)}: deine Gunst <b>${mine}</b> von ${EPOCH_RULES.charterAt}. ${c ? (c.isPlayer ? 'Du hältst den Freibrief.' : `Freibrief: ${esc(c.leaderName)}.`) : 'Freibrief noch frei.'}</span></div>`;
}

// [oft gebraucht, selten gebraucht]: Das eine steht gleich unter den Anteilen, das andere unter dem Glauben
export function townActions(state, s) {
  const me = state.cults[0], mine = (s.f[0] || 0) >= 1, E = EPOCHS[state.epoch], out = [], rare = [], task = me.leader.task;
  const dead = me.leader.dead > 0 ? 'Du kehrst erst zurück' : null, may = canPreach(state, 0, s.id);
  const plan = preachPlan(state, 0, s), tired = s.fatigue[0] || 0, busy = task?.kind === 'preach' && task.sid === s.id;
  const gain = `bekehrt etwa ${dec(plan.total, plan.total < 3 ? 1 : 0)}${tired >= 1 ? ', die Leute sind müde' : ''}`;
  out.push(tile('preach-here', 'predigen', busy ? (me.leader.channel > 0 ? 'Predigt läuft' : 'Unterwegs') : 'Predigen', gain, { sid: s.id, why: dead || (may.ok ? null : may.reason), cls: busy ? 'wide busy' : 'wide primary', key: 'P' }));
  if (state.epoch === 'stamm' && mine && !(s.lit > state.time) && (isNight(state) || dayPhase(state) > CLOCK.nightFrom * 0.7) && !isLit(state, s, 0)) {
    const c = canLightFire(state, 0, s.id); out.push(tile('fire', 'nachtfeuer', E.rule.action.name, `${cost(EPOCH_RULES.fireCost)} hell bis morgens`, { sid: s.id, why: c.ok ? null : c.reason, key: 'N' }));
  }
  if (s.lord) { const c = canGiveGift(state, 0, s.id); out.push(tile('gift', 'geschenk', E.rule.action.name, `${cost(EPOCH_RULES.giftCost)} Gunst +${EPOCH_RULES.giftFavour}`, { sid: s.id, why: c.ok ? null : c.reason, key: 'N' })); }
  if (state.epoch === 'neu' && inBroadcastArea(state, 0, s)) { const c = canBroadcast(state, 0, s.id); out.push(tile('broadcast', 'senden', E.rule.action.name, `wirkt zu ${pct(EPOCH_RULES.broadcastPower)}, Skandal +${EPOCH_RULES.scandalBroadcast}`, { sid: s.id, why: c.ok ? null : c.reason, key: 'N' })); }
  if (me.doctrine === 'fest' && mine) { const c = canFeast(state, 0, s.id); out.push(tile('feast', 'fest', 'Fest feiern', `${cost(DOCTRINE.feast.cost)} Glaube +${DOCTRINE.feast.faith}`, { sid: s.id, why: c.ok ? null : c.reason, key: 'F' })); }
  const free = me.disciples.filter((d) => d.sid !== s.id);
  if (free.length && (mine || dominantCult(s) !== null)) rare.push(tile('send-pick', 'juenger', 'Jünger entsenden', free.length === 1 ? `${esc(free[0].name)}, ${TRAITS[free[0].trait].name}` : `${free.length} stehen bereit`, { sid: s.id, key: 'J' }));
  if (s.holy === 0 && me.heart !== s.id) { const c = canSetHeart(state, 0, s.id); rare.push(tile('heart', 'herz', 'Zum Herzort machen', 'Mitte deines Pilgernetzes', { sid: s.id, why: c.ok ? null : c.reason, key: 'H' })); }
  return [out, rare];
}

export function townCard(state, s, ui) {
  const top = dominantCult(s), c = top === null ? NEUTRAL : state.cults[top];
  if (ui.pickFor === s.id) return discipleChoice(state, s);
  const [often, rare] = townActions(state, s);
  return `${head(esc(s.name), `${SIZE_NAMES[s.size]} mit ${Math.floor(s.pop)} Bewohnern`, `<span class="mini">${cultSigil(c, top === null ? 0 : c.tier)}</span>`)}
    <div class="scroll">${sharesHtml(state, s)}<div class="tiles">${often.join('')}</div>${chips(state, s)}${faithHtml(state, s, ui.open.has('faith'))}${lordHtml(state, s)}${rare.length ? `<div class="tiles">${rare.join('')}</div>` : ''}
    <div class="sage"><b>${esc(landmarkOf(state, s.id).name)}</b><p>${esc(townStory(state, s.id))}</p></div></div>`;
}

// Wen schickst du hierher?
function discipleChoice(state, s) {
  const me = state.cults[0];
  return `${head('Wen entsendest du?', `nach ${esc(s.name)}`, `<span class="win">${icon('juenger')}</span>`)}<div class="scroll"><div class="tiles one">
    ${me.disciples.filter((d) => d.sid !== s.id).map((d) => tile('send', d.trait, `${esc(d.name)}, ${TRAITS[d.trait].name}`, TRAITS[d.trait].desc, { did: d.id, sid: s.id })).join('')}</div>
    <div class="row"><button class="btn" data-act="send-back"><span>Zurück</span></button></div></div>`;
}
