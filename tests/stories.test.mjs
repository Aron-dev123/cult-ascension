import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, unaffiliated } from '../src/core/state.js';
import { step, econTick } from '../src/core/sim.js';
import { serialize, deserialize } from '../src/core/save.js';
import { EPOCH_IDS, EPOCHS, PLAYER_CULT } from '../src/core/data/epochs.js';
import { PERSONALITY_IDS } from '../src/core/data/personalities.js';
import { LANDMARKS, PLACE_LINES, VARIANTS, VARIANT_KINDS, SAY, LEGEND, landmarkOf, townStory, placeTags } from '../src/core/data/stories.js';
import { RUMOR_LIST, OPENINGS, RUMORS, SITUATIONS } from '../src/core/data/rumors.js';
import { rumorText, variants, reaction, SAY_GROUPS } from '../src/core/rumors.js';
import { DEEDS, TALE, EPITHETS, taleOf, noteDeed, deedVals, fits, legend, legendLines, epithet, tickEpithets } from '../src/core/legend.js';
import { WONDER, WONDER_KINDS, WONDER_TEXT, startWonder } from '../src/core/surprises.js';
import { usePower } from '../src/core/powers.js';
import { makePact, renouncePact } from '../src/core/diplomacy.js';
import { killGod } from '../src/core/duel.js';
import { holdFeast } from '../src/core/doctrine.js';
import { calm, econ, fxOf, own, ready, rising } from './helfer/spiel.mjs';

