import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateNet, canSetHeart, setHeart, holyStatus, netRoads } from '../src/core/network.js';
import { faithTarget } from '../src/core/faith.js';
import { calm, econ, own, cluster, fxOf } from './helfer/spiel.mjs';

test('Weihe: 20 s Mehrheit mit Glaube ab 45, verloren unter 40 % oder Glaube 30', () => {
  const st = calm(), s = st.settlements[st.startSettlement];
  own(st, s, 0, 60, 80, false);
  s.pop = s.cap = 100;
  econ(st, 19);
  assert.equal(s.holy, null);
  assert.ok(holyStatus(st, s, 0).progress > 0.9);
  econ(st, 2);
  assert.equal(s.holy, 0);
  assert.equal(fxOf(st, 'holy').length, 1);
  s.f[0] = 42;
  econ(st, 1);
  assert.equal(s.holy, 0, 'zwischen 40 und 50 % bleibt sie bestehen');
  s.f[0] = 38;
  econ(st, 1);
  assert.equal(s.holy, null);
  s.f[0] = 60; s.holy = 0; s.faith[0] = 20;
  econ(st, 1);
  assert.equal(s.holy, null, 'schwacher Glaube');
});

test('Netz: Gebrochener Weg trennt den Ast ab und heilt nach Ablauf', () => {
  const st = calm(), me = st.cults[0];
  const places = cluster(st, me.heart, 4);
  for (const s of places) own(st, s, 0, 50);
  updateNet(st, me);
  assert.equal(me.net.length, 4);
  assert.ok(netRoads(st, 0).length >= 3);
  // alle Wege des letzten Orts kappen
  const last = places[3];
  const cut = st.roads.filter((r) => r.a === last.id || r.b === last.id);
  for (const r of cut) r.cut = st.time + 90;
  updateNet(st, me);
  assert.ok(!me.net.includes(last.id));
  assert.equal(last.holy, 0, 'geweiht bleibt er');
  assert.ok(st.log.some((l) => l.text.includes('Pilgernetz verloren')));
  st.time += 91;
  updateNet(st, me);
  assert.equal(me.net.length, 4);
});

test('Im Netz: Glaubensziel +8, mehr Opfergaben', () => {
  const gain = (net) => {
    const st = calm(), me = st.cults[0], s = st.settlements[me.heart];
    own(st, s, 0, 60, 80, net);
    updateNet(st, me);
    assert.equal(faithTarget(st, s, 0).parts.some((p) => p.id === 'netz'), net);
    const o = me.offerings;
    econ(st, 1);
    return me.offerings - o;
  };
  assert.ok(Math.abs(gain(true) / gain(false) - 1.25) < 0.02);
});

test('Ohne geweihten Herzort gibt es kein Netz; Umzug mit Abklingzeit', () => {
  const st = calm(), me = st.cults[0];
  const [a, b, c] = cluster(st, me.heart, 3);
  own(st, b, 0, 50); own(st, c, 0, 50);
  updateNet(st, me);
  assert.deepEqual(me.net, []);
  assert.equal(canSetHeart(st, 0, a.id).ok, false);
  assert.ok(setHeart(st, 0, b.id).ok);
  assert.ok(me.net.includes(b.id));
  assert.match(setHeart(st, 0, c.id).reason, /umgezogen/);
  st.time += 61;
  assert.ok(setHeart(st, 0, c.id).ok);
});

test('Lehre des Weges überspringt einen ungeweihten Ort, aber keinen fremden', () => {
  const st = calm({ doctrine: 'weg' }), me = st.cults[0];
  // Kette a – b – c suchen, in der a und c nicht direkt verbunden sind
  const links = (id) => st.roads.flatMap((r) => (r.a === id ? [r.b] : r.b === id ? [r.a] : []));
  let chain = null;
  for (const s of st.settlements) for (const b of links(s.id)) for (const c of links(b)) {
    if (c !== s.id && !links(s.id).includes(c) && links(s.id).filter((m) => links(c).includes(m)).length === 1) chain ||= [s.id, b, c];
  }
  const [a, b, c] = chain.map((i) => st.settlements[i]);
  own(st, a, 0, 50); own(st, c, 0, 50);
  me.heart = a.id;
  updateNet(st, me);
  assert.deepEqual(me.net, [a.id, c.id].sort((x, y) => x - y));
  b.holy = 1;
  updateNet(st, me);
  assert.deepEqual(me.net, [a.id]);
  b.holy = null; me.doctrine = 'glut';
  updateNet(st, me);
  assert.deepEqual(me.net, [a.id]);
});

test('KI verlegt ihr Herz in den größten geweihten Ort', () => {
  const st = calm(), c = st.cults[1];
  const [a, b] = cluster(st, c.heart, 2);
  own(st, a, 1, 30); own(st, b, 1, 90);
  econ(st, 0.5);
  assert.equal(c.heart, b.id);
});
