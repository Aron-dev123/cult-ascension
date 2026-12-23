// Seltene Überraschungen: immer höchstens eine, mit Ort auf der Karte und kleiner Wirkung.
//
// state.wonder = { kind, x, y, vx, vy, from, until, sid, … } | null
//   vx, vy in Einheiten je Sekunde. Bewegt wird im Wirtschaftstakt (0,5 s); zum Zeichnen glatt:
//   x + vx * state.econT, y + vy * state.econT.
//   schildkroete, papierwal, wolke bewegen sich; brief: carried (dann am Anführer), sid = Ziel;
//   tuer: x2, y2 = zweite Tür; scherenkind: sid → sid2; singstein: held 0..1 = Zuhören
// Abkürzung des Kindes: gewöhnliche Straße in state.roads mit { cutout: true, until }.
// Effekte: wonder / wonderEnd {kind, x, y, text, good} · path {rid, x, y, sid, sid2, until} · pathEnd {rid, x, y}
import { WORLD, ROADS, LEADER, SIM } from './config.js';
import { terrainAt, isWater, roadPoint, T } from './world.js';
import { rand, range, pick, shuffle, hash2 } from './rng.js';
import { logMsg, addFaith, addFollowers, unaffiliated, dist, nearestSettlement } from './state.js';
import { EVENT_NAME } from './data/events.js';
import { fill } from './data/stories.js';
import { taleOf, noteDeed } from './legend.js';

export const WONDER = {
  first: [240, 360], gap: [360, 540], retry: 30,      // gap: von Beginn zu Beginn
  near: 95,
  schildkroete: { time: 130, speed: 14, calm: 180, influence: 15, faith: 6 },
  papierwal: { time: 90, speed: 12, near: 260, influence: 20, faith: 10 },
  brief: { time: 100, carry: 100, faith: 15, convert: 0.05, influence: 10 },
  singstein: { time: 90, listen: 5, area: 550, faith: 6 },
  doppelgaenger: { time: 50, faith: 12, influence: 10, lose: 6 },
  scherenkind: { time: 70, path: 240, maxLen: 800 },
  tuer: { time: 90, near: 60, far: 900 },
  vogelscheuche: { time: 75, convert: 0.1, lose: 4 },
  wolke: { time: 80, speed: 150, town: 170, pop: 0.03 },
  huhn: { time: 80, influence: 10 },
};
export const WONDER_KINDS = ['schildkroete', 'papierwal', 'brief', 'singstein', 'doppelgaenger', 'scherenkind', 'tuer', 'vogelscheuche', 'wolke', 'huhn'];

