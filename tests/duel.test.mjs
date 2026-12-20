import { test } from 'node:test';
import { DUEL } from '../src/core/config.js';
import assert from 'node:assert/strict';
import { newGame, followersOf } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { power, winChance, roundDamage, startDuel, playRound, finishDuel, killGod, canChallenge, declineChallenge } from '../src/core/duel.js';

function arena(seed = 41) {
  const st = newGame({ seed });
  const s = st.settlements[st.startSettlement];
  s.pop = 400; s.cap = 400; s.f[0] = 100;
  const r = st.settlements.find((o) => o.f[1] > 0);
  r.pop = 400; r.cap = 400; r.f[1] = 100;
  st.cults[0].tier = 2; st.cults[1].tier = 2; st.cults[1].lives = 0;
  st.cults[1].leader.x = st.cults[0].leader.x + 100; st.cults[1].leader.y = st.cults[0].leader.y;
  return { st, s, r };
}

test('Macht wächst mit Anhängern, Glaube und Stufe', () => {
  const { st } = arena();
  const p0 = power(st, st.cults[0]);
  st.cults[0].tier = 3;
  assert.ok(power(st, st.cults[0]) > p0 * 1.4);
});

test('Schere-Stein-Papier: Schlag > Zeichen > Schild > Schlag', () => {
  assert.equal(roundDamage(10, 10, 'schlag', 'zeichen')[2], 'sieg');
  assert.equal(roundDamage(10, 10, 'zeichen', 'schild')[2], 'sieg');
  assert.equal(roundDamage(10, 10, 'schild', 'schlag')[2], 'sieg');
  assert.equal(roundDamage(10, 10, 'schlag', 'schild')[2], 'niederlage');
  assert.ok(winChance(30, 10) > 0.75 && winChance(10, 30) < 0.25);
});

test('Duell nur ab Halbgott, in Reichweite, ohne Pakt und nicht erschöpft', () => {
  const { st } = arena();
  assert.ok(canChallenge(st, 0, 1).ok);
  st.cults[1].tier = 1;
  assert.equal(canChallenge(st, 0, 1).ok, false);
  st.cults[1].tier = 2;
  st.cults[0].duelReady = st.time + 10;
  assert.equal(canChallenge(st, 0, 1).ok, false);
  st.cults[0].duelReady = 0;
  st.cults[1].leader.x += 1000;
  assert.equal(canChallenge(st, 0, 1).reason, 'Zu weit entfernt');
});

test('Sieg über Rivalen ohne Seelenfunken: Tod, Anteil der Anhänger und Gebäude gehen an dich', () => {
  const { st, r } = arena();
  st.buildings.push({ id: 99, cid: 1, type: 'statue', x: r.x + 80, y: r.y, level: 1, kraft: false, hill: false });
  const f1 = followersOf(st, 1), f0 = followersOf(st, 0);
  killGod(st, 0, 1);
  assert.equal(st.cults[1].alive, false);
  assert.ok(Math.abs(followersOf(st, 0) - (f0 + f1 * DUEL.takeover)) < 0.01);
  assert.equal(st.buildings[0].cid, 0);
  assert.equal(st.buildings[0].level, 0);
});

test('Dein Tod: Seelenfunke weg, Stufe sinkt, Wiedergeburt nach 20 s, am Ende Niederlage', () => {
  const { st } = arena();
  const f0 = followersOf(st, 0);
  killGod(st, 1, 0);
  const me = st.cults[0];
  assert.equal(me.lives, 1);
  assert.equal(me.tier, 1);
  assert.ok(Math.abs(followersOf(st, 0) - f0 * 0.35) < 0.01);
  assert.ok(me.leader.dead > 0);
  for (let i = 0; i < 30 * 21; i++) step(st);
  assert.ok(me.leader.dead <= 0, 'wiedergeboren');
  killGod(st, 1, 0); killGod(st, 1, 0);
  assert.equal(st.outcome, 'lose');
});

test('Duell-Runden laufen bis zum Ende und lösen den Ausgang aus', () => {
  const { st } = arena();
  st.cults[0].tier = 3;
  startDuel(st, 0, 1);
  st.duel.tell = { real: 'schlag', shown: 'schlag' };
  let guard = 0;
  while (!st.duel.over && guard++ < 20) playRound(st, st.duel.tell.real === 'schlag' ? 'schild' : st.duel.tell.real === 'schild' ? 'zeichen' : 'schlag');
  assert.ok(st.duel.over);
  const w = finishDuel(st);
  assert.equal(w, 0);
  assert.equal(st.duel, null);
});

test('Ablehnen kostet Glauben', () => {
  const { st, s } = arena();
  s.faith[0] = 60;
  st.challenge = { from: 1, until: st.time + 10 };
  declineChallenge(st);
  assert.equal(s.faith[0], 45);
  assert.equal(st.challenge, null);
});

test('KI mit Seelenfunken fällt nur und kehrt zurück', () => {
  const { st } = arena();
  st.cults[1].lives = 1;
  killGod(st, 0, 1);
  assert.equal(st.cults[1].alive, true);
  assert.equal(st.cults[1].lives, 0);
  assert.ok(st.cults[1].leader.dead > 0);
  for (let i = 0; i < 30 * 21; i++) step(st);
  assert.ok(st.cults[1].leader.dead <= 0);
});
