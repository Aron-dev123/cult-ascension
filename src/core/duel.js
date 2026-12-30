// Duelle zwischen Göttern: Macht, Siegchance, Runden, göttlicher Zug, Ausgang mit Tod und Übernahme.
//
// state.duel = { a, b, hp: {cid: n}, round, history, over, winner, divine: {cid: bool}, rock: {cid: Runde},
//   tell: { real, shown, sure, divine }, last: { move, other, result, da, db, divine, otherDivine } }
import { DUEL, TIERS, DISCIPLE, RISE, BUILD } from './config.js';
import { PERSONALITIES } from './data/personalities.js';
import { DOCTRINES } from './data/doctrines.js';
import { rand, pick } from './rng.js';
import { addFollowers, addFaith, addFaithEverywhere, logMsg, followersOf } from './state.js';
import { hasPact } from './diplomacy.js';
import { mult } from './doctrine.js';
import { hasBlessing } from './meta.js';
import { hasAide } from './disciples.js';
import { isStand, riseSetback, endRise, removeThrone } from './rise.js';

export const MOVES = ['schlag', 'schild', 'zeichen'];
// Schlag schlägt Zeichen, Zeichen schlägt Schild, Schild schlägt Schlag
const BEATS = { schlag: 'zeichen', zeichen: 'schild', schild: 'schlag' };
const counter = (m) => MOVES.find((o) => BEATS[o] === m);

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
  if (state.duel) return { ok: false, reason: 'Es läuft schon ein Duell' };
  if (A.leader.dead > 0 || B.leader.dead > 0) return { ok: false, reason: 'Ein Anführer ist tot' };
  // Letztes Aufbegehren am Thron: Stufe, Entfernung, Pakt und Erschöpfung zählen nicht
  if (isStand(state, a, b)) return { ok: true, stand: true };
  if (A.tier < DUEL.minTier || B.tier < DUEL.minTier) return { ok: false, reason: `Duelle gibt es erst, wenn beide ${TIERS[DUEL.minTier].name} sind` };
  if (A.duelReady > state.time) return { ok: false, reason: `Noch erschöpft vom letzten Duell (${Math.ceil(A.duelReady - state.time)} s)` };
  if (B.duelReady > state.time) return { ok: false, reason: 'Der Gegner erholt sich noch von einem Duell' };
  if (hasPact(state, a, b)) return { ok: false, reason: 'Ihr habt einen Pakt' };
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
    return counter(fav);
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
  state.duel = { a, b, hp: { [a]: DUEL.hp, [b]: DUEL.hp }, round: 0, history: [], last: null, over: false, stand: !!check.stand, divine: { [a]: false, [b]: false }, rock: {} };
  state.duel.tell = makeTell(state, b);
  return state.duel;
}

// Andeutung, was die KI vorhat; stimmt nur meistens. sure = verrät sicher die Wahrheit.
function makeTell(state, cid, sure = false) {
  const d = state.duel, cult = state.cults[cid];
  const real = aiMove(state, cult, d.history);
  const divine = aiDivine(state, d, cult);
  let truth = PERSONALITIES[cult.personality]?.tellTruth ?? DUEL.tellTruth;
  if (hasAide(state.cults[d.a], 'spaeher')) truth += DISCIPLE.spaeher.tell;
  if (sure) truth = 1;
  else if (divine === 'trugbild') truth = 0;   // Trugbild der KI: Die Haltung lügt sicher
  const shown = rand(state) < truth ? real : pick(state, MOVES.filter((m) => m !== real));
  return { real, shown, sure, divine };
}

// Nutzt die KI in dieser Runde ihren göttlichen Zug? Defensive Züge erst, wenn sie zurückliegt.
function aiDivine(state, d, cult) {
  if (d.divine[cult.id] || rand(state) >= DUEL.aiDivine) return null;
  const id = DOCTRINES[cult.doctrine].move.id;
  const other = d.a === cult.id ? d.b : d.a;
  if (['fels', 'ausweichen', 'ausgleich'].includes(id) && d.hp[cult.id] >= d.hp[other] - DUEL.hit / 2) return null;
  d.divine[cult.id] = true;
  return id;
}

