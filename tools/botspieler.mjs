// Der Bot, der den Spieler spielt: nur öffentliche Befehle, etwa eine Entscheidung je Sekunde,
// kein Wissen, das ein Mensch nicht hätte (verdeckte Züge, Zahlen der Schleier-Lehre).
//   aktiv      nutzt alle Systeme, mit menschlicher Unschärfe
//   normal     dasselbe, aber langsam und oft unentschlossen (der durchschnittliche Spieler)
//   passiv     predigt nahe der Heimat und baut ab und zu
import { rand } from '../src/core/rng.js';
import { dist, unaffiliated } from '../src/core/state.js';
import { commandMove, commandPreach, canPreachAt } from '../src/core/actions.js';
import { build, canBuild, buildCost } from '../src/core/buildings.js';
import { usePower, canUse } from '../src/core/powers.js';
import { choose } from '../src/core/decisions.js';
import { proposePact, makePact, canPropose } from '../src/core/diplomacy.js';
import { canChallenge, power, winChance, startDuel, duelMove, canDivine, finishDuel, declineChallenge } from '../src/core/duel.js';
import { canStartRise, startRise, buildThrone, riseStatus, throneOf, throneShaken } from '../src/core/rise.js';
import { canSetHeart, setHeart, findNet } from '../src/core/network.js';
import { knowsNumbers } from '../src/core/doctrine.js';
import { DUEL, RISE, BUILD } from '../src/core/config.js';
import { survey, goTo, speedOf, keepInfluence } from '../src/core/ai/mind.js';
import { tryBuild, bestSite } from '../src/core/ai/build.js';
import { bestWonder } from '../src/core/ai/wonders.js';
import { tryDisciples, tryFeast, tryFires, tryBroadcast } from '../src/core/ai/daily.js';
import { preachValue, throneSite, calmRiot, raceSpot, courtLord } from '../src/core/ai/goals.js';

export const PROFILES = {
  aktiv: { every: 1, idle: 0.15, blur: 0.35 },
  normal: { every: 2.5, idle: 0.35, blur: 0.7 },
  passiv: { every: 3, idle: 0.3, passive: true },
};

// Geschmack des Bots: ausgewogen, etwas friedlicher als die KI
const TASTE_BASE = {
  free: 1, steal: 0.8, build: 1, power: 1, duel: 0.6, peace: 0.5, care: 1.1, spread: 0.35, disrupt: 1, generous: 0.9, mood: 'schlau',
  buildings: ['tempel', 'altar', 'statue', 'speicher', 'herberge', 'warte', 'heilhaus', 'schule'],
  powers: ['vision', 'zeichen', 'zorn', 'fuelle', 'ruf', 'schleier', 'zwietracht', 'wegbruch'],
};

// Jede Lehre spielt sich etwas anders
const tasteOf = (me) => ({ ...TASTE_BASE, ...{ fest: { generous: 1.4 }, glut: { steal: 0.8 }, waage: { steal: 0.5 } }[me.doctrine] });

const BEAT = { schlag: 'schild', zeichen: 'schlag', schild: 'zeichen' };
const MIND = ['fels', 'ausweichen', 'ausgleich'];

export function makeBot(profile, seed) {
  return { ...PROFILES[profile], dice: { rng: seed * 7919 }, mem: { wish: null }, next: 0, pactAt: 0, walk: 0 };
}

export function play(st, bot) {
  if (st.time < bot.next) return;
  bot.next = st.time + bot.every * (0.7 + 0.6 * rand(bot.dice));
  if (bot.passive) passive(st, bot);
  else active(st, bot);
}

// ---------- Passiv ----------

function passive(st, bot) {
  const me = st.cults[0], L = me.leader;
  if (st.challenge) declineChallenge(st);
  if (st.pactOffer) st.pactOffer = null;
  if (st.decision && rand(bot.dice) < 0.3) choose(st, st.decision.fallback);
  if (L.dead > 0) return;
  if (rand(bot.dice) < 0.05) {
    const type = ['altar', 'tempel', 'statue'][Math.floor(rand(bot.dice) * 3)];
    if (me.offerings >= buildCost(st, 0, type)) { const V = survey(st, me, bot.mem); const p = bestSite(st, me, type, V); if (p) build(st, 0, type, p.x, p.y); }
  }
  if (rand(bot.dice) < 0.03 && canUse(st, 0, 'vision').ok) usePower(st, 0, 'vision');
  if (L.task || rand(bot.dice) < bot.idle) return;
  const home = st.settlements[st.startSettlement];
  const near = [...st.settlements].sort((a, b) => dist(a, home) - dist(b, home)).slice(0, 4).filter((s) => canPreachAt(st, 0, s.id));
  const s = near.sort((a, b) => (a.fatigue[0] || 0) - (b.fatigue[0] || 0))[0];
  if (s) commandPreach(st, 0, s.id);
}

