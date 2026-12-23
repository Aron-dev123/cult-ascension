// Band der Erhebung: wer sich erhebt, wie weit, in welchem Akt und ob es gerade vorangeht.
import { RISE } from '../core/config.js';
import { riseStatus } from '../core/info.js';
import { $, esc, morph, btn, mmss } from './dom.js';
import { icon } from './icons.js';
import { cultSigil } from './sigil.js';
import { ACTS } from './build.js';

function stateOf(state, c, r) {
  if (r.waiting) return ['duell', 'Letztes Aufbegehren: Das Duell entscheidet', 'bad'];
  if (r.stalled) return ['anhaenger', 'Stockt: zu wenige Anhänger', c.isPlayer ? 'bad' : 'good'];
  if (!r.held) return ['zu', c.isPlayer ? 'Thron verlassen, der Fortschritt sinkt' : 'Thron unbewacht', c.isPlayer ? 'bad' : 'good'];
  if (r.disturb) return ['zorn', `${r.disturb === 1 ? 'Ein Störer bremst' : `${r.disturb} Störer bremsen`}`, c.isPlayer ? 'bad' : 'good'];
  return ['haken', `${r.held === 'leader' ? 'Gehalten' : 'Ein Jünger hält'}${r.eta ? `, noch ${mmss(r.eta)}` : ''}`, c.isPlayer ? 'good' : 'bad'];
}

export function riseBar(state) {
  const el = $('risebar'), list = state.cults.filter((c) => c.alive && c.rise).sort((a, b) => b.isPlayer - a.isPlayer || b.rise.p - a.rise.p).slice(0, 2);
  el.classList.toggle('hidden', !list.length);
  if (!list.length) return;
  morph(el, list.map((c) => {
    const r = riseStatus(state, c.id), [ic, text, cls] = stateOf(state, c, r), marks = [...RISE.acts.slice(1), RISE.standAt];
    return `<div class="rise sheet ${c.isPlayer ? 'mine' : 'foe'}" data-k="${c.id}"><span class="mini">${cultSigil(c, 2)}</span><div class="rbody">
      <p><b>${c.isPlayer ? 'Deine Erhebung' : `${esc(c.leaderName)} erhebt sich`}</b><span>${ACTS[r.act]}</span><strong>${Math.floor(r.p)} %</strong></p>
      <div class="rtrack" style="--c:${c.color}"><i style="width:${r.p.toFixed(1)}%"></i>${marks.map((m) => `<u style="left:${m}%"></u>`).join('')}</div>
      <p class="${cls}">${icon(ic, 'ink')}<span>${text}</span></p></div>
      <div class="rgo">${btn('go-throne', c.isPlayer ? 'Hingehen' : 'Stören', { id: r && c.rise.bid })}${btn('show-throne', 'Zeigen', { id: c.rise.bid })}</div></div>`;
  }).join(''));
}
