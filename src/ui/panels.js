// Inhalte des Infofelds: Ort, Gebäude, Baumenü, Bauvorschau.
import { BUILD, POWERS, TIERS, DIPLO } from '../core/config.js';
import { PERSONALITIES } from '../core/data/personalities.js';
import { hasPact } from '../core/diplomacy.js';
import { canChallenge } from '../core/duel.js';
import { chanceOf } from './duelui.js';
import { POWER_IDS, canUse, cooldownLeft } from '../core/powers.js';
import { unaffiliated } from '../core/state.js';
import { EPOCHS } from '../core/data/epochs.js';
import { BUILDING_TYPES, siteInfo, canBuild, reach, upgradeCost, buildingStats } from '../core/buildings.js';
import { esc } from './hud.js';

const SIZE_NAMES = ['Weiler', 'Dorf', 'Stadt'];
const pct = (w) => `${Math.round(w * 100)} %`;
const dec = (n) => n.toFixed(1).replace('.', ',');

export function sharesHtml(state, s) {
  const pop = Math.max(1, s.pop);
  const parts = [];
  const legend = [];
  for (const k in s.f) {
    if (s.f[k] < 0.5) continue;
    const c = state.cults[k];
    parts.push(`<div style="width:${(s.f[k] / pop) * 100}%;background:${c.color}"></div>`);
    legend.push(`<span style="--c:${c.color}">${c.isPlayer ? 'Du' : esc(c.leaderName)} ${Math.floor(s.f[k])}</span>`);
  }
  legend.push(`<span style="--c:#a79c94">Ungebunden ${Math.floor(unaffiliated(s))}</span>`);
  return `<div class="shares">${parts.join('')}</div><div class="legend">${legend.join('')}</div>`;
}

export function settlementPanel(state, s) {
  const mine = s.f[0] || 0;
  const faith = s.faith[0];
  const fatigue = s.fatigue[0] || 0;
  const busy = state.cults[0].leader.task?.kind === 'preach' && state.cults[0].leader.task.sid === s.id;
  return `
    <h3>${esc(s.name)}</h3>
    <div class="sub">${SIZE_NAMES[s.size]} · ${Math.floor(s.pop)} Bewohner</div>
    ${sharesHtml(state, s)}
    ${mine >= 0.5 ? `<div class="stat"><span>Glaube deiner Anhänger</span><span>${Math.round(faith)}</span></div>` : ''}
    ${s.plague > 0 ? `<div class="note" style="color:var(--bad)">Seuche! Die Bevölkerung schrumpft.</div>` : ''}
    ${fatigue >= 1 ? `<div class="note">Die Leute sind deiner Predigten müde (Wirkung ÷${(1 + fatigue).toFixed(1)}).</div>` : ''}
    <div class="row">
      <button class="btn primary" data-act="preach-here" data-sid="${s.id}" ${busy ? 'disabled' : ''}>${busy ? 'Predigt läuft …' : 'Hingehen &amp; predigen'}</button>
    </div>`;
}

function effectText(type, mult = 1) {
  const c = BUILD[type];
  if (type === 'altar') return `Glaube +${Math.round(c.faith * mult)} (alle Gebäude zusammen max. +${BUILD.faithBonusMax}), Mundpropaganda ×${dec(1 + (c.wordOfMouth - 1) * mult)}`;
  if (type === 'tempel') return `bekehrt Ungebundene, Glaube +${Math.round(c.faith * mult)} (max. +${BUILD.faithBonusMax}), +${dec(c.offerings * mult)} Opfergaben/s`;
  return `+${dec(c.influence * mult)} Einfluss/s und mehr je Anhänger im Radius, schwächt Rivalen-Druck`;
}

export function buildMenuPanel(state) {
  const me = state.cults[0];
  const names = EPOCHS[state.epoch].buildings;
  const rows = BUILDING_TYPES.map((type) => {
    const cost = BUILD[type].cost;
    return `<div class="bitem"><i class="bico" style="background-image:var(--b-${type})"></i>
      <div><b>${names[type].name}</b> <span class="cost">${cost} Opfergaben</span>
      <div class="note">${names[type].desc} ${effectText(type)}. Radius ${BUILD[type].radius}.</div></div>
      <button class="btn primary" data-act="build-pick" data-type="${type}" ${me.offerings < cost ? 'disabled' : ''}>Wählen</button>
    </div>`;
  }).join('');
  return `<h3>Bauen</h3><div class="sub">Gebäude wirken auf Orte in ihrem Radius. Kraftorte verstärken, Hügel vergrößern den Radius.</div>${rows}`;
}

