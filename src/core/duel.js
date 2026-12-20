// Duelle zwischen Göttern: Macht, Siegchance, Runden, Ausgang mit Tod und Übernahme.
import { DUEL, TIERS } from './config.js';
import { PERSONALITIES } from './data/personalities.js';
import { rand, pick } from './rng.js';
import { addFollowers, logMsg, followersOf } from './state.js';
import { hasPact } from './diplomacy.js';

export const MOVES = ['schlag', 'schild', 'zeichen'];
// Schlag schlägt Zeichen, Zeichen schlägt Schild, Schild schlägt Schlag
const BEATS = { schlag: 'zeichen', zeichen: 'schild', schild: 'schlag' };

export function power(state, cult) {
  let n = 0, faith = 0;
  for (const s of state.settlements) {
    const f = s.f[cult.id] || 0;
    n += f; faith += f * (s.faith[cult.id] || 0);
  }
  const avg = n > 0 ? faith / n : 0;
  return Math.pow(Math.max(1, n), 0.6) * (0.5 + avg / 100) * TIERS[cult.tier].power;
}

export function canChallenge(state, a, b) {
  const A = state.cults[a], B = state.cults[b];
  if (!A || !B || a === b || !A.alive || !B.alive) return { ok: false, reason: 'Kein Gegner' };
  if (A.tier < DUEL.minTier || B.tier < DUEL.minTier) return { ok: false, reason: `Duelle gibt es erst, wenn beide ${TIERS[DUEL.minTier].name} sind` };
  if (A.duelReady > state.time) return { ok: false, reason: `Noch erschöpft vom letzten Duell (${Math.ceil(A.duelReady - state.time)} s)` };
  if (B.duelReady > state.time) return { ok: false, reason: 'Der Gegner erholt sich noch von einem Duell' };
  if (A.leader.dead > 0 || B.leader.dead > 0) return { ok: false, reason: 'Ein Anführer ist tot' };
  if (hasPact(state, a, b)) return { ok: false, reason: 'Ihr habt einen Pakt' };
  if (state.duel) return { ok: false, reason: 'Es läuft schon ein Duell' };
  if (Math.hypot(A.leader.x - B.leader.x, A.leader.y - B.leader.y) > DUEL.range) return { ok: false, reason: 'Zu weit entfernt' };
  return { ok: true };
}

// Schaden einer Runde. Rückgabe: [Schaden an A, Schaden an B, Ergebnis aus Sicht von A]
export function roundDamage(pa, pb, ma, mb) {
  const share = (p, q) => (2 * p) / (p + q);
  if (ma === mb) return [DUEL.tie * share(pb, pa), DUEL.tie * share(pa, pb), 'gleich'];
  if (BEATS[ma] === mb) return [0, DUEL.hit * share(pa, pb), 'sieg'];
  return [DUEL.hit * share(pb, pa), 0, 'niederlage'];
}

// Monte-Carlo-Schätzung mit zufälligen Zügen. Eigener fester Zufall: gleiche Eingabe,
// gleiche Anzeige, und der Spiel-Zufall bleibt unberührt.
export function winChance(pa, pb, runs = 300) {
  const local = { rng: 12345 };
  let wins = 0, decided = 0;
  for (let r = 0; r < runs; r++) {
    let ha = DUEL.hp, hb = DUEL.hp;
    for (let i = 0; i < DUEL.maxRounds && ha > 0 && hb > 0; i++) {
      const [da, db] = roundDamage(pa, pb, MOVES[(rand(local) * 3) | 0], MOVES[(rand(local) * 3) | 0]);
      ha -= da; hb -= db;
    }
    if (hb <= 0 && ha > 0) { wins++; decided++; } else if (ha <= 0) decided++;
  }
  return decided ? wins / runs : 0.5;
}

