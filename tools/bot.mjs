// Aktiver Spieler-Bot für Balancing (alte Regeln): predigt nach Nutzwert, baut, wirkt Wunder, duelliert.
import { step } from '../src/core/sim.js';
import { newGame, unaffiliated, tierOf } from '../src/core/state.js';
import { commandPreach } from '../src/core/actions.js';
import { build, canBuild, upgrade, upgradeCost } from '../src/core/buildings.js';
import { usePower, canUse, inRange } from '../src/core/powers.js';
import { canChallenge, power, winChance, startDuel, playRound, finishDuel, declineChallenge, MOVES } from '../src/core/duel.js';
import { PREACH, BUILD, TIERS } from '../src/core/config.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const BEAT = { schlag: 'schild', zeichen: 'schlag', schild: 'zeichen' };

function fight(st) { while (st.duel && !st.duel.over) playRound(st, BEAT[st.duel.tell.shown]); return finishDuel(st); }

export function think(st) {
  const me = st.cults[0], L = me.leader;
  if (st.challenge) {
    const o = st.challenge.from;
    if (winChance(power(st, me), power(st, st.cults[o])) > 0.45) { st.challenge = null; if (startDuel(st, 0, o)) fight(st); } else declineChallenge(st);
  }
  if (st.pactOffer) st.pactOffer = null;
  if (L.dead > 0) return;
  const own = st.settlements.filter((s) => (s.f[0] || 0) >= 3).sort((a, b) => b.f[0] - a.f[0]);
  const mine = st.buildings.filter((b) => b.cid === 0), n = (t) => mine.filter((b) => b.type === t).length;
  const type = n('altar') < 1 ? 'altar' : n('tempel') < 1 + me.followers / 60 ? 'tempel' : n('statue') < 1 + me.followers / 120 ? 'statue' : null;
  if (type && me.offerings >= BUILD[type].cost) for (const s of own.slice(0, 5)) {
    if (mine.some((b) => b.type === type && dist(b, s) < 160)) continue;
    let done = false;
    for (let i = 0; i < 12 && !done; i++) { const a = i * 0.52, x = s.x + Math.cos(a) * 85, y = s.y + Math.sin(a) * 85; if (canBuild(st, 0, type, x, y).ok) done = !!build(st, 0, type, x, y); }
    if (done) break;
  }
  const up = mine.find((b) => upgradeCost(b) !== null && me.offerings > upgradeCost(b) + 90);
  if (up) upgrade(st, 0, up);
  if (canUse(st, 0, 'zorn').ok) { const t = st.settlements.filter((s) => inRange(me, 'zorn', s.x, s.y)).map((s) => ({ s, v: Object.keys(s.f).reduce((a, k) => a + (+k ? s.f[k] : 0), 0) })).sort((a, b) => b.v - a.v)[0]; if (t && t.v > 25) usePower(st, 0, 'zorn', { x: t.s.x, y: t.s.y }); }
  if (canUse(st, 0, 'zeichen').ok) { const t = st.settlements.filter((s) => inRange(me, 'zeichen', s.x, s.y)).sort((a, b) => unaffiliated(b) - unaffiliated(a))[0]; if (t && unaffiliated(t) > 25) usePower(st, 0, 'zeichen', { x: t.x, y: t.y }); }
  if (canUse(st, 0, 'vision').ok) usePower(st, 0, 'vision');
  for (const o of st.cults) if (!o.isPlayer && canChallenge(st, 0, o.id).ok && winChance(power(st, me), power(st, o)) > 0.6) { if (startDuel(st, 0, o.id)) fight(st); break; }
  if (!L.task) {
    let best = null, bv = 0;
    for (const s of st.settlements) {
      const m = tierOf(me).preach / (1 + (s.fatigue[0] || 0));
      let v = Math.max(1, unaffiliated(s) * PREACH.unaffiliatedRate * m);
      for (const k in s.f) if (+k) v += s.f[k] * PREACH.stealRate * m * (1 - s.faith[k] / 100);
      v /= 3 + dist(L, s) / 170;
      if (v > bv) { bv = v; best = s; }
    }
    if (best) commandPreach(st, 0, best.id);
  }
}

const [epochs, seeds, diff] = [(process.argv[2] || 'stamm,mittel,neu').split(','), +(process.argv[3] || 6), process.argv[4] || 'normal'];
for (const epoch of epochs) {
  const wins = []; let lose = 0, peak = [], other = 0;
  for (let i = 1; i <= seeds; i++) {
    const st = newGame({ seed: i * 977, epoch, difficulty: diff });
    let t = 0;
    for (; t < 60 * 60 * 30 && !st.won && !st.outcome; t++) { if (t % 30 === 0) think(st); step(st); st.fx.length = 0; }
    if (st.won) wins.push(st.time / 60); else if (st.outcome) lose++; else other++;
    peak.push(Math.max(...st.cults.slice(1).map((c) => c.followers)));
  }
  wins.sort((a, b) => a - b);
  console.log(`${epoch.padEnd(7)} ${diff}: Siege ${wins.length}/${seeds}, Minuten ${wins.map((w) => w.toFixed(0)).join(' ')} | Niederlagen ${lose}, offen ${other} | stärkster Rivale am Ende ${peak.map(Math.round).join(' ')}`);
}
