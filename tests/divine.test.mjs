import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startDuel, duelMove, playRound, autoDuel, fightRound } from '../src/core/duel.js';
import { DOCTRINE_IDS } from '../src/core/data/doctrines.js';
import { calm, own, near } from './helfer/spiel.mjs';

// Zwei gleich starke Halbgötter nebeneinander; der Gegner nutzt keinen göttlichen Zug.
function arena(doctrine, foeDoctrine = 'glut') {
  const st = calm({ doctrine }), [a, b] = st.cults;
  own(st, st.settlements[a.heart], 0, 100, 60); own(st, st.settlements[b.heart], 1, 100, 60);
  a.tier = b.tier = 2; b.doctrine = foeDoctrine; b.lives = 1;
  b.leader.x = a.leader.x + 50; b.leader.y = a.leader.y;
  assert.ok(startDuel(st, 0, 1));
  st.duel.divine[1] = true;
  st.duel.tell = { real: 'schlag', shown: 'schlag', sure: false, divine: null };
  return st;
}
const tell = (st, real) => { st.duel.tell = { real, shown: real, sure: false, divine: null }; };

test('Göttlicher Zug geht nur einmal je Duell', () => {
  for (const id of DOCTRINE_IDS) {
    const st = arena(id);
    assert.ok(duelMove(st, 'goettlich').ok, id);
    assert.match(duelMove(st, 'goettlich').reason, /einmal/);
    assert.equal(playRound(st, 'goettlich'), null);
  }
  assert.equal(duelMove(calm(), 'schlag').ok, false);
  assert.equal(duelMove(arena('weg'), 'tanzen').ok, false);
});

test('Fels: diese und nächste Runde kein Schaden, danach wieder', () => {
  const st = arena('wurzel');
  duelMove(st, 'goettlich');
  assert.equal(st.duel.hp[0], 100);
  tell(st, 'schlag'); duelMove(st, 'zeichen');
  assert.equal(st.duel.hp[0], 100);
  tell(st, 'schlag'); duelMove(st, 'zeichen');
  assert.ok(st.duel.hp[0] < 80);
});

test('Flamme: doppelter Schaden, Schild hält sie auf', () => {
  let st = arena('glut'); tell(st, 'zeichen');
  duelMove(st, 'goettlich');
  assert.ok(near(st.duel.hp[1], 100 - 48));
  st = arena('glut'); tell(st, 'schild');
  duelMove(st, 'goettlich');
  assert.ok(near(st.duel.hp[1], 100) && st.duel.hp[0] < 80);
});

test('Ausweichen: nichts trifft, nächster Hinweis ist sicher wahr', () => {
  const st = arena('weg');
  duelMove(st, 'goettlich');
  assert.deepEqual([st.duel.hp[0], st.duel.hp[1]], [100, 100]);
  assert.ok(st.duel.tell.sure && st.duel.tell.shown === st.duel.tell.real);
});

test('Rausch: sicherer Treffer; Ausgleich mittelt; Trugbild kostet keine Runde und verrät die Wahrheit', () => {
  let st = arena('fest');
  const r = duelMove(st, 'goettlich');
  assert.equal(r.result, 'sieg');
  assert.ok(near(st.duel.hp[1], 76));
  st = arena('waage'); st.duel.hp = { 0: 20, 1: 90 };
  duelMove(st, 'goettlich');
  assert.deepEqual(st.duel.hp, { 0: 55, 1: 55 });
  st = arena('schleier');
  assert.equal(duelMove(st, 'goettlich').result, 'bereit');
  assert.equal(st.duel.round, 0);
  assert.equal(st.duel.tell.shown, st.duel.tell.real);
});

test('KI nutzt ihren göttlichen Zug höchstens einmal, Anzeige bleibt ein gültiger Zug', () => {
  let used = 0;
  for (let i = 0; i < 60; i++) {
    const st = arena('weg', DOCTRINE_IDS[i % 6]);
    st.rng = i * 7919; st.duel.divine[1] = false;
    let n = 0;
    while (!st.duel.over) {
      const r = playRound(st, ['schlag', 'schild', 'zeichen'][(i + st.duel.round) % 3]);
      assert.ok(['schlag', 'schild', 'zeichen'].includes(r.move) && ['schlag', 'schild', 'zeichen'].includes(r.other));
      assert.ok(r.da >= 0 && r.db >= 0 && ['sieg', 'niederlage', 'gleich'].includes(r.result));
      if (r.otherDivine) n++;
    }
    assert.ok(n <= 1);
    used += n;
  }
  assert.ok(used > 15, `${used} Einsätze`);
});

test('Beide göttlich zugleich ergibt nie ungültige Werte', () => {
  const ids = ['fels', 'flamme', 'ausweichen', 'rausch', 'ausgleich', null];
  for (const a of ids) for (const b of ids) for (const m of ['schlag', 'schild', 'zeichen']) for (const n of ['schlag', 'schild', 'zeichen']) {
    const d = { a: 0, b: 1, hp: { 0: 60, 1: 80 }, round: 0, rock: {} };
    fightRound(d, 10, 12, { move: m, divine: a }, { move: n, divine: b });
    for (const k of [0, 1]) assert.ok(Number.isFinite(d.hp[k]) && d.hp[k] >= 0 && d.hp[k] <= 100);
  }
});

test('KI-Duelle enden nach denselben Regeln', () => {
  let decided = 0;
  for (let i = 1; i < 40; i++) {
    const st = arena('weg'); st.duel = null; st.rng = i * 101;
    st.cults[0].duelReady = st.cults[1].duelReady = 0;
    st.cults[2].tier = 2; own(st, st.settlements[st.cults[2].heart], 2, 80, 60);
    Object.assign(st.cults[2].leader, { x: st.cults[1].leader.x, y: st.cults[1].leader.y });
    if (autoDuel(st, 1, 2) !== null) decided++;
  }
  assert.ok(decided > 20);
});