export function buildPlacePanel(state, bp) {
  const name = EPOCHS[state.epoch].buildings[bp.type].name;
  const check = canBuild(state, 0, bp.type, bp.x, bp.y);
  const site = siteInfo(state, bp.x, bp.y, 0);
  const ghost = { type: bp.type, x: bp.x, y: bp.y, level: 0, kraft: site.kraft, hill: site.hill };
  const hits = check.ok || site.ok ? reach(state, ghost).slice(0, 4) : [];
  const bonus = [site.kraft ? 'Kraftort: Wirkung ×1,5' : '', site.hill ? 'Hügel: Radius ×1,2' : ''].filter(Boolean).join(' · ');
  return `<h3>${name} platzieren</h3>
    <div class="sub">Tippe auf die Karte, um den Platz zu wählen.</div>
    ${check.ok ? '' : `<div class="note" style="color:var(--bad)">${check.reason}</div>`}
    ${bonus ? `<div class="note" style="color:var(--good)">${bonus}</div>` : ''}
    ${hits.length ? `<div class="note">Wirkt auf: ${hits.map((h) => `${esc(h.s.name)} ${pct(h.w)}`).join(', ')}</div>` : (site.ok ? '<div class="note">Kein Ort im Radius.</div>' : '')}
    <div class="row">
      <button class="btn" data-act="build-cancel">Abbrechen</button>
      <button class="btn primary" data-act="build-confirm" ${check.ok ? '' : 'disabled'}>Hier bauen (${BUILD[bp.type].cost})</button>
    </div>`;
}

export function buildingPanel(state, b) {
  const ep = EPOCHS[state.epoch];
  const owner = state.cults[b.cid];
  const mine = b.cid === 0;
  const { mult } = buildingStats(b);
  const cost = upgradeCost(b);
  const hits = reach(state, b).slice(0, 5);
  const level = b.level === 0 ? 'keine' : ep.upgrades[b.level - 1];
  return `<h3>${ep.buildings[b.type].name}</h3>
    <div class="sub">${mine ? 'Dein Heiligtum' : `Gehört ${esc(owner.leaderName)} (${esc(owner.name)})`}${b.kraft ? ' · auf einem Kraftort' : ''}${b.hill ? ' · auf einem Hügel' : ''}</div>
    <div class="stat"><span>Ausstattung</span><span>${level}</span></div>
    <div class="note">${effectText(b.type, mult)}</div>
    ${hits.length ? `<div class="note">Wirkt auf: ${hits.map((h) => `${esc(h.s.name)} ${pct(h.w)}`).join(', ')}</div>` : '<div class="note">Kein Ort im Radius.</div>'}
    ${mine && cost !== null ? `<div class="row"><button class="btn primary" data-act="upgrade" data-id="${b.id}" ${state.cults[0].offerings < cost ? 'disabled' : ''}>${ep.upgrades[b.level]} anbringen (${cost})</button></div>` : ''}`;
}

export function powersPanel(state) {
  const me = state.cults[0];
  const names = EPOCHS[state.epoch].powers;
  const rows = POWER_IDS.map((id) => {
    const p = POWERS[id];
    const locked = me.tier < p.tier;
    const cd = cooldownLeft(state, me, id);
    const check = canUse(state, 0, id);
    const label = locked ? `ab ${TIERS[p.tier].name}` : cd > 0 ? `${Math.ceil(cd)} s` : id === 'vision' ? 'Wirken' : 'Ziel wählen';
    return `<div class="bitem${locked ? ' locked' : ''}">
      <div><b>${names[id].name}</b> <span class="cost">${p.cost} Einfluss</span>
      <div class="note">${names[id].desc} ${POWER_TEXT[id]}</div></div>
      <button class="btn primary" data-act="power" data-id="${id}" ${check.ok ? '' : 'disabled'}>${label}</button>
    </div>`;
  }).join('');
  return `<h3>Wunder</h3><div class="sub">Wunder wirken stärker, wenn viele deiner Anhänger zuschauen.</div>${rows}`;
}

