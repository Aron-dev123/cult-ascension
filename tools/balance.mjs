// Balance-Lauf ohne Browser: KI-Kulte spielen, der Spieler wird von einem einfachen
// Bot gesteuert (predigt reihum in der Nähe). Gibt Verlauf je 5 Minuten aus.
// Aufruf: node tools/balance.mjs [Minuten] [Seeds] [Schwierigkeit]
import { newGame } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { commandPreach } from '../src/core/actions.js';
import { TIERS } from '../src/core/config.js';

const minutes = +(process.argv[2] || 30), seeds = +(process.argv[3] || 3), diff = process.argv[4] || 'normal';
for (let seed = 1; seed <= seeds; seed++) {
  const st = newGame({ seed: seed * 977, difficulty: diff });
  const lines = [];
  for (let t = 0; t < minutes * 60 * 30; t++) {
    const me = st.cults[0];
    if (!me.leader.task && me.leader.dead <= 0) {
      const near = [...st.settlements].sort((a, b) => Math.hypot(a.x - me.leader.x, a.y - me.leader.y) - Math.hypot(b.x - me.leader.x, b.y - me.leader.y));
      const target = near.slice(0, 4).sort((a, b) => (a.fatigue[0] || 0) - (b.fatigue[0] || 0))[0];
      commandPreach(st, 0, target.id);
    }
    step(st);
    if (t % (5 * 60 * 30) === 0 && t > 0) {
      lines.push(`${String(Math.round(st.time / 60)).padStart(3)} min | ` + st.cults.filter((c) => c.alive).map((c) =>
        `${(c.isPlayer ? 'Du' : c.personality).padEnd(10)} ${String(Math.round(c.followers)).padStart(4)} ${TIERS[c.tier].name.padEnd(8)} B${st.buildings.filter((b) => b.cid === c.id).length}`).join(' | '));
    }
  }
  const pop = Math.round(st.settlements.reduce((a, s) => a + s.pop, 0));
  console.log(`Seed ${seed * 977} (${diff}), Bevölkerung ${pop}, Kulte ${st.cults.length}`);
  console.log(lines.join('\n'));
}
