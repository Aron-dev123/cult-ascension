import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, unaffiliated, followersOf } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { commandPreach, doPreach } from '../src/core/actions.js';

const run = (state, seconds, fn) => { for (let i = 0; i < seconds * 30; i++) { fn?.(state); step(state); } };

test('Karte ist mit gleichem Seed identisch', () => {
  const a = newGame({ seed: 7 }), b = newGame({ seed: 7 });
  assert.deepEqual(a.settlements.map((s) => [s.x, s.y, s.name]), b.settlements.map((s) => [s.x, s.y, s.name]));
  assert.equal(a.settlements.length, 24);
  assert.equal(a.kraftorte.length, 6);
});

test('Predigen bekehrt Ungebundene und erhöht den Glauben', () => {
  const st = newGame({ seed: 1 });
  const s = st.settlements[st.startSettlement];
  const free = unaffiliated(s), faith = s.faith[0];
  const gained = doPreach(st, 0, s);
  assert.ok(gained >= 1);
  assert.ok(unaffiliated(s) < free);
  assert.ok(s.faith[0] > faith);
});

test('Ermüdung schwächt wiederholtes Predigen', () => {
  const st = newGame({ seed: 2 });
  const s = st.settlements[st.startSettlement];
  s.pop = 200; s.cap = 200;
  const g1 = doPreach(st, 0, s), g2 = doPreach(st, 0, s);
  assert.ok(g2 < g1);
});

test('Anführer läuft hin und predigt', () => {
  const st = newGame({ seed: 3 });
  const target = st.settlements.find((s) => s.id !== st.startSettlement);
  commandPreach(st, 0, target.id);
  run(st, 40);
  assert.ok((target.f[0] || 0) >= 1, 'Anhänger am Zielort');
});

test('Wanderer werden im Vorbeigehen bekehrt', () => {
  const st = newGame({ seed: 4 });
  run(st, 20);
  const w = st.wanderers.find((o) => o.cid === null);
  assert.ok(w, 'es gibt Wanderer');
  const L = st.cults[0].leader;
  L.x = w.x; L.y = w.y;
  step(st);
  assert.equal(w.cid, 0);
});

test('Lange Simulation bleibt stabil (keine negativen Werte, keine NaN)', () => {
  const st = newGame({ seed: 5 });
  let k = 0;
  run(st, 600, (s) => {
    const L = s.cults[0].leader;
    if (!L.task) commandPreach(s, 0, s.settlements[k++ % s.settlements.length].id);
  });
  for (const s of st.settlements) {
    assert.ok(Number.isFinite(s.pop) && s.pop > 0);
    assert.ok(unaffiliated(s) >= 0);
    for (const k2 in s.f) assert.ok(s.f[k2] >= 0 && Number.isFinite(s.f[k2]));
    for (const k2 in s.faith) assert.ok(s.faith[k2] >= 0 && s.faith[k2] <= 100);
  }
  assert.ok(followersOf(st, 0) > 40, `nach 10 min ${followersOf(st, 0).toFixed(0)} Anhänger`);
});

test('Viele Seeds erzeugen spielbare Karten', () => {
  for (let seed = 100; seed < 160; seed++) {
    const st = newGame({ seed });
    assert.ok(st.settlements.length >= 20, `Seed ${seed}: ${st.settlements.length} Orte`);
    assert.ok(st.settlements[st.startSettlement].f[0] > 0);
  }
});

test('Schwacher Glaube lässt Anhänger abfallen', () => {
  const st = newGame({ seed: 6 });
  const s = st.settlements[st.startSettlement];
  s.f[0] = 30; s.faith[0] = 5;
  step(st);
  for (let i = 0; i < 30 * 10; i++) step(st);
  assert.ok(s.f[0] < 30, `noch ${s.f[0].toFixed(1)}`);
});
