import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { step, econTick } from '../src/core/sim.js';
import { canPreachAt } from '../src/core/actions.js';
import { makePact, hasPact, tickDiplomacy } from '../src/core/diplomacy.js';

const run = (st, sec) => { for (let i = 0; i < sec * 30; i++) step(st); };

test('Schwierigkeit bestimmt die Zahl der Rivalen', () => {
  assert.equal(newGame({ seed: 1, difficulty: 'leicht' }).cults.length, 3);
  assert.equal(newGame({ seed: 1, difficulty: 'normal' }).cults.length, 4);
  assert.equal(newGame({ seed: 1, difficulty: 'schwer' }).cults.length, 5);
});

test('KI-Kulte wachsen, bauen und bleiben im gültigen Zustand', () => {
  const st = newGame({ seed: 31 });
  run(st, 240);
  for (const c of st.cults.filter((o) => !o.isPlayer && o.alive)) {
    assert.ok(c.followers > 20, `${c.personality}: ${c.followers.toFixed(0)}`);
    assert.ok(Number.isFinite(c.offerings) && Number.isFinite(c.influence));
  }
  assert.ok(st.buildings.some((b) => b.cid !== 0), 'KI hat gebaut');
});

test('Pakt verbietet Predigten in der Hochburg des Partners', () => {
  const st = newGame({ seed: 32 });
  const home = st.settlements.find((s) => s.f[1] > 0);
  home.f[1] = 30;
  assert.ok(canPreachAt(st, 0, home.id));
  makePact(st, 0, 1);
  assert.ok(hasPact(st, 0, 1));
  assert.equal(canPreachAt(st, 0, home.id), false);
});

test('Geplanter Verrat bricht den Pakt', () => {
  const st = newGame({ seed: 33 });
  makePact(st, 0, 1);
  st.cults[1].ai.betray = { target: 0, at: st.time + 1 };
  st.time += 2;
  tickDiplomacy(st);
  assert.equal(hasPact(st, 0, 1), false);
  assert.equal(st.cults[1].ai.grudge, 0);
});

test('Ketzerei spaltet eine schwache große Gemeinde ab', () => {
  const st = newGame({ seed: 34 });
  const s = st.settlements[st.startSettlement];
  s.pop = 200; s.cap = 200; s.f[0] = 80; s.faith[0] = 10;
  const n = st.cults.length;
  for (let i = 0; i < 60; i++) { s.faith[0] = 10; econTick(st, 0.5); }
  assert.equal(st.cults.length, n + 1);
  const splinter = st.cults[n];
  assert.ok(s.f[splinter.id] > 20);
  run(st, 30);   // Splitterkult wird von der KI gesteuert, ohne Fehler
});
