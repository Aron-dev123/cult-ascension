// Kultgründung in drei Schritten: Zeit, Kult, Lehre. Alles ist vorbelegt, „Los geht's" geht immer.
import { META, WORLD } from '../core/config.js';
import { EPOCHS, EPOCH_IDS, PLAYER_CULT, named } from '../core/data/epochs.js';
import { DIFFICULTY } from '../core/data/personalities.js';
import { DOCTRINES, DOCTRINE_IDS } from '../core/data/doctrines.js';
import { CULT_COLORS, startChoices } from '../core/state.js';
import { seedFromString } from '../core/rng.js';
import { terrainAt, T } from '../core/world.js';
import { BLESSINGS, OMENS, TRIALS, unlockedDoctrines, doctrineTrial, dailyProphecy, dayKey } from '../core/meta.js';
import { PALETTES } from '../render/palette.js';
import { makeCanvas } from '../render/paper.js';
import { esc, btn, pct } from './dom.js';
import { icon, win } from './icons.js';
import { sigilSvg, SHAPES, RAY_COUNTS } from './sigil.js';
import { figClass, imageClass } from './figure.js';
import { epochClass } from './skin.js';
import { glowClass } from './stage.js';

const KEY = 'cult-ascension-founding';
const LEADERS = {
  stamm: ['Ommra', 'Zekk', 'Tuuli', 'Rokan', 'Isfen', 'Yurrim', 'Halva', 'Nokk'],
  mittel: ['Meister Alrun', 'Walpurg', 'Bruno vom Moos', 'Theodolf', 'Agnes Sonnfeld', 'Rutland', 'Kordula', 'Eckbert'],
  neu: ['Remo Licht', 'Tilda K.', 'Dr. Sommer', 'Vivian Grau', 'Bodo Weiß', 'Lux', 'Hanne Berg', 'Jo'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (n) => (Math.random() * n) | 0;

export function defaultDraft(epoch = 'stamm') {
  return { epoch, difficulty: 'normal', seed: '', roll: rnd(2 ** 31), daily: false, omens: [], startSid: null, doctrine: 'weg',
    cult: { name: '', god: '', godGen: '', leaderName: '', color: CULT_COLORS[0], sigil: { shape: 0, rays: 5, ring: true, rot: 0.2 } } };
}
// Der letzte Kult wird wieder angeboten.
export function loadDraft() {
  const d = defaultDraft();
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o && EPOCHS[o.epoch] && o.cult?.sigil) Object.assign(d, { epoch: o.epoch, difficulty: DIFFICULTY[o.difficulty] ? o.difficulty : 'normal', doctrine: DOCTRINES[o.doctrine] ? o.doctrine : 'weg', omens: (o.omens || []).filter((i) => OMENS[i]), cult: { ...d.cult, ...o.cult, sigil: { ...d.cult.sigil, ...o.cult.sigil } } });
  } catch { /* dann eben neu */ }
  return d;
}
export function saveDraft(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* nicht wichtig */ } }

const std = (d) => PLAYER_CULT[d.epoch];
const godOf = (d) => d.cult.god || std(d).god;
const genOf = (d) => (d.cult.god ? d.cult.godGen || `„${d.cult.god}“` : std(d).godGen);
export const cultName = (d) => d.cult.name || `Kult ${genOf(d)}`;
export const seedOf = (d) => { const v = d.seed.trim(); return v === '' ? d.roll : Number.isFinite(+v) ? +v >>> 0 : seedFromString(v); };

// Was newGame braucht
export function toOptions(d, meta) {
  const day = d.daily ? dailyProphecy() : null, c = d.cult;
  return {
    seed: day ? day.seed : seedOf(d), epoch: day ? day.epoch : d.epoch, difficulty: d.difficulty, omens: day ? day.omens : d.omens, daily: !!day,
    doctrine: unlockedDoctrines(meta).includes(d.doctrine) ? d.doctrine : 'weg', blessings: meta.equipped, startSid: meta.equipped.includes('wahl') ? d.startSid : null,
    cult: { name: c.name || undefined, god: c.god || undefined, godGen: c.god ? genOf(d) : undefined, leaderName: c.leaderName || undefined, color: c.color, sigil: { ...c.sigil } },
  };
}

