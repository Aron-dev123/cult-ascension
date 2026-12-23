// Wunder: Auswahl und Zielstreifen. Gezeigt wird, was frei ist, dazu das nächste Ziel.
import { POWERS } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { POWER_IDS, canUse, cooldownLeft, powerCost, aim } from '../core/powers.js';
import { isUnlocked, unlockLevel } from '../core/buildings.js';
import { darkHours } from '../core/clock.js';
import { esc, head, btn, cost, pct } from './dom.js';
import { win } from './icons.js';
import { row, teaser } from './build.js';

export function powerText(id) {
  const p = POWERS[id];
  switch (id) {
    case 'vision': return `Um dich herum: Glaube +${p.faith}, bekehrt ${pct(p.convert)} der Freien und alle Wanderer.`;
    case 'fuelle': return `Dein Ort: ${p.time} s lang ×${p.offerings} Opfergaben und ${pct(p.pop)} mehr Bewohner.`;
    case 'schleier': return `Dein Ort: ${p.time} s lang wirbt dort niemand außer dir.`;
    case 'zeichen': return `Bekehrt ${pct(p.convert)} der Freien und ${pct(p.steal)} der Zweifler. Heilt Seuchen.`;
    case 'zorn': return `Zerstört ein fremdes Gebäude oder reißt ${pct(p.steal)} eines Orts an dich.`;
    case 'ruf': return `Aus der ganzen Gegend ziehen ${pct(p.move)} der Bewohner in einen Ort deiner Wahl.`;
    case 'zwietracht': return `Fremder Ort: Glaube −${p.faith}. Große Gemeinden spalten sich.`;
    default: return `Sperrt eine Straße für ${p.time} s. Trennt Pilgernetze und bremst Anführer.`;
  }
}

export function wonderSheet(state, ui) {
  const me = state.cults[0], names = EPOCHS[state.epoch].powers, open = POWER_IDS.filter((id) => isUnlocked(me, 'powers', id));
  const rows = open.map((id, k) => {
    const u = canUse(state, 0, id), cd = cooldownLeft(state, me, id), n = powerCost(state, 0, id);
    return row({ id, art: win(id, u.ok ? '' : 'dim'), name: names[id].name, text: powerText(id), open: ui.open.has(id), fresh: ui.fresh.powers.has(id),
      more: `${names[id].desc} ${id === 'vision' ? 'Wirkt dort, wo du stehst.' : `Reichweite ${POWERS[id].range}.`} Lädt ${POWERS[id].cd} s.`,
      right: btn('power', cd > 0 ? `${Math.ceil(cd)} s` : cost(n, 'einfluss'), { cls: 'price primary', id, key: k < 8 ? k + 1 : '', why: u.ok ? null : cd > 0 ? `Lädt noch ${Math.ceil(cd)} s` : u.reason === 'Zu wenig Einfluss' ? `Dir fehlen ${Math.ceil(n - me.influence)} Einfluss` : u.reason }) });
  });
  const next = POWER_IDS.filter((id) => !open.includes(id)).sort((a, b) => POWERS[a].at - POWERS[b].at)[0];
  const sub = darkHours(state) ? 'Es ist dunkel: Alle Wunder kosten die Hälfte.' : `Mit ${POWERS.spectatorMin} eigenen Zuschauern wirken sie ×1,5.`;
  return `${head('Wunder', sub, win('wunder'))}<div class="scroll">${rows.join('') || '<p>Noch hört dir der Himmel nicht zu. Gewinne Anhänger, dann ändert sich das.</p>'}${next ? teaser(next, names[next].name, POWERS[next].at, POWERS[next].at - unlockLevel(me)) : ''}</div>`;
}

export function targetStrip(state, tg) {
  const name = EPOCHS[state.epoch].powers[tg.id].name, hit = aim(state, 0, tg.id, tg.x, tg.y), use = canUse(state, 0, tg.id);
  const lay = (cid) => esc(state.cults[cid].leaderName);
  let line = '';
  if (hit.ok) {
    if (hit.b) line = `Trifft ${EPOCHS[state.epoch].buildings[hit.b.type].name} von ${lay(hit.b.cid)}.`;
    else if (hit.r) line = `Sperrt den Weg zwischen ${esc(state.settlements[hit.r.a].name)} und ${esc(state.settlements[hit.r.b].name)}.`;
    else if (hit.s) line = `Wirkt in ${esc(hit.s.name)}${hit.victim != null ? ` gegen ${lay(hit.victim)}` : ''}.`;
    else { const n = state.settlements.filter((s) => Math.hypot(s.x - tg.x, s.y - tg.y) <= POWERS[tg.id].radius); line = n.length ? `Erreicht ${n.slice(0, 3).map((s) => esc(s.name)).join(', ')}.` : 'Hier wohnt niemand.'; }
  }
  const why = hit.ok ? (use.ok ? null : use.reason) : hit.reason;
  return `<div class="place">${win(tg.id)}<div><h3>${name}</h3><p class="${hit.ok ? '' : 'bad'}">${hit.ok ? line : esc(hit.reason)}</p><p class="fine">${powerText(tg.id)}</p></div></div>
    <div class="row">${btn('target-cancel', 'Abbrechen', { key: 'Esc' })}${btn('target-confirm', `Wirken ${cost(powerCost(state, 0, tg.id), 'einfluss')}`, { cls: 'primary', why, key: '↵' })}</div>`;
}
