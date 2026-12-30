// Die Erhebung: Anspruch, Thron, Fortschritt in drei Akten, Bund, Letztes Aufbegehren.
//
// cult.rise = { bid, p, act, held, disturb, since, peak, stand, rival, bund: [cid], callT, repelled, safe }
//   loyal: [cid] = Paktpartner der Waage, die (noch) nicht im Bund sind
//   stand: 0 = noch kein Letztes Aufbegehren, 1 = steht an oder läuft, 2 = überstanden
import { BUILD, RISE, TIERS } from './config.js';
import { EPOCHS } from './data/epochs.js';
import { PERSONALITIES } from './data/personalities.js';
import { terrainAt, T } from './world.js';
import { pick } from './rng.js';
import { logMsg, unaffiliated, dist, nearest, addWanderer, addScar } from './state.js';
import { mult } from './doctrine.js';
import { throneGuard } from './disciples.js';
import { addBuilding, buildCost, isDone, leaveRuin } from './buildings.js';
import { hasPact, breakPact } from './diplomacy.js';
import { ask, dropDecisions, waiting, OUTCOMES } from './decisions.js';
import { power, startDuel, autoDuel } from './duel.js';

// ---------- Anspruch und Thron ----------

// Anhänger für den Anspruch. In späten Runden sind alle des Wartens müde: Der Anspruch sinkt langsam,
// damit keine Partie im Gleichstand stecken bleibt.
export function claimNeed(cult, state = null) {
  const late = state ? Math.max(0, state.time - RISE.easeFrom) / 60 : 0;
  return Math.ceil(RISE.followers * mult(cult, 'claim') * Math.max(RISE.easeFloor, 1 - RISE.ease * late));
}
export const throneOf = (state, cid) => state.buildings.find((b) => b.type === 'thron' && b.cid === cid) || null;

// Was fehlt noch zum Anspruch? { ok, reason, items: [{ id, label, have, need, ok }], throne: bid|null }
export function riseClaim(state, cid) {
  const c = state.cults[cid], need = claimNeed(c, state);
  const items = [
    { id: 'tier', label: `Stufe ${TIERS[2].name}`, have: c.tier, need: 2, ok: c.tier >= 2 },
    { id: 'followers', label: 'Anhänger', have: Math.floor(c.followers), need, ok: c.followers >= need },
    { id: 'net', label: 'Orte im Pilgernetz', have: c.net.length, need: RISE.places, ok: c.net.length >= RISE.places },
  ];
  const gap = items.find((i) => !i.ok);
  const reason = gap ? (gap.id === 'tier' ? `Erst als ${TIERS[2].name}` : `${gap.label}: ${gap.have} von ${gap.need}`) : null;
  return { ok: !gap, reason, items, throne: throneOf(state, cid)?.id ?? null };
}

// Freier Fleck auf dem Kraftort, der (x, y) am nächsten liegt
function throneSpot(state, x, y) {
  const k = nearest(state.kraftorte, { x, y });
  if (!k || dist(k, { x, y }) > BUILD.kraftortRange * 2) return { reason: 'Ein Thron steht nur auf einem Kraftort' };
  if (state.buildings.some((b) => b.type === 'thron' && dist(b, k) <= BUILD.kraftortRange)) return { reason: 'Auf diesem Kraftort steht schon ein Thron' };
  for (let i = 0; i < 13; i++) {
    const r = i === 0 ? 0 : 50, a = i * 0.5236;
    const p = { x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r };
    if (terrainAt(state.seed, p.x, p.y) !== T.WATER && state.buildings.every((b) => dist(b, p) >= BUILD.thron.minDist)) return { spot: p };
  }
  return { reason: 'Der Kraftort ist verbaut' };
}

export function canBuildThrone(state, cid, x, y) {
  const c = state.cults[cid], cost = buildCost(state, cid, 'thron'), costInfluence = BUILD.thron.costInfluence;
  const { spot, reason } = throneSpot(state, x, y);
  const site = { x: spot?.x ?? x, y: spot?.y ?? y, kraft: !!spot, hill: false, cost, costInfluence };
  const no = (why) => ({ ...site, ok: false, reason: why });
  if (state.won) return no('Es gibt schon einen Gott');
  if (c.rise) return no('Die Erhebung läuft schon');
  const claim = riseClaim(state, cid);
  if (!claim.ok) return no(claim.reason);
  if (!spot) return no(reason);
  if (!state.settlements.some((s) => (s.f[cid] || 0) >= 1 && dist(s, site) <= BUILD.thron.supportRange)) return no('Keine eigenen Anhänger in der Nähe');
  if (c.offerings < cost) return no('Zu wenig Opfergaben');
  if (c.influence < costInfluence) return no('Zu wenig Einfluss');
  return { ...site, ok: true, reason: null };
}