const broken = /undefined|null|NaN|\[object|[{}]/;
const longest = (list) => list.reduce((a, b) => (b.length > a.length ? b : a), '');
// Der längste Ortsname, den eine Epoche hervorbringen kann
const longPlace = (epoch) => EPOCHS[epoch].settlementParts.map(longest).join('');
const longName = (epoch) => longest([...EPOCHS[epoch].leaders, ...EPOCHS[epoch].disciples, 'Abtrünniger']);

test('Jeder Ort hat zwei feste Sätze und ein Wahrzeichen, auf jeder Karte und in jeder Epoche', () => {
  for (const epoch of EPOCH_IDS) {
    assert.equal(LANDMARKS[epoch].length, 10);
    assert.equal(new Set(LANDMARKS[epoch].map((l) => l.id)).size, 10);
    for (let seed = 1; seed <= 12; seed++) {
      const st = newGame({ seed, epoch }), again = newGame({ seed, epoch });
      const stories = st.settlements.map((s) => townStory(st, s.id));
      assert.equal(new Set(stories).size, stories.length, 'jede Geschichte nur einmal');
      const count = {};
      for (const s of st.settlements) {
        const text = stories[s.id], l = landmarkOf(st, s.id);
        assert.ok(text.includes(s.name) && !broken.test(text) && text.length <= 240, text);
        assert.equal(text, townStory(again, s.id));
        assert.ok(l.id && l.name && placeTags(st, s.id).length);
        count[l.id] = (count[l.id] || 0) + 1;
      }
      assert.equal(Object.keys(count).length, 10, 'erst alle Wahrzeichen, dann Wiederholungen');
      assert.ok(Math.max(...Object.values(count)) <= 3);
    }
  }
  for (const e of Object.values(PLACE_LINES)) for (const l of Object.values(e).flat()) assert.ok(l.includes('{ort}'), l);
});

test('Gerüchte: genug Texte, keine Lücken, nie länger als 140 Zeichen', () => {
  assert.ok(RUMOR_LIST.length >= 60);
  for (const what in RUMORS) assert.ok(DEEDS[what] || SITUATIONS.includes(what), what);
  for (const epoch of EPOCH_IDS) {
    const vals = { ort: longPlace(epoch), ort2: longPlace(epoch), wer: longName(epoch), wen: longName(epoch), wem: longName(epoch), stufe: 'Halbgott', name: longName(epoch) };
    const mine = RUMOR_LIST.filter((r) => r.epoch === 'alle' || r.epoch === epoch);
    assert.ok(mine.length >= 60, `${epoch}: ${mine.length}`);
    for (const r of mine) {
      const text = rumorText({ epoch }, r, vals, longest(OPENINGS[epoch]));
      assert.ok(!broken.test(text), text);
      assert.ok(text.length <= 140, `${text.length}: ${text}`);
    }
  }
});

test('Meldungen, Sprüche, Wunderlinge und Legende: Umfang, Länge, keine Platzhalter übrig', () => {
  for (const epoch of EPOCH_IDS) {
    const st = newGame({ seed: 5, epoch }), s = longPlace(epoch);
    for (const kind of VARIANT_KINDS) {
      if (!VARIANTS[epoch][kind] && !VARIANTS.alle[kind]) continue;
      const seen = new Set();
      let before = null;
      for (let i = 0; i < 40; i++) {
        const text = variants(kind, st, { s, n: 60, wer: longName(epoch), was: 'Opfergaben' });
        assert.ok(!broken.test(text) && text.length <= 140, `${text.length}: ${text}`);
        assert.notEqual(text, before);
        before = text;
        seen.add(text);
      }
      assert.ok(seen.size >= 3 && seen.size <= 5, `${epoch} ${kind}: ${seen.size}`);
    }
    for (const kind of WONDER_KINDS) for (const t of Object.values(WONDER_TEXT[kind])) {
      const text = t.replace(/\{ort2?\}/g, s).replace(/\{[nf]\}/g, '120').replace('{was}', 'Falscher Prophet');
      assert.ok(!broken.test(text) && text.length <= 140, `${text.length}: ${text}`);
    }
  }
  const lines = new Set();
  for (const p of PERSONALITY_IDS) for (const g of SAY_GROUPS) {
    assert.ok(SAY[p][g].length >= 6, `${p} ${g}`);
    for (const t of SAY[p][g]) { assert.ok(t.length <= 140 && !broken.test(t) && !lines.has(t), t); lines.add(t); }
  }
  for (const what in DEEDS) if (!['vollendet', 'erloschen'].includes(what)) assert.ok(LEGEND.taten[what] && RUMORS[what], what);
});

test('Taten werden erkannt: Zorn, Pakt, Verrat, Fest, Duell, Heilung, Erhebung', () => {
  const st = calm({ doctrine: 'fest' }), me = ready(st, 0), foe = st.cults[1];
  const has = (what, who, wen) => st.deeds.some((d) => d.what === what && d.who === who && (wen === undefined || d.wen === wen));
  econ(st, 1);
  me.unlocked.powers = ['zorn', 'zeichen', 'wegbruch'];
  const place = st.settlements.find((s) => !s.f[0] && s.id !== foe.heart);
  own(st, place, 1, 50);
  me.leader.x = place.x; me.leader.y = place.y;
  assert.ok(usePower(st, 0, 'zorn', place));
  assert.ok(holdFeast(st, 0, me.heart).ok);
  makePact(st, 0, 2);
  econ(st, 1);
  assert.ok(has('zorn', 0, 1) && has('fest', 0) && has('pakt', 0, 2));
  assert.equal(st.deeds.find((d) => d.what === 'zorn').sid, place.id);
  renouncePact(st, 0, 2);
  place.plague = 60;
  usePower(st, 0, 'zeichen', place);
  me.influence = 1000;
  assert.ok(usePower(st, 0, 'wegbruch', place));
  killGod(st, 0, 1);
  econ(st, 1);
  assert.ok(has('verrat', 0, 2) && has('wegbruch', 0) && has('sieg', 0, 1) && has('niederlage', 1, 0));
  st.tale.sayAt = 0;
  econ(st, 1);
  assert.ok(fxOf(st, 'say').length >= 1);

  const r = calm();
  rising(r, 0);
  econ(r, 1);
  r.cults[0].rise = null;
  r.tale.seen.cults[0].rise = true;
  econ(r, 1);
  assert.ok(r.deeds.some((d) => d.what === 'gescheitert' && d.who === 0));
});

test('Gedächtnis bleibt begrenzt und behält das Wichtige', () => {
  const st = calm();
  noteDeed(st, { what: 'sieg', who: 0, wen: 1, sid: 0 });
  for (let i = 0; i < 300; i++) { st.time++; noteDeed(st, { what: 'fund', who: 1, sid: 2 }); }
  assert.equal(st.deeds.length, TALE.deeds);
  assert.ok(st.deeds.some((d) => d.what === 'sieg'));
  assert.equal(noteDeed(st, { what: 'gibtsnicht', who: 0 }), null);
});

test('Eine ganze Runde: Gerüchte und Sprüche in Maßen, ohne Wiederholung binnen 20 Minuten', () => {
  for (const epoch of EPOCH_IDS) {
    const st = newGame({ seed: 31, epoch }), said = [], told = [];
    const wonders = [];
    let open = 0;
    for (let i = 0; i < 27 * 1800 && !st.outcome; i++) {
      step(st);
      for (const e of st.fx) {
        if (e.text) assert.ok(!broken.test(e.text), e.text);
        if (e.type === 'rumor') told.push([st.time, e.text]);
        if (e.type === 'say') { said.push([st.time, e.cid + e.text]); assert.notEqual(e.cid, 0); }
        if (e.type === 'wonder') { wonders.push(st.time); assert.equal(++open, 1); }
        if (e.type === 'wonderEnd') open--;
      }
      st.fx.length = 0;
    }
    const min = st.time / 60;
    assert.ok(told.length >= min * 0.6 && told.length <= min * 1.4, `${epoch}: ${told.length} Gerüchte in ${min.toFixed(0)} min`);
    for (const [list, gap] of [[told, 45], [said, 40]]) list.forEach(([t, text], i) => {
      if (i) assert.ok(t - list[i - 1][0] >= gap - 0.6);
      assert.ok(!list.some(([u, o], k) => k < i && o === text && t - u < TALE.repeat - 1), text);
    });
    assert.ok(said.length >= 3, `${epoch}: ${said.length} Sprüche`);
    for (let i = 1; i < wonders.length; i++) assert.ok(wonders[i] - wonders[i - 1] >= WONDER.gap[0] - 1);
    assert.ok(wonders.length >= 2, `${epoch}: ${wonders.length} Überraschungen`);
    assert.ok(st.rumors.length <= TALE.rumors);
  }
});

test('Laden mitten in einer Überraschung ändert nichts am Verlauf', () => {
  for (const kind of WONDER_KINDS) {
    const a = newGame({ seed: 61, epoch: 'mittel' });
    for (let i = 0; i < 1800; i++) step(a);
    if (!startWonder(a, kind)) continue;
    for (let i = 0; i < 300; i++) step(a);
    const b = deserialize(serialize(a));
    for (let i = 0; i < 4500; i++) { step(a); step(b); a.fx.length = 0; }
    assert.equal(serialize(a), serialize(b), kind);
  }
});

test('Alte Spielstände ohne Geschichten laufen weiter', () => {
  const st = newGame({ seed: 9 });
  delete st.deeds; delete st.rumors; delete st.wonder; delete st.tale;
  assert.ok(legendLines(st).length >= 4);
  econ(st, 5);
  assert.ok(Array.isArray(st.deeds) && Array.isArray(st.rumors) && st.tale && st.wonder === null);
});

// Eine Überraschung sicher auslösen: Karten durchprobieren
function wonder(kind) {
  for (let seed = 1; seed < 60; seed++) {
    const st = calm({ seed }), me = st.cults[0], home = st.settlements[me.heart];
    own(st, home, 0, 20, 60);
    home.pop = home.cap = 60;
    const far = st.settlements.find((s) => s !== home && Math.hypot(s.x - home.x, s.y - home.y) > 500 && !Object.keys(s.f).length);
    own(st, far, 0, 20, 60);
    econ(st, 1);
    st.fx.length = 0;
    st.tale.wonderAt = 1e9;
    const w = startWonder(st, kind);
    if (w) return { st, me, w };
  }
  throw new Error(`${kind} passt auf keine Karte`);
}
const goto = (me, p) => { me.leader.x = p.x; me.leader.y = p.y; me.leader.task = null; };

test('Jede Überraschung erscheint, geht von allein zu Ende und räumt auf', () => {
  assert.ok(WONDER_KINDS.length >= 8);
  for (const kind of WONDER_KINDS) {
    const { st, me, w } = wonder(kind);
    assert.ok(Number.isFinite(w.x) && Number.isFinite(w.y) && w.x >= 0 && w.x <= 3000 && w.y >= 0 && w.y <= 3000, kind);
    assert.equal(startWonder(st, 'huhn'), null, 'nie zwei zugleich');
    me.leader.dead = 1e6;                       // niemand kümmert sich
    econ(st, WONDER[kind].time + 2);
    assert.equal(st.wonder, null, kind);
    assert.equal(fxOf(st, 'wonder').length, 1);
    const end = fxOf(st, 'wonderEnd');
    assert.equal(end.length, 1, kind);
    assert.ok(end[0].text && Number.isFinite(end[0].x) && !broken.test(end[0].text), end[0].text);
  }
});

test('Wer sich kümmert, wird belohnt', () => {
  for (const kind of WONDER_KINDS) {
    const { st, me, w } = wonder(kind);
    const roads = st.roads.length, influence = me.influence, s = st.settlements[w.sid], free = s && unaffiliated(s);
    goto(me, w);
    if (kind === 'doppelgaenger') goto(me, s);
    econ(st, 1);
    if (kind === 'brief') { assert.ok(st.wonder.carried); goto(me, s); econ(st, 1); }
    if (kind === 'singstein') econ(st, WONDER.singstein.listen);
    if (kind === 'wolke') { goto(me, st.settlements[me.heart]); econ(st, WONDER.wolke.time); }
    if (kind === 'schildkroete') econ(st, WONDER.schildkroete.time);
    assert.equal(st.wonder, null, kind);
    assert.equal(fxOf(st, 'wonderEnd')[0].good, true, kind);
    assert.ok(st.deeds.some((d) => d.what === kind && d.who === 0), kind);
    if (['schildkroete', 'papierwal', 'brief', 'doppelgaenger', 'huhn'].includes(kind)) assert.ok(me.influence >= influence + 10, kind);
    if (kind === 'vogelscheuche') assert.ok(unaffiliated(s) < free);
    if (kind === 'tuer') assert.ok(Math.hypot(me.leader.x - w.x2, me.leader.y - w.y2) < 1);
    if (kind === 'scherenkind') {
      assert.equal(st.roads.length, roads + 1);
      assert.equal(fxOf(st, 'path').length, 1);
      goto(me, st.settlements[me.heart]);
      econ(st, WONDER.scherenkind.path + 2);
      assert.equal(st.roads.length, roads);
      assert.equal(fxOf(st, 'pathEnd').length, 1);
    }
  }
});

test('Die Tür zieht niemanden hinein, der nur vorbeiläuft', () => {
  const { st, me, w } = wonder('tuer');
  goto(me, w);
  me.leader.task = { kind: 'move', x: w.x + 500, y: w.y };
  econTick(st, 0.5);
  assert.ok(st.wonder);
});

test('Legende: vier bis sieben Sätze für Sieg, Niederlage und leere Geschichte', () => {
  for (const epoch of EPOCH_IDS) for (let seed = 1; seed < 8; seed++) {
    const check = (st, part) => {
      const before = serialize(st), lines = legendLines(st);
      assert.ok(lines.length >= 4 && lines.length <= 7, `${lines.length} Sätze`);
      for (const l of lines) assert.ok(!broken.test(l) && l.length <= 160 && /[.?"]$/.test(l), l);
      assert.equal(legend(st), lines.join(' '));
      assert.equal(serialize(st), before, 'die Legende ändert nichts');
      if (part) assert.ok(LEGEND.ende[part].some((t) => fits(t, {}) ? lines.includes(t) : true));
      return lines.join(' ');
    };
    const st = newGame({ seed, epoch });
    check(st, 'offen');
    st.outcome = 'lose'; st.cults[0].followers = 0;
    check(st, 'leer');
    st.cults[0].followers = 30;
    check(st, 'duell');
    st.cults[1].tier = 3;
    assert.ok(check(st, 'gott').includes(st.cults[1].leaderName));
    st.cults[1].tier = 2; st.outcome = null; st.won = true; st.wonAt = 1500;
    for (const what in DEEDS) for (const [who, wen] of [[0, 1], [1, 0], [1, 2], [2, null]]) { st.time++; noteDeed(st, { what, who, wen, sid: 3, sid2: 4, n: 2, name: 'Tikk' }); }
    check(st, 'sieg');
    for (const d of st.deeds) assert.ok(!broken.test(Object.values(deedVals(st, d)).filter(Boolean).join()));
    assert.ok(legend(st).length > 200);
  }
  for (const epoch of EPOCH_IDS) assert.ok(PLAYER_CULT[epoch].god);
});

test('Beinamen kommen von Taten, bleiben eine Weile und melden sich', () => {
  const st = calm(), c = st.cults[1];
  assert.equal(epithet(st, 1), '');
  taleOf(st).nameAt = 0;
  c.stats.deaths = 3;
  tickEpithets(st);
  assert.equal(epithet(st, 1), 'mit den drei Stürzen');
  assert.equal(fxOf(st, 'epithet').length, 1);
  assert.equal(fxOf(st, 'epithet')[0].name, `${c.leaderName} mit den drei Stürzen`);
  c.tier = 3; st.tale.nameAt = 0;
  tickEpithets(st);
  assert.equal(epithet(st, 1), 'mit den drei Stürzen', 'nicht sofort wieder ein neuer');
  st.time = TALE.nameHold + 60;
  tickEpithets(st);
  assert.equal(epithet(st, 1), 'mit dem Platz ganz oben');
  for (const e of EPITHETS) for (const t of Object.values(typeof e.text === 'string' ? [e.text] : e.text)) assert.ok(/^mit /.test(t) && t.length < 40, t);
});

test('Rivalen antworten in der passenden Stimmung', () => {
  const st = calm(), r = (d) => reaction(st, { who: 0, wen: null, ...d });
  assert.deepEqual(r({ what: 'zorn', wen: 1 }), { cid: 1, group: 'drohung' });
  assert.deepEqual(r({ what: 'sieg', wen: 2 }), { cid: 2, group: 'niederlage' });
  assert.deepEqual(r({ what: 'pakt', wen: 2 }), { cid: 2, group: 'pakt' });
  assert.equal(r({ what: 'tempel' }).group, 'neid');
  assert.deepEqual(r({ what: 'tempel', who: 1 }), { cid: 1, group: 'triumph' });
  assert.deepEqual(r({ what: 'erhebung', who: 2 }), { cid: 2, group: 'erhebung' });
});