const pc = (v) => `${Math.round(v * 100)} %`;
const POWER_TEXT = {
  vision: `Um dich herum: Glaube +${POWERS.vision.faith}, bekehrt ${pc(POWERS.vision.convert)} der Ungebundenen und alle Wanderer.`,
  zeichen: `Am Ziel: bekehrt ${pc(POWERS.zeichen.convert)} der Ungebundenen und ${pc(POWERS.zeichen.steal)} der Zweifler anderer Kulte, heilt Seuchen.`,
  zorn: `Zerstört ein fremdes Gebäude oder reißt ${pc(POWERS.zorn.steal)} der fremden Anhänger eines Ortes an dich.`,
};

export function targetPanel(state, tg) {
  const name = EPOCHS[state.epoch].powers[tg.id].name;
  const L = state.cults[0].leader;
  const ok = Math.hypot(tg.x - L.x, tg.y - L.y) <= POWERS[tg.id].range;
  return `<h3>${name}</h3>
    <div class="sub">Tippe auf die Karte, um das Ziel zu wählen.</div>
    ${ok ? '' : '<div class="note" style="color:var(--bad)">Zu weit weg von dir.</div>'}
    <div class="row">
      <button class="btn" data-act="target-cancel">Abbrechen</button>
      <button class="btn primary" data-act="target-confirm" ${ok ? '' : 'disabled'}>Wirken (${POWERS[tg.id].cost})</button>
    </div>`;
}

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function cultsPanel(state) {
  const me = state.cults[0];
  const rows = state.cults.filter((c) => !c.isPlayer && c.alive).sort((a, b) => b.followers - a.followers).map((c) => {
    const pact = hasPact(state, 0, c.id);
    const P = PERSONALITIES[c.personality];
    return `<div class="cult">
      <div class="cult-head"><span class="dot" style="background:${c.color}"></span><b>${esc(c.leaderName)}</b>
        <span class="tag">${TIERS[c.tier].name}</span><span class="num">${Math.floor(c.followers)}</span></div>
      <div class="note">${esc(c.name)} · ${P.name}: ${P.desc}</div>
      ${pact ? `<div class="note" style="color:var(--good)">Pakt noch ${mmss(me.pacts[c.id] - state.time)}</div>` : ''}
      ${challengeRow(state, c)}
      <div class="row">
        <button class="btn" data-act="show-cult" data-id="${c.id}">Zeigen</button>
        ${pact
          ? `<button class="btn" data-act="break-pact" data-id="${c.id}">Pakt brechen</button>`
          : `<button class="btn" data-act="offer-pact" data-id="${c.id}" ${me.influence < DIPLO.pactCost ? 'disabled' : ''}>Pakt anbieten (${DIPLO.pactCost})</button>`}
      </div>
    </div>`;
  }).join('');
  return `<h3>Kulte</h3>
    <div class="sub">Du: ${Math.floor(me.followers)} Anhänger · ${TIERS[me.tier].name}. Ein Pakt verbietet 3 Minuten lang Predigten in den Hochburgen des anderen.</div>
    ${rows || '<div class="note">Keine Rivalen mehr.</div>'}`;
}

function challengeRow(state, c) {
  const check = canChallenge(state, 0, c.id);
  if (!check.ok) return `<div class="note">Duell: ${check.reason.toLowerCase()}.</div>`;
  return `<div class="row"><button class="btn primary" data-act="challenge" data-id="${c.id}">Herausfordern (Siegchance ${Math.round(chanceOf(state, 0, c.id) * 100)} %)</button></div>`;
}

// Infofeld beim Antippen eines fremden Anführers
export function leaderPanel(state, c) {
  const P = PERSONALITIES[c.personality];
  const pact = hasPact(state, 0, c.id);
  return `<h3><span class="dot" style="background:${c.color}"></span> ${esc(c.leaderName)}</h3>
    <div class="sub">${esc(c.name)} · ${TIERS[c.tier].name} · ${Math.floor(c.followers)} Anhänger</div>
    <div class="note">${P.name}: ${P.desc}</div>
    ${pact ? '<div class="note" style="color:var(--good)">Ihr habt einen Pakt.</div>' : ''}
    ${challengeRow(state, c)}`;
}