// Je Kult ein Thron: Ein neuer lässt den alten zerfallen.
export function buildThrone(state, cid, x, y) {
  const check = canBuildThrone(state, cid, x, y);
  if (!check.ok) return check;
  const c = state.cults[cid];
  c.offerings -= check.cost;
  c.influence -= check.costInfluence;
  removeThrone(state, cid);
  const building = addBuilding(state, cid, 'thron', check.x, check.y, check);
  if (!c.isPlayer) logMsg(state, `${c.leaderName} errichtet einen Thron: ${EPOCHS[state.epoch].buildings.thron.name}!`, 'warn');
  return { ok: true, building };
}

export function removeThrone(state, cid) {
  const old = throneOf(state, cid);
  if (!old) return;
  state.buildings = state.buildings.filter((b) => b !== old);
  for (const d of state.cults[cid].disciples) if (d.bid === old.id) { d.bid = null; d.moving = false; }   // die Wache begleitet dich wieder
  leaveRuin(state, old);
}

// ---------- Beginn ----------

// Steht dieser Anführer lebend im Lichtkreis des Throns b?
export const atThrone = (c, b) => c.leader.dead <= 0 && dist(c.leader, b) <= RISE.range;
const seatOf = (state, r) => state.buildings.find((b) => b.id === r.bid);

export function canStartRise(state, cid) {
  const c = state.cults[cid], b = throneOf(state, cid);
  if (state.won) return { ok: false, reason: 'Es gibt schon einen Gott' };
  if (c.rise) return { ok: false, reason: 'Die Erhebung läuft schon' };
  if (!b) return { ok: false, reason: 'Du brauchst zuerst einen Thron auf einem Kraftort' };
  if (!isDone(state, b)) return { ok: false, reason: `Der Thron ist noch nicht bereit (${Math.ceil(b.done - state.time)} s)` };
  const claim = riseClaim(state, cid);
  if (!claim.ok) return { ok: false, reason: claim.reason };
  if (!atThrone(c, b) && !throneGuard(c, b.id)) return { ok: false, reason: 'Geh zu deinem Thron', away: true };
  return { ok: true };
}

export function startRise(state, cid) {
  const check = canStartRise(state, cid);
  if (!check.ok) return check;
  const c = state.cults[cid], b = throneOf(state, cid);
  c.rise = { bid: b.id, p: 0, act: 0, held: 'leader', disturb: 0, since: state.time, peak: 0, stand: 0, rival: null, bund: [], callT: 0, repelled: false, safe: 0 };
  state.fx.push({ type: 'rise', cid, bid: b.id, x: b.x, y: b.y });
  logMsg(state, c.isPlayer ? 'Deine Erhebung beginnt. Alle wissen es. Halte den Thron!'
    : `${c.leaderName} beginnt die Erhebung! „${PERSONALITIES[c.personality].sayings.erhebung}"`, c.isPlayer ? 'good' : 'bad');
  return { ok: true };
}

// ---------- Fortschritt ----------

// Hingabe: mittlerer Glaube der Anhänger im Pilgernetz, als Tempo ×0,6 bis ×1,4
export function devotion(state, c) {
  let n = 0, sum = 0;
  for (const sid of c.net) { const s = state.settlements[sid]; n += s.f[c.id] || 0; sum += (s.f[c.id] || 0) * (s.faith[c.id] || 0); }
  const [lo, hi] = RISE.devotion, [f0, f1] = RISE.devotionFaith;
  const k = n > 0 ? (sum / n - f0) / (f1 - f0) : 0;
  return lo + (hi - lo) * Math.max(0, Math.min(1, k));
}

