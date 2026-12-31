// Rahmen um die Runden: Titelmenü, Anleitung, Segen, Prüfungen, Buch der Götter, Einstellungen,
// Pause, Sieg und Niederlage, Hinweis auf einen alten Spielstand.
import { TIERS, META, HOLY, RISE, DUEL, FAITH } from '../core/config.js';
import { EPOCHS, EPOCH_IDS, named } from '../core/data/epochs.js';
import { DOCTRINES } from '../core/data/doctrines.js';
import { DIFFICULTY } from '../core/data/personalities.js';
import { BLESSINGS, OMENS, TRIALS, relicsFor, omenFactor } from '../core/meta.js';
import { legendLines } from '../core/legend.js';
import { esc, btn, mmss, pct } from './dom.js';
import { icon, win } from './icons.js';
import { sigilSvg, cultSigil } from './sigil.js';
import { figClass } from './figure.js';
import { stageClass, glowClass } from './stage.js';
import { cultName } from './founding.js';
import { RES } from './hud.js';
import { RULE_ICON } from './me.js';

const relics = (n) => `<span class="relics">${icon('reliquie', 'ink')}${n}</span>`;

export function titleScreen(save, meta, draft) {
  const c = save?.cults[0];
  return `<div class="titlebox" data-screen="titel"><canvas id="title-scene" data-keep role="img" aria-label="Cult Ascension"></canvas>
    <div class="tmenu">${c ? `<button class="btn primary cont" data-act="continue"><span class="mini">${cultSigil(c, 0)}</span><span>Weiterspielen<small>${esc(c.name)}, ${TIERS[c.tier].name}, ${Math.floor(save.time / 60)} Min.</small></span><kbd>↵</kbd></button>` : ''}
      <div class="segs"><button class="btn ${c ? '' : 'primary'}" style="flex:1.7" data-act="menu-new"><span>Neues Spiel${c ? '' : `<small>${esc(cultName(draft))}</small>`}</span></button>${btn('page', PAGES.anleitung, { page: 'anleitung' })}</div>
      <nav class="minis">${[['segen', 'segen', 'Segen'], ['pruefungen', 'pruefung', 'Prüfungen'], ['buch', 'buch', 'Götter'], ['einstellungen', 'einstellung', 'Optionen']].map(([id, ic, name]) => `<button data-act="page" data-page="${id}">${icon(ic)}<span>${name}</span></button>`).join('')}</nav>
      <p class="fine">Alle Kulte, Götter und Zeichen sind frei erfunden.</p></div></div>`;
}

const PAGES = { anleitung: 'So geht\'s', segen: 'Segen', pruefungen: 'Prüfungen', buch: 'Buch der Götter', einstellungen: 'Optionen' };
const book = (id, side, body, back = 'title') => `<div class="book" data-screen="${id}"><header class="bhead"><button class="back" data-act="${back}" aria-label="Zurück">${icon('zurueck')}</button><h2>${PAGES[id]}</h2>${side}</header><div class="bbody">${body}</div></div>`;