// ---------- Aktiv ----------

const odds = (st, o) => (knowsNumbers(st, 0, o.id) ? winChance(power(st, st.cults[0]), power(st, o), 100) : 0.45);

// Liest die Haltung des Gegners, traut ihr aber nur meistens; der göttliche Zug kommt, wenn er passt.
function fight(st, bot) {
  const me = st.cults[0];
  for (let i = 0; i < 40 && st.duel && !st.duel.over; i++) {
    const d = st.duel, other = d.a === 0 ? d.b : d.a, behind = d.hp[0] < d.hp[other] - 10;
    const patient = MIND.includes({ wurzel: 'fels', weg: 'ausweichen', waage: 'ausgleich' }[me.doctrine]);
    if (canDivine(st) && (patient ? behind : d.round >= 1)) { duelMove(st, 'goettlich'); continue; }
    duelMove(st, d.tell.sure || rand(bot.dice) < 0.8 ? BEAT[d.tell.shown] : ['schlag', 'schild', 'zeichen'][Math.floor(rand(bot.dice) * 3)]);
  }
  finishDuel(st);
}

function answer(st, bot) {
  const me = st.cults[0], d = st.decision;
  if (st.challenge) {
    const { from, stand } = st.challenge, p = odds(st, st.cults[from]);
    if (p > (stand ? 0.4 : 0.48) || (stand && me.lives > 0 && p > 0.3)) { st.challenge = null; if (startDuel(st, 0, from)) fight(st, bot); } else declineChallenge(st);
  }
  if (st.pactOffer) {
    const o = st.pactOffer.from;
    if (rand(bot.dice) < 0.3) { if (rand(bot.dice) < 0.7 && !st.cults[o].rise) makePact(st, 0, o); st.pactOffer = null; }
  }
  // Ein Mensch liest erst: etwa drei Sekunden Bedenkzeit
  if (!d || rand(bot.dice) > 0.35) return;
  if (d.kind === 'aufbegehren') {
    const foe = d.data.cid;
    choose(st, odds(st, st.cults[foe]) > 0.38 ? 'kampf' : 'zusehen');
    if (st.duel) fight(st, bot);
  } else if (d.kind === 'bund') choose(st, 'beitreten');
  else {
    const open = d.options.filter((o) => o.ok);
    choose(st, open[Math.floor(rand(bot.dice) * open.length)].id);
  }
}

function active(st, bot) {
  const me = st.cults[0], L = me.leader;
  answer(st, bot);
  if (st.outcome || rand(bot.dice) < bot.idle) return;
  const V = survey(st, me, bot.mem), TASTE = tasteOf(me);
  // Eine Sache je Atemzug: Bauen, Wunder und Kleinkram wechseln sich ab
  const turn = rand(bot.dice);
  if (turn < 0.4) tryBuild(st, me, TASTE, V);
  else if (turn < 0.75 && L.dead <= 0) wonder(st, bot, V);
  else { tryDisciples(st, me, TASTE, V); tryFeast(st, me, TASTE, V); tryFires(st, me, TASTE, V); diplomacy(st, bot, V); heart(st, me); }
  if (L.dead > 0) return;
  if (st.epoch === 'neu' && rand(bot.dice) < 0.6) tryBroadcast(st, me, TASTE, V);
  lead(st, bot, V);
}

function wonder(st, bot, V) {
  const me = st.cults[0];
  const t = bestWonder(st, me, tasteOf(me), V);
  if (t) usePower(st, 0, t.id, { x: t.x, y: t.y });
}

// Pakt mit dem stärksten Nachbarn, wenn Einfluss übrig ist. Wer die Waage spielt, lebt davon: Er fragt
// öfter, und vor der Erhebung noch einmal jeden, weil seine Partner ihm dann den Rücken freihalten.
function diplomacy(st, bot, V) {
  const me = st.cults[0], scales = me.doctrine === 'waage';
  if (st.time < bot.pactAt || st.time < 180 || (!V.claim.ok || !scales ? me.influence - keepInfluence(V) < (scales ? 50 : 90) : me.influence < 30)) return;
  bot.pactAt = st.time + (scales ? 40 : 100);
  const o = st.cults.filter((k) => canPropose(st, 0, k.id).ok && !k.rise).sort((a, b) => b.followers - a.followers)[0];
  if (o && (scales || rand(bot.dice) < 0.5)) proposePact(st, 0, o.id);
}

