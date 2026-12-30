// Duell als kleine Bühne: zwei große Papierfiguren, ihre Haltung sieht und liest man,
// Lebenspunkte sind Papierlagen unter den Füßen.
import { DUEL, TIERS, RISE } from '../core/config.js';
import { DOCTRINES } from '../core/data/doctrines.js';
import { canDivine } from '../core/duel.js';
import { mult } from '../core/doctrine.js';
import { hasBlessing } from '../core/meta.js';
import { esc, btn, pct } from './dom.js';
import { icon } from './icons.js';
import { figClass } from './figure.js';
import { stageClass } from './stage.js';
import { cultSigil } from './sigil.js';
import { chanceOf } from './cults.js';
import { divineScene } from './divine.js';

const MOVE = {
  schlag: { name: 'Schlag', beats: 'zeichen', pose: 'holt weit aus' },
  schild: { name: 'Schild', beats: 'schlag', pose: 'hebt den Schild' },
  zeichen: { name: 'Zeichen', beats: 'schild', pose: 'murmelt eine Beschwörung' },
};
const counterOf = (m) => Object.keys(MOVE).find((k) => MOVE[k].beats === m);
const LAYERS = 10;
// So lange stehen beide in ihren Zügen, bevor die nächste Haltung kommt. Ein göttlicher Zug braucht seine Szene.
export const clashTime = (d) => (d?.last?.divine || d?.last?.otherDivine ? 1700 : 900);

function fighter(state, c, side, pose, hp, { hurt = 0, cls = '' } = {}) {
  const on = Math.ceil((hp / DUEL.hp) * LAYERS);
  const fig = figClass({ epoch: state.epoch, cult: c, tier: c.tier, pose, flip: side === 'b' });
  return `<div class="fighter ${side} p-${pose} ${cls}"><i class="fig ${fig}"></i>
    <div class="stack" style="--c:${c.color}">${Array.from({ length: LAYERS }, (_, k) => `<i class="${LAYERS - k <= on ? 'on' : ''}"></i>`).join('')}</div>
    ${hurt ? `<span class="ouch">−${Math.round(hurt)}</span>` : ''}</div>`;
}
const plate = (c, hp) => `<div class="plate"><span class="mini">${cultSigil(c, 0)}</span><span><b>${c.isPlayer ? 'Du' : esc(c.leaderName)}</b><small>${TIERS[c.tier].name}</small></span>${hp === null ? '' : `<strong>${Math.ceil(hp)}</strong>`}</div>`;

// Was dich eine Niederlage kostet, wie fall() in duel.js es rechnet
function stakes(me) {
  if (me.lives <= 0) return '<b class="bad">Verlierst du, ist das dein Ende: Du hast keinen Seelenfunken mehr.</b>';
  const loss = Math.round((DUEL.deathTaken + DUEL.deathLost) * mult(me, 'deathLoss') * 100);
  return `Verlierst du, stirbst du: ${loss} % deiner Anhänger gehen, ${me.rise ? `deine Erhebung fällt um ${RISE.duel} zurück, ` : ''}${me.tier > 0 && !hasBlessing(me, 'wiederkehr') ? 'dein Rang sinkt, ' : ''}und du kehrst erst nach ${DUEL.respawn} s zurück. Du hast noch ${me.lives === 1 ? 'einen' : me.lives} Seelenfunken.`;
}

export function duelPreview(state, rid, incoming) {
  const me = state.cults[0], r = state.cults[rid], p = chanceOf(state, 0, rid), stand = state.challenge?.stand, D = DOCTRINES[me.doctrine].move;
  const title = stand ? 'Letztes Aufbegehren' : incoming ? 'Herausforderung' : 'Duell';
  return `<div class="duel preview" data-screen="duelstart"><h2>${title}</h2>
    <div class="stage ${stageClass(state.epoch, 'duell', me)}">${fighter(state, me, 'a', 'ruhe', DUEL.hp)}${fighter(state, r, 'b', incoming ? 'schlag' : 'ruhe', DUEL.hp)}</div>
    <div class="plates">${plate(me, null)}${plate(r, null)}</div>
    <div class="sheet card">
      <div class="chance"><span>Siegchance</span><b class="${p >= 0.5 ? 'good' : 'bad'}">${pct(p)}</b><span class="perf" style="--p:${p.toFixed(2)}"></span></div>
      <ul class="stakes"><li>${icon('haken', 'ink')}<span>${stand && me.rise ? 'Siegst du, geht deine Erhebung weiter.' : r.rise ? `Siegst du, fällt die Erhebung um ${RISE.duel} zurück.` : r.lives > 0 ? `Siegst du, bekommst du ${pct(DUEL.deathTaken * mult(r, 'deathLoss'))} der Anhänger. ${esc(r.leaderName)} kehrt noch ${r.lives}-mal zurück.` : `Siegst du, ist ${esc(r.leaderName)} Geschichte. ${pct(DUEL.takeover)} der Anhänger und alle Bauten gehören dir.`}</span></li>
      <li>${icon('seele', 'ink')}<span>${stakes(me)}</span></li>
      <li>${icon(`d_${D.id}`, 'ink')}<span><b>${D.name}</b>, dein göttlicher Zug: ${D.desc}</span></li></ul>
      <div class="row">${incoming ? btn('duel-decline', 'Ausweichen', { sub: `Glaube −${DUEL.declineFaith}${stand ? `, Erhebung −${RISE.standDecline}` : ''}`, key: 'Esc' }) : btn('duel-cancel', 'Zurück', { key: 'Esc' })}${btn('duel-start', 'Kämpfen', { cls: 'primary', ic: 'duell', id: rid, key: '↵' })}</div>
    </div></div>`;
}