// Die Anleitung. epoch = laufende Runde; am Titelbild ist die Zeit noch offen, dann stehen alle drei Namen da.
export function guidePage(epoch = null) {
  const step = (ic, name, text) => `<article class="item">${win(ic)}<div class="body"><b>${name}</b><span>${text}</span></div></article>`;
  const line = (ic, text) => `<div class="line">${icon(ic, 'ink')}<span>${text}</span></div>`;
  return book('anleitung', '', `<p class="lead"><b>Dein Ziel:</b> Werde zum Gott, bevor es ein anderer wird.</p>
    <div class="cols guide"><div class="sheet card"><h4>${icon('gehen', 'ink')}Dein Weg</h4>
      ${step('predigen', '1. Gewinne Anhänger', 'Tippe auf einen Ort und predige. Werden die Leute müde, zieh weiter. Bauten halten ihren Glauben wach.')}
      ${step('gebot', `2. Werde ${TIERS[1].name}`, `Ab ${TIERS[1].at} Anhängern. Du wählst ein Gebot, ein Jünger folgt dir, und du wirkst dein erstes Wunder.`)}
      ${step('duell', `3. Werde ${TIERS[2].name}`, `Ab ${TIERS[2].at} Anhängern. Es gibt noch ein Gebot und noch einen Jünger, und du darfst Rivalen zum Duell fordern.`)}
      ${step('netz', '4. Verbinde deine Orte', `Folgen dir ${pct(HOLY.share)} eines Orts mit Glaube ${HOLY.faith}, wird er geweiht. Geweihte Orte an Straßen zu deinem Herzort bilden dein Pilgernetz.`)}
      ${step('thron', '5. Erhebe dich', `Mit ${RISE.followers} Anhängern und ${RISE.places} Orten im Netz baust du auf einem Kraftort den Thron${epoch ? ` (${named('{thron}', epoch)})` : ''}. Halte ihn gut ${Math.floor(RISE.time / 60)} Minuten, dann bist du ein Gott.`)}</div>
    <div class="sheet card"><h4>${icon('finsternis', 'ink')}So verlierst du</h4>
      ${line('thron', 'Ein Rivale vollendet seine Erhebung zuerst. Stell dich an seinen Thron, das bremst.')}
      ${line('anhaenger', `Du warst schon ${TIERS[1].name}, und dann laufen dir alle davon.`)}
      ${line('seele', 'Du fällst im Duell und hast keinen Seelenfunken mehr.')}
      <h4>${icon('info', 'ink')}Oben im Bild</h4>
      ${Object.values(RES).map(([ic, name, text]) => line(ic, `<b>${name}:</b> ${named(text, epoch)}`)).join('')}
      ${line('seele', '<b>Seelenfunken:</b> Die Flämmchen neben deinem Rang. So oft darfst du sterben und kehrst zurück.')}
      <h4>${icon('uhr', 'ink')}Jede Zeit hat ihre Regel</h4>
      ${EPOCH_IDS.map((id) => line(RULE_ICON[id], `<b>${EPOCHS[id].name}:</b> ${EPOCHS[id].rule.short}`)).join('')}</div></div>`, epoch ? 'menu' : 'title');
}

export function blessingsPage(meta) {
  const eq = meta.equipped;
  return book('segen', relics(meta.relics), `<p class="lead">Segen gelten für jede neue Runde. Bis zu ${META.equipMax} kannst du zugleich anlegen.</p>
    <div class="slots">${Array.from({ length: META.equipMax }, (_, k) => (eq[k] ? win(`b_${eq[k]}`, 'gold') : '<span class="win empty"></span>')).join('')}</div>
    <div class="grid">${Object.entries(BLESSINGS).sort(([a], [b]) => meta.owned.includes(b) - meta.owned.includes(a)).map(([id, b]) => {
    const own = meta.owned.includes(id), on = eq.includes(id), full = eq.length >= META.equipMax;
    return `<article class="sheet item ${on ? 'sel' : ''}" data-k="${id}">${win(`b_${id}`, own ? 'gold' : 'dim')}<div class="body"><b>${b.name}</b><span>${b.desc}</span></div>${own ? btn('equip', on ? 'Ablegen' : 'Anlegen', { cls: `price${on ? '' : ' primary'}`, id, why: !on && full ? `Höchstens ${META.equipMax} Segen zugleich` : null })
      : btn('buy-blessing', `<span class="cost">${b.cost}${icon('reliquie', 'ink')}</span>`, { cls: 'price primary', id, why: meta.relics < b.cost ? `Dir fehlen ${b.cost - meta.relics} Reliquien` : null })}</article>`;
  }).join('')}</div>`);
}