// Alles, was das Tempo gerade bestimmt (auch für die Anzeige); null ohne Erhebung.
// rate = Punkte je Sekunde, eta = Sekunden bis 100 beim jetzigen Tempo (null = nie)
export function riseStatus(state, cid) {
  const c = state.cults[cid], r = c.rise;
  if (!r) return null;
  const b = seatOf(state, r);
  const guard = throneGuard(c, r.bid);
  const held = atThrone(c, b) ? 'leader' : guard > 0 ? 'disciple' : null;
  const disturb = state.cults.filter((o) => o.alive && o !== c && !hasPact(state, cid, o.id) && atThrone(o, b)).length;
  const stalled = c.followers < claimNeed(c, state) * RISE.stallShare;
  const dev = devotion(state, c);
  let rate = -RISE.sink;
  if (held) rate = stalled ? 0 : (100 / RISE.time) * dev * (held === 'leader' ? 1 : guard) * (1 - RISE.disturb) ** disturb;
  return { p: r.p, act: r.act, held, disturb, stalled, devotion: dev, rate, waiting: r.stand === 1, eta: rate > 0 ? (100 - r.p) / rate : null };
}

export function tickRise(state, dt) {
  for (const c of state.cults) {
    if (!c.alive || !c.rise || state.outcome) continue;
    const r = c.rise, now = riseStatus(state, c.id);
    r.held = now.held;
    r.disturb = now.disturb;
    r.p = Math.max(0, Math.min(r.stand === 2 ? 100 : RISE.standAt, r.p + now.rate * dt));
    r.peak = Math.max(r.peak, r.p);
    if (!r.held && r.p <= 0) { endRise(state, c, 'verlassen'); continue; }
    noteRepelled(state, c);
    callWanderers(state, c, dt);
    if (r.act < 2 && r.p >= RISE.acts[r.act + 1]) nextAct(state, c);
    keepBund(state, c);
    if (r.stand === 0 && r.p >= RISE.standAt) lastStand(state, c);
    else if (r.stand === 1 && !state.duel && !state.challenge?.stand && !waiting(state, 'aufbegehren')) r.stand = 2;
    if (r.p >= 100) complete(state, c);
  }
}

// Der Ruf: Wanderer in der Nähe zieht es zum Thron, und aus den Orten brechen neue auf.
function callWanderers(state, c, dt) {
  const r = c.rise, b = seatOf(state, r);
  for (const w of state.wanderers) if (w.cid === null && w.inn === null && dist(w, b) <= RISE.callRange) w.inn = b.id;
  r.callT += dt;
  if (r.callT < RISE.callEvery) return;
  r.callT = 0;
  const from = pick(state, state.settlements);
  if (unaffiliated(from) < 6 || state.wanderers.length > 60) return;
  from.pop -= 1;
  addWanderer(state, from.x, from.y, from.id, 'pilger', { inn: b.id });
}

const ACT = [
  null,
  { mine: 'Die Zeichen stehen am Himmel. Die übrigen Kulte schließen einen Bund gegen dich!', other: (n) => `Zeichen über dem Thron von ${n}! Die Kulte schließen einen Bund.` },
  { mine: 'Die lange Nacht beginnt. Die Sonne geht nicht mehr auf, Wunder kosten alle die Hälfte.', other: (n) => `Die lange Nacht beginnt: ${n} steht kurz vor der Vollendung. Wunder kosten jetzt alle die Hälfte!` },
];

// Akte bleiben erreicht, auch wenn der Fortschritt zurückfällt: So flackert die Nacht nicht.
function nextAct(state, c) {
  c.rise.act++;
  state.fx.push({ type: 'riseAct', cid: c.id, act: c.rise.act });
  const t = ACT[c.rise.act];
  logMsg(state, c.isPlayer ? t.mine : t.other(c.leaderName), c.isPlayer && c.rise.act === 2 ? 'warn' : 'bad');
  if (c.rise.act === 1) formBund(state, c);
}

// ---------- Bund gegen den, der sich erhebt ----------

function formBund(state, c) {
  for (const o of state.cults) {
    if (!o.alive || o === c || o.rise) continue;
    // Lehre der Waage: Ihre Paktpartner halten Wort und kommen erst dazu, wenn der Pakt abläuft
    if (!o.isPlayer && c.doctrine === 'waage' && hasPact(state, c.id, o.id)) { (c.rise.loyal ||= []).push(o.id); continue; }
    if (!o.isPlayer) { joinBund(state, c, o.id); continue; }
    ask(state, {
      kind: 'bund', title: 'Ein Bund gegen den Himmel',
      text: `${c.leaderName} greift nach der Göttlichkeit. Die übrigen Kulte bieten dir Frieden an, bis das vorbei ist.`,
      options: [
        { id: 'beitreten', label: 'Dem Bund beitreten', hint: `Pakt mit allen übrigen Kulten, solange die Erhebung läuft. Ein Pakt mit ${c.leaderName} endet.`, ok: true },
        { id: 'ablehnen', label: 'Allein bleiben', hint: 'Nichts ändert sich. Du darfst weiter überall predigen.', ok: true },
      ],
      fallback: 'ablehnen', data: { cid: c.id },
    });
  }
}