export function duelScreen(state, clash = false) {
  const d = state.duel, me = state.cults[d.a], r = state.cults[d.b], n = esc(r.leaderName), last = d.last;
  let scene = '', pa = 'ruhe', pb = d.tell?.shown ?? 'ruhe', line, cls = '', splash = '', ha = 0, hb = 0;
  if (d.over) {
    pa = d.winner === d.a ? 'zeichen' : d.winner === d.b ? 'faellt' : 'ruhe'; pb = d.winner === d.b ? 'zeichen' : d.winner === d.a ? 'faellt' : 'ruhe';
    line = d.winner === d.a ? `${n} fällt!` : d.winner === d.b ? 'Du fällst.' : 'Beide ziehen sich erschöpft zurück.'; cls = d.winner === d.a ? 'good' : 'bad';
  } else if (clash && last?.move) {
    pa = last.divine ? 'goettlich' : last.move; pb = last.otherDivine ? 'goettlich' : last.other;
  }
  if (last && (clash || d.over)) {
    ha = last.da; hb = last.db;
    const dv = last.divine ? DOCTRINES[me.doctrine].move.name : null, od = last.otherDivine ? DOCTRINES[r.doctrine].move.name : null;
    if (clash) scene = (dv ? divineScene(DOCTRINES[me.doctrine].move.id, 'a', me.color, r.color) : '') + (od ? divineScene(DOCTRINES[r.doctrine].move.id, 'b', r.color, me.color) : '');
    splash = last.result === 'bereit' ? `${dv}! Diese Haltung lügt nicht.` : dv || od ? `${dv ? `Dein göttlicher Zug: ${dv}!` : ''} ${od ? `${n} nutzt ${od}!` : ''}` : last.result === 'gleich' ? `Beide wählen ${MOVE[last.move].name}` : last.result === 'sieg' ? `${MOVE[last.move].name} schlägt ${MOVE[last.other].name}` : `${MOVE[last.other].name} schlägt ${MOVE[last.move].name}`;
  }
  const tell = d.tell && !d.over ? `<p class="tell">${icon(`m_${d.tell.shown}`, 'ink')}<span><b>${n} ${MOVE[d.tell.shown].pose}.</b> ${d.tell.sure ? 'Diesmal ist die Haltung ehrlich.' : 'Vielleicht ist das nur ein Trick.'}</span></p>` : `<p class="tell big ${cls}">${line ?? ''}</p>`;
  const tip = d.tell && !d.over ? counterOf(d.tell.shown) : null, D = DOCTRINES[me.doctrine].move, can = canDivine(state);
  const moves = d.over ? `<div class="row">${btn('duel-finish', 'Weiter', { cls: 'primary', key: '↵' })}</div>`
    : `<div class="moves">${Object.entries(MOVE).map(([id, m], k) => `<button class="move${id === tip ? ' tip' : ''}" data-act="duel-move" data-move="${id}">${icon(`m_${id}`)}<b>${m.name}</b><small>schlägt ${MOVE[m.beats].name}</small><kbd>${k + 1}</kbd></button>`).join('')}</div>
      <button class="divine${can ? '' : ' off'}" data-act="duel-move" data-move="goettlich"${can ? '' : ' data-why="Der göttliche Zug geht nur einmal je Duell" aria-disabled="true"'}>${icon(`d_${D.id}`)}<span><b>${D.name}${can ? '' : ' (verbraucht)'}</b><small>${D.desc}</small></span><kbd>4</kbd></button>`;
  return `<div class="duel" data-screen="duel"><div class="dhead"><b>Runde ${Math.min(d.round + (d.over ? 0 : 1), DUEL.maxRounds)} von ${DUEL.maxRounds}</b>${d.stand ? '<span>Letztes Aufbegehren</span>' : ''}</div>
    <div class="stage ${stageClass(state.epoch, 'duell', me)}${clash ? ' clash' : ''}" data-k="${clash ? `c${d.round}` : 's'}">${fighter(state, me, 'a', pa, d.hp[d.a], { hurt: ha, cls: ha ? 'hit' : '' })}${fighter(state, r, 'b', pb, d.hp[d.b], { hurt: hb, cls: hb ? 'hit' : '' })}${scene}${splash ? `<p class="splash">${splash}</p>` : ''}</div>
    <div class="plates">${plate(me, d.hp[d.a])}${plate(r, d.hp[d.b])}</div>
    <div class="sheet card ctl">${tell}${moves}</div></div>`;
}