export function trialsPage(meta) {
  const ids = Object.keys(TRIALS).sort((a, b) => meta.trials.includes(a) - meta.trials.includes(b));
  return book('pruefungen', `<span class="relics">${meta.trials.length} / ${ids.length}</span>`, `<p class="lead">Einmalige Ziele. Sie bringen Reliquien, und drei davon öffnen neue Lehren.</p><div class="grid">${ids.map((id) => {
    const t = TRIALS[id], done = meta.trials.includes(id);
    return `<article class="sheet item ${done ? 'done' : ''}" data-k="${id}">${win(done ? 'haken' : `t_${id}`, done ? 'gold' : '')}<div class="body"><b>${t.name}</b><span>${t.desc}${t.unlocks ? ` <i class="unlock">Öffnet die ${DOCTRINES[t.unlocks].name}.</i>` : ''}</span></div>${done ? '<span class="relics">bestanden</span>' : relics(t.relics)}</article>`;
  }).join('')}</div>`);
}

export function hallPage(meta) {
  const body = meta.hall.length ? `<div class="grid hall">${meta.hall.map((h, k) => `<article class="sheet god" data-k="${k}"><span class="halo ${glowClass()}">${sigilSvg(h.sigil, h.color, 3)}</span><div class="body"><b>${esc(h.god)}</b><span>${esc(h.name)}</span><span>${DOCTRINES[h.doctrine]?.name ?? ''}, ${EPOCHS[h.epoch]?.name ?? ''}, ${DIFFICULTY[h.difficulty]?.name ?? ''}</span><span>Erhoben nach ${mmss(h.time)} mit ${h.followers} Anhängern${h.omens?.length ? `, trotz ${h.omens.map((o) => OMENS[o]?.name).join(' und ')}` : ''}</span></div>${Array.isArray(h.tale) ? tale(h.tale) : ''}</article>`).join('')}</div>`
    : `<div class="empty-page"><span class="halo ${glowClass()}">${sigilSvg({ shape: 2, rays: 7, rot: 0, ring: true }, '#8d8096', 1)}</span><p class="lead">Noch ist keine Seite beschrieben. Vollende eine Erhebung, dann steht dein Gott hier.</p></div>`;
  return book('buch', '', body);
}

const sw = (act, id, name, sub, on, ic) => `<button class="sheet switch line2 ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-act="${act}" data-id="${id}">${win(ic, on ? 'gold' : 'dim')}<span><b>${name}</b><small>${sub}</small></span><i></i></button>`;
// Tastaturhilfe, nur mit Maus und Tastatur sichtbar
const KEYS = [['1–8', 'Wunder wirken oder aus der offenen Liste wählen'], ['P', 'Predigen'], ['B, V, K, I', 'Bauen, Wunder, Kulte, Ich'], ['N, F', 'Nachtfeuer, Geschenk oder Senden; Fest'], ['H, J', 'Herzort setzen, Jünger entsenden'], ['U, X, E', 'Ausbauen, Duell fordern, Erhebung beginnen'], ['C', 'Kamera zum Anführer'], ['WASD, Mausrad', 'Karte bewegen, zoomen'], ['Leertaste, T', 'Pause, Tempo'], ['↵, Esc', 'Bestätigen, schließen']];
export function settingsPage(sound, prefs, meta, inGame) {
  const s = sound.settings, on = !sound.muted;
  return book('einstellungen', '', `<div class="grid">${sw('sound', 'master', 'Ton', 'Alles auf einmal', on, on ? 'ton' : 'tonaus')}${sw('sound', 'music', 'Musik', 'Wächst mit deinem Rang', on && s.music, 'musik')}${sw('sound', 'ambience', 'Umgebung', 'Wind, Wasser, Vögel, Stadt', on && s.ambience, 'umgebung')}${sw('sound', 'sfx', 'Effekte', 'Papier, Holz und Wunder', on && s.sfx, 'effekt')}
    ${sw('pref', 'vibration', 'Vibration', 'Bei wichtigen Momenten', prefs.vibration, 'vibration')}${sw('tips', 'tips', 'Hinweise', 'Kurze Tipps im passenden Moment', !meta.tipsOff, 'tipps')}${sw('pref', 'ruhig', 'Weniger Bewegung', 'Ohne Zierbewegungen', prefs.ruhig, 'ruhe')}</div>
    <div class="sheet card keys"><h3>Tastatur</h3><dl>${KEYS.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></div>`, inGame ? 'menu' : 'title');
}