// ---------- Würfel ----------
export const rollSigil = (d) => { d.cult.sigil = { shape: rnd(4), rays: rnd(8), ring: Math.random() < 0.6, rot: +(Math.random() * Math.PI).toFixed(2) }; };
export function rollNames(d) {
  const E = EPOCHS[d.epoch], [god, gen] = pick(E.gods);
  d.cult.god = god; d.cult.godGen = gen; d.cult.name = pick(E.cultForms).replace('{g}', gen); d.cult.leaderName = pick(LEADERS[d.epoch]);
}

// ---------- Seiten ----------
const STEPS = ['Zeit', 'Kult', 'Lehre'];
const page = (d, step, body) => `<div class="book found s${step}" data-screen="found${step}"><header class="bhead"><button class="back" data-act="${step === 1 ? 'title' : 'found-step'}" data-step="${step - 1}" aria-label="Zurück">${icon('zurueck')}</button><h2>${['Neues Spiel', 'Dein Kult', 'Deine Lehre'][step - 1]}</h2>
    <nav class="steps">${STEPS.map((s, k) => `<button data-act="found-step" data-step="${k + 1}" class="${k + 1 === step ? 'on' : ''}" aria-label="${s}"><i></i>${s}</button>`).join('')}</nav></header>
    <div class="bbody">${body}</div>
    <footer class="bfoot">${step < 3 ? btn('found-step', step === 1 ? 'Kult gestalten' : 'Lehre wählen', { step: step + 1 }) : btn('found-step', 'Zurück', { step: 2 })}${btn('found-go', 'Los geht\'s', { cls: 'primary', key: '↵' })}</footer></div>`;

// Die gewählte Zeit verrät ihre Regel samt Haken, die anderen beiden werben mit ihrer Stimmung
const ruleText = (r) => `<small><strong>${r.name}:</strong> ${r.short}</small><small class="bad">${r.risk}</small>`;
export function foundStep1(d, meta) {
  const day = dailyProphecy(), done = meta.daily === dayKey(), epoch = d.daily ? day.epoch : d.epoch;
  return page(d, 1, `<button class="sheet who" data-act="found-step" data-step="2"><span class="mini">${sigilSvg(d.cult.sigil, d.cult.color, 0)}</span><span><b>${esc(cultName(d))}</b><small>${DOCTRINES[d.doctrine].name}</small></span>${icon('weiter', 'ink')}</button>
    <div class="epochs" style="align-items:start">${EPOCH_IDS.map((id) => `<button class="epoch ${epoch === id ? 'sel' : ''}" data-act="pick-epoch" data-epoch="${id}"><i class="strip ${epochClass(id)}"></i><span><b>${EPOCHS[id].name}</b>${epoch === id ? ruleText(EPOCHS[id].rule) : `<small>${EPOCHS[id].desc}</small>`}</span></button>`).join('')}</div>
    <div class="segs">${Object.entries(DIFFICULTY).map(([id, o]) => `<button class="seg ${d.difficulty === id ? 'sel' : ''}" data-act="pick-diff" data-diff="${id}"><b>${o.name}</b><small>${o.rivals} Rivalen</small></button>`).join('')}</div>
    <button class="sheet daily ${d.daily ? 'sel' : ''}" data-act="pick-daily">${win('komet')}<span><b>Tagesweissagung</b><small>${EPOCHS[day.epoch].name}, ${day.omens.map((o) => OMENS[o].name).join(' und ')}${done ? '. Heute schon erfüllt.' : `. ${pct(META.omenRelics * day.omens.length)} mehr Reliquien.`}</small></span><i class="box">${d.daily ? icon('haken') : ''}</i></button>
    ${d.daily ? '' : `<label class="field map"><span>Karte</span><input id="seed" data-in="seed" maxlength="20" autocomplete="off" placeholder="zufällig, oder ein Wort" value="${esc(d.seed)}"></label>`}`);
}

