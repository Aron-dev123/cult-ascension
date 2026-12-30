// Entscheidungen als aufklappende Papierkarten. Gebot und Jünger halten das Spiel an,
// alles andere läuft weiter: Die Lochreihe am Rand zeigt, wie viel Zeit bleibt.
import { TRAITS } from '../core/data/traits.js';
import { named } from '../core/data/epochs.js';
import { $, esc, morph } from './dom.js';
import { icon, win } from './icons.js';
import { figClass } from './figure.js';
import { cultSigil } from './sigil.js';

export const PAUSING = ['gebot', 'juenger'];
export const pausesGame = (state) => !!state.decision && PAUSING.includes(state.decision.kind);

const OPTION_ICON = { aufnehmen: 'herberge', weitergeben: 'weiter', dorf: 'haus', schlichten: 'pakt', urteilen: 'zorn', vergleich: 'waage', entlarven: 'auge', dulden: 'redner', anstellen: 'haendler', abweisen: 'gehen', verteilen: 'netz', heimschicken: 'gehen', spitzel: 'spaeher', macht: 'zorn', trost: 'g_heilen', beides: 'waage', teilen: 'g_teilen', schweigen: 'g_schweigen', tauschen: 'buch', zahlen: 'haendler', ablehnen: 'zu', gefallen: 'pakt', auftreten: 'talkshow', absagen: 'traum', schriftlich: 'chronik', beitreten: 'bund', kampf: 'duell', zusehen: 'auge' };

function options(state, d) {
  return d.options.map((o, k) => {
    const art = d.kind === 'gebot' ? win(`g_${o.id}`) : d.kind === 'juenger' ? `<span class="folk ${figClass({ epoch: state.epoch, cult: state.cults[0], trait: o.id, skin: k + d.id }, 1.5)}"></span>` : win(OPTION_ICON[o.id] || 'weiter');
    const [name, job] = d.kind === 'juenger' ? o.label.split(', ') : [o.label, ''];
    return `<button class="opt${o.ok ? '' : ' off'}" style="--k:${k}" data-act="choose" data-id="${o.id}"${o.ok ? '' : ' data-why="Dafür fehlen dir die Mittel" aria-disabled="true"'}>${art}<span><b>${esc(name)}</b>${job ? `<em>${job}</em>` : ''}<small>${esc(named(o.hint, state.epoch))}${d.kind === 'juenger' ? `<i>${TRAITS[o.id].quip}</i>` : ''}</small></span><kbd>${k + 1}</kbd></button>`;
  }).join('');
}

// wait = eine große Ansage läuft noch: Erst danach klappt die Karte auf
export function showDecision(state, ui, wait = false) {
  const el = $('decision'), d = wait && ui.cardId !== state.decision?.id ? null : state.decision, big = !!d && pausesGame(state), slim = !!d && !big && ui.slim === d.id;
  document.body.classList.toggle('deciding', !!d && !slim);
  document.body.classList.toggle('choosing', big);
  el.classList.toggle('hidden', !d);
  if (!d) { ui.cardId = null; return; }
  if (ui.cardId !== d.id) { ui.cardId = d.id; el._html = null; el.innerHTML = ''; }
  const left = Math.max(0, (d.until - state.time) / d.time), rival = d.data?.cid != null ? state.cults[d.data.cid] : d.data?.rid != null ? state.cults[d.data.rid] : null;
  const art = rival ? `<span class="mini">${cultSigil(rival, rival.tier)}</span>` : win(d.kind);
  const time = big ? '' : `<span class="fuse${left < 0.3 ? ' hot' : ''}" style="--p:${left.toFixed(3)}"></span>`;
  el.className = `${big ? 'big' : ''}${slim ? ' slim' : ''}${d.kind === 'aufbegehren' ? ' drama' : ''}`;
  if (slim) { morph(el, `<button class="sheet card slimcard" data-act="unslim">${icon(d.kind, 'ink')}<b>${esc(d.title)}</b><span>${Math.ceil(d.until - state.time)} s</span>${time}</button>`); return; }
  morph(el, `<div class="sheet card" data-k="d${d.id}"><header class="ph">${art}<div><h3>${esc(d.title)}</h3></div>${big ? '' : `<button class="later" data-act="slim" aria-label="Später entscheiden">${icon('auf')}</button>`}</header>${time}
    <div class="scroll"><p class="story">${esc(d.text)}</p><div class="opts n${d.options.length}">${options(state, d)}</div>${big ? '<p class="fine">Das Spiel wartet auf dich.</p>' : ''}</div></div>`);
}