// start: es erscheint · gut: du hast reagiert · aus: es geht ohne dich vorbei · mitte: Zwischenschritt
export const WONDER_TEXT = {
  schildkroete: {
    start: 'Eine riesige Schildkröte wandert durchs Land, einen Hain auf dem Rücken. Wo sie vorbeikommt, wird es ruhig.',
    mitte: 'Du gehst ein Stück mit der Schildkröte. Sie nickt. Das dauert eine Weile. Einfluss +{n}.',
    gut: 'Die Schildkröte zieht weiter. Ein Bäumchen hat sie dir dagelassen.',
    aus: 'Die Schildkröte ist hinter dem Horizont. Sie hat niemanden vermisst.',
  },
  papierwal: {
    start: 'Im Wasser bei {ort} schwimmt ein Wal aus Papier. Vom Ufer aus könntest du winken.',
    gut: 'Der Papierwal pustet Konfetti über {ort}. Einfluss +{n}, und dort glaubt man wieder an alles.',
    aus: 'Der Papierwal ist abgetaucht, bevor er weich wird.',
  },
  brief: {
    start: 'Am Weg liegt ein verlorener Brief. Adresse: {ort}. Ob ihn jemand hinbringt?',
    mitte: 'Du trägst den Brief. Er ist für {ort} und duftet nach altem Streit.',
    gut: 'Der Brief ist in {ort} angekommen, elf Jahre zu spät und genau richtig. Man dankt dir.',
    aus: 'Der Wind hat den Brief mitgenommen. Er bringt ihn vielleicht selbst hin.',
  },
  singstein: {
    start: 'Bei {ort} singt ein Stein. Er sucht noch eine zweite Stimme.',
    gut: 'Du hast mit dem Stein gesungen. Die Orte ringsum hören dir wieder gern zu.',
    aus: 'Der Stein schweigt wieder. Er sagt, es lag an der Akustik.',
  },
  doppelgaenger: {
    start: 'In {ort} predigt jemand, der genau aussieht wie du. Es geht bisher um Suppe.',
    gut: 'Ihr steht in {ort} nebeneinander. Der andere verbeugt sich zuerst. Glaube +{f}, Einfluss +{n}.',
    aus: 'Dein Doppelgänger in {ort} hat Suppe zur Lehre erklärt. Glaube dort −{f}.',
  },
  scherenkind: {
    start: 'Vor {ort} sitzt ein Kind mit einer sehr großen Schere und schaut dich erwartungsvoll an.',
    gut: 'Schnipp! Das Kind schneidet eine Abkürzung von {ort} nach {ort2}. Sie hält eine Weile.',
    aus: 'Das Kind hat stattdessen einen Stern ausgeschnitten und geht zufrieden heim.',
  },
  tuer: {
    start: 'In der Landschaft steht eine Tür. Nur die Tür. Wer davor stehen bleibt, kann hindurch.',
    gut: 'Du gehst hindurch und stehst bei {ort}. Hinter dir fällt die Tür ins Schloss.',
    aus: 'Die Tür ist weg. Irgendwo hat gerade jemand gut gelüftet.',
  },
  vogelscheuche: {
    start: 'Bei {ort} verehrt man eine Vogelscheuche. Sie hört gut zu und redet nie dazwischen.',
    gut: 'Du verneigst dich vor der Vogelscheuche. Sie nickt dir zu. {n} Leute folgen jetzt dir.',
    aus: 'In {ort} findet man, die Vogelscheuche höre besser zu als alle anderen. Der Glaube sinkt etwas.',
  },
  wolke: {
    start: 'Eine kleine Wolke hat dich ins Herz geschlossen und läuft dir nach. Orte freuen sich über Regen.',
    mitte: 'Die Wolke regnet auf {ort}. Alles grünt, und das Fieber geht.',
    gut: 'Die kleine Wolke ist leer und sehr zufrieden mit sich.',
    aus: 'Die kleine Wolke hat sich nicht getraut zu regnen und zieht schüchtern ab.',
  },
  huhn: {
    start: 'Auf einem Stein sitzt ein Huhn, das angeblich alles weiß. Es wartet auf eine Frage.',
    gut: 'Das Huhn scharrt ein Wort in den Staub: „{was}". In etwa {n} Sekunden, meint es.',
    aus: 'Das Huhn hat Feierabend.',
  },
};

// ---------- Orte finden ----------

const onLand = (state, x, y) => x > 60 && y > 60 && x < WORLD.size - 60 && y < WORLD.size - 60 && terrainAt(state.seed, x, y) !== T.WATER;

// Trockener Punkt im Abstand a..b um p, nicht mitten in einem Ort
function spotAround(state, tale, p, a, b) {
  for (let i = 0; i < 30; i++) {
    const w = rand(tale) * Math.PI * 2, r = range(tale, a, b);
    const q = { x: p.x + Math.cos(w) * r, y: p.y + Math.sin(w) * r };
    if (onLand(state, q.x, q.y) && state.settlements.every((s) => dist(s, q) > 70)) return q;
  }
  return null;
}

const mine = (state, min = 1) => state.settlements.filter((s) => (s.f[0] || 0) >= min);
const flow = (from, to, speed) => { const d = dist(from, to) || 1; return { vx: ((to.x - from.x) / d) * speed, vy: ((to.y - from.y) / d) * speed }; };

// ---------- Die Überraschungen ----------
// start: Felder des Wunderlings oder null (passt gerade nicht) · tick: null = läuft weiter, sonst { good, vals }

