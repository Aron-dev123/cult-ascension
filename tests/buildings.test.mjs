import { test } from 'node:test';
import { dealFor } from '../src/core/buildings.js';
import { removeThrone } from '../src/core/rise.js';
import { addDisciple } from '../src/core/disciples.js';
import assert from 'node:assert/strict';
import { newGame, unaffiliated } from '../src/core/state.js';
import { econTick } from '../src/core/sim.js';
import { build, canBuild, upgrade, coverage, siteInfo } from '../src/core/buildings.js';
import { terrainAt, T } from '../src/core/world.js';

// Sucht einen gültigen Bauplatz nahe dem Startort.
function spotNear(st, s, dist = 80) {
  for (let a = 0; a < Math.PI * 2; a += 0.2) {
    const x = s.x + Math.cos(a) * dist, y = s.y + Math.sin(a) * dist;
    if (siteInfo(st, x, y, 0).ok) return [x, y];
  }
  throw new Error('kein Bauplatz');
}

test('Bauen kostet Opfergaben und scheitert ohne genug', () => {
  const st = newGame({ seed: 11, doctrine: 'glut' });
  const s = st.settlements[st.startSettlement];
  const [x, y] = spotNear(st, s);
  st.cults[0].offerings = 100;
  assert.ok(build(st, 0, 'tempel', x, y));
  assert.equal(st.cults[0].offerings, 20);
  assert.equal(canBuild(st, 0, 'tempel', x + 200, y).ok, false);
});

test('Nicht auf Wasser, nicht ohne eigene Anhänger in der Nähe', () => {
  const st = newGame({ seed: 12 });
  st.cults[0].offerings = 999;
  let water = null;
  for (let x = 20; x < 3000 && !water; x += 40) if (terrainAt(st.seed, x, 20) === T.WATER) water = [x, 20];
  assert.equal(canBuild(st, 0, 'altar', ...water).ok, false);
  const far = st.settlements.reduce((a, b) => {
    const s0 = st.settlements[st.startSettlement];
    return Math.hypot(b.x - s0.x, b.y - s0.y) > Math.hypot(a.x - s0.x, a.y - s0.y) ? b : a;
  });
  assert.equal(siteInfo(st, far.x + 70, far.y, 0).reason, 'Keine eigenen Anhänger in der Nähe');
});

test('Tempel bekehrt Ungebundene schneller als ohne', () => {
  const mk = (withTemple) => {
    const st = newGame({ seed: 13 });
    const s = st.settlements[st.startSettlement];
    st.wanderers.length = 0;
    st.cults[0].offerings = 100;
    if (withTemple) build(st, 0, 'tempel', ...spotNear(st, s, 60)).done = 0;
    for (let i = 0; i < 240; i++) econTick(st, 0.5);
    return s.f[0];
  };
  const without = mk(false), withT = mk(true);
  assert.ok(withT > without * 1.2, `mit ${withT.toFixed(1)} vs ohne ${without.toFixed(1)}`);
});

test('Ausstattung und Kraftort verstärken die Wirkung', () => {
  const st = newGame({ seed: 14 });
  const s = st.settlements[st.startSettlement];
  st.cults[0].offerings = 999;
  const b = build(st, 0, 'altar', ...spotNear(st, s, 60));
  assert.equal(coverage(st)[s.id][0], undefined, 'im Bau wirkt noch nichts');
  assert.equal(upgrade(st, 0, b), false, 'im Bau kein Ausbau');
  b.done = 0;
  const w0 = coverage(st)[s.id][0].altar;
  assert.ok(upgrade(st, 0, b));
  const w1 = coverage(st)[s.id][0].altar;
  assert.ok(w1 > w0 * 1.4);
  b.kraft = true;
  assert.ok(coverage(st)[s.id][0].altar > w1 * 1.4);
  assert.ok(upgrade(st, 0, b));
  assert.equal(upgrade(st, 0, b), false, 'höchste Stufe erreicht');
});

test('Statue bringt Einfluss', () => {
  const run = (withStatue) => {
    const st = newGame({ seed: 15 });
    const s = st.settlements[st.startSettlement];
    st.cults[0].offerings = 100;
    st.cults[0].unlocked.buildings.push('statue');
    if (withStatue) build(st, 0, 'statue', ...spotNear(st, s, 60)).done = 0;
    const i0 = st.cults[0].influence;
    for (let i = 0; i < 60; i++) econTick(st, 0.5);
    return st.cults[0].influence - i0;
  };
  assert.ok(run(true) > run(false) + 5);
});

test('Eigene Ruine mit „Heilende Narben": günstiger Platz wird gefunden und ist bezahlbar', () => {
  const st = newGame({ seed: 11, doctrine: 'glut', blessings: ['narben'] }), me = st.cults[0], s = st.settlements[st.startSettlement];
  const [x, y] = spotNear(st, s);
  assert.equal(dealFor(st, 0, 'tempel'), null);
  st.scars.push({ kind: 'ruin', x, y, type: 'tempel', cid: 0, level: 0, t: 0, until: 999 });
  me.offerings = 50;
  const deal = dealFor(st, 0, 'tempel');
  assert.ok(deal.cost <= 50);
  assert.ok(canBuild(st, 0, 'tempel', deal.x, deal.y).ok);
});

test('Fällt der alte Thron weg, begleitet seine Wache wieder den Anführer', () => {
  const st = newGame({ seed: 11 }), me = st.cults[0], d = addDisciple(st, me, 'waechter', 'Probe');
  st.buildings.push({ id: 5000, cid: 0, type: 'thron', x: 900, y: 900, level: 0, done: 0 });
  d.bid = 5000;
  removeThrone(st, 0);
  assert.equal(d.bid, null);
});
