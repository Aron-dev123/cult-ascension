// Bauen: Auswahl, Bauplatz, Karte eines Gebäudes, Thron mit Anspruch.
import { BUILD, RISE } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { riseClaim, riseStatus } from '../core/info.js';
import { BUILDING_TYPES, isUnlocked, unlockLevel, buildCost, dealFor, canBuild, siteInfo, reach, buildingStats, canUpgrade, upgradeCost, isDone } from '../core/buildings.js';
import { canStartRise } from '../core/rise.js';
import { canUse, powerCost } from '../core/powers.js';
import { hasPact } from '../core/diplomacy.js';
import { esc, head, tag, btn, pct, dec, cost } from './dom.js';
import { icon, win } from './icons.js';
import { buildingWin } from './skin.js';
import { cultSigil } from './sigil.js';

const perMin = (v) => dec(v * 60, 0);
// Kurze Wirkung in einem Satz, Zahlen aus config.js
export function effect(state, type, m = 1) {
  const c = BUILD[type];
  switch (type) {
    case 'altar': return `Glaube +${Math.round(c.faith * m)} in der Nähe, ${state.epoch === 'stamm' ? 'hält Orte nachts hell' : `Mundpropaganda ×${dec(1 + (c.wordOfMouth - 1) * m)}`}.`;
    case 'tempel': return `Bekehrt nach und nach Freie, Glaube +${Math.round(c.faith * m)}, ${perMin(c.offerings * m)} Gaben je Minute.`;
    case 'statue': return `Ab ${perMin(c.influence * m)} Einfluss je Minute${state.epoch === 'neu' ? ', öffnet dein Sendegebiet' : ', halbiert den Druck der Rivalen'}.`;
    case 'herberge': return `Lockt Wanderer an und bekehrt sie. Orte dürfen ${pct(c.capBonus)} größer werden.`;
    case 'heilhaus': return 'Keine Seuchen. Die Leute werden deiner Predigten nur halb so lange müde.';
    case 'warte': return `Zeigt, was Rivalen vorhaben. Fängt alle ${Math.round(c.cooldown / m)} s einen Angriff ab.`;
    case 'speicher': return `${perMin(c.perPlace * m)} Gaben je Minute für jeden Ort im Pilgernetz. Schützt vor Dürre.`;
    case 'schule': return `Ein Jünger mehr. Jünger in der Nähe wirken ×${dec(c.aide)}.`;
    default: return 'Hier beginnt deine Erhebung zum Gott.';
  }
}

// Zeile einer Auswahl: antippen klappt die Einzelheiten auf, der Preis rechts wählt
export function row({ art, name, text, more, open, id, right, cls = '', fresh = false }) {
  return `<article class="item ${cls}${open ? ' open' : ''}" data-k="${id}">${art}<button class="body" data-act="toggle" data-id="${id}" aria-expanded="${open}"><b>${name}${fresh ? '<em class="new">neu</em>' : ''}</b><span>${text}</span>${open ? `<span class="more">${more}</span>` : ''}</button>${right}</article>`;
}
export const teaser = (ic, name, at, left) => `<div class="teaser">${win(ic, 'dim')}<p>Als Nächstes: <b>${name}</b> ab ${at} Anhängern, noch ${Math.max(1, Math.ceil(left))}.</p></div>`;

export function claimList(claim) {
  return `<ul class="claim">${claim.items.map((i) => `<li class="${i.ok ? 'ok' : ''}">${icon(i.ok ? 'haken' : i.id === 'net' ? 'netz' : i.id === 'followers' ? 'anhaenger' : 'ich', 'ink')}<span>${i.label}</span><b>${i.id === 'tier' ? (i.ok ? 'erreicht' : 'fehlt') : `${i.have} / ${i.need}`}</b>${i.id === 'tier' ? '' : `<span class="perf" style="--p:${Math.min(1, i.have / i.need).toFixed(2)}"></span>`}</li>`).join('')}</ul>`;
}

