// Rivalen: Übersicht und Karte eines Anführers mit Wesen, Lehre, Absicht, Pakt und Duell.
import { TIERS } from '../core/config.js';
import { PERSONALITIES } from '../core/data/personalities.js';
import { DOCTRINES, COMMANDMENTS } from '../core/data/doctrines.js';
import { TRAITS } from '../core/data/traits.js';
import { named } from '../core/data/epochs.js';
import { seesIntent, intentText, knowsNumbers, riseStatus } from '../core/info.js';
import { hasPact, canPropose, acceptChance, pactTime } from '../core/diplomacy.js';
import { canChallenge, power, winChance } from '../core/duel.js';
import { epithet } from '../core/legend.js';
import { esc, head, btn, cost, pct, mmss, tag } from './dom.js';
import { icon, win } from './icons.js';
import { cultSigil } from './sigil.js';

const chances = new Map();   // Schätzung ist teuer: je Machtverhältnis nur einmal rechnen
export function chanceOf(state, a, b) {
  const pa = Math.round(power(state, state.cults[a])), pb = Math.round(power(state, state.cults[b])), key = `${pa}|${pb}`;
  if (!chances.has(key)) { if (chances.size > 200) chances.clear(); chances.set(key, winChance(pa, pb)); }
  return chances.get(key);
}
const number = (state, c) => (knowsNumbers(state, 0, c.id) ? Math.floor(c.followers) : '?');

// Beiname nach Taten, z. B. „Ludger mit den vollen Scheunen"
const nick = (state, c) => { const n = epithet(state, c.id); return n ? `<p class="nick">${esc(c.leaderName)} ${n}</p>` : ''; };

// Die letzten Gerüchte zum Nachlesen, das neueste zuerst
const talk = (state) => (state.rumors?.length ? `<h4>${icon('geruecht', 'ink')}Man erzählt sich</h4>${state.rumors.slice(-3).reverse().map((r) => `<p class="talk" data-k="${r.t}">${esc(r.text)}</p>`).join('')}` : '');

export function cultsSheet(state) {
  const me = state.cults[0], list = state.cults.filter((c) => !c.isPlayer && c.alive).sort((a, b) => b.followers - a.followers), top = Math.max(1, me.followers, ...list.map((c) => c.followers));
  const line = (c) => {
    const r = riseStatus(state, c.id), sees = !c.isPlayer && seesIntent(state, 0, c.id), known = knowsNumbers(state, 0, c.id);
    return `<button class="rival" data-act="${c.isPlayer ? 'me' : 'leader'}" data-id="${c.id}"><span class="mini">${cultSigil(c, c.tier)}</span><span class="body"><b>${c.isPlayer ? 'Du' : esc(c.leaderName)}</b><small>${TIERS[c.tier].name}${c.isPlayer ? '' : `, ${PERSONALITIES[c.personality].name}`}</small>
      <span class="bar"><i style="width:${known ? ((c.followers / top) * 100).toFixed(0) : 100}%;--c:${c.color}" class="${known ? '' : 'veil'}"></i></span>
      ${r ? `<small class="bad">Erhebung bei ${Math.floor(r.p)} %</small>` : sees ? `<small>${intentText(state, c)}</small>` : ''}</span><span class="num">${number(state, c)}${!c.isPlayer && hasPact(state, 0, c.id) ? icon('pakt', 'ink') : ''}</span></button>`;
  };
  return `${head('Kulte', list.length ? 'Tippe einen Rivalen an, um mehr zu erfahren.' : 'Keine Rivalen mehr. Es ist still geworden.', win('kulte'))}<div class="scroll">${[me, ...list].map(line).join('')}${talk(state)}</div>`;
}

export function leaderCard(state, c, ui) {
  const P = PERSONALITIES[c.personality], D = DOCTRINES[c.doctrine], pact = hasPact(state, 0, c.id), prop = canPropose(state, 0, c.id), duel = canChallenge(state, 0, c.id), sees = seesIntent(state, 0, c.id);
  const r = riseStatus(state, c.id), open = ui.open.has('lehre');
  const say = P.sayings[r ? 'erhebung' : pact ? 'pakt' : c.stats.deaths ? 'verlust' : state.time > 240 ? 'drohung' : 'start'];
  return `${head(esc(c.leaderName), `${TIERS[c.tier].name}, ${number(state, c)} Anhänger`, `<span class="mini">${cultSigil(c, c.tier)}</span>`)}<div class="scroll">
    ${nick(state, c)}<p class="say">„${esc(say)}“</p>
    <p><b>${P.name}.</b> ${P.desc}</p>
    <div class="line">${icon('absicht', 'ink')}<span>${sees ? `${intentText(state, c)}.` : named(`Was ${esc(c.leaderName)} vorhat, verrät dir ein {warte} in der Nähe oder ein Späher unter deinen Jüngern.`, state.epoch)}</span></div>
    <button class="line tap" data-act="toggle" data-id="lehre" aria-expanded="${open}">${icon(`l_${c.doctrine}`, 'ink')}<span><b>${D.name}</b>${open ? `<br>${named(`${D.rule} ${D.drawback}`, state.epoch)}` : ''}</span>${icon('auf', `ink chev${open ? ' up' : ''}`)}</button>
    ${c.commandments.length || c.disciples.length ? `<div class="tags">${c.commandments.map((g) => tag(`g_${g}`, COMMANDMENTS[g].name)).join('')}${c.disciples.map((d) => tag(d.trait, TRAITS[d.trait].name)).join('')}</div>` : ''}
    ${pact ? `<div class="line good">${icon('pakt', 'ink')}<span>Pakt, noch ${mmss(state.cults[0].pacts[c.id] - state.time)}. Ihr werbt euch niemanden ab.</span></div>` : ''}
    <div class="row">${pact ? btn('break-pact', 'Pakt brechen', { id: c.id, ic: 'pakt' })
      : btn('offer-pact', `Pakt ${cost(prop.cost, 'einfluss')}`, { id: c.id, sub: `Annahme ${pct(acceptChance(state, 0, c.id))}, ${Math.round(pactTime(state, 0, c.id) / 60)} Min.`, why: prop.ok ? null : prop.reason })}
      ${btn('challenge', 'Duell', { id: c.id, ic: 'duell', cls: duel.ok ? 'primary' : '', sub: duel.ok ? `Siegchance ${pct(chanceOf(state, 0, c.id))}` : '', why: duel.ok ? null : duel.reason, key: 'X' })}</div>
    ${duel.ok ? '' : `<p class="fine">${icon('duell', 'ink')} ${esc(duel.reason)}.</p>`}
    <div class="row">${btn('show-cult', 'Zeigen', { id: c.id, ic: 'ort' })}${btn('go-leader', 'Hingehen', { id: c.id, ic: 'gehen' })}</div></div>`;
}

