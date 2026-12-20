import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { serialize, deserialize, saveGame, loadGame, clearSave } from '../src/core/save.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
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
