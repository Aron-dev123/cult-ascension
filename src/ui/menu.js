// Hauptmenü und Auswahl für ein neues Spiel.
import { EPOCHS, EPOCH_IDS } from '../core/data/epochs.js';
import { DIFFICULTY } from '../core/data/personalities.js';
import { TIERS } from '../core/config.js';
import { BLESSINGS } from '../core/meta.js';
import { esc } from './hud.js';

const EPOCH_LOOK = {
  stamm: 'linear-gradient(135deg, #6b4a26, #a3763d 60%, #2f5a26)',
  mittel: 'linear-gradient(135deg, #d9c7a0, #b49a6a 60%, #7a5a3a)',
  neu: 'linear-gradient(135deg, #0a0a1e, #1d1a4a 60%, #3ef0ff)',
};

export function titleScreen(save, meta) {
  const cont = save
    ? `<button class="btn primary" data-act="continue">Weiterspielen<br><small>${EPOCHS[save.epoch].name} · ${TIERS[save.cults[0].tier].name} · ${Math.floor(save.time / 60)} min</small></button>`
    : '';
  return `<div class="card title">
    <div class="logo">Cult Ascension</div>
    <p class="tag-line">Vom unbekannten Prediger zum Gott.</p>
    <div class="row col">${cont}
      <button class="btn ${save ? '' : 'primary'}" data-act="menu-new">Neues Spiel</button>
      <button class="btn" data-act="blessings">Segen · ${meta.relics} Reliquien</button>
    </div>
    <p class="fine">Alle Kulte, Götter und Zeichen sind frei erfunden.</p>
  </div>`;
}

export function newGameScreen(opts) {
  const epochs = EPOCH_IDS.map((id) => `
    <button class="epoch ${opts.epoch === id ? 'sel' : ''}" data-act="pick-epoch" data-epoch="${id}" style="--bg:${EPOCH_LOOK[id]}">
      <b>${EPOCHS[id].name}</b><span>${EPOCHS[id].desc}</span>
    </button>`).join('');
  const diffs = Object.entries(DIFFICULTY).map(([id, d]) =>
    `<button class="seg ${opts.difficulty === id ? 'sel' : ''}" data-act="pick-diff" data-diff="${id}">${d.name}<small>${d.rivals} Rivalen</small></button>`).join('');
  return `<div class="card">
    <h2>Neues Spiel</h2>
    <div class="label">Epoche</div>
    <div class="epochs">${epochs}</div>
    <div class="label">Schwierigkeit</div>
    <div class="segs">${diffs}</div>
    <div class="label">Karte</div>
    <input id="seed" class="seed" maxlength="20" autocomplete="off" placeholder="Zufällig (oder Zahl/Wort eingeben)" value="${esc(opts.seed ?? '')}">
    <div class="row">
      <button class="btn" data-act="menu-back">Zurück</button>
      <button class="btn primary" data-act="menu-start">Los geht's</button>
    </div>
  </div>`;
}

export function blessingsScreen(meta) {
  const items = Object.entries(BLESSINGS).map(([id, b]) => {
    const own = meta.owned.includes(id);
    return `<div class="bitem">
      <div><b>${b.name}</b><div class="note">${b.desc}</div></div>
      ${own ? '<span class="tag">erhalten</span>'
        : `<button class="btn ${meta.relics >= b.cost ? 'primary' : ''}" data-act="buy-blessing" data-id="${id}" ${meta.relics >= b.cost ? '' : 'disabled'}>${b.cost} Reliquien</button>`}
    </div>`;
  }).join('');
  return `<div class="card">
    <h2>Segen</h2>
    <p>Reliquien: <b>${meta.relics}</b>. Du erhältst sie am Ende jedes Durchlaufs, für Anhänger, Stufe und besiegte Götter. Segen gelten für alle künftigen Spiele.</p>
    ${items}
    <div class="row"><button class="btn" data-act="menu-back">Zurück</button></div>
  </div>`;
}
