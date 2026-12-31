// „Ich": der eigene Kult mit Lehre, Geboten, Jüngern, Pilgernetz und dem Weg zur Erhebung.
import { TIERS, DISCIPLE, DUEL } from '../core/config.js';
import { DOCTRINES, COMMANDMENTS } from '../core/data/doctrines.js';
import { TRAITS } from '../core/data/traits.js';
import { EPOCHS, named } from '../core/data/epochs.js';
import { riseClaim, riseStatus } from '../core/info.js';
import { epithet } from '../core/legend.js';
import { discipleSlots } from '../core/disciples.js';
import { esc, head, btn, pct, mmss } from './dom.js';
import { icon, win } from './icons.js';
import { cultSigil } from './sigil.js';
import { claimList } from './build.js';

export function disciplesHtml(state) {
  const me = state.cults[0], slots = discipleSlots(state, me);
  const rows = me.disciples.map((d) => {
    const T = TRAITS[d.trait], s = d.sid !== null ? state.settlements[d.sid] : null, idle = d.sid === null && d.bid === null;
    const doubt = d.doubt > 0 ? `<span class="bad"> Zweifelt, noch ${Math.ceil(DISCIPLE.doubtTime - d.doubt)} s.</span>` : '';
    return `<article class="item" data-k="j${d.id}">${win(d.trait, idle ? 'gold' : '')}<div class="body"><b>${esc(d.name)}, ${T.name}</b><span>${idle ? 'Begleitet dich und wartet auf einen Auftrag.' : `${s ? `${d.moving ? 'Unterwegs nach' : 'Dient in'} ${esc(s.name)}` : d.moving ? 'Unterwegs zum Thron' : 'Wacht am Thron'}. ${T.desc}`}${doubt}</span></div>${btn('send-start', idle ? 'Entsenden' : 'Versetzen', { cls: `price${idle ? ' primary' : ''}`, did: d.id })}</article>`;
  });
  const free = slots - me.disciples.length;
  if (!rows.length && !slots) return `<p class="fine">Ab dem Rang ${TIERS[1].name} folgt dir der erste Jünger.</p>`;
  return `${rows.join('')}${free > 0 ? `<p class="fine">${free === 1 ? 'Ein Platz ist' : `${free} Plätze sind`} frei. Bald stellt sich jemand vor.</p>` : ''}`;
}

// Was bringt der nächste Rang? Nach einem Tod gibt es ein schon gewähltes Gebot nicht noch einmal.
function nextRank(state) {
  const me = state.cults[0], t = me.tier + 1, T = TIERS[t];
  if (!T || !Number.isFinite(T.at)) return '';
  const left = Math.ceil(T.at - me.followers), more = discipleSlots(state, { ...me, tier: t }) > discipleSlots(state, me);
  const gain = [me.commandmentsOffered < t && 'ein Gebot', more && (me.disciples.length ? 'einen Jünger mehr' : 'einen Jünger'), 'stärkere Predigten und Wunder'].filter(Boolean).join(', ');
  return `<div class="line">${icon('ich', 'ink')}<span><b>${left > 0 ? `Noch ${left} Anhänger bis ${T.name}.` : `Gleich bist du ${T.name}.`}</b> Das bringt ${gain}${t >= DUEL.minTier ? ', dazu Duelle und den Weg zum Thron' : ''}.</span></div>`;
}
const souls = (n) => `<div class="line">${icon('seele', 'ink')}<span>${n > 0 ? `<b>Seelenfunken: ${n}.</b> ${n === 1 ? 'Einen Tod' : 'So viele Tode'} überlebst du.` : '<b>Kein Seelenfunke mehr.</b> Der nächste Tod ist der letzte.'}</span></div>`;
export const RULE_ICON = { stamm: 'nachtfeuer', mittel: 'gunst', neu: 'senden' };