// KI-Zug: Vorliebe der Persönlichkeit, Anpassung an deine Gewohnheiten, angedeutete Haltung.
export function aiMove(state, cult, history) {
  const style = PERSONALITIES[cult.personality].duelStyle;
  if (history.length >= 2 && rand(state) < 0.4) {
    const counts = { schlag: 0, schild: 0, zeichen: 0 };
    for (const m of history) counts[m]++;
    const fav = MOVES.reduce((a, b) => (counts[b] > counts[a] ? b : a));
    return MOVES.find((m) => BEATS[m] === fav);
  }
  let r = rand(state);
  for (let i = 0; i < 3; i++) { r -= style[i]; if (r <= 0) return MOVES[i]; }
  return MOVES[2];
}

export function startDuel(state, a, b) {
  const check = canChallenge(state, a, b);
  if (!check.ok) return null;
  const A = state.cults[a], B = state.cults[b];
  A.leader.task = null; B.leader.task = null;
  A.duelReady = B.duelReady = state.time + DUEL.cooldown;
  state.duel = { a, b, hp: { [a]: DUEL.hp, [b]: DUEL.hp }, round: 0, history: [], last: null, over: false };
  state.duel.tell = makeTell(state, b);
  return state.duel;
}

// Andeutung, was die KI vorhat; stimmt nur meistens.
function makeTell(state, cid) {
  const real = aiMove(state, state.cults[cid], state.duel.history);
  const shown = rand(state) < DUEL.tellTruth ? real : pick(state, MOVES.filter((m) => m !== real));
  return { real, shown };
}

// Spieler (a) wählt; KI (b) spielt ihren geplanten Zug. Rückgabe: Rundenergebnis.
export function playRound(state, move) {
  const d = state.duel;
  if (!d || d.over) return null;
  const A = state.cults[d.a], B = state.cults[d.b];
  const pa = power(state, A), pb = power(state, B);
  const mb = d.tell.real;
  const [da, db, result] = roundDamage(pa, pb, move, mb);
  d.hp[d.a] = Math.max(0, d.hp[d.a] - da);
  d.hp[d.b] = Math.max(0, d.hp[d.b] - db);
  d.round++;
  d.history.push(move);
  d.last = { move, other: mb, result, da, db };
  if (d.hp[d.a] <= 0 || d.hp[d.b] <= 0 || d.round >= DUEL.maxRounds) {
    d.over = true;
    d.winner = d.hp[d.a] <= 0 && d.hp[d.b] > 0 ? d.b : d.hp[d.b] <= 0 && d.hp[d.a] > 0 ? d.a : null;
  } else {
    d.tell = makeTell(state, d.b);
  }
  return d.last;
}

// Duell abschließen: Sieger übernimmt, Verlierer stirbt. Ohne Sieger ziehen sich beide zurück.
export function finishDuel(state) {
  const d = state.duel;
  state.duel = null;
  if (!d || d.winner === null || d.winner === undefined) {
    if (d) logMsg(state, 'Das Duell endet ohne Sieger. Beide ziehen sich zurück.', 'info');
    return null;
  }
  const loser = d.winner === d.a ? d.b : d.a;
  killGod(state, d.winner, loser);
  return d.winner;
}

// Abgelehnte oder verfallene Herausforderung: Feigheit kostet Glauben.
export function declineChallenge(state) {
  const ch = state.challenge;
  state.challenge = null;
  if (!ch) return;
  for (const s of state.settlements) if (s.f[0]) s.faith[0] = Math.max(0, s.faith[0] - DUEL.declineFaith);
  logMsg(state, `Du weichst ${state.cults[ch.from].leaderName} aus. Deine Anhänger zweifeln (Glaube −${DUEL.declineFaith}).`, 'warn');
}

