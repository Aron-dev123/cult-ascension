import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDisciple, sendDisciple, discipleSlots, throneGuard, strengthOf } from '../src/core/disciples.js';
import { stealFactor } from '../src/core/doctrine.js';
import { faithTarget } from '../src/core/faith.js';
import { buildCost, addBuilding, buildingStats } from '../src/core/buildings.js';
import { fire } from '../src/core/events.js';
import { choose } from '../src/core/decisions.js';
import { calm, econ, own, run, near, fxOf, ready, throne } from './helfer/spiel.mjs';

function serving(trait, opts) {
  const st = calm({ doctrine: 'glut', ...opts }), s = st.settlements[st.startSettlement], me = st.cults[0];
  s.pop = s.cap = 200; s.f = { 0: 60, 1: 40 }; s.faith = { 0: 50, 1: 30 };
  me.recruitAt = 1e9;
  const d = addDisciple(st, me, trait);
  assert.ok(sendDisciple(st, 0, d.id, s.id).ok);
  d.moving = false; d.x = s.x; d.y = s.y;
  return { st, s, me, d };
}

test('Plätze: Stufe, Schulen und Gefährte, höchstens vier', () => {
  const st = calm(), me = st.cults[0];
  assert.equal(discipleSlots(st, me), 0);
  me.tier = 2;
  assert.equal(discipleSlots(st, me), 2);
  for (let i = 0; i < 4; i++) addBuilding(st, 0, 'schule', 100 * i, 100, {}).done = 0;
  assert.equal(discipleSlots(st, me), 4);
  const early = calm({ blessings: ['gefaehrte'] });
  econ(early, 0.5);
  assert.equal(early.decision.kind, 'juenger');
  assert.ok(choose(early, early.decision.options[2].id).ok);
  assert.equal(early.cults[0].disciples.length, 1);
});

test('Entsandte laufen sichtbar hin und wirken erst dort; Unsinn wird begründet abgelehnt', () => {
  const st = calm(), me = st.cults[0];
  const d = addDisciple(st, me, 'heiler');
  const to = st.settlements.find((s) => s.id !== me.heart);
  assert.equal(sendDisciple(st, 0, 1, to.id).ok, false);
  assert.equal(sendDisciple(st, 0, d.id, 77777).ok, false);
  sendDisciple(st, 0, d.id, to.id);
  assert.ok(d.moving);
  assert.equal(faithTarget(st, to, 0).parts.some((p) => p.id === 'heiler'), false);
  run(st, 60);
  assert.equal(d.moving, false);
  assert.ok(fxOf(st, 'disciple').some((e) => e.kind === 'da'));
  assert.ok(faithTarget(st, to, 0).parts.some((p) => p.id === 'heiler' && p.value === 10));
  assert.ok(sendDisciple(st, 0, d.id, null).ok, 'zurückrufen');
  assert.equal(d.sid, null);
});

test('Redner predigt, Verführer zieht herüber, Händler verdient, Wächter schützt', () => {
  { const { st } = serving('redner'); econ(st, 13); assert.equal(fxOf(st, 'preach').length, 1); }
  { const { st, s } = serving('verfuehrer'); const n = s.f[1]; econ(st, 4); assert.ok(s.f[1] < n * 0.995); }
  { const a = serving('haendler'), b = serving('spaeher'); a.me.offerings = b.me.offerings = 0; econ(a.st, 10); econ(b.st, 10); assert.ok(near(a.me.offerings - b.me.offerings, 5, 0.05)); }
  { const { st, s } = serving('waechter'); assert.ok(near(stealFactor(st, s, 0, 1), 0.4)); }
});

test('Heiler hält Seuchen fern', () => {
  const { st, s } = serving('heiler');
  fire(st, 'plague', { sid: s.id });
  assert.equal(s.plague, 0);
  assert.ok(st.log.some((l) => l.text.includes('verschont')));
});

test('Baumeister: billiger und stärker; eine Schule macht Jünger stärker', () => {
  const { st, s, me, d } = serving('baumeister');
  assert.equal(buildCost(st, 0, 'tempel', s.x + 80, s.y), 56);
  const b = addBuilding(st, 0, 'tempel', s.x + 80, s.y, {});
  assert.ok(near(buildingStats(b, st).mult, 1.25));
  assert.equal(buildingStats(b).mult, 1);
  addBuilding(st, 0, 'schule', s.x - 90, s.y, {}).done = 0;
  assert.equal(strengthOf(st, me, d), 1.5);
});

test('Zweifel: 20 s Glaube unter 25, dann läuft der Jünger zum stärksten Rivalen über', () => {
  const { st, s, me, d } = serving('redner');
  const hold = (sec) => { for (let i = 0; i < sec * 2; i++) { s.faith[0] = 10; d.t = 0; econ(st, 0.5); } };
  hold(19);
  assert.equal(me.disciples.length, 1);
  hold(2);
  assert.equal(me.disciples.length, 0);
  assert.ok(st.cults[1].disciples.includes(d));
  assert.equal(fxOf(st, 'defect').length, 1);
});

test('Ohne Rivalen am Ort läuft niemand über', () => {
  const { st, s, me } = serving('heiler');
  delete s.f[1]; delete s.faith[1];
  s.f[0] = 20;   // zu klein für eine Ketzerei
  for (let i = 0; i < 80; i++) { s.faith[0] = 10; econ(st, 0.5); }
  assert.equal(me.disciples.length, 1);
});

test('Am Thron: Wächter hält mit 80 %, andere mit 50 %', () => {
  const st = calm(), me = ready(st, 0), b = throne(st, 0);
  const a = addDisciple(st, me, 'redner'), w = addDisciple(st, me, 'waechter');
  assert.ok(sendDisciple(st, 0, a.id, b.id).ok);
  assert.equal(throneGuard(me, b.id), 0, 'noch unterwegs');
  a.moving = false;
  assert.equal(throneGuard(me, b.id), 0.5);
  sendDisciple(st, 0, w.id, b.id); w.moving = false;
  assert.equal(throneGuard(me, b.id), 0.8);
  assert.equal(sendDisciple(st, 1, w.id, b.id).ok, false, 'fremde Jünger hören nicht');
});
