// Regeltexte: Platzhalter werden in jeder Epoche gefüllt, interne Namen kommen nie bis zum Spieler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPOCHS, EPOCH_IDS, named, anyName } from '../src/core/data/epochs.js';
import { DOCTRINES, COMMANDMENTS } from '../src/core/data/doctrines.js';
import { TRAITS } from '../src/core/data/traits.js';
import { BLESSINGS, OMENS, TRIALS } from '../src/core/data/trials.js';

const INTERN = /[{}]|undefined|NaN|\b(Zorn|Zwietracht|Wegbruch|Warte|Ungebunden\w*|Gaben|Spenden)\b|\/s\b/;

test('Lehren, Gebote und Begabungen nennen Gebäude und Wunder beim Namen der Epoche', () => {
  for (const e of EPOCH_IDS) {
    const texts = [...Object.values(DOCTRINES).flatMap((d) => [d.rule, d.drawback, d.move.desc]), ...Object.values(COMMANDMENTS).map((g) => g.desc), ...Object.values(TRAITS).map((t) => t.desc)];
    for (const t of texts) assert.doesNotMatch(named(t, e), INTERN);
    for (const b of [...Object.values(EPOCHS[e].buildings), ...Object.values(EPOCHS[e].powers)]) assert.doesNotMatch(b.desc, INTERN);
  }
  assert.match(named(DOCTRINES.glut.rule, 'neu'), /Blackout kostet 30/);
  assert.match(named(COMMANDMENTS.wachen.desc, 'mittel'), /einmal das Himmelsfeuer/);
  assert.match(named(DOCTRINES.weg.drawback, 'stamm'), /^Steinkreise bekehren/);
});

test('Segen, Omen und Prüfungen gelten für jede Epoche und nennen alle drei Namen', () => {
  for (const o of [...Object.values(BLESSINGS), ...Object.values(OMENS), ...Object.values(TRIALS)]) assert.doesNotMatch(o.desc, INTERN);
  assert.equal(anyName('tempel'), 'Steinkreis, Tempel oder Versammlungshalle');
});