// Duell zweier KI-Götter ohne Oberfläche
export function autoDuel(state, a, b) {
  if (!canChallenge(state, a, b).ok) return null;
  const pa = power(state, state.cults[a]), pb = power(state, state.cults[b]);
  state.cults[a].duelReady = state.cults[b].duelReady = state.time + DUEL.cooldown;
  let ha = DUEL.hp, hb = DUEL.hp;
  for (let i = 0; i < DUEL.maxRounds && ha > 0 && hb > 0; i++) {
    const [da, db] = roundDamage(pa, pb, pick(state, MOVES), pick(state, MOVES));
    ha -= da; hb -= db;
  }
  const winner = hb <= 0 && ha > 0 ? a : ha <= 0 && hb > 0 ? b : null;
  if (winner === null) return null;
  killGod(state, winner, winner === a ? b : a);
  return winner;
}

export function killGod(state, winnerId, loserId) {
  const W = state.cults[winnerId], L = state.cults[loserId];
  state.fx.push({ type: 'death', cid: loserId, by: winnerId, x: L.leader.x, y: L.leader.y });
  if (L.isPlayer || L.lives > 0) { fall(state, W, L); return; }
  W.stats.gods++;

  // Rivale stirbt endgültig: Übernahme eines Teils der Anhänger, Gebäude wechseln den Besitzer
  let taken = 0;
  for (const s of state.settlements) {
    const f = s.f[loserId] || 0;
    if (f <= 0) continue;
    const move = f * DUEL.takeover;
    addFollowers(s, winnerId, move);
    s.faith[winnerId] = Math.max(s.faith[winnerId], 50);
    taken += move;   // der Rest wird ungebunden
    delete s.f[loserId]; delete s.faith[loserId];
  }
  for (const b of state.buildings) if (b.cid === loserId) { b.cid = winnerId; b.level = Math.max(0, b.level - 1); }
  L.alive = false;
  L.followers = 0;
  for (const c of state.cults) { delete c.pacts[loserId]; if (c.ai?.grudge === loserId) c.ai.grudge = undefined; }
  if (state.pactOffer?.from === loserId) state.pactOffer = null;
  if (state.challenge?.from === loserId) state.challenge = null;
  W.followers = followersOf(state, winnerId);
  logMsg(state, W.isPlayer
    ? `${L.leaderName} ist tot! Du übernimmst ${Math.round(taken)} Anhänger.`
    : `${W.leaderName} hat ${L.leaderName} im Duell getötet und übernimmt ${Math.round(taken)} Anhänger.`, W.isPlayer ? 'good' : 'warn');
}

// Tod mit Seelenfunken (Spieler, KI je nach Schwierigkeit): Verluste, Wiedergeburt.
function fall(state, W, P) {
  for (const s of state.settlements) {
    const f = s.f[P.id] || 0;
    if (f <= 0) continue;
    addFollowers(s, W.id, f * DUEL.deathTaken);
    s.f[P.id] = f * (1 - DUEL.deathTaken - DUEL.deathLost);
    s.faith[P.id] = Math.min(100, s.faith[P.id] + DUEL.martyrFaith);
  }
  P.followers = followersOf(state, P.id);
  W.followers = followersOf(state, W.id);
  if (P.isPlayer && P.lives <= 0) {
    state.outcome = 'lose';
    state.fx.push({ type: 'defeat', reason: 'duel' });
    return;
  }
  P.lives--;
  P.tier = Math.max(0, P.tier - 1);
  P.leader.dead = DUEL.respawn;
  P.leader.task = null;
  if (!P.isPlayer) {
    logMsg(state, W.isPlayer ? `${P.leaderName} fällt, kehrt aber zurück. Du nimmst ${Math.round(DUEL.deathTaken * 100)} % seiner Anhänger.`
      : `${W.leaderName} besiegt ${P.leaderName}, der jedoch wiederkehren wird.`, W.isPlayer ? 'good' : 'warn');
    return;
  }
  logMsg(state, `Du bist gefallen. ${P.lives} Seelenfunke${P.lives === 1 ? '' : 'n'} bleib${P.lives === 1 ? 't' : 'en'}. Deine Gemeinde wartet auf deine Wiederkehr.`, 'bad');
}