function joinBund(state, c, cid) {
  if (!c.rise || c.rise.bund.includes(cid)) return;
  c.rise.bund.push(cid);
  if (hasPact(state, c.id, cid)) breakPact(state, c.id, cid);
}

OUTCOMES.bund = (state, cid, d, option) => {
  if (option !== 'beitreten') return;
  joinBund(state, state.cults[d.data.cid], cid);
  logMsg(state, 'Du trittst dem Bund bei. Heute Freunde, morgen wieder normal.', 'good');
};

export const leaveBunds = (state, cid) => { for (const c of state.cults) if (c.rise) c.rise.bund = c.rise.bund.filter((o) => o !== cid); };

// Bundespartner haben Frieden, solange die Erhebung läuft, und noch kurz danach.
function keepBund(state, c) {
  const r = c.rise;
  r.bund = r.bund.filter((o) => state.cults[o].alive && !state.cults[o].rise);
  for (const o of r.loyal || []) if (!hasPact(state, c.id, o)) { r.loyal = r.loyal.filter((q) => q !== o); if (state.cults[o].alive && !state.cults[o].rise) joinBund(state, c, o); }
  const until = state.time + RISE.bundTime;
  for (const a of r.bund) for (const b of r.bund) if (a !== b) state.cults[a].pacts[b] = Math.max(state.cults[a].pacts[b] || 0, until);
}

// ---------- Rückschläge ----------

export function riseSetback(state, c, loss, by = null) {
  const r = c.rise;
  if (!r) return;
  r.p = Math.max(0, r.p - loss);
  const b = seatOf(state, r);
  state.fx.push({ type: 'riseHit', cid: c.id, x: b.x, y: b.y, loss, by });
  noteRepelled(state, c);
}

// Zorn auf den Thron: Er steht fest, aber der Aufstieg stockt. Ohne Erhebung muss er repariert werden.
export const throneShaken = (state, b) => b.type === 'thron' && (state.cults[b.cid].rise?.safe || 0) > state.time;

export function hitThrone(state, b, byCid) {
  const c = state.cults[b.cid];
  addScar(state, 'zorn', b, byCid, BUILD.ruinTime);
  if (c.rise?.bid === b.id) {
    // Jeder Treffer härtet den Thron ein wenig: Belagerungen enden irgendwann
    c.rise.hits = (c.rise.hits || 0) + 1;
    c.rise.safe = state.time + RISE.zornPause;
    riseSetback(state, c, Math.round(RISE.zorn * RISE.zornFade ** (c.rise.hits - 1)), byCid);
  } else b.done = Math.max(b.done, state.time) + BUILD.thron.repair;
  if (c.isPlayer) logMsg(state, `${state.cults[byCid].leaderName} trifft deinen Thron!`, 'bad');
}

// Prüfung „Nicht mit mir": Eine Erhebung über 66 fällt wieder unter 40 oder scheitert ganz.
function noteRepelled(state, c, failed = false) {
  const r = c.rise;
  if (c.isPlayer || r.repelled || r.peak < RISE.acts[2] || (r.p >= 40 && !failed)) return;
  r.repelled = true;
  state.cults[0].stats.stopped++;
}

// ---------- Letztes Aufbegehren ----------

function strongestRival(state, c, test) {
  let best = null, bp = -1;
  for (const o of state.cults) {
    if (!o.alive || o === c || o.leader.dead > 0 || o.followers < 1 || !test(o)) continue;
    const p = power(state, o);
    if (p > bp) { bp = p; best = o; }
  }
  return best;
}

