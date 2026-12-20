import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { emptyMeta, buyBlessing, awardRelics, relicsFor, loadMeta, saveMeta } from '../src/core/meta.js';

test('Reliquien: einmal pro Durchlauf, nach Anhängern, Stufe und Siegen', () => {
  const st = newGame({ seed: 3 });
  const me = st.cults[0];
  me.followers = 400; me.tier = 2; me.stats.gods = 1;
  assert.equal(relicsFor(me), 20 + 20 + 15);
  const meta = emptyMeta();
  assert.equal(awardRelics(st, meta), 55);
  assert.equal(awardRelics(st, meta), 0);
  assert.equal(meta.relics, 55);
  me.tier = 3;   // Sieg, Weiterspielen, später Ende: nur der Zuwachs zählt
  assert.equal(awardRelics(st, meta), 10);
  assert.equal(meta.relics, 65);
});

test('Segen kaufen und im neuen Spiel anwenden', () => {
  const meta = { relics: 100, owned: [] };
  assert.ok(buyBlessing(meta, 'funke'));
  assert.equal(buyBlessing(meta, 'funke'), false);
  assert.equal(buyBlessing(meta, 'stimme'), false);
  assert.equal(meta.relics, 40);
  const base = newGame({ seed: 4 }).cults[0];
  const st = newGame({ seed: 4, blessings: ['funke', 'gaben', 'stimme', 'ruf'] });
  const me = st.cults[0];
  assert.equal(me.lives, base.lives + 1);
  assert.equal(me.offerings, base.offerings + 30);
  assert.equal(me.preachMult, 1.1);
  assert.equal(me.influenceMult, 1.15);
});

test('Defekter Meta-Speicher ergibt leeren Stand', () => {
  const bad = { getItem: () => '{kaputt', setItem() { throw new Error('voll'); } };
  assert.deepEqual(loadMeta(bad), emptyMeta());
  assert.equal(saveMeta(emptyMeta(), bad), false);
});
