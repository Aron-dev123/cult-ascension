// Zufällige Befehle für Dauerläufe. Eigener Würfel, damit der Spiel-Zufall unberührt bleibt.
import { rand, pick, range } from '../../src/core/rng.js';
import { commandMove, commandPreach } from '../../src/core/actions.js';
import { build, upgrade, BUILDING_TYPES } from '../../src/core/buildings.js';
import { usePower, POWER_IDS } from '../../src/core/powers.js';
import { holdFeast } from '../../src/core/doctrine.js';
import { lightFire, giveGift, broadcast } from '../../src/core/epochrules.js';
import { setHeart } from '../../src/core/network.js';
import { sendDisciple } from '../../src/core/disciples.js';
import { choose } from '../../src/core/decisions.js';
import { buildThrone, startRise } from '../../src/core/rise.js';
import { proposePact, renouncePact, makePact } from '../../src/core/diplomacy.js';
import { startDuel, duelMove, finishDuel, declineChallenge } from '../../src/core/duel.js';

const MOVES = ['schlag', 'schild', 'zeichen', 'goettlich'];

export function randomCommand(st, cid, dice) {
  const c = st.cults[cid], L = c.leader;
  const place = () => pick(dice, st.settlements), sid = place().id;
  const mine = st.settlements.filter((s) => s.f[cid] >= 1);
  const home = mine.length ? pick(dice, mine) : place();
  const other = pick(dice, st.cults).id;
  const near = (o, r) => [o.x + range(dice, -r, r), o.y + range(dice, -r, r)];
  const list = [
    () => commandPreach(st, cid, home.id), () => commandPreach(st, cid, sid),
    () => commandMove(st, cid, ...near(L, 400)),
    () => build(st, cid, pick(dice, BUILDING_TYPES), ...near(home, 200)), () => build(st, cid, pick(dice, BUILDING_TYPES), ...near(home, 200)),
    () => { const b = st.buildings.filter((o) => o.cid === cid); if (b.length) upgrade(st, cid, pick(dice, b)); },
    () => { const [x, y] = near(pick(dice, st.settlements), 60); usePower(st, cid, pick(dice, POWER_IDS), { x, y }); },
    () => usePower(st, cid, pick(dice, POWER_IDS), { x: home.x, y: home.y }),
    () => { holdFeast(st, cid, home.id); lightFire(st, cid, home.id); giveGift(st, cid, sid); broadcast(st, cid, home.id); },
    () => setHeart(st, cid, home.id),
    () => { if (c.disciples.length) sendDisciple(st, cid, pick(dice, c.disciples).id, pick(dice, [sid, home.id, null, st.buildings.find((b) => b.type === 'thron' && b.cid === cid)?.id ?? home.id])); },
    () => { const k = pick(dice, st.kraftorte); buildThrone(st, cid, k.x, k.y); },
    () => startRise(st, cid),
    () => { if (other !== cid) proposePact(st, cid, other); },
    () => { if (rand(dice) < 0.1 && other !== cid && c.pacts[other] > st.time) renouncePact(st, cid, other); },
  ];
  pick(dice, list)();
  if (cid !== 0) return;
  if (st.decision && rand(dice) < 0.2) choose(st, pick(dice, st.decision.options).id);
  if (st.pactOffer && rand(dice) < 0.3) { makePact(st, st.pactOffer.from, 0); st.pactOffer = null; }
  if (st.challenge && rand(dice) < 0.5) {
    const from = st.challenge.from;
    if (rand(dice) < 0.3) declineChallenge(st);
    else { st.challenge = null; startDuel(st, 0, from); }
  } else if (other !== 0 && rand(dice) < 0.05) startDuel(st, 0, other);
  if (st.duel) { while (!st.duel.over) if (!duelMove(st, pick(dice, MOVES)).ok) duelMove(st, 'schlag'); finishDuel(st); }
}