export function meSheet(state, ui) {
  const me = state.cults[0], D = DOCTRINES[me.doctrine], open = ui.open.has('lehre'), E = EPOCHS[state.epoch], claim = riseClaim(state, 0), r = riseStatus(state, 0), holy = state.settlements.filter((s) => s.holy === 0);
  const heart = state.settlements[me.heart];
  return `${head(esc(me.name), `Anführer ${me.leaderName === 'Du' ? 'bist du' : esc(me.leaderName)}, ${TIERS[me.tier].name}`, `<span class="mini">${cultSigil(me, me.tier)}</span>`)}<div class="scroll">${epithet(state, 0) ? `<p class="nick">Der Kult ${epithet(state, 0)}</p>` : ''}
    ${souls(me.lives)}
    <button class="line tap" data-act="toggle" data-id="lehre" aria-expanded="${open}">${icon(`l_${me.doctrine}`, 'ink')}<span><b>${D.name}</b>${open ? `<br>${named(`${D.rule} <span class="bad">${D.drawback}</span>`, state.epoch)}` : ''}</span>${icon('auf', `ink chev${open ? ' up' : ''}`)}</button>
    ${me.commandments.map((g) => `<div class="line" data-k="g${g}">${icon(`g_${g}`, 'ink')}<span><b>${COMMANDMENTS[g].name}.</b> ${named(COMMANDMENTS[g].desc, state.epoch)}</span></div>`).join('')}
    ${state.epoch === 'neu' ? `<div class="line">${icon('skandal', 'ink')}<span>Skandal <b>${Math.floor(me.scandal)}</b> von 100${me.scandal > 70 ? ', gleich kommt alles heraus' : ''}</span><span class="perf hot" style="--p:${(me.scandal / 100).toFixed(2)}"></span></div>` : ''}
    <h4>${icon('juenger', 'ink')}Jünger</h4>${disciplesHtml(state)}
    <h4>${icon('netz', 'ink')}Pilgernetz</h4>
    <p>${me.net.length ? `<b>${me.net.length}</b> ${me.net.length === 1 ? 'Ort hängt' : 'Orte hängen'} am Herzort ${esc(heart?.name ?? '')}.` : heart ? `Der Herzort ${esc(heart.name)} ist noch nicht geweiht. Solange ruht dein Netz.` : 'Du hast noch keinen Herzort.'}${holy.length > me.net.length ? ` ${holy.length - me.net.length} geweihte ohne Anschluss.` : ''}</p>
    <h4>${icon('thron', 'ink')}Weg zum Gott</h4>
    ${state.won ? '<p>Du hast es geschafft. Der Himmel ist jetzt dein Büro.</p>' : r ? `<p>Die Erhebung steht bei <b>${Math.floor(r.p)} %</b>${r.eta ? `, beim jetzigen Tempo noch ${mmss(r.eta)}` : ''}. Hingabe im Netz: Tempo ${pct(r.devotion)}.</p>`
      : `${nextRank(state)}${claimList(claim)}<p class="fine">${claim.ok ? (claim.throne === null ? `Baue jetzt den Thron (${E.buildings.thron.name}) auf einem Kraftort.` : 'Geh zu deinem Thron und beginne die Erhebung.') : 'Dann darfst du auf einem Kraftort den Thron bauen und dich erheben.'}</p>`}
    ${claim.ok && !r && !state.won && claim.throne === null ? `<div class="row">${btn('build-pick', 'Thron bauen', { ic: 'thron', cls: 'primary', type: 'thron' })}</div>` : ''}
    <h4>${icon(RULE_ICON[state.epoch], 'ink')}${E.rule.name}</h4><p>${E.rule.desc} <span class="bad">${E.rule.risk}</span></p></div>`;
}

// Zielstreifen: Wohin soll der Jünger?
export function sendStrip(state, did) {
  const d = state.cults[0].disciples.find((o) => o.id === did);
  if (!d) return '';
  return `<div class="place">${win(d.trait)}<div><h3>${esc(d.name)} entsenden</h3><p>${TRAITS[d.trait].desc}</p><p class="fine">Tippe auf einen Ort oder auf deinen Thron.</p></div></div>
    <div class="row">${btn('send-cancel', 'Abbrechen', { key: 'Esc' })}${d.sid === null && d.bid === null ? '' : btn('send-home', 'Zu mir rufen', { did })}</div>`;
}
