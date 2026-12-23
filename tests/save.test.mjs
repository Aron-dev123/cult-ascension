import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { serialize, deserialize, saveGame, loadGame, clearSave, claimLegacy } from '../src/core/save.js';

import { emptyMeta } from '../src/core/meta.js';
import { memory } from './helfer/spiel.mjs';
import { randomCommand } from './helfer/zufall.mjs';

const run = (st, sec) => { for (let i = 0; i < sec * 30; i++) step(st); };

test('Gespeicherter Stand läuft genauso weiter wie der Original-Stand', () => {
  const a = newGame({ seed: 51, epoch: 'mittel' });
  run(a, 120);
  const b = deserialize(serialize(a));
  run(a, 120); run(b, 120);
  assert.equal(serialize(a), serialize(b));
});

test('Speicher mit Fehlern bricht das Spiel nicht', () => {
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.equal(saveGame(newGame({ seed: 1 }), broken), false);
  assert.equal(loadGame(broken), null);
  clearSave(broken);
});

test('Speichern, Laden, Löschen', () => {
  const mem = memory();
  const st = newGame({ seed: 52 });
  assert.ok(saveGame(st, mem));
  assert.equal(loadGame(mem).seed, 52);
  clearSave(mem);
  assert.equal(loadGame(mem), null);
  mem.setItem('cult-ascension-save', '{"version":99}');
  assert.equal(loadGame(mem), null);
});

test('Zehn Minuten mit allen Systemen: Laden mitten im Spiel ändert nichts am Verlauf', () => {
  for (const epoch of ['stamm', 'mittel', 'neu']) {
    const a = newGame({ seed: 77, epoch, difficulty: 'schwer', omens: ['unruhe', 'naechte'], doctrine: 'waage' });
    for (const c of a.cults) { c.offerings = c.influence = 800; c.tier = 2; }
    const play = (st, dice, sec) => { for (let i = 0; i < sec * 30; i++) { if (i % 20 === 0) for (const c of st.cults) if (c.alive) randomCommand(st, c.id, dice); step(st); st.fx.length = 0; } };
    const da = { rng: 5 };
    play(a, da, 200);
    let b = deserialize(serialize(a));
    const db = { ...da };
    for (let part = 0; part < 4; part++) {
      play(a, da, 100); play(b, db, 100);
      assert.equal(serialize(a), serialize(b), `${epoch}, Abschnitt ${part}`);
      b = deserialize(serialize(b));
    }
    assert.ok(a.time > 599 || a.outcome);
  }
});

test('Alter Spielstand (Version 1) wird einmalig in Reliquien umgerechnet', () => {
  const mem = memory();
  const old = { version: 1, seed: 5, epoch: 'stamm', time: 900, settlements: [], buildings: [], relicsAwarded: 5,
    cults: [{ leader: { x: 0, y: 0 }, followers: 300, tier: 2, stats: { gods: 1, converted: 5 } }] };
  mem.setItem('cult-ascension-save', JSON.stringify(old));
  assert.deepEqual(loadGame(mem), { legacy: true, relics: 45 });
  const meta = emptyMeta();
  assert.equal(claimLegacy(meta, mem), 45);
  assert.equal(meta.relics, 45);
  assert.equal(claimLegacy(meta, mem), 0);
  delete old.cults[0].stats;
  mem.setItem('cult-ascension-save', JSON.stringify(old));
  assert.equal(loadGame(mem).relics, 30);
  for (const junk of ['null', '5', '[]', '{"version":2}', '{"version":1}', '{{']) { mem.setItem('cult-ascension-save', junk); assert.equal(loadGame(mem), null, junk); }
});