export function buildSheet(state, ui) {
  const me = state.cults[0], names = EPOCHS[state.epoch].buildings;
  const rows = BUILDING_TYPES.filter((t) => isUnlocked(me, 'buildings', t)).map((type) => {
    const n = buildCost(state, 0, type), deal = me.offerings < n ? dealFor(state, 0, type) : null, poor = me.offerings < (deal?.cost ?? n);
    return row({ id: type, art: buildingWin(state.epoch, type), name: names[type].name, text: effect(state, type), open: ui.open.has(type), fresh: ui.fresh.buildings.has(type),
      more: `${names[type].desc} Reichweite ${BUILD[type].radius}, Bauzeit ${BUILD[type].time} s.${type === 'altar' || type === 'tempel' ? ` Mehrere Heiligtümer geben zusammen höchstens +${BUILD.faithBonusMax} Glaube.` : ''}`,
      right: btn('build-pick', n ? cost(deal && !poor ? deal.cost : n) : 'gratis', { cls: 'price primary', type, why: poor ? `Dir fehlen ${Math.ceil((deal?.cost ?? n) - me.offerings)} Opfergaben` : null }) });
  });
  const next = BUILDING_TYPES.filter((t) => !isUnlocked(me, 'buildings', t)).sort((a, b) => BUILD[a].at - BUILD[b].at)[0];
  const claim = riseClaim(state, 0);
  let throne = '';
  if (me.tier >= 2 && !me.rise && !state.won) {
    const have = claim.throne !== null;
    throne = `<article class="item throne" data-k="thron">${win('thron', 'gold')}<div class="body"><b>${names.thron.name}</b><span>${have ? 'Dein Thron steht. Tippe ihn auf der Karte an.' : claim.ok ? 'Nur auf einem Kraftort. Danach beginnst du die Erhebung.' : 'Dein Weg zum Gott. Dafür brauchst du:'}</span>${claim.ok ? '' : claimList(claim)}</div>
      ${claim.ok ? btn('build-pick', have ? 'Neu' : `${cost(buildCost(state, 0, 'thron'))}${cost(BUILD.thron.costInfluence, 'einfluss')}`, { cls: 'price primary', type: 'thron' }) : ''}</article>`;
  }
  return `${head('Bauen', 'Gebäude wirken auf alle Orte in ihrer Reichweite.', win('bauen'))}<div class="scroll">${throne}${rows.join('')}${next ? teaser(next, names[next].name, BUILD[next].at, BUILD[next].at - unlockLevel(me)) : ''}</div>`;
}

// Schmaler Streifen beim Aussuchen des Bauplatzes
export function placeStrip(state, bp) {
  const name = EPOCHS[state.epoch].buildings[bp.type].name, check = canBuild(state, 0, bp.type, bp.x, bp.y), site = bp.type === 'thron' ? check : siteInfo(state, bp.x, bp.y, 0);
  const near = bp.type === 'thron' ? [] : reach(state, { type: bp.type, x: bp.x, y: bp.y, level: 0, kraft: site.kraft, hill: site.hill }).slice(0, 3);
  const good = [site.kraft && bp.type !== 'thron' ? `Kraftort: Wirkung ×${dec(BUILD.kraftortMult)}` : '', site.hill ? `Hügel: Reichweite ×${dec(BUILD.hillRadius)}` : ''].filter(Boolean);
  const line = !check.ok ? `<p class="bad">${esc(check.reason)}</p>` : `<p>${near.length ? `Erreicht ${near.map((h) => `${esc(h.s.name)} (${pct(h.w)})`).join(', ')}.` : bp.type === 'thron' ? 'Hier stimmt alles. Alle werden davon erfahren.' : 'Kein Ort in Reichweite.'}${good.length ? ` <b class="good">${good.join(' · ')}</b>` : ''}</p>`;
  return `<div class="place">${buildingWin(state.epoch, bp.type)}<div><h3>${name}</h3>${line}<p class="fine">${bp.type === 'thron' ? 'Tippe auf einen Kraftort.' : 'Tippe auf die Karte, um den Platz zu ändern.'}</p></div></div>
    <div class="row">${btn('build-cancel', 'Abbrechen', { key: 'Esc' })}${btn('build-confirm', `${bp.type === 'thron' ? 'Bauen' : 'Hier bauen'} ${cost(check.cost)}${check.costInfluence ? cost(check.costInfluence, 'einfluss') : ''}`, { cls: 'primary', why: check.ok ? null : check.reason, key: '↵' })}</div>`;
}

export function buildingCard(state, b) {
  const ep = EPOCHS[state.epoch], mine = b.cid === 0, own = state.cults[b.cid], done = isDone(state, b), st = buildingStats(b, state);
  const top = head(ep.buildings[b.type].name, mine ? 'Dein Heiligtum' : `gehört ${esc(own.leaderName)}`, mine ? buildingWin(state.epoch, b.type) : `<span class="mini">${cultSigil(own, own.tier)}</span>`);
  if (b.type === 'thron') return throneCard(state, b, top);
  const marks = [b.kraft ? tag('einfluss', `Kraftort ×${dec(BUILD.kraftortMult)}`, 'gold') : '', b.hill ? tag('auf', 'Hügel', 'gold') : '', b.type === 'warte' && b.guard > state.time ? tag('waechter', `wieder wachsam in ${Math.ceil(b.guard - state.time)} s`) : ''].join('');
  const near = reach(state, b).slice(0, 4), up = canUpgrade(state, 0, b), c = upgradeCost(b, state);
  const level = `<div class="level">${[0, 1, 2].map((k) => `<i class="${k <= b.level ? 'on' : ''}"></i>`).join('')}<span>Stufe ${b.level + 1} von 3${b.level ? `, mit ${ep.upgrades[b.level - 1]}` : ''}</span></div>`;
  const build = done ? '' : `<div class="line">${icon('uhr', 'ink')}<span>Im Bau, fertig in ${Math.ceil(b.done - state.time)} s</span><span class="perf" style="--p:${Math.max(0, 1 - (b.done - state.time) / Math.max(1, b.done - b.born)).toFixed(2)}"></span></div>`;
  let act = '';
  if (mine && c !== null) {
    const k = BUILD.levelMult[b.level + 1] / BUILD.levelMult[b.level];
    act = `<div class="row">${btn('upgrade', `${ep.upgrades[b.level]} ${cost(c)}`, { cls: 'primary', sub: `Wirkung ×${dec(k, 2)}, Reichweite ×${dec(BUILD.levelRadius[b.level + 1] / BUILD.levelRadius[b.level], 2)}`, id: b.id, why: up.ok ? null : up.reason, key: 'U' })}</div>`;
  } else if (!mine) act = wrath(state, b);
  return `${top}<div class="scroll">${build}${level}<p>${effect(state, b.type, st.mult)}</p>${marks ? `<div class="tags">${marks}</div>` : ''}<p class="fine">${near.length ? `Wirkt auf ${near.map((h) => `${esc(h.s.name)} (${pct(h.w)})`).join(', ')}.` : 'Kein Ort in Reichweite.'}</p>${act}</div>`;
}