export function pauseScreen(state) {
  const me = state.cults[0], log = state.log.slice(-5).reverse();
  return `<div class="sheet card pause" data-screen="pause"><header class="ph"><span class="mini">${cultSigil(me, me.tier)}</span><div><h3>Pause</h3><p>${esc(me.name)}, ${mmss(state.time)}</p></div></header><div class="scroll"><div>
    <div class="row">${btn('resume', 'Weiter', { cls: 'primary', key: 'Esc' })}</div>
    <div class="row">${btn('page', PAGES.einstellungen, { ic: 'einstellung', page: 'einstellungen' })}${btn('page', PAGES.anleitung, { ic: 'tipps', page: 'anleitung' })}</div>
    <div class="row">${btn('to-title', 'Zum Titel', { ic: 'haus' })}</div></div>
    <div><h4>${icon('chronik', 'ink')}Zuletzt geschehen</h4><ul class="log">${log.length ? log.map((l) => `<li><b>${mmss(l.t)}</b><span>${esc(l.text)}</span></li>`).join('') : '<li><span>Noch nichts. Das ändert sich gleich.</span></li>'}</ul>
    <p class="fine">Gespeichert wird von selbst. Karte ${state.seed}${state.omens.length ? `, Omen: ${state.omens.map((o) => OMENS[o].name).join(', ')}` : ''}.</p></div></div></div>`;
}

// ---------- Ende einer Runde ----------
// Womit kamen die Reliquien zusammen? Jede Zeile fragt die echte Formel mit nur einem Anteil.
function relicRows(state, run, before) {
  const c = state.cults[0], part = (o) => relicsFor({ followers: 0, tier: 0, ...o, stats: { gods: 0, ...o.stats } });
  const rows = [[`${Math.floor(c.followers)} Anhänger`, part({ followers: c.followers })], [`Rang ${TIERS[c.tier].name}`, part({ tier: c.tier })], [c.stats.gods === 1 ? 'Ein besiegter Gott' : `${c.stats.gods} besiegte Götter`, part({ stats: { gods: c.stats.gods } })]].filter(([, n]) => n > 0);
  if (state.omens.length) rows.push([`Omen ×${omenFactor(state.omens)}`.replace('.', ','), null]);
  if (before > 0) rows.push(['schon gutgeschrieben', -before]);
  for (const t of run.trials) rows.push([`Prüfung „${t.name}“`, t.relics]);
  return `<ul class="sum">${rows.map(([a, n]) => `<li><span>${a}</span><b>${n === null ? '' : `${n < 0 ? '−' : '+'}${Math.abs(n)}`}</b></li>`).join('')}<li class="all"><span>Reliquien</span><b>+${run.total}</b></li></ul>
    ${run.trials.filter((t) => t.unlocks).map((t) => `<p class="unlock">${icon(`l_${t.unlocks}`, 'ink')} Neu: die ${DOCTRINES[t.unlocks].name}</p>`).join('')}`;
}
function nextGoal(meta) {
  const buy = Object.entries(BLESSINGS).filter(([id]) => !meta.owned.includes(id)).sort((a, b) => a[1].cost - b[1].cost), can = buy.filter(([, b]) => b.cost <= meta.relics).pop();
  if (can) return `<button class="goal" data-act="page" data-page="segen">${win(`b_${can[0]}`, 'gold')}<span><b>Jetzt möglich: ${can[1].name}</b><small>${can[1].desc}, ${can[1].cost} Reliquien</small></span>${icon('weiter', 'ink')}</button>`;
  const t = Object.keys(TRIALS).find((id) => !meta.trials.includes(id));
  return t ? `<button class="goal" data-act="page" data-page="pruefungen">${win(`t_${t}`)}<span><b>Nächste Prüfung: ${TRIALS[t].name}</b><small>${TRIALS[t].desc}</small></span>${icon('weiter', 'ink')}</button>` : '';
}

