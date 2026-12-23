import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, unaffiliated } from '../src/core/state.js';
import { econTick, step } from '../src/core/sim.js';
import { usePower, canUse } from '../src/core/powers.js';
import { fire } from '../src/core/events.js';
import { build, siteInfo } from '../src/core/buildings.js';

const setup = (tier, influence = 500) => {
  const st = newGame({ seed: 21 });
  st.cults[0].tier = tier;
  st.cults[0].influence = influence;
  const s = st.settlements[st.startSettlement];
  const L = st.cults[0].leader; L.x = s.x; L.y = s.y;
  return { st, s };
};

test('Fähigkeiten sind an Stufe, Einfluss und Abklingzeit gebunden', () => {
  const { st } = setup(0);
  assert.equal(canUse(st, 0, 'vision').reason, 'Erst ab 40 Anhängern');
  st.cults[0].tier = 1; st.cults[0].influence = 5;
  assert.equal(canUse(st, 0, 'vision').reason, 'Zu wenig Einfluss');
  st.cults[0].influence = 100;
  assert.ok(usePower(st, 0, 'vision'));
  assert.equal(st.cults[0].influence, 70);
  assert.equal(canUse(st, 0, 'vision').reason, 'Lädt noch');
});

test('Offenbarung bekehrt Ungebundene und stärkt den Glauben', () => {
  const { st, s } = setup(1);
  const f0 = s.f[0], free = unaffiliated(s);
  s.faith[0] = 40;
  usePower(st, 0, 'vision');
  assert.ok(s.f[0] > f0 + free * 0.05);
  assert.ok(s.faith[0] >= 65);
});

test('Zeichen heilt Seuchen und wirkt nur in Reichweite', () => {
  const { st, s } = setup(2);
  s.plague = 50;
  assert.equal(usePower(st, 0, 'zeichen', { x: s.x + 2000, y: s.y }), false);
  assert.ok(usePower(st, 0, 'zeichen', { x: s.x, y: s.y }));
  assert.equal(s.plague, 0);
});

test('Zorn zerstört ein fremdes Gebäude', () => {
  const { st, s } = setup(3);
  st.cults.push({ ...st.cults[0], id: 1, isPlayer: false, pacts: {}, cd: {}, leader: { ...st.cults[0].leader } });
  s.f[1] = 5;
  st.cults[1].offerings = 100;
  st.cults[1].unlocked = { buildings: ['statue'], powers: [] };
  let spot = null;
  for (let a = 0; a < 6.3 && !spot; a += 0.3) { const x = s.x + Math.cos(a) * 80, y = s.y + Math.sin(a) * 80; if (siteInfo(st, x, y, 1).ok) spot = { x, y }; }
  const b = build(st, 1, 'statue', spot.x, spot.y);
  assert.ok(b);
  assert.ok(usePower(st, 0, 'zorn', spot));
  assert.equal(st.buildings.length, 0);
  assert.equal(st.scars.filter((r) => r.kind === 'ruin').length, 1, 'eine Ruine bleibt');
});

test('Aufstieg bei Schwelle bis Halbgott, Gott nie über Anhänger allein', () => {
  const { st, s } = setup(0, 0);
  s.pop = 1000; s.cap = 1000; s.f[0] = 45;
  econTick(st, 0.5);
  assert.equal(st.cults[0].tier, 1);
  assert.equal(st.decision.kind, 'gebot');
  assert.equal(st.decision.options.length, 3);
  s.f[0] = 800;
  econTick(st, 0.5); econTick(st, 0.5);
  assert.equal(st.cults[0].tier, 2);
  assert.equal(st.won, false);
});

test('Seuche lässt die Bevölkerung schrumpfen', () => {
  const st = newGame({ seed: 22 });
  st.time = 1; st.next = { kind: 'komet', at: 9999, ready: true, sid: null };
  fire(st, 'plague');
  const s = st.settlements.find((o) => o.plague > 0);
  const pop0 = s.pop;
  for (let i = 0; i < 30 * 20; i++) step(st);
  assert.ok(s.pop < pop0);
});
