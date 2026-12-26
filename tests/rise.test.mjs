import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RISE } from '../src/core/config.js';
import { riseClaim, riseStatus, canBuildThrone, buildThrone, canStartRise, startRise, throneOf, hitThrone } from '../src/core/rise.js';
import { addDisciple } from '../src/core/disciples.js';
import { usePower, powerCost } from '../src/core/powers.js';
import { killGod, declineChallenge, startDuel, finishDuel, canChallenge } from '../src/core/duel.js';
import { choose } from '../src/core/decisions.js';
import { hasPact, makePact, renouncePact, canPropose } from '../src/core/diplomacy.js';
import { isNight, longNight } from '../src/core/clock.js';
import { addCommandment } from '../src/core/doctrine.js';
import { calm, econ, run, ready, throne, rising, fxOf, near, own } from './helfer/spiel.mjs';

const away = (st) => { for (const c of st.cults.slice(1)) { c.leader.x = 50; c.leader.y = 50; c.leader.task = null; } };
const kraft = (st) => st.kraftorte[3];

test('Anspruch nennt, was fehlt; Thron nur auf Kraftort, mit Mitteln, einer je Kult', () => {
  const st = calm(), k = kraft(st);
  assert.match(canBuildThrone(st, 0, k.x, k.y).reason, /Halbgott/);
  const me = ready(st, 0);
  assert.ok(riseClaim(st, 0).ok);
  me.net = me.net.slice(0, 3);
  assert.equal(riseClaim(st, 0).reason, 'Orte im Pilgernetz: 3 von 4');
  ready(st, 0);
  me.followers = 400;
  assert.equal(riseClaim(st, 0).reason, 'Anhänger: 400 von 420');
  addCommandment(st, me, 'zaehlen');
  assert.ok(riseClaim(st, 0).ok);
  assert.match(canBuildThrone(st, 0, k.x + 400, k.y).reason, /Kraftort/);
  me.influence = 100;
  assert.equal(canBuildThrone(st, 0, k.x, k.y).reason, 'Zu wenig Einfluss');
  me.influence = 500; me.offerings = 500;
  assert.match(canStartRise(st, 0).reason, /Thron/);
  const b = buildThrone(st, 0, k.x + 20, k.y).building;
  assert.equal(me.influence, 380);
  assert.equal(me.offerings, 380, 'Lehre der Wurzel: 150 − 20 %');
  assert.match(canStartRise(st, 0).reason, /noch nicht bereit/);
  st.time += 21;
  me.leader.x = b.x + 300;
  assert.equal(canStartRise(st, 0).reason, 'Geh zu deinem Thron');
  me.leader.x = b.x; me.leader.y = b.y;
  assert.ok(startRise(st, 0).ok);
  assert.equal(startRise(st, 0).ok, false);
  assert.ok(fxOf(st, 'rise').length === 1);
});

test('Tempo: Hingabe ×0,6 bis ×1,4, Störer bremsen, ohne Wächter sinkt es, unter 60 % steht es', () => {
  const st = calm(), b = rising(st, 0), me = st.cults[0];
  away(st);
  const base = 100 / RISE.time;
  const rate = () => riseStatus(st, 0).rate;
  const faith = (f) => { for (const s of st.settlements) if (s.f[0]) s.faith[0] = f; };
  faith(95); assert.ok(near(rate(), 1.4 * base, 0.001));
  faith(20); assert.ok(near(rate(), 0.6 * base, 0.001));
  faith(65); assert.ok(near(rate(), 1 * base, 0.001));
  Object.assign(st.cults[1].leader, { x: b.x, y: b.y });
  assert.ok(near(rate(), 0.6 * base, 0.001));
  Object.assign(st.cults[2].leader, { x: b.x, y: b.y });
  Object.assign(st.cults[3].leader, { x: b.x, y: b.y });
  assert.ok(near(rate(), 0.6 ** 3 * base, 0.001), 'drei Störer bremsen stark, aber nie ganz');
  away(st);
  me.leader.x = b.x + 400;
  assert.ok(rate() < 0);
  const d = addDisciple(st, me, 'waechter'); d.bid = b.id;
  assert.ok(near(rate(), 0.8 * base, 0.001));
  assert.equal(riseStatus(st, 0).held, 'disciple');
  me.followers = 250;
  assert.ok(riseStatus(st, 0).stalled);
  assert.equal(rate(), 0);
});

