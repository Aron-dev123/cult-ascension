// Duell-Oberfläche: Vorschau mit Siegchance, Runden, Ergebnis. Reines HTML.
import { DUEL, TIERS } from '../core/config.js';
import { power, winChance } from '../core/duel.js';
import { esc } from './hud.js';

const MOVE = {
  schlag: { name: 'Schlag', glyph: '⚔', beats: 'schlägt Zeichen' },
  schild: { name: 'Schild', glyph: '◈', beats: 'schlägt Schlag' },
  zeichen: { name: 'Zeichen', glyph: '✦', beats: 'schlägt Schild' },
};
const TELL = {
  schlag: (n) => `${n} ballt die Fäuste und holt weit aus …`,
  schild: (n) => `${n} duckt sich und hebt die Arme schützend vor sich …`,
  zeichen: (n) => `${n} schließt die Augen und murmelt eine Beschwörung …`,
};

const pctTxt = (p) => `${Math.round(p * 100)} %`;

export function chanceOf(state, a, b) {
  return winChance(power(state, state.cults[a]), power(state, state.cults[b]));
}

function side(c, hp, label) {
  return `<div class="dside">
    <div class="davatar" style="--c:${c.color}"><span>${esc(c.isPlayer ? 'Du' : c.leaderName.slice(0, 1))}</span></div>
    <div class="dname">${esc(label)}</div>
    <div class="dtier">${TIERS[c.tier].name}</div>
    <div class="hpbar"><div style="width:${hp}%;background:${c.color}"></div></div>
    <div class="dhp">${Math.ceil(hp)}</div>
  </div>`;
}

// Bestätigung vor dem Kampf (vom Spieler ausgehend oder als Antwort auf eine Herausforderung)
export function duelPreview(state, rivalId, incoming) {
  const me = state.cults[0], r = state.cults[rivalId];
  const p = chanceOf(state, 0, rivalId);
  return `<div class="card sheet duel">
    <h2>${incoming ? `${esc(r.leaderName)} fordert dich heraus!` : `Duell gegen ${esc(r.leaderName)}`}</h2>
    <p>Geschätzte Siegchance: <b style="color:${p >= 0.5 ? 'var(--good)' : 'var(--bad)'}">${pctTxt(p)}</b>.
    Macht ${Math.round(power(state, me))} gegen ${Math.round(power(state, r))}. Macht wächst mit Anhängern, Glaube und Stufe.</p>
    <p>${r.lives > 0
      ? `Siegst du, fällt ${esc(r.leaderName)} und du nimmst ${Math.round(DUEL.deathTaken * 100)} % der Anhänger. ${esc(r.leaderName)} hat noch ${r.lives} Seelenfunken und kehrt zurück.`
      : `Siegst du, stirbt ${esc(r.leaderName)} endgültig. Du übernimmst ${Math.round(DUEL.takeover * 100)} % der Anhänger und alle Heiligtümer, der Rest wird ungebunden.`}
    Danach bist du ${Math.round(DUEL.cooldown / 60)} Minuten erschöpft.</p><p>
    Verlierst du, stirbst du: ${Math.round(DUEL.deathTaken * 100)} % deiner Anhänger gehen an den Sieger, deine Stufe sinkt.
    Seelenfunken: <b>${me.lives}</b>${me.lives === 0 ? ' – ein Tod wäre das Ende!' : ''}.</p>
    <div class="row">
      ${incoming
        ? `<button class="btn" data-act="duel-decline">Ausweichen (Glaube −${DUEL.declineFaith})</button>`
        : '<button class="btn" data-act="duel-cancel">Zurück</button>'}
      <button class="btn primary" data-act="duel-start" data-id="${rivalId}">Kämpfen</button>
    </div></div>`;
}

export function duelScreen(state) {
  const d = state.duel;
  const me = state.cults[d.a], r = state.cults[d.b];
  let result = '<div class="dresult">Wähle deinen Zug. Achte auf die Haltung deines Gegners, aber sie kann täuschen.</div>';
  if (d.last) {
    const L = d.last;
    const txt = L.result === 'sieg'
      ? `Dein ${MOVE[L.move].name} trifft gegen ${MOVE[L.other].name}! −${Math.round(L.db)}`
      : L.result === 'niederlage'
        ? `${MOVE[L.other].name} von ${esc(r.leaderName)} trifft dich! −${Math.round(L.da)}`
        : `Beide wählen ${MOVE[L.move].name}. −${Math.round(L.da)} / −${Math.round(L.db)}`;
    result = `<div class="dresult ${L.result}">${txt}</div>`;
  }
  const controls = d.over
    ? `<div class="dresult big">${d.winner === d.a ? `${esc(r.leaderName)} fällt!` : d.winner === d.b ? 'Du fällst …' : 'Beide ziehen sich erschöpft zurück.'}</div>
       <div class="row"><button class="btn primary" data-act="duel-finish">Weiter</button></div>`
    : `<div class="dtell">${TELL[d.tell.shown](esc(r.leaderName))}</div>
       <div class="dmoves">${Object.entries(MOVE).map(([id, m]) =>
         `<button class="dmove" data-act="duel-move" data-move="${id}"><span class="glyph">${m.glyph}</span><b>${m.name}</b><small>${m.beats}</small></button>`).join('')}</div>`;
  return `<div class="card sheet duel">
    <div class="dhead"><span>Runde ${Math.min(d.round + 1, DUEL.maxRounds)} / ${DUEL.maxRounds}</span></div>
    <div class="dsides">${side(me, d.hp[d.a], 'Du')}<div class="vs">gegen</div>${side(r, d.hp[d.b], r.leaderName)}</div>
    ${result}
    ${controls}
  </div>`;
}