const KINDS = {
  schildkroete: {
    // Von einem Ort in deiner Nähe quer durchs Land zu einem fernen
    start(state, tale, me, q) {
      const a = nearestSettlement(state, me.leader.x, me.leader.y);
      const far = state.settlements.filter((s) => dist(s, a) > 800 && dist(s, a) < 1900);
      if (!far.length) return null;
      const b = pick(tale, far), v = flow(a, b, q.speed);
      const p = { x: a.x - v.vx * 8 + v.vy * 7, y: a.y - v.vy * 8 - v.vx * 7 };   // knapp am Ort vorbei
      return { x: Math.max(60, Math.min(WORLD.size - 60, p.x)), y: Math.max(60, Math.min(WORLD.size - 60, p.y)), ...v, calmed: [], met: false };
    },
    tick(state, w, me, q, near) {
      for (const s of state.settlements) {
        if (w.calmed.includes(s.id) || dist(s, w) > q.calm) continue;
        w.calmed.push(s.id);
        for (const k in s.fatigue) s.fatigue[k] = 0;
        for (const k in s.faith) addFaith(s, k, q.faith);
        s.heresy = {};
        s.riot = 0; s.riotCid = null;
      }
      if (!w.met && near) {
        w.met = true;
        me.influence += q.influence;
        noteDeed(state, { what: 'schildkroete', who: 0 });
        logMsg(state, fill(WONDER_TEXT.schildkroete.mitte, { n: q.influence }), 'good');
      }
      return null;
    },
    end: (state, w) => ({ good: w.met }),
  },

  papierwal: {
    start(state, tale, me, q) {
      let best = null, bd = Infinity;
      const home = mine(state);
      for (let i = 0; i < 80; i++) {
        const p = { x: range(tale, 60, WORLD.size - 60), y: range(tale, 60, WORLD.size - 60) };
        if (![[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]].every(([a, b]) => isWater(state.seed, p.x + a, p.y + b))) continue;
        // Vom Ufer aus muss man ihn noch sehen
        if (![0, 1, 2, 3, 4, 5].some((k) => onLand(state, p.x + Math.cos(k) * 190, p.y + Math.sin(k) * 190))) continue;
        const s = home.reduce((o, r) => (!o || dist(r, p) < dist(o, p) ? r : o), null);
        if (s && dist(s, p) < bd) { bd = dist(s, p); best = { ...p, sid: s.id }; }
      }
      if (!best || bd > 900) return null;
      const a = rand(tale) * Math.PI * 2;
      return { ...best, vx: Math.cos(a) * q.speed, vy: Math.sin(a) * q.speed };
    },
    tick(state, w, me, q) {
      if (dist(me.leader, w) <= q.near && me.leader.dead <= 0) {
        const s = state.settlements[w.sid];
        me.influence += q.influence;
        addFaith(s, 0, q.faith);
        return { good: true, vals: { n: q.influence } };
      }
      // Am Ufer wendet er
      const ahead = (vx, vy) => { const x = w.x + vx * 6, y = w.y + vy * 6; return x > 40 && y > 40 && x < WORLD.size - 40 && y < WORLD.size - 40 && isWater(state.seed, x, y); };
      if (!ahead(w.vx, w.vy)) [w.vx, w.vy] = ahead(-w.vy, w.vx) ? [-w.vy, w.vx] : ahead(w.vy, -w.vx) ? [w.vy, -w.vx] : [-w.vx, -w.vy];
      return null;
    },
  },

  brief: {
    start(state, tale, me) {
      const L = me.leader;
      const ways = state.roads.filter((r) => !r.until).map((r) => roadPoint(r, 0.5)).filter((p) => { const d = dist(p, L); return d > 150 && d < 800 && onLand(state, p.x, p.y); });
      if (!ways.length) return null;
      const p = pick(tale, ways);
      const to = state.settlements.filter((s) => dist(s, p) > 350 && dist(s, p) < 1100);
      return to.length ? { x: p.x, y: p.y, sid: pick(tale, to).id, carried: false } : null;
    },
    tick(state, w, me, q, near) {
      const s = state.settlements[w.sid];
      if (!w.carried) {
        if (!near) return null;
        w.carried = true;
        w.until = state.time + q.carry;
        logMsg(state, fill(WONDER_TEXT.brief.mitte, { ort: s.name }), 'info');
      }
      if (me.leader.dead > 0) return { good: false };
      w.x = me.leader.x; w.y = me.leader.y;
      if (dist(me.leader, s) > LEADER.preachRange) return null;
      addFollowers(s, 0, unaffiliated(s) * q.convert);
      addFaith(s, 0, q.faith);
      me.influence += q.influence;
      return { good: true };
    },
  },

  singstein: {
    start(state, tale) {
      const home = mine(state, 3);
      if (!home.length) return null;
      const s = pick(tale, home), p = spotAround(state, tale, s, 150, 280);
      return p && { ...p, sid: s.id, held: 0 };
    },
    tick(state, w, me, q, near) {
      if (near) w.held = Math.min(1, w.held + SIM.econInterval / q.listen);
      if (w.held < 1) return null;
      for (const s of state.settlements) {
        if (dist(s, w) > q.area || !(s.f[0] > 0)) continue;
        addFaith(s, 0, q.faith);
        s.fatigue[0] = 0;
      }
      return { good: true };
    },
  },

  doppelgaenger: {
    start(state, tale, me) {
      const list = mine(state, 10).filter((s) => dist(s, me.leader) > 300);
      if (!list.length) return null;
      const s = pick(tale, list);
      return { x: s.x + 44, y: s.y + 34, sid: s.id };
    },
    tick(state, w, me, q) {
      const s = state.settlements[w.sid];
      if (me.leader.dead > 0 || dist(me.leader, s) > LEADER.preachRange) return null;
      addFaith(s, 0, q.faith);
      me.influence += q.influence;
      return { good: true, vals: { f: q.faith, n: q.influence } };
    },
    end(state, w, q) { addFaith(state.settlements[w.sid], 0, -q.lose); return { good: false, vals: { f: q.lose } }; },
  },

  scherenkind: {
    start(state, tale, me, q) {
      const linked = (a, b) => state.roads.some((r) => (r.a === a.id && r.b === b.id) || (r.a === b.id && r.b === a.id));
      const pairs = [];
      for (const a of mine(state, 3)) for (const b of state.settlements) {
        if (a !== b && dist(a, b) < q.maxLen && !linked(a, b)) { const r = shortcut(state, a, b); if (!r.bridge) pairs.push([a, b]); }
      }
      if (!pairs.length) return null;
      const [a, b] = pick(tale, pairs), v = flow(a, b, 100);
      return { x: a.x + v.vx, y: a.y + v.vy, sid: a.id, sid2: b.id };
    },
    tick(state, w, me, q, near) {
      if (!near) return null;
      const r = shortcut(state, state.settlements[w.sid], state.settlements[w.sid2]), m = roadPoint(r, 0.5);
      Object.assign(r, { id: state.nextId++, cutout: true, until: state.time + q.path });
      state.roads.push(r);
      state.fx.push({ type: 'path', rid: r.id, x: m.x, y: m.y, sid: w.sid, sid2: w.sid2, until: r.until });
      return { good: true };
    },
  },

  tuer: {
    start(state, tale, me, q) {
      if (me.rise) return null;
      const p = spotAround(state, tale, me.leader, 200, 420);
      const far = p && state.settlements.filter((s) => dist(s, p) > q.far);
      if (!far?.length) return null;
      const s = pick(tale, far), e = spotAround(state, tale, s, 90, 160);
      return e && { ...p, x2: e.x, y2: e.y, sid: s.id };
    },
    // Nur wer davor stehen bleibt, geht hindurch: Vorbeilaufen ist erlaubt.
    tick(state, w, me, q) {
      const L = me.leader;
      if (L.dead > 0 || L.task || me.rise || dist(L, w) > q.near) return null;
      L.x = w.x2; L.y = w.y2; L.channel = 0;
      return { good: true };
    },
  },

  vogelscheuche: {
    start(state, tale, me) {
      const list = state.settlements.filter((s) => unaffiliated(s) >= 12 && dist(s, me.leader) < 1000);
      if (!list.length) return null;
      const s = pick(tale, list), p = spotAround(state, tale, s, 110, 170);
      return p && { ...p, sid: s.id };
    },
    tick(state, w, me, q, near) {
      if (!near) return null;
      const s = state.settlements[w.sid], n = Math.min(unaffiliated(s), Math.max(1, unaffiliated(s) * q.convert));
      addFollowers(s, 0, n);
      me.stats.converted += n;
      state.fx.push({ type: 'convert', x: s.x, y: s.y, cid: 0, n });
      return { good: true, vals: { n: Math.max(1, Math.round(n)) } };
    },
    end(state, w, q) { const s = state.settlements[w.sid]; for (const k in s.faith) addFaith(s, k, -q.lose); return { good: false }; },
  },

  wolke: {
    start(state, tale, me) { const p = spotAround(state, tale, me.leader, 150, 300); return p && { ...p, vx: 0, vy: 0, wet: [] }; },
    tick(state, w, me, q) {
      const L = me.leader, to = { x: L.x + 34, y: L.y - 46 }, d = dist(to, w);
      const v = L.dead > 0 ? { vx: 0, vy: 0 } : flow(w, to, Math.min(q.speed, d / SIM.econInterval));
      w.vx = v.vx; w.vy = v.vy;
      for (const s of state.settlements) {
        if (w.wet.includes(s.id) || dist(s, w) > q.town) continue;
        w.wet.push(s.id);
        s.plague = 0;
        s.pop = Math.max(s.pop, Math.min(s.pop * (1 + q.pop), s.cap));
        if (w.wet.length === 1) logMsg(state, fill(WONDER_TEXT.wolke.mitte, { ort: s.name }), 'good');
      }
      return null;
    },
    end: (state, w) => ({ good: w.wet.length > 0 }),
  },

  huhn: {
    start: (state, tale, me) => spotAround(state, tale, me.leader, 180, 450),
    tick(state, w, me, q, near) {
      const n = state.next;
      if (!near || !n) return null;
      me.influence += q.influence;
      return { good: true, vals: { was: EVENT_NAME[n.kind] ?? 'Wetter', n: Math.max(1, Math.round((n.at - state.time) / 5) * 5) } };
    },
  },
};

