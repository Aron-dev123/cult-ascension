import { test } from 'node:test';
import assert from 'node:assert/strict';
import { econTick } from '../src/core/sim.js';
import { incomeOf } from '../src/core/info.js';
import { makePact } from '../src/core/diplomacy.js';
import { addDisciple } from '../src/core/disciples.js';
import { addBuilding } from '../src/core/buildings.js';
import { calm, own, ready, near } from './helfer/spiel.mjs';

// Was die Anzeige verspricht, muss die Wirtschaft in einem Schritt auch auszahlen. Der Glaube bewegt
// sich in diesem Schritt schon ein wenig, daher 2 % Spielraum.
const close = (a, b) => near(a, b, Math.max(0.02, Math.abs(b) * 0.02));
function compare(st, cid) {
  const c = st.cults[cid], say = incomeOf(st, cid), before = { o: c.offerings, i: c.influence, f: c.followers };
  st.time += 0.5;
  econTick(st, 0.5);
  assert.ok(close((c.offerings - before.o) / 0.5, say.offerings), `Opfergaben ${say.offerings} statt ${(c.offerings - before.o) / 0.5}`);
  assert.ok(close((c.influence - before.i) / 0.5, say.influence), `Einfluss ${say.influence} statt ${(c.influence - before.i) / 0.5}`);
  assert.ok(close((c.followers - before.f) / 0.5, say.followers), `Anhänger ${say.followers} statt ${(c.followers - before.f) / 0.5}`);
  return say;
}

const grown = (opts) => {
  const st = calm(opts), me = ready(st, 0, 60);
  me.disciples = []; me.recruitAt = 1e9;
  for (const s of st.settlements) if (s.f[0]) s.pop = s.cap = 150;
  const at = st.settlements[me.heart];
  ['tempel', 'statue', 'speicher', 'speicher', 'altar'].forEach((type, i) => { addBuilding(st, 0, type, at.x + 70 + i, at.y, { kraft: i === 0, hill: false }).done = 0; });
  st.time = 10;
  return { st, me, at };
};

test('incomeOf sagt genau voraus, was die Wirtschaft auszahlt (Netz, Bauten, Fülle, Freibrief)', () => {
  for (const epoch of ['stamm', 'mittel', 'neu']) {
    const { st, at } = grown({ epoch, doctrine: 'glut' });
    Object.assign(at, { bounty: 1e9, bountyBy: 0 });
    if (epoch === 'mittel') st.settlements.find((s) => s.lord).lord.favour[0] = 90;
    econTick(st, 0.5);
    const say = compare(st, 0);
    assert.ok(say.offerings > 1 && say.influence > 0.3 && say.followers > 0, JSON.stringify(say));
    compare(st, 1);
  }
});

test('incomeOf kennt Händler, Verführer, Pakte der Waage und Abfall', () => {
  const { st, me, at } = grown({ doctrine: 'waage' });
  const plain = compare(st, 0);
  addDisciple(st, me, 'haendler').sid = at.id;
  const trader = compare(st, 0);
  assert.ok(near(trader.offerings - plain.offerings, 0.5, 0.05));
  makePact(st, 0, 2);
  assert.ok(compare(st, 0).offerings > trader.offerings + 0.3);
  // Ein fremder Verführer zieht Anhänger ab
  const foe = st.cults[1];
  foe.recruitAt = 1e9;
  addDisciple(st, foe, 'verfuehrer').sid = at.id;
  assert.ok(compare(st, 0).followers < trader.followers);
  // Ohne Glauben laufen sie davon
  for (const s of st.settlements) if (s.f[0]) { s.faith[0] = 5; s.heresy = {}; }
  assert.ok(compare(st, 0).followers < 0);
  me.alive = false;
  assert.deepEqual(incomeOf(st, 0), { offerings: 0, influence: 0, followers: 0 });
});

test('incomeOf ändert den Zustand nicht', () => {
  const { st } = grown({}), before = JSON.stringify(st);
  incomeOf(st, 0);
  assert.equal(JSON.stringify(st), before);
});