test('Toter Anführer am Thron: Erhebung sinkt und erlischt schließlich', () => {
  const st = calm(), me = (rising(st, 0), st.cults[0]);
  away(st);
  me.rise.p = 60;
  killGod(st, 1, 0);
  assert.equal(me.rise.p, 25, 'verlorenes Duell kostet 35');
  assert.ok(me.leader.dead > 0);
  econ(st, 5);
  assert.equal(me.rise.held, null);
  assert.ok(me.rise.p < 25);
  me.rise.p = 0.01;
  econ(st, 1);
  assert.equal(me.rise, null);
  assert.equal(fxOf(st, 'riseEnd')[0].reason, 'verlassen');
  assert.ok(throneOf(st, 0), 'der Thron bleibt stehen');
});

test('Zorn trifft den Thron: −10, danach schwächer, er wird nie zerstört; ohne Erhebung nur Reparatur', () => {
  const st = calm(), b = rising(st, 0), foe = st.cults[1];
  st.cults[0].rise.p = 50;
  foe.tier = 2; foe.influence = 999; foe.leader.x = b.x; foe.leader.y = b.y;
  assert.ok(usePower(st, 1, 'zorn', b));
  assert.equal(st.cults[0].rise.p, 40);
  foe.cd = {};
  assert.equal(usePower(st, 1, 'zorn', b), false, 'der Thron bebt noch nach');
  st.time += 81;
  assert.ok(usePower(st, 1, 'zorn', b));
  assert.equal(st.cults[0].rise.p, 32);
  assert.ok(throneOf(st, 0));
  st.cults[0].rise = null;
  hitThrone(st, b, 1);
  assert.match(canStartRise(st, 0).reason, /noch nicht bereit/);
});

test('Drei Akte: Bund gegen dich, lange Nacht mit halben Wunderkosten', () => {
  const st = calm(), me = (rising(st, 0), st.cults[0]);
  away(st);
  me.rise.p = 32.9;
  econ(st, 1);
  assert.equal(me.rise.act, 1);
  assert.deepEqual(me.rise.bund, [1, 2, 3]);
  assert.ok(hasPact(st, 1, 2) && hasPact(st, 2, 3) && !hasPact(st, 0, 1));
  assert.match(canPropose(st, 0, 1).reason, /Bund/);
  assert.equal(longNight(st), false);
  me.rise.p = 65.9;
  run(st, 8);
  assert.equal(me.rise.act, 2);
  assert.ok(isNight(st), 'die Sonne ist weg');
  assert.equal(powerCost(st, 1, 'vision'), 15);
  me.rise.p = 50;
  econ(st, 1);
  assert.equal(me.rise.act, 2, 'Akte bleiben erreicht');
  assert.ok(st.wanderers.length > 0, 'Wanderer strömen herbei');
});

test('Lehre der Waage: Paktpartner bleiben dem Bund fern, bis der Pakt abläuft', () => {
  const st = calm({ doctrine: 'waage' }), me = (rising(st, 0), st.cults[0]);
  away(st);
  makePact(st, 0, 2);
  me.rise.p = 32.9;
  econ(st, 1);
  assert.deepEqual(me.rise.bund, [1, 3]);
  assert.ok(hasPact(st, 0, 2));
  me.pacts[2] = st.cults[2].pacts[0] = st.time + 1;
  econ(st, 3);
  assert.deepEqual(me.rise.bund.sort(), [1, 2, 3], 'danach gehört er dazu');
});

test('Rivale erhebt sich: Du kannst dem Bund beitreten und ihn wieder verlassen', () => {
  const st = calm(), c = (rising(st, 1), st.cults[1]);
  c.rise.p = 33;
  econ(st, 0.5);
  assert.equal(st.decision.kind, 'bund');
  assert.ok(choose(st, 'beitreten').ok);
  econ(st, 0.5);
  assert.ok(hasPact(st, 0, 2) && !hasPact(st, 0, 1));
  renouncePact(st, 0, 2);
  econ(st, 0.5);
  assert.equal(hasPact(st, 0, 2), false);
  c.rise.p = 0; c.leader.x = 9; c.leader.y = 9;
  econ(st, 40);
  assert.equal(c.rise, null);
  assert.equal(hasPact(st, 2, 3), false, 'der Bund löst sich auf');
});