// Straße, wie sie das Kind schneidet: fast gerade. bridge = führt über Wasser
function shortcut(state, a, b) {
  const len = dist(a, b), bend = (hash2(state.seed + 33, a.id, b.id) - 0.5) * ROADS.bend * 0.5 * len;
  const r = {
    id: 0, a: a.id, b: b.id, ax: a.x, ay: a.y,
    cx: (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend, cy: (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend,
    bx: b.x, by: b.y, len, bridge: false, cut: 0,
  };
  for (let t = 0.1; t < 0.95; t += 0.05) { const p = roadPoint(r, t); if (isWater(state.seed, p.x, p.y)) r.bridge = true; }
  return r;
}

// ---------- Ablauf ----------

const wonderVals = (state, w) => ({ ort: state.settlements[w.sid]?.name, ort2: state.settlements[w.sid2]?.name });

// Überraschung auslösen (auch für Tests). Rückgabe: der Wunderling oder null, wenn sie gerade nicht passt.
export function startWonder(state, kind) {
  const tale = taleOf(state), q = WONDER[kind];
  if (state.wonder) return null;
  const more = KINDS[kind].start(state, tale, state.cults[0], q);
  if (!more) return null;
  const w = { kind, x: 0, y: 0, vx: 0, vy: 0, from: state.time, until: state.time + q.time, sid: null, ...more };
  state.wonder = w;
  const text = fill(WONDER_TEXT[kind].start, wonderVals(state, w));
  logMsg(state, text, 'info');
  state.fx.push({ type: 'wonder', kind, x: w.x, y: w.y, text });
  return w;
}

function endWonder(state, { good = false, vals = {} }) {
  const w = state.wonder;
  state.wonder = null;
  const text = fill(WONDER_TEXT[w.kind][good ? 'gut' : 'aus'], { ...wonderVals(state, w), ...vals });
  if (good && w.kind !== 'schildkroete') noteDeed(state, { what: w.kind, who: 0, sid: w.sid, sid2: w.sid2 ?? null });
  logMsg(state, text, good ? 'good' : 'info');
  state.fx.push({ type: 'wonderEnd', kind: w.kind, x: w.x, y: w.y, text, good });
}

function tickPaths(state) {
  if (!state.roads.some((r) => r.until && r.until <= state.time)) return;
  for (const r of state.roads) if (r.until && r.until <= state.time) { const m = roadPoint(r, 0.5); state.fx.push({ type: 'pathEnd', rid: r.id, x: m.x, y: m.y }); }
  state.roads = state.roads.filter((r) => !r.until || r.until > state.time);
}

export function tickWonder(state, dt) {
  const tale = taleOf(state), me = state.cults[0], w = state.wonder;
  tickPaths(state);
  if (w) {
    w.x += w.vx * dt; w.y += w.vy * dt;
    const near = me.leader.dead <= 0 && dist(me.leader, w) <= WONDER.near;
    const done = KINDS[w.kind].tick(state, w, me, WONDER[w.kind], near);
    if (done) endWonder(state, done);
    else if (state.time >= w.until) endWonder(state, KINDS[w.kind].end?.(state, w, WONDER[w.kind]) ?? { good: false });
    return;
  }
  tale.wonderAt ??= state.time + range(tale, ...WONDER.first);
  if (state.time < tale.wonderAt) return;
  // Nicht mitten ins Finale oder ins Grab hinein
  if (me.rise || me.leader.dead > 0 || state.cults.some((c) => c.rise?.act === 2)) { tale.wonderAt = state.time + WONDER.retry; return; }
  if (!tale.bag.length) tale.bag = shuffle(tale, [...WONDER_KINDS]);
  for (const kind of [...tale.bag]) {
    if (!startWonder(state, kind)) continue;
    tale.bag = tale.bag.filter((k) => k !== kind);
    tale.wonderAt = state.time + range(tale, ...WONDER.gap);
    return;
  }
  tale.wonderAt = state.time + WONDER.retry;
}