// Eine Runde. A und B: { move, divine } mit divine = null | 'fels' | 'flamme' | 'ausweichen' | 'rausch' | 'ausgleich'.
// Verändert d.hp und d.rock. Rückgabe wie roundDamage: [Schaden an a, Schaden an b, Ergebnis aus Sicht von a].
export function fightRound(d, pa, pb, A, B) {
  const both = (id) => A.divine === id || B.divine === id;
  if (both('ausgleich')) {
    d.hp[d.a] = d.hp[d.b] = (d.hp[d.a] + d.hp[d.b]) / 2;
    return [0, 0, 'gleich'];
  }
  if (A.divine === 'fels') d.rock[d.a] = d.round + 1;   // schützt in dieser und der nächsten Runde
  if (B.divine === 'fels') d.rock[d.b] = d.round + 1;
  if (both('fels') || both('ausweichen')) return [0, 0, 'gleich'];
  const ma = A.divine === 'flamme' ? 'schlag' : A.move, mb = B.divine === 'flamme' ? 'schlag' : B.move;
  let [da, db, result] = roundDamage(pa, pb, ma, mb);
  // Rausch: Wer ihn nutzt, ahmt den anderen nach und gewinnt den Gleichstand
  if (A.divine === 'rausch' && B.divine !== 'rausch') [da, db, result] = roundDamage(pa, pb, counter(mb), mb);
  else if (B.divine === 'rausch' && A.divine !== 'rausch') [da, db, result] = roundDamage(pa, pb, ma, counter(ma));
  if (A.divine === 'flamme') db *= 2;
  if (B.divine === 'flamme') da *= 2;
  if ((d.rock[d.a] ?? -1) >= d.round) da = 0;
  if ((d.rock[d.b] ?? -1) >= d.round) db = 0;
  d.hp[d.a] = Math.max(0, d.hp[d.a] - da);
  d.hp[d.b] = Math.max(0, d.hp[d.b] - db);
  return [da, db, result];
}

export const canDivine = (state) => !!state.duel && !state.duel.over && !state.duel.divine[state.duel.a];

// Spieler (a) wählt 'schlag' | 'schild' | 'zeichen' | 'goettlich'; KI (b) spielt ihren geplanten Zug.
// Rückgabe: Rundenergebnis oder null. Das Trugbild kostet keine Runde: result 'bereit', danach normal wählen.
export function playRound(state, move) {
  const d = state.duel;
  if (!d || d.over) return null;
  const A = state.cults[d.a], B = state.cults[d.b];
  let divine = null;
  if (move === 'goettlich') {
    if (!canDivine(state)) return null;
    d.divine[d.a] = true;
    divine = DOCTRINES[A.doctrine].move.id;
    if (divine === 'trugbild') {
      const real = pick(state, MOVES);
      d.tell = { real, shown: real, sure: true, divine: null };
      return { move: null, other: null, result: 'bereit', da: 0, db: 0, divine, otherDivine: null };
    }
  } else if (!MOVES.includes(move)) return null;
  const tell = d.tell;
  // Sichtbarer Zug bei göttlichen Zügen: Rausch ahmt nach, die übrigen stehen für eine Haltung
  const pose = { fels: 'schild', ausweichen: 'schild', ausgleich: 'zeichen', flamme: 'schlag' };
  const other = pose[tell.divine] ?? (tell.divine === 'rausch' && divine === null ? move : tell.real);
  const mine = divine === null ? move : pose[divine] ?? other;
  const [da, db, result] = fightRound(d, power(state, A), power(state, B), { move: mine, divine }, { move: other, divine: tell.divine });
  d.round++;
  d.history.push(mine);
  d.last = { move: mine, other, result, da, db, divine, otherDivine: tell.divine };
  if (d.hp[d.a] <= 0 || d.hp[d.b] <= 0 || d.round >= DUEL.maxRounds) {
    d.over = true;
    d.winner = d.hp[d.a] <= 0 && d.hp[d.b] > 0 ? d.b : d.hp[d.b] <= 0 && d.hp[d.a] > 0 ? d.a : null;
  } else {
    d.tell = makeTell(state, d.b, divine === 'ausweichen');
  }
  return d.last;
}

// Wie playRound, aber mit Begründung: { ok, reason } bzw. { ok: true, ...Rundenergebnis }
export function duelMove(state, move) {
  if (!state.duel || state.duel.over) return { ok: false, reason: 'Es läuft kein Duell' };
  if (move === 'goettlich' && !canDivine(state)) return { ok: false, reason: 'Der göttliche Zug geht nur einmal je Duell' };
  const r = playRound(state, move);
  return r ? { ok: true, ...r } : { ok: false, reason: 'Diesen Zug gibt es nicht' };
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
  addFaithEverywhere(state, 0, -DUEL.declineFaith);
  if (ch.stand) riseSetback(state, state.cults[0], RISE.standDecline, ch.from);
  logMsg(state, `Du weichst ${state.cults[ch.from].leaderName} aus. Deine Anhänger zweifeln (Glaube −${DUEL.declineFaith}).`, 'warn');
}