test('Letztes Aufbegehren gegen dich: bei 90 steht alles, bis das Duell entschieden ist', () => {
  const st = calm(), me = (rising(st, 0), st.cults[0]);
  away(st);
  me.rise.p = 89.9; me.rise.act = 2;
  econ(st, 1);
  assert.ok(st.challenge.stand);
  const foe = st.challenge.from;
  econ(st, 5);
  assert.equal(me.rise.p, 90);
  assert.ok(canChallenge(st, 0, foe).ok, 'Entfernung und Stufe zählen nicht');
  const before = { ...st.challenge };
  declineChallenge(st);
  assert.equal(me.rise.p, 70);
  econ(st, 1);
  assert.equal(me.rise.stand, 2);
  // zweiter Weg: annehmen und gewinnen, dann Vollendung
  me.rise.stand = 1; me.rise.p = 90; me.rise.rival = before.from;
  st.challenge = null;
  assert.ok(startDuel(st, 0, foe));
  econ(st, 2);
  assert.equal(me.rise.p, 90, 'während des Duells wartet der Thron');
  st.duel.over = true; st.duel.winner = 0;
  finishDuel(st);
  for (const s of st.settlements) if (s.f[0]) s.faith[0] = 95;
  econ(st, 40);
  assert.equal(st.won, true);
  assert.equal(st.outcome, null, 'Weiterspielen ist erlaubt');
  assert.equal(me.tier, 3);
  assert.equal(fxOf(st, 'victory').length, 1);
  assert.equal(canStartRise(st, 1).reason, 'Es gibt schon einen Gott');
  run(st, 5);
});

test('Letzte Chance gegen einen Rivalen: Entscheidung drängt sich vor, Sieg wirft ihn zurück', () => {
  const st = calm(), c = (rising(st, 1), st.cults[1]);
  own(st, st.settlements[st.startSettlement], 0, 60);
  c.rise.act = 2; c.rise.p = 90;
  econ(st, 0.5);
  assert.equal(st.decision.kind, 'aufbegehren');
  assert.ok(choose(st, 'kampf').ok);
  assert.ok(st.duel?.stand);
  st.duel.over = true; st.duel.winner = 0;
  finishDuel(st);
  assert.equal(c.rise.p, 55);
  assert.equal(st.outcome, null);
});

test('Rivale vollendet: Niederlage mit Grund; Zusehen lässt einen anderen kämpfen', () => {
  const st = calm(), c = (rising(st, 1), st.cults[1]);
  c.rise.act = 2; c.rise.p = 90;
  own(st, st.settlements[st.startSettlement], 0, 60);
  econ(st, 0.5);
  assert.ok(choose(st, 'zusehen').ok);
  assert.equal(c.rise.stand, 2);
  c.leader.dead = 0; c.rise.p = 99.9; c.leader.x = throneOf(st, 1).x; c.leader.y = throneOf(st, 1).y;
  econ(st, 2);
  assert.equal(st.outcome, 'lose');
  assert.deepEqual([fxOf(st, 'defeat')[0].reason, fxOf(st, 'defeat')[0].cid], ['rise', 1]);
});

test('Erloschener Kult mit laufender Erhebung: alles endet sauber', () => {
  const st = calm(), c = (rising(st, 1), st.cults[1]);
  c.rise.p = 70; c.rise.peak = 70;
  econ(st, 0.5);
  assert.equal(st.decision?.kind, 'bund');
  st.time = 100;
  for (const s of st.settlements) delete s.f[1];
  econ(st, 1);
  assert.equal(c.alive, false);
  assert.equal(c.rise, null);
  assert.equal(throneOf(st, 1), null);
  assert.equal(st.decision, null, 'das Bündnisangebot verfällt');
  assert.equal(st.cults[0].stats.stopped, 1);
  run(st, 10);
  assert.equal(st.outcome, null);
});

test('Zwei Erhebungen zugleich sind ein Wettlauf; der Erste beendet den anderen', () => {
  const st = calm(), me = (rising(st, 0), st.cults[0]), c = (rising(st, 1), st.cults[1]);
  assert.notEqual(throneOf(st, 0).id, throneOf(st, 1).id);
  me.rise.p = c.rise.p = 40;
  econ(st, 1);
  assert.ok(me.rise.p > 40 && c.rise.p > 40);
  assert.deepEqual(me.rise.bund, [2, 3], 'wer selbst aufsteigt, tritt keinem Bund bei');
  assert.ok(!st.decision || st.decision.kind !== 'bund');
  me.rise.stand = 2; me.rise.p = 99.95;
  econ(st, 1);
  assert.equal(st.won, true);
  assert.equal(c.rise, null);
  assert.equal(fxOf(st, 'riseEnd').find((e) => e.cid === 1).reason, 'zu spät');
});

test('Neuer Thron lässt den alten zerfallen', () => {
  const st = calm();
  ready(st, 0);
  const a = throne(st, 0);
  const other = st.kraftorte.find((k) => Math.hypot(k.x - a.x, k.y - a.y) > 200 && canBuildThrone(st, 0, k.x, k.y).ok);
  if (other) { buildThrone(st, 0, other.x, other.y); assert.equal(st.buildings.filter((b) => b.type === 'thron').length, 1); assert.ok(st.scars.some((r) => r.type === 'thron')); }
  assert.match(canBuildThrone(st, 1, a.x, a.y).reason, /Halbgott/);
});
