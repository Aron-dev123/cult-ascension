import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightFire, isLit, isDark, giveGift, canGiveGift, broadcast, canBroadcast, tournament } from '../src/core/epochrules.js';
import { faithTarget } from '../src/core/faith.js';
import { preachPower, canPreach } from '../src/core/actions.js';
import { addBuilding } from '../src/core/buildings.js';
import { calm, econ, own, near, fxOf } from './helfer/spiel.mjs';

const home = (opts) => { const st = calm({ doctrine: 'glut', ...opts }), s = st.settlements[st.startSettlement]; own(st, s, 0, 30, 60, false); return { st, s, me: st.cults[0] }; };

test('Stammeszeit: Nacht drückt dunkle Orte, Feuerstelle und Nachtfeuer machen hell', () => {
  const { st, s, me } = home();
  assert.equal(isDark(st, s, 0), false, 'tagsüber');
  st.phase = 0.75;
  assert.ok(isDark(st, s, 0));
  assert.ok(faithTarget(st, s, 0).parts.some((p) => p.id === 'nacht' && p.value === -12));
  const dark = preachPower(st, 0, s);
  me.offerings = 10;
  assert.ok(lightFire(st, 0, s.id).ok);
  assert.equal(me.offerings, 2);
  assert.ok(near(preachPower(st, 0, s) / dark, 1.6));
  assert.ok(isLit(st, s, 1), 'ein Nachtfeuer leuchtet für alle');
  assert.match(lightFire(st, 0, s.id).reason, /brennt schon/);
  assert.ok(near(s.lit - st.time, 90), 'bis zum Morgen');
  s.lit = 0;
  addBuilding(st, 0, 'altar', s.x + 60, s.y, {}).done = 0;
  assert.ok(isLit(st, s, 0) && !isLit(st, s, 1), 'die Feuerstelle nur für ihren Kult');
  assert.equal(lightFire(home({ epoch: 'neu' }).st, 0, s.id).ok, false);
});

test('Wolfswinter: dunkle Orte verlieren Bewohner, helle nicht', () => {
  const loss = (lit) => { const { st, s } = home(); st.phase = 0.7; st.winter = 1e6; s.cap = 1; if (lit) s.lit = 1e6; const p = s.pop; econ(st, 20); return p - s.pop; };
  assert.ok(loss(false) > 0.3);
  assert.equal(loss(true), 0);
});

test('Mittelalter: vier Herren, Geschenk vor Ort, Freibrief ab 60 sperrt Rivalen aus', () => {
  const { st, me } = home({ epoch: 'mittel' });
  const lords = st.settlements.filter((s) => s.lord);
  assert.equal(lords.length, 4);
  const s = lords[0];
  me.offerings = 200;
  assert.match(canGiveGift(st, 0, s.id).reason, /persönlich/);
  me.leader.x = s.x; me.leader.y = s.y + 50;
  s.lord.favour[1] = 50;
  for (let i = 0; i < 2; i++) assert.ok(giveGift(st, 0, s.id).ok);
  assert.equal(s.lord.charter, null);
  giveGift(st, 0, s.id);
  assert.equal(s.lord.charter, 0);
  assert.equal(s.lord.favour[1], 35);
  assert.match(canPreach(st, 1, s.id).reason, /Freibrief/);
  assert.ok(canPreach(st, 0, s.id).ok);
  econ(st, 300);
  assert.equal(s.lord.charter, null, 'Gunst schwindet');
  tournament(st);
  for (const l of lords) for (const k in l.lord.favour) assert.ok(l.lord.favour[k] >= 0 && l.lord.favour[k] <= 100);
  assert.equal(canGiveGift(st, 0, st.settlements.find((o) => !o.lord).id).ok, false);
});

test('Neuzeit: Senden im Sendegebiet mit Abklingzeit, Skandal bis zur Enthüllung', () => {
  const { st, s, me } = home({ epoch: 'neu' });
  assert.match(canBroadcast(st, 0, s.id).reason, /Sendegebiet/);
  addBuilding(st, 0, 'statue', s.x + 70, s.y, {}).done = 0;
  me.leader.x = 0; me.leader.y = 0;
  const f = s.f[0];
  assert.ok(broadcast(st, 0, s.id).ok);
  assert.ok(s.f[0] > f && near(me.scandal, 5));
  assert.match(broadcast(st, 0, s.id).reason, /Nächste Sendung/);
  st.time += 13; st.trend = st.time + 60;
  const g = broadcast(st, 0, s.id).gained;
  assert.ok(near(me.scandal, 5), 'im Trend prallt Skandal ab');
  assert.ok(g > 0);
  st.trend = 0; me.scandal = 100;
  const n = s.f[0], faith = s.faith[0];
  econ(st, 0.5);
  assert.equal(me.scandal, 35);
  assert.ok(s.f[0] < n * 0.95 && s.faith[0] < faith - 14);
  assert.equal(fxOf(st, 'scandal').length, 1);
  assert.ok(st.scars.some((r) => r.kind === 'enthuellung'));
});