export function foundStep2(d) {
  const c = d.cult, g = c.sigil, n = RAY_COUNTS[g.rays & 7], fig = figClass({ epoch: d.epoch, cult: { id: 0, color: c.color, doctrine: d.doctrine, sigil: { shape: 0, rays: 5, rot: 0.2, ring: true } }, tier: 0, pose: 'ruhe' });
  const field = (k, label, v) => `<label class="field"><span>${label}</span><input data-in="${k}" maxlength="40" autocomplete="off" value="${esc(v)}"></label>`;
  return page(d, 2, `<div class="design ${glowClass()}"><div class="big-sigil">${sigilSvg(g, c.color, 1)}</div><i class="fig ${fig}"></i><button class="dice" data-act="roll-sigil" aria-label="Zeichen würfeln">${icon('wuerfel')}<small>Würfeln</small></button></div>
    <div class="cols"><div class="sheet card">
      <div class="colors" role="radiogroup" aria-label="Farbe">${CULT_COLORS.map((q, k) => `<button class="swatch ${q === c.color ? 'sel' : ''}" style="--c:${q}" data-act="pick-color" data-color="${q}" aria-label="Farbe ${k + 1}"><i></i></button>`).join('')}</div>
      <div class="shapes">${SHAPES.map((s, k) => `<button class="shape ${g.shape === k ? 'sel' : ''}" data-act="pick-shape" data-shape="${k}">${sigilSvg({ ...g, shape: k, rays: 0, ring: false }, c.color, 0)}<small>${s}</small></button>`).join('')}</div>
      <div class="knobs"><div class="step"><span>Strahlen</span><button data-act="rays" data-d="-1" aria-label="weniger Strahlen">${icon('zurueck', 'ink')}</button><b>${n}</b><button data-act="rays" data-d="1" aria-label="mehr Strahlen">${icon('weiter', 'ink')}</button></div>
        <button class="switch ${g.ring ? 'on' : ''}" role="switch" aria-checked="${g.ring}" data-act="ring"><span>Lochring</span><i></i></button></div>
      <label class="slide"><span>Drehung</span><input type="range" min="0" max="3.14" step="0.01" data-in="rot" value="${g.rot}"></label></div>
    <div class="sheet card names">${field('god', 'Dein Gott', godOf(d))}${field('name', 'Name des Kults', cultName(d))}${field('leaderName', 'Dein Name', c.leaderName || std(d).leader)}
      <div class="row">${btn('roll-names', 'Namen würfeln', { ic: 'wuerfel' })}</div></div></div>`);
}

