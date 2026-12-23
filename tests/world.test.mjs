import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, startChoices, CULT_COLORS } from '../src/core/state.js';
import { isWater, roadPoint } from '../src/core/world.js';
import { dayPhase, nightness, isNight, DAY_LENGTH, untilMorning, tickClock } from '../src/core/clock.js';
import { calm, run } from './helfer/spiel.mjs';

test('Seed 4242: Karte ist dieselbe wie vor dem Umbau', () => {
  for (const epoch of ['stamm', 'mittel', 'neu']) {
    const st = newGame({ seed: 4242, epoch });
    const head = st.settlements.slice(0, 6).map((s) => [+s.x.toFixed(4), +s.y.toFixed(4), s.size, s.pop, s.cap]);
    assert.deepEqual(head, [[1623.3042, 915.5272, 2, 120, 170], [940.0005, 865.5789, 0, 23, 32], [2110.3869, 2171.7593, 1, 90, 120],
      [2163.1724, 2450.0448, 0, 31, 40], [673.8973, 769.9306, 0, 20, 26], [1478.6352, 2618.0107, 0, 18, 26]]);
    const sum = st.settlements.reduce((a, s) => a + s.x * 3 + s.y * 7 + s.pop * 11 + s.cap * 13 + s.size, 0);
    assert.equal(sum.toFixed(3), '413259.385');
    assert.deepEqual(st.kraftorte.slice(0, 2).map((k) => [+k.x.toFixed(4), +k.y.toFixed(4)]), [[314.5137, 2728.3175], [876.9913, 2660.2666]]);
    assert.equal(st.startSettlement, 18);
  }
  assert.deepEqual(newGame({ seed: 4242, epoch: 'mittel' }).settlements.slice(0, 3).map((s) => s.name), ['Waldbach', 'Felsenau', 'Hohenenhausen']);
});

test('Alle Orte sind über Straßen verbunden, Wasser wird überbrückt', () => {
  let bridges = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const st = newGame({ seed });
    const seen = new Set([0]), todo = [0];
    while (todo.length) { const id = todo.pop(); for (const r of st.roads) for (const n of r.a === id ? [r.b] : r.b === id ? [r.a] : []) if (!seen.has(n)) { seen.add(n); todo.push(n); } }
    assert.equal(seen.size, st.settlements.length, `Seed ${seed}`);
    for (const r of st.roads) {
      let wet = 0;
      for (let t = 0.1; t < 0.95; t += 0.05) { const p = roadPoint(r, t); if (isWater(seed, p.x, p.y)) wet++; }
      if (wet > 1) assert.ok(r.bridge);
      if (r.bridge) bridges++;
    }
    assert.deepEqual(st.roads.map((r) => r.id), st.roads.map((_, i) => i));
  }
  assert.ok(bridges > 0);
});

test('newGame: Angaben zum Kult, Lehre, Omen und Startort; Unsinn fällt auf Vorgaben zurück', () => {
  const [, second] = startChoices({ seed: 9 });
  const st = newGame({ seed: 9, doctrine: 'waage', omens: ['karg', 'kalt', 'unruhe', 'quatsch'], daily: true, startSid: second.sid,
    cult: { name: '  Kult der Socke ', god: 'die Linke Socke', leaderName: 'Berta', color: CULT_COLORS[2], sigil: { shape: 2, rays: 5 } } });
  const me = st.cults[0];
  assert.equal(me.name, 'Kult der Socke');
  assert.equal(me.leaderName, 'Berta');
  assert.equal(me.sigil.shape, 2);
  assert.equal(typeof me.sigil.rot, 'number');
  assert.equal(me.doctrine, 'waage');
  assert.deepEqual(st.omens, ['karg', 'kalt']);
  assert.equal(st.startSettlement, second.sid);
  assert.equal(me.heart, second.sid);
  assert.equal(new Set(st.cults.map((c) => c.color)).size, st.cults.length, 'jede Farbe nur einmal');
  const odd = newGame({ seed: 9, epoch: 'xx', difficulty: 'yy', doctrine: 'zz', startSid: 999, cult: { name: 5 } });
  assert.equal(odd.epoch, 'stamm');
  assert.equal(odd.cults[0].doctrine, 'wurzel');
  assert.equal(odd.cults.length, 4);
});

test('Uhr: Nacht kommt und geht, Omen verlängert sie, Finsternis verdunkelt den Mittag', () => {
  const st = calm();
  assert.equal(isNight(st), false);
  const nightTime = (omens) => { const s = calm({ omens }); let n = 0; for (let i = 0; i < DAY_LENGTH * 60; i++) { const before = s.phase; tickClock(s, 0.1); if (s.phase < before) break; if (isNight(s)) n += 0.1; } return n; };
  const normal = nightTime([]), long = nightTime(['naechte']);
  assert.ok(normal > 90 && normal < 130, `${normal}`);
  assert.ok(Math.abs(long / normal - 2) < 0.05);
  st.phase = 0.25; st.time = 100; st.eclipseFrom = 80; st.eclipse = 125;
  assert.equal(nightness(st), 1);
  assert.ok(isNight(st));
  st.eclipse = 0;
  const left = untilMorning(st);
  run(st, Math.ceil(left) + 1);
  assert.ok(dayPhase(st) < 0.05, `Morgen erreicht: ${dayPhase(st)}`);
});