// Das Herz gehört dorthin, wo das größte zusammenhängende Netz liegt (sieht man auf der Karte)
function heart(st, me) {
  const size = (sid) => findNet(st, { ...me, heart: sid }).length;
  const now = st.settlements[me.heart].holy === 0 ? me.net.length : 0;
  let best = null, bn = now;
  for (const s of st.settlements) if (s.holy === 0 && !me.net.includes(s.id)) { const n = size(s.id); if (n > bn) { bn = n; best = s; } }
  if (best && canSetHeart(st, 0, best.id).ok) setHeart(st, 0, best.id);
}

// Wohin geht der Anführer?
function lead(st, bot, V) {
  const me = st.cults[0], L = me.leader;
  const foe = st.cults.filter((o) => o.alive && o.rise && V.may[o.id]).sort((a, b) => b.rise.p - a.rise.p)[0];
  const danger = foe && (foe.rise.p > 25 || foe.rise.act > 0);
  // Gegner in Reichweite: Duell, wenn es sich lohnt (am Thron eher)
  if (me.tier >= DUEL.minTier && !st.duel && !st.challenge) {
    for (const o of st.cults) {
      if (!V.may[o.id] || !canChallenge(st, 0, o.id).ok) continue;
      const line = o.rise ? 0.5 : me.rise && riseStatus(st, 0).disturb > 0 ? 0.58 : 0.72;
      if (odds(st, o) > line && rand(bot.dice) < 0.5) { if (startDuel(st, 0, o.id)) fight(st, bot); return; }
    }
  }
  const throne = throneOf(st, 0);
  if (me.rise && !(danger && foe.rise.p > me.rise.p + 15)) { goTo(st, me, throne, 60); return; }
  const race = V.claim.ok && foe?.rise.p < 60;   // wer selbst bereit ist, macht lieber einen Wettlauf daraus
  // Hingehen lohnt für ein Duell, einen Zorn oder wenn es knapp wird; sonst lieber weiterwachsen
  const useful = foe && (foe.rise.p > 55 || (canUse(st, 0, 'zorn').ok && !throneShaken(st, throneOf(st, foe.id)))
    || (me.tier >= DUEL.minTier && me.duelReady <= st.time && foe.duelReady <= st.time && odds(st, foe) > 0.5));
  if (danger && useful && !race) { goTo(st, me, throneOf(st, foe.id), RISE.range * 0.6); return; }
  if (V.claim.ok && !st.won) {
    if (throne) { goTo(st, me, throne, 60); if (canStartRise(st, 0).ok) startRise(st, 0); return; }
    if (me.offerings >= BUILD.thron.cost && me.influence >= BUILD.thron.costInfluence) { const k = throneSite(st, me); if (k) { buildThrone(st, 0, k.x, k.y); return; } }
  }
  if (calmRiot(st, me) || raceSpot(st, me) || courtLord(st, me, tasteOf(me), V)) return;
  if (L.task && L.task.kind === 'preach') return;
  if (L.task && rand(bot.dice) < 0.7) return;
  preach(st, bot, V);
}

// Wie die KI nach Nutzen, aber mit unscharfem Blick
function preach(st, bot, V) {
  const me = st.cults[0], L = me.leader, TASTE = tasteOf(me), speed = speedOf(me), fuzzy = () => 1 + (rand(bot.dice) - 0.5) * 2 * bot.blur;
  let best = null, bv = 0;
  for (const s of st.settlements) {
    const v = (preachValue(st, me, s, TASTE, V) / (3 + dist(L, s) / speed)) * fuzzy();
    if (v > bv) { bv = v; best = { sid: s.id }; }
  }
  for (const w of st.wanderers) {
    if (w.cid !== null || dist(L, w) > 450) continue;
    const v = ((me.doctrine === 'weg' ? 1.6 : 1.1) / (0.6 + dist(L, w) / speed)) * fuzzy();
    if (v > bv) { bv = v; best = w; }
  }
  if (!best) return;
  if (best.sid !== undefined) { commandPreach(st, 0, best.sid); bot.mem.camp = { sid: best.sid, until: st.time + 25 }; } else commandMove(st, 0, best.x, best.y);
}
