// Band der Erhebung: wer sich erhebt, wie weit, in welchem Akt und ob es gerade vorangeht.
// Antippen zeigt den Thron, der Knopf rechts steht nur da, wenn er gerade etwas nützt.
import { RISE } from '../core/config.js';
import { riseStatus, throneOf } from '../core/info.js';
import { $, esc, morph, btn, mmss } from './dom.js';
import { icon } from './icons.js';
import { cultSigil } from './sigil.js';
import { ACTS } from './build.js';

export const atThrone = (state, b) => { const L = state.cults[0].leader; return L.dead <= 0 && Math.hypot(L.x - b.x, L.y - b.y) <= RISE.range; };

// [Symbol, Text, gut oder schlecht für dich]
function stateOf(state, c, r, here) {
  const mine = c.isPlayer;
  if (r.waiting) return ['duell', 'Letztes Aufbegehren', 'bad'];
  if (r.stalled) return ['anhaenger', 'Stockt: zu wenige Anhänger', mine ? 'bad' : 'good'];
  if (!r.held) return ['zu', mine ? 'Thron verlassen, es sinkt' : 'Thron unbewacht', mine ? 'bad' : 'good'];
  if (r.disturb) return ['zorn', !mine && here && r.disturb === 1 ? 'Du bremst' : r.disturb === 1 ? 'Ein Störer bremst' : `${r.disturb} Störer bremsen`, mine ? 'bad' : 'good'];
  return ['haken', `${r.held === 'leader' ? 'Gehalten' : 'Jünger hält'}${r.eta ? `, noch ${mmss(r.eta)}` : ''}`, mine ? 'good' : 'bad'];
}

export function riseBar(state) {
  const el = $('risebar'), list = state.cults.filter((c) => c.alive && c.rise).sort((a, b) => b.isPlayer - a.isPlayer || b.rise.p - a.rise.p).slice(0, 2);
  el.classList.toggle('hidden', !list.length);
  if (!list.length) return;
  morph(el, list.map((c) => {
    const r = riseStatus(state, c.id), here = atThrone(state, throneOf(state, c.id)), [ic, text, cls] = stateOf(state, c, r, here), marks = [...RISE.acts.slice(1), RISE.standAt], id = c.rise.bid;
    return `<div class="rise sheet ${c.isPlayer ? 'mine' : 'foe'}" data-k="${c.id}"><button class="rbody" data-act="show-throne" data-id="${id}" title="Thron zeigen"><span class="mini">${cultSigil(c, 2)}</span>
      <span class="rname"><b class="passt"><span>${c.isPlayer ? 'Deine Erhebung' : esc(c.leaderName)}</span>${c.isPlayer ? '' : ' <span>erhebt sich</span>'}</b><strong>${Math.floor(r.p)} %</strong></span>
      <span class="rtrack" style="--c:${c.color}"><i style="width:${r.p.toFixed(1)}%"></i>${marks.map((m) => `<u style="left:${m}%"></u>`).join('')}</span>
      <span class="rsub ${cls}">${icon(ic, 'ink')}<span class="passt"><span>${text}</span> <em>${ACTS[r.act]}</em></span></span></button>
      ${here ? '' : btn('go-throne', c.isPlayer ? 'Hingehen' : 'Stören', { id, cls: c.isPlayer && r.held ? '' : 'primary' })}</div>`;
  }).join(''));
}