// Zorn direkt vom fremden Gebäude aus
function wrath(state, b) {
  if (!isUnlocked(state.cults[0], 'powers', 'zorn')) return '';
  const u = canUse(state, 0, 'zorn'), pact = hasPact(state, 0, b.cid);
  return `<div class="row">${btn('zorn-here', `${EPOCHS[state.epoch].powers.zorn.name} ${cost(powerCost(state, 0, 'zorn'), 'einfluss')}`, { ic: 'zorn', id: b.id, why: pact ? 'Ihr habt einen Pakt' : u.ok ? null : u.reason })}</div>`;
}

export const ACTS = ['Der Ruf', 'Die Zeichen', 'Die lange Nacht'];
function throneCard(state, b, top) {
  const mine = b.cid === 0, own = state.cults[b.cid], r = riseStatus(state, b.cid), L = state.cults[0].leader, here = L.dead <= 0 && Math.hypot(L.x - b.x, L.y - b.y) <= RISE.range;
  if (r) {
    return `${top}<div class="scroll"><p>${mine ? 'Bleib in seinem Lichtkreis, bis die Erhebung vollendet ist.' : `${esc(own.leaderName)} erhebt sich hier. Wer im Lichtkreis steht, bremst um ${pct(RISE.disturb)}.`}</p>
      <div class="tags">${tag('thron', `${Math.floor(r.p)} von 100`, 'gold')}${tag('uhr', ACTS[r.act])}${r.held ? tag('haken', r.held === 'leader' ? 'gehalten' : 'ein Jünger hält ihn') : tag('zu', 'unbewacht', 'bad')}${r.disturb ? tag('zorn', `${r.disturb} Störer`, 'bad') : ''}</div>
      ${here ? `<p class="fine">${icon('ich', 'ink')} ${mine ? 'Du stehst im Lichtkreis.' : 'Du stehst im Lichtkreis und bremst.'}</p>` : `<div class="row">${btn('go-throne', mine ? 'Hingehen' : 'Hingehen und stören', { ic: 'gehen', cls: 'primary', id: b.id })}</div>`}${mine ? guardRow(state, b) : wrath(state, b)}</div>`;
  }
  if (!mine) return `${top}<div class="scroll"><p>Hier will ${esc(own.leaderName)} zum Gott aufsteigen. Noch schweigt der Thron.</p>${wrath(state, b)}</div>`;
  const c = canStartRise(state, 0), claim = riseClaim(state, 0), left = b.done - state.time;
  return `${top}<div class="scroll"><p>${left > 0 ? `Der Thron wächst, noch ${Math.ceil(left)} s.` : `Halte ihn etwa ${Math.round(RISE.time / 60)} Minuten. Alle Rivalen werden kommen.`}</p>${claim.ok ? '' : claimList(claim)}
    <div class="row">${/Geh zu/.test(c.reason || '') ? btn('go-throne', 'Zum Thron gehen', { ic: 'gehen', cls: 'primary', id: b.id }) : btn('rise', 'Erhebung beginnen', { ic: 'thron', cls: 'primary', why: c.ok ? null : c.reason, key: 'E' })}</div>${guardRow(state, b)}</div>`;
}
function guardRow(state, b) {
  const me = state.cults[0], g = me.disciples.filter((d) => d.bid === b.id), free = me.disciples.filter((d) => d.bid !== b.id);
  if (g.length) return `<p class="fine">${esc(g[0].name)} hält hier Wache${g[0].moving ? ' (unterwegs)' : ''}.</p>`;
  return free.length ? `<div class="row">${btn('throne-guard', 'Jünger zur Wache schicken', { ic: 'waechter', id: b.id })}</div>` : '';
}