// Die Legende der Runde zum Aufklappen, aus den echten Ereignissen erzählt
const tale = (lines) => (lines?.length ? `<details class="tale"><summary>${icon('buch', 'ink')}Die Legende deines Kults${icon('auf', 'ink chev')}</summary>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</details>` : '');

// Warum ist es vorbei, und was hilft beim nächsten Mal? [Grund, Rat]
export function defeatText(state, reason, foe) {
  if (foe) return [`${esc(foe.leaderName)} hat den Thron bis zum Ende gehalten. Von dir bleibt eine Fußnote.`, named('Stell dich in den Lichtkreis am Thron, das bremst. Oder schick {zorn.akk} hinein.', state.epoch)];
  if (reason === 'duel') return ['Du bist ohne Seelenfunken gefallen. Deine Leute gehen nach Hause und reden nicht darüber.', `Achte vor dem Duell auf die Siegchance. Ausweichen kostet dich nur ${DUEL.declineFaith} Glaube.`];
  return ['Deine letzten Anhänger haben sich abgewandt. Einer hat noch gewunken.', named(`Unter Glaube ${FAITH.defectBelow} laufen Leute weg. Predigten und das Wunder {vision} heben ihn wieder.`, state.epoch)];
}

export function endScreen(state, meta, run, before, { won, reason, by = null }) {
  const me = state.cults[0], foe = by !== null ? state.cults[by] : null, star = won ? me : foe ?? me;
  const title = won ? 'Du bist ein Gott' : foe ? `${esc(foe.leaderName)} ist ein Gott` : reason === 'duel' ? 'Der letzte Funke ist aus' : 'Niemand hört mehr zu';
  const [why, tip] = won ? [] : defeatText(state, reason, foe);
  const text = won ? `${esc(me.god[0].toUpperCase() + me.god.slice(1))} steht am Himmel, und ${Math.floor(me.followers)} Menschen sehen hinauf. Nach ${mmss(state.wonAt)} ist die Welt aus deinem Papier.` : why;
  return `<div class="end ${won ? 'won' : 'lost'}" data-screen="ende"><div class="stage ${stageClass(state.epoch, won ? 'sieg' : 'niederlage', star)}">
      <div class="fighter solo"><i class="fig ${figClass({ epoch: state.epoch, cult: star, tier: won || foe ? 3 : 0, pose: won || foe ? 'goettlich' : 'faellt' })}"></i></div><h1>${title}</h1></div>
    <div class="sheet card"><p>${text}</p>${tip ? `<div class="line">${icon('tipps', 'ink')}<span><b>Beim nächsten Mal:</b> ${tip}</span></div>` : ''}${relicRows(state, run, before)}${nextGoal(meta)}
      <div class="row">${won ? btn('win-continue', 'Weiterspielen') : btn('title', 'Zum Titel')}${btn('menu-new', 'Neue Runde', { cls: 'primary' })}</div>${tale(legendLines(state))}</div></div>`;
}

export function legacyScreen(n) {
  return `<div class="sheet card pause" data-screen="alt"><header class="ph">${win('reliquie', 'gold')}<div><h3>Eine neue Welt</h3><p>Dein alter Spielstand</p></div></header><div class="scroll">
    <p>Seit deinem letzten Besuch hat die Welt neue Regeln bekommen: Lehren, Jünger, Pilgernetze und die Erhebung. Deine alte Runde passt nicht mehr hinein.</p>
    <p><b>Verloren ist nichts:</b> ${n > 0 ? `Sie war ${n} Reliquien wert, die liegen jetzt bei dir.` : 'Deine Reliquien waren schon gutgeschrieben.'} Alle Segen behältst du.</p>
    <div class="row">${btn('page', 'Segen ansehen', { page: 'segen' })}${btn('title', 'Weiter', { cls: 'primary' })}</div></div></div>`;
}