// Duell zweier KI-Götter ohne Oberfläche, nach denselben Rundenregeln
export function autoDuel(state, a, b, stand = false) {
  if (!stand && !canChallenge(state, a, b).ok) return null;
  const A = state.cults[a], B = state.cults[b];
  const pa = power(state, A), pb = power(state, B);
  A.duelReady = B.duelReady = state.time + DUEL.cooldown;
  const d = { a, b, hp: { [a]: DUEL.hp, [b]: DUEL.hp }, round: 0, divine: { [a]: false, [b]: false }, rock: {} };
  const turn = (c) => {
    const divine = aiDivine(state, d, c);
    return { move: pick(state, MOVES), divine: divine === 'trugbild' ? 'rausch' : divine };   // blind getroffen: sicherer Treffer
  };
  for (; d.round < DUEL.maxRounds && d.hp[a] > 0 && d.hp[b] > 0; d.round++) fightRound(d, pa, pb, turn(A), turn(B));
  const winner = d.hp[b] <= 0 && d.hp[a] > 0 ? a : d.hp[a] <= 0 && d.hp[b] > 0 ? b : null;
  if (winner === null) return null;
  killGod(state, winner, winner === a ? b : a);
  return winner;
}

export function killGod(state, winnerId, loserId) {
  const W = state.cults[winnerId], L = state.cults[loserId];
  state.fx.push({ type: 'death', cid: loserId, by: winnerId, x: L.leader.x, y: L.leader.y });
  state.scars.push({ kind: 'duel', x: L.leader.x, y: L.leader.y, cid: winnerId, t: state.time, until: state.time + BUILD.ruinTime });
  W.stats.duels++;
  L.stats.deaths++;
  if (L.rise) riseSetback(state, L, RISE.duel, winnerId);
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
  endRise(state, L, 'gefallen');
  removeThrone(state, loserId);
  L.disciples = [];
  L.net = [];
  for (const s of state.settlements) if (s.holy === loserId) s.holy = null;
  for (const b of state.buildings) if (b.cid === loserId) { b.was = loserId; b.cid = winnerId; b.level = Math.max(0, b.level - 1); }
  for (const r of state.scars) if (r.kind === 'ruin' && r.cid === loserId) r.cid = winnerId;
  L.alive = false;
  L.followers = 0;
  for (const c of state.cults) { delete c.pacts[loserId]; if (c.ai?.grudge === loserId) c.ai.grudge = null; }
  if (state.pactOffer?.from === loserId) state.pactOffer = null;
  if (state.challenge?.from === loserId) state.challenge = null;
  W.followers = followersOf(state, winnerId);
  logMsg(state, W.isPlayer
    ? `${L.leaderName} ist tot! Du übernimmst ${Math.round(taken)} Anhänger.`
    : `${W.leaderName} hat ${L.leaderName} im Duell getötet und übernimmt ${Math.round(taken)} Anhänger.`, W.isPlayer ? 'good' : 'warn');
}

// Tod mit Seelenfunken (Spieler, KI je nach Schwierigkeit): Verluste, Wiedergeburt.
function fall(state, W, P) {
  const k = mult(P, 'deathLoss');
  for (const s of state.settlements) {
    const f = s.f[P.id] || 0;
    if (f <= 0) continue;
    addFollowers(s, W.id, f * DUEL.deathTaken * k);
    s.f[P.id] = f * (1 - (DUEL.deathTaken + DUEL.deathLost) * k);
    addFaith(s, P.id, DUEL.martyrFaith);
  }
  P.followers = followersOf(state, P.id);
  W.followers = followersOf(state, W.id);
  if (P.isPlayer && P.lives <= 0) {
    state.outcome = 'lose';
    state.fx.push({ type: 'defeat', reason: 'duel' });
    return;
  }
  P.lives--;
  if (!hasBlessing(P, 'wiederkehr')) P.tier = Math.max(0, P.tier - 1);
  P.leader.dead = DUEL.respawn;
  P.leader.task = null;
  if (!P.isPlayer) {
    logMsg(state, W.isPlayer ? `${P.leaderName} fällt, kehrt aber zurück. Du nimmst ${Math.round(DUEL.deathTaken * k * 100)} % der Anhänger.`
      : `${W.leaderName} besiegt ${P.leaderName}, der jedoch wiederkehren wird.`, W.isPlayer ? 'good' : 'warn');
    return;
  }
  logMsg(state, `Du bist gefallen. ${P.lives} Seelenfunke${P.lives === 1 ? '' : 'n'} bleib${P.lives === 1 ? 't' : 'en'}. Deine Gemeinde wartet auf deine Wiederkehr.`, 'bad');
}
