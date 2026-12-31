// Regeltexte: Platzhalter werden in jeder Epoche gefüllt, interne Namen kommen nie bis zum Spieler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPOCHS, EPOCH_IDS, named, anyName } from '../src/core/data/epochs.js';
import { DOCTRINES, COMMANDMENTS } from '../src/core/data/doctrines.js';
import { TRAITS } from '../src/core/data/traits.js';
import { BLESSINGS, OMENS, TRIALS } from '../src/core/data/trials.js';
import { TIERS, RISE, HOLY, DUEL, FAITH } from '../src/core/config.js';
import { newGame } from '../src/core/state.js';
import { guidePage, defeatText } from '../src/ui/meta.js';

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
  assert.equal(named('{statue.plural}', null), 'Klangmasten, Standbilder oder Leuchtsäulen');
});

test('Die Anleitung nennt Schwellen, Niederlagen und jede Epochenregel, am Titelbild wie im Spiel', () => {
  for (const e of [null, ...EPOCH_IDS]) {
    const html = guidePage(e), text = html.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, INTERN);
    for (const n of [TIERS[1].at, TIERS[2].at, RISE.followers, RISE.places, HOLY.faith]) assert.match(text, new RegExp(`\\b${n}\\b`));
    for (const id of EPOCH_IDS) assert.ok(text.includes(EPOCHS[id].rule.short), `${id} fehlt`);
    assert.match(html, e ? /class="back" data-act="menu"/ : /class="back" data-act="title"/);
  }
  assert.match(guidePage('mittel'), /Hoher Stuhl/);
});

test('Jede Niederlage nennt Grund und Rat mit dem Wundernamen der Epoche', () => {
  for (const e of EPOCH_IDS) {
    const st = newGame({ epoch: e, seed: 7 }), P = EPOCHS[e].powers;
    for (const t of [...defeatText(st, 'rise', st.cults[1]), ...defeatText(st, 'duel', null), ...defeatText(st, 'empty', null)]) assert.doesNotMatch(t, INTERN);
    assert.ok(defeatText(st, 'rise', st.cults[1])[0].includes(st.cults[1].leaderName));
    assert.ok(defeatText(st, 'rise', st.cults[1])[1].includes(P.zorn.akk));
    assert.match(defeatText(st, 'duel', null)[1], new RegExp(`nur ${DUEL.declineFaith} Glaube`));
    assert.match(defeatText(st, 'empty', null)[1], new RegExp(`Glaube ${FAITH.defectBelow} .*${P.vision.name}`));
    for (const t of [EPOCHS[e].rule.desc, EPOCHS[e].rule.short, EPOCHS[e].rule.risk]) assert.doesNotMatch(t, INTERN);
  }
});