// Bei 90 steht der Fortschritt, bis das Duell am Thron entschieden ist. Entfernung, Stufe und
// Erschöpfung zählen dabei nicht.
function lastStand(state, c) {
  const r = c.rise, me = state.cults[0];
  r.stand = 1;
  if (c.isPlayer) {
    const o = strongestRival(state, c, () => true);
    if (!o) { r.stand = 2; return; }
    r.rival = o.id;
    state.challenge = { from: o.id, until: state.time + RISE.standTime, stand: true };
    logMsg(state, `Letztes Aufbegehren! ${o.leaderName} fordert dich am Thron: „${PERSONALITIES[o.personality].sayings.duell}"`, 'bad');
    return;
  }
  if (me.alive && me.leader.dead <= 0 && me.followers >= 1) {
    r.rival = 0;
    ask(state, {
      kind: 'aufbegehren', title: 'Letztes Aufbegehren',
      text: `${c.leaderName} ist fast am Ziel. Du hast das Recht auf ein letztes Duell am Thron, egal wo du gerade bist.`,
      options: [
        { id: 'kampf', label: 'Zum Duell!', hint: `Siegst du, fällt die Erhebung um ${RISE.duel} Punkte zurück. Verlierst du, stirbst du.`, ok: true },
        { id: 'zusehen', label: 'Andere kämpfen lassen', hint: 'Der stärkste übrige Rivale versucht es, falls es einen gibt.', ok: true },
      ],
      fallback: 'zusehen', data: { cid: c.id },
    }, { time: RISE.standTime, urgent: true });
    return;
  }
  rivalStand(state, c);
}

OUTCOMES.aufbegehren = (state, cid, d, option) => {
  const c = state.cults[d.data.cid];
  if (!c.rise) return;
  if (option === 'kampf' && startDuel(state, cid, c.id)) return;
  rivalStand(state, c);
};

function rivalStand(state, c) {
  const o = strongestRival(state, c, (q) => !q.isPlayer);
  c.rise.stand = 2;
  if (!o) return;
  const winner = autoDuel(state, o.id, c.id, true);
  if (winner === null) logMsg(state, `${o.leaderName} fordert ${c.leaderName} am Thron. Keiner fällt.`, 'info');
}

// Duell am Thron? Dann gelten die üblichen Bedingungen nicht (fragt duel.js).
export const isStand = (state, a, b) => [[a, b], [b, a]].some(([x, y]) => state.cults[x].rise?.stand === 1 && state.cults[x].rise.rival === y);

// ---------- Ende ----------

function complete(state, c) {
  const L = c.leader, b = seatOf(state, c.rise);
  c.tier = TIERS.length - 1;
  c.rise = null;
  state.fx.push({ type: 'ascend', cid: c.id, tier: c.tier }, { type: 'riseEnd', cid: c.id, won: true, reason: 'vollendet', x: b.x, y: b.y });
  if (c.isPlayer) {
    state.won = true;            // outcome bleibt null: Weiterspielen ist erlaubt
    state.wonAt = state.time;
    for (const o of state.cults) if (o.rise) endRise(state, o, 'zu spät');
    state.fx.push({ type: 'victory' });
  } else {
    state.outcome = 'lose';
    logMsg(state, `${c.leaderName} ist ein Gott. Die Geschichte wird ohne dich erzählt.`, 'bad');
    state.fx.push({ type: 'defeat', reason: 'rise', cid: c.id, x: L.x, y: L.y });
  }
}

// Ein Kult ist am Ende: Erhebung, Weihen, Jünger, Pakte, Groll gegen ihn und seine Forderung enden.
// Was aus Anhängern und Gebäuden wird, regelt der Aufrufer.
export function endCult(state, c, reason) {
  endRise(state, c, reason);
  c.alive = false;
  c.disciples = [];
  c.net = [];
  for (const s of state.settlements) if (s.holy === c.id) s.holy = null;
  for (const o of state.cults) { delete o.pacts[c.id]; if (o.ai?.grudge === c.id) o.ai.grudge = null; }
  if (state.challenge?.from === c.id) state.challenge = null;
}

// reason: 'verlassen' | 'gefallen' | 'erloschen' | 'zu spät'
export function endRise(state, c, reason) {
  const r = c.rise;
  if (!r) return;
  noteRepelled(state, c, true);
  const b = seatOf(state, r);
  c.rise = null;
  if (c.ai) c.ai.riseRest = state.time + RISE.rest;
  dropDecisions(state, (d) => (d.kind === 'bund' || d.kind === 'aufbegehren') && d.data.cid === c.id);
  if (c.isPlayer && state.challenge?.stand) state.challenge = null;
  state.fx.push({ type: 'riseEnd', cid: c.id, won: false, reason, x: b?.x ?? c.leader.x, y: b?.y ?? c.leader.y });
  logMsg(state, c.isPlayer ? 'Deine Erhebung ist erloschen. Der Thron wartet auf einen neuen Versuch.' : `Die Erhebung von ${c.leaderName} ist gescheitert.`, c.isPlayer ? 'bad' : 'good');
}
