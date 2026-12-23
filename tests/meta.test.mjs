import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { emptyMeta, buyBlessing, awardRelics, relicsFor, loadMeta, saveMeta, equipBlessing, unequipBlessing, unlockedDoctrines, doctrineTrial, finishRun, dailyProphecy, BLESSINGS, TRIALS } from '../src/core/meta.js';
import { killGod } from '../src/core/duel.js';
import { memory } from './helfer/spiel.mjs';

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

test('Alter Meta-Stand: Segen bleiben und werden gleich angelegt', () => {
  const mem = memory();
  mem.setItem('cult-ascension-meta', '{"relics":12.7,"owned":["funke","gaben","weg?"],"tipsOff":true}');
  const m = loadMeta(mem);
  assert.deepEqual([m.relics, m.owned, m.equipped, m.tipsOff], [12, ['funke', 'gaben'], ['funke', 'gaben'], true]);
  assert.deepEqual([m.trials, m.hall, m.wins], [[], [], {}]);
  assert.ok(saveMeta(m, mem));
  assert.deepEqual(loadMeta(mem), m);
});

test('Höchstens vier Segen zugleich; Ablegen macht Platz', () => {
  const m = { ...emptyMeta(), relics: 9999 };
  for (const id of ['funke', 'gaben', 'stimme', 'ruf', 'narben']) assert.ok(buyBlessing(m, id));
  assert.equal(m.equipped.length, 4);
  assert.match(equipBlessing(m, 'narben').reason, /4/);
  assert.equal(equipBlessing(m, 'deuter').ok, false);
  unequipBlessing(m, 'gaben');
  assert.ok(equipBlessing(m, 'narben').ok);
  assert.equal(Object.keys(BLESSINGS).length, 14);
  assert.equal(newGame({ seed: 1, blessings: Object.keys(BLESSINGS) }).cults[0].blessings.length, 4);
});

test('Prüfungen: einmalig, schalten Lehren frei; Omen erhöhen Reliquien; Buch der Götter', () => {
  assert.ok(Object.keys(TRIALS).length >= 12);
  const m = emptyMeta();
  assert.deepEqual(unlockedDoctrines(m), ['wurzel', 'glut', 'weg']);
  const st = newGame({ seed: 3, omens: ['karg', 'kalt'], epoch: 'mittel' }), me = st.cults[0];
  me.followers = 400; me.tier = 3; st.won = true; st.wonAt = 1500; me.stats.maxNet = 9; me.stats.pacts = 3;
  const r = finishRun(st, m);
  assert.equal(r.relics, 75, '(20 + 30) × 1,5');
  assert.equal(m.relics, r.total);
  assert.ok(r.trials.some((t) => t.id === 'netz' && t.unlocks === 'fest'));
  assert.deepEqual(unlockedDoctrines(m), ['wurzel', 'glut', 'weg', 'fest', 'waage']);
  assert.equal(m.hall.length, 1);
  assert.equal(m.hall[0].doctrine, 'wurzel');
  assert.deepEqual(finishRun(st, m), { relics: 0, trials: [], total: 0 });
  assert.equal(m.hall.length, 1);
  assert.equal(doctrineTrial('schleier'), 'wehr');
});

test('Tagesweissagung ist am selben Tag gleich und spielbar', () => {
  const a = dailyProphecy(new Date(2026, 11, 24)), b = dailyProphecy(new Date(2026, 11, 24, 23)), c = dailyProphecy(new Date(2026, 11, 25));
  assert.deepEqual(a, b);
  assert.notEqual(a.seed, c.seed);
  const st = newGame(a);
  assert.ok(st.daily && st.omens.length >= 1 && st.omens.length <= 2);
});

test('Segen „wiederkehr" erhält die Stufe', () => {
  const st = newGame({ seed: 4, blessings: ['wiederkehr'] });
  st.cults[0].tier = 2;
  killGod(st, 1, 0);
  assert.equal(st.cults[0].tier, 2);
});