export function foundStep3(d, meta) {
  const free = unlockedDoctrines(meta), day = d.daily ? dailyProphecy() : null, omens = day ? day.omens : d.omens, epoch = day ? day.epoch : d.epoch;
  const cards = DOCTRINE_IDS.map((id) => {
    const D = DOCTRINES[id], t = doctrineTrial(id), ok = free.includes(id), sel = ok && d.doctrine === id;
    return `<button class="sheet doc ${sel ? 'sel' : ''}${ok ? '' : ' locked'}" data-act="pick-doc" data-doc="${id}"${ok ? '' : ` data-why="Prüfung „${esc(TRIALS[t].name)}“: ${esc(TRIALS[t].desc)}"`}>${win(ok ? `l_${id}` : 'schloss', ok ? '' : 'dim')}<span><b>${D.name}</b><small>${ok ? named(D.rule, epoch) : `Prüfung „${TRIALS[t].name}“: ${TRIALS[t].desc}`}</small>${ok ? `<small class="bad">${named(D.drawback, epoch)}</small>` : ''}${sel ? `<small>${icon(`d_${D.move.id}`, 'ink')}<b>${D.move.name}</b> im Duell: ${D.move.desc}</small>` : ''}</span></button>`;
  }).join('');
  const eq = meta.equipped, slots = Array.from({ length: META.equipMax }, (_, k) => (eq[k] ? win(`b_${eq[k]}`, 'gold') : '<span class="win empty"></span>')).join('');
  const bless = meta.owned.length ? `<div class="chips">${meta.owned.map((id) => `<button class="chipb ${eq.includes(id) ? 'sel' : ''}" data-act="equip" data-id="${id}">${icon(`b_${id}`, 'ink')}<span><b>${BLESSINGS[id].name}</b><small>${BLESSINGS[id].desc}</small></span></button>`).join('')}</div>` : '<p class="fine">Noch hast du keinen Segen. Für Reliquien nach jeder Runde bekommst du welche.</p>';
  return page(d, 3, `<div class="docs">${cards}</div>
    <div class="cols"><div class="sheet card"><h3>Segen <small>${eq.length} von ${META.equipMax}</small></h3><div class="slots">${slots}</div>${bless}</div>
    <div class="sheet card"><h3>Omen <small>bis zu ${META.omenMax}, je ${pct(META.omenRelics)} mehr Reliquien</small></h3><div class="chips">${Object.entries(OMENS).map(([id, o]) => `<button class="chipb ${omens.includes(id) ? 'sel' : ''}" data-act="omen" data-id="${id}"${day ? ' data-why="Die Tagesweissagung legt die Omen fest"' : ''}>${icon(`o_${id}`, 'ink')}<span><b>${o.name}</b><small>${o.desc}</small></span></button>`).join('')}</div></div></div>
    ${eq.includes('wahl') ? startHtml(d) : ''}`);
}

// Segen „Gute Ankunft": drei Orte auf einer kleinen Papierkarte
function startHtml(d) {
  const o = d.daily ? dailyProphecy() : { seed: seedOf(d), epoch: d.epoch }, list = startChoices({ seed: o.seed, epoch: o.epoch }), sel = list.some((s) => s.sid === d.startSid) ? d.startSid : list[0].sid;
  // Nadeln, die sich verdecken würden, rücken auseinander
  const at = (v) => `${v.toFixed(1)}%`, pins = list.map((s) => ({ x: (s.x / WORLD.size) * 100, y: (s.y / WORLD.size) * 100 }));
  for (let n = 0; n < 12; n++) pins.forEach((p, i) => pins.forEach((q, j) => { const dx = q.x - p.x || 0.1, dy = q.y - p.y, d = Math.hypot(dx, dy); if (j <= i || d >= 17) return; const k = (17 - d) / 2 / d; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k; }));
  return `<div class="sheet card start"><h3>Startort</h3><div class="startmap ${imageClass(`karte|${o.seed}|${o.epoch}`, () => miniMap(o.seed, o.epoch))}">${list.map((s, k) => `<button class="pin ${s.sid === sel ? 'sel' : ''}" style="left:${at(pins[k].x)};top:${at(pins[k].y)}" data-act="start-sid" data-sid="${s.sid}" aria-label="${esc(s.name)}">${k + 1}</button>`).join('')}</div>
    <div class="chips">${list.map((s, k) => `<button class="chipb ${s.sid === sel ? 'sel' : ''}" data-act="start-sid" data-sid="${s.sid}"><em>${k + 1}</em><span><b>${esc(s.name)}</b><small>${s.pop} Bewohner, ${s.roads} ${s.roads === 1 ? 'Weg' : 'Wege'}, Kraftort ${s.kraftort < 400 ? 'nah' : s.kraftort < 800 ? 'mittel' : 'fern'}</small></span></button>`).join('')}</div></div>`;
}
function miniMap(seed, epoch) {
  const n = 150, cv = makeCanvas(n, n), g = cv.getContext('2d'), pal = PALETTES[epoch], col = { [T.WATER]: pal.water1, [T.SAND]: pal.sand, [T.GRASS]: pal.land1, [T.FOREST]: pal.forest, [T.HILL]: pal.hill0 };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = col[terrainAt(seed, ((x + 0.5) / n) * WORLD.size, ((y + 0.5) / n) * WORLD.size)]; g.fillRect(x, y, 1, 1); }
  return cv;
}
