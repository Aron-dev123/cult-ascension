// Gerüchte, Kommentare der Rivalen und Fassungen der Meldungen. Texte: data/rumors.js, data/stories.js.
//
// tickTales läuft am Ende jedes Wirtschaftstakts: Es vergleicht den Spielstand mit dem letzten Takt und
// erkennt daran Taten (state.deeds). So hängt nichts davon ab, wann die Oberfläche state.fx leert.
// Effekte: rumor {text, cid?, sid?} · say {cid, group, text} · epithet {cid, text, name}
// state.rumors: die letzten zwölf Gerüchte { t, text, cid, sid }, neueste hinten.
import { EVENTS } from './config.js';
import { rand, range, pick } from './rng.js';
import { dist, nearestSettlement } from './state.js';
import { isDone } from './buildings.js';
import { EVENT_TEXT } from './data/events.js';
import { VARIANTS, SAY, fill } from './data/stories.js';
import { RUMOR_LIST, OPENINGS, SITUATIONS } from './data/rumors.js';
import { TALE, DEEDS, taleOf, noteDeed, noteChoice, deedVals, fits, prune, pickFresh, tickEpithets } from './legend.js';
import { tickWonder } from './surprises.js';

export { noteDeed, noteChoice };

export function tickTales(state, dt) {
  const tale = taleOf(state);
  if (tale.seen) watch(state, tale.seen);
  prune(state);
  tickRumors(state, tale);
  tickSay(state, tale);
  tickEpithets(state);
  tickWonder(state, dt);        // nach watch und vor snapshot: Wunderlinge zählen nicht als Taten anderer
  tale.seen = snapshot(state);
}

// ---------- Taten erkennen ----------

const power = (c, id) => c.stats.powers[id] || 0;
const hasTemple = (state, cid) => state.buildings.some((b) => b.cid === cid && b.type === 'tempel' && isDone(state, b));

// Alles, was sich im nächsten Takt vergleichen lässt
function snapshot(state) {
  const old = state.tale.seen;
  return {
    t: state.time,
    scars: state.scars.filter((r) => r.t >= state.time).length,
    cults: state.cults.map((c, i) => ({
      alive: c.alive, peak: c.stats.peak, tier: c.tier, deaths: c.stats.deaths, broken: c.stats.broken, pacts: c.stats.pacts, feasts: c.stats.feasts,
      zorn: power(c, 'zorn'), zeichen: power(c, 'zeichen'), stolen: Math.floor((c.stats.stolen || 0) / 60),
      rise: !!c.rise, ready: c.duelReady, betray: c.ai?.betray?.target ?? null, with: { ...c.pacts }, aides: c.disciples.map((d) => d.id),
      temple: old?.cults[i]?.temple || hasTemple(state, c.id),
      throne: state.buildings.find((b) => b.type === 'thron' && b.cid === c.id)?.id ?? null,
    })),
    places: state.settlements.map((s) => ({ plague: s.plague, riot: s.riot, riotCid: s.riotCid, holy: s.holy, feast: s.feast, charter: s.lord?.charter ?? null })),
    cuts: Object.fromEntries(state.roads.filter((r) => r.cut > state.time).map((r) => [r.id, r.cut])),
    spot: state.spot ? { x: state.spot.x, y: state.spot.y, until: state.spot.until } : null,
    challenge: state.challenge && !state.challenge.stand ? state.challenge.from : null,
  };
}

function watch(state, seen) {
  const now = state.time, sidAt = (p) => nearestSettlement(state, p.x, p.y)?.id ?? null;
  const scars = state.scars.filter((r) => r.t >= seen.t).slice(seen.scars);
  const alive = (cid) => !!state.cults[cid]?.alive;
  const note = (what, who, more) => noteDeed(state, { what, who, ...more });

  // Duelle: Jede Narbe nennt den Sieger, gefallen ist, wessen Tode gestiegen sind
  const fallen = state.cults.filter((c, i) => c.stats.deaths > (seen.cults[i]?.deaths ?? 0)).map((c) => c.id);
  for (const r of scars.filter((o) => o.kind === 'duel')) {
    const k = fallen.findIndex((cid) => cid !== r.cid);
    if (k < 0) continue;
    const [loser] = fallen.splice(k, 1), sid = sidAt(r);
    note('sieg', r.cid, { wen: loser, sid });
    note('niederlage', loser, { wen: r.cid, sid });
  }

  state.cults.forEach((c, i) => {
    const o = seen.cults[i];
    if (!o) {
      const parent = state.cults.find((p) => p !== c && p.godGen === c.godGen);
      if (parent) note('spaltung', parent.id, { wen: c.id, sid: c.heart });
      return;
    }
    const at = sidAt(c.leader);
    if (c.stats.peak > o.peak && (c.tier === 1 || c.tier === 2)) note('aufstieg', c.id, { sid: at, n: c.tier });
    if (c.tier === 3 && o.tier < 3) note('vollendet', c.id, { sid: at });
    if (c.rise && !o.rise) note('erhebung', c.id, { sid: at });
    if (!c.rise && o.rise && c.tier < 3) note('gescheitert', c.id, { sid: at });
    if (o.alive && !c.alive && !scars.some((r) => r.kind === 'duel')) note('erloschen', c.id);
    if (power(c, 'zorn') > o.zorn) wrath(state, c, scars, sidAt, note);
    if (c.stats.feasts > o.feasts) {
      const s = state.settlements.find((p, k) => p.feastBy === c.id && p.feast > (seen.places[k].feast || 0));
      if (s) note('fest', c.id, { sid: s.id });
    }
    if (Math.floor((c.stats.stolen || 0) / 60) > o.stolen) note('abwerbung', c.id, { sid: at });
    if (!o.temple && hasTemple(state, c.id)) note('tempel', c.id, { sid: sidAt(state.buildings.find((b) => b.cid === c.id && b.type === 'tempel' && isDone(state, b))) });
    const throne = state.buildings.find((b) => b.type === 'thron' && b.cid === c.id);
    if (throne && throne.id !== o.throne) note('thron', c.id, { sid: sidAt(throne) });
    for (const id of o.aides) {
      if (c.disciples.some((d) => d.id === id)) continue;
      const to = state.cults.find((p) => p !== c && p.disciples.some((d) => d.id === id));
      if (to) note('ueberlaufen', c.id, { wen: to.id, name: to.disciples.find((d) => d.id === id).name });
    }
    // Pakte: jeder nur einmal, aus Sicht des Kults mit der kleineren Nummer
    for (const p of state.cults) {
      if (p.id <= c.id || !seen.cults[p.id]) continue;
      const q = seen.cults[p.id], had = (o.with[p.id] || 0) > now, has = (c.pacts[p.id] || 0) > now;
      if (has && !((o.with[p.id] || 0) > seen.t) && c.stats.pacts > o.pacts && p.stats.pacts > q.pacts) note('pakt', c.id, { wen: p.id });
      if (!had || has || !c.alive || !p.alive) continue;
      const by = c.stats.broken > o.broken || o.betray === p.id ? c : p.stats.broken > q.broken || q.betray === c.id ? p : null;
      if (by) note('verrat', by.id, { wen: by === c ? p.id : c.id });
    }
  });

  state.settlements.forEach((s, i) => {
    const o = seen.places[i], sid = s.id;
    if (o.plague > 2 && s.plague <= 0) {
      const by = state.cults.find((c, k) => c.alive && power(c, 'zeichen') > (seen.cults[k]?.zeichen ?? 0))
        || state.cults.find((c) => c.alive && c.disciples.some((d) => d.sid === sid && d.trait === 'heiler' && !d.moving));
      if (by) note('heilung', by.id, { sid });
    }
    if (o.riot && !s.riot && o.riotCid !== null) note(now < o.riot ? 'beruhigt' : 'aufgegeben', o.riotCid, { sid });
    if (s.size === 2 && s.holy !== null && s.holy !== o.holy) note('weihe', s.holy, { sid });
    if (s.lord && s.lord.charter !== null && s.lord.charter !== o.charter) note('freibrief', s.lord.charter, { sid });
  });

  for (const r of state.roads) {
    if (r.cut <= now || seen.cuts[r.id] === r.cut) continue;
    const m = scars.find((o) => o.kind === 'beben');
    if (m) note('wegbruch', m.cid, { sid: r.a, sid2: r.b, wen: ownerOf(state, r.a, m.cid) });
  }
  for (const r of scars) if (r.kind === 'enthuellung') note('skandal', r.cid, { sid: sidAt(r) });

  if (seen.spot && !state.spot && now < seen.spot.until) {
    const by = state.cults.filter((c) => c.alive && c.leader.dead <= 0).sort((a, b) => dist(a.leader, seen.spot) - dist(b.leader, seen.spot))[0];
    if (by && dist(by.leader, seen.spot) < EVENTS.spotRange * 3) note('fund', by.id, { sid: sidAt(seen.spot) });
  }
  const me = state.cults[0];
  if (seen.challenge !== null && !state.challenge && !state.duel && alive(seen.challenge) && me.duelReady === seen.cults[0].ready) note('gekniffen', 0, { wen: seen.challenge });
}

// Wem gehört ein Ort überwiegend, außer cid?
function ownerOf(state, sid, cid) {
  const s = state.settlements[sid];
  let best = null;
  for (const k in s.f) if (+k !== cid && s.f[k] >= 1 && state.cults[k].alive && (best === null || s.f[k] > s.f[best])) best = +k;
  return best;
}

// Zorn: getroffener Ort oder Thron (Narbe „zorn"), zerstörtes Gebäude (Ruine) oder abgefangen
function wrath(state, c, scars, sidAt, note) {
  const hit = scars.find((r) => r.kind === 'zorn' && r.cid === c.id);
  const ruin = scars.find((r) => r.kind === 'ruin' && r.type !== 'thron' && r.cid !== c.id);
  if (hit) {
    const throne = state.buildings.find((b) => b.type === 'thron' && b.x === hit.x && b.y === hit.y), sid = sidAt(hit);
    note('zorn', c.id, { sid, wen: throne ? throne.cid : ownerOf(state, sid, c.id) });
  } else if (ruin) note('zorn', c.id, { sid: sidAt(ruin), wen: ruin.cid });
  else note('abgewehrt', c.id, {});
}

// ---------- Gerüchte ----------

const byKind = {};
for (const r of RUMOR_LIST) (byKind[r.what] ||= []).push(r);

// Welche Lagen stimmen gerade? Liste aus { what, who, sid }
function situations(state) {
  const list = [], alive = state.cults.filter((c) => c.alive), later = state.time > 180;
  const top = alive.reduce((a, b) => (b.followers > a.followers ? b : a), alive[0]);
  if (top && later) list.push({ what: 'gross', who: top.id });
  for (const c of alive) {
    const add = (what, sid = null) => list.push({ what, who: c.id, sid });
    if (c.offerings > 350) add('reich');
    if (later && c.offerings < 12) add('arm');
    if (c.net.length >= 5) add('netz');
    if (c.stats.built >= 8) add('bauten');
    if (c.leader.dead > 3) add('tod');
    const weak = state.settlements.find((s) => (s.f[c.id] || 0) >= 5 && s.faith[c.id] < 32);
    if (weak) add('schwach', weak.id);
    if (state.winter > state.time) add('winter');
    if (state.eclipse > state.time) add('finsternis');
    add('still');
  }
  const ill = state.settlements.find((s) => s.plague > 15);
  if (ill) list.push({ what: 'seuche', who: 0, sid: ill.id });
  return list;
}

// Passende, länger nicht gehörte Texte zu einer Tat oder Lage
function rumorsFor(state, d) {
  const vals = deedVals(state, { wen: null, sid2: null, ...d }), side = d.who === 0 ? 'du' : 'er';
  return { vals, texts: (byKind[d.what] || []).filter((r) => r.who === side && (r.epoch === 'alle' || r.epoch === state.epoch) && fits(r.text, vals)) };
}

export function rumorText(state, r, vals, opening = '') { return (r.epoch === 'alle' ? opening : '') + fill(r.text, vals); }

function tickRumors(state, tale) {
  if (state.time < tale.rumorAt) return;
  // Gewicht: wichtig, frisch, noch nicht erzählt; Taten von dir und an dir gehen vor
  const deeds = state.deeds.filter((d) => d.who !== null && d.told < 2 && state.time - d.t < TALE.fresh)
    .map((d) => [d, (DEEDS[d.what] * (d.who === 0 || d.wen === 0 ? 1.6 : 1) * (1 - (state.time - d.t) / TALE.fresh / 2)) / (1 + d.told * 2)]);
  const lage = situations(state).map((d) => [d, d.who === 0 ? 2 : 1]);
  const groups = rand(tale) < TALE.deedShare ? [deeds, lage] : [lage, deeds];
  for (const list of groups) {
    while (list.length) {
      const [d] = list.splice(roulette(tale, list), 1)[0];
      const { vals, texts } = rumorsFor(state, d), r = pickFresh(state, texts, (o) => o.id);
      if (!r) continue;
      if (d.told !== undefined) d.told++;
      const starts = OPENINGS[state.epoch].filter((o) => o !== tale.last.opening);
      const opening = r.epoch === 'alle' ? pick(tale, starts) : '';
      if (opening) tale.last.opening = opening;
      const text = rumorText(state, r, vals, opening);
      state.rumors.push({ t: state.time, text, cid: d.who, sid: d.sid ?? null });
      if (state.rumors.length > TALE.rumors) state.rumors.shift();
      state.fx.push({ type: 'rumor', text, cid: d.who, sid: d.sid ?? null });
      tale.rumorAt = state.time + range(tale, ...TALE.rumorGap);
      return;
    }
  }
  tale.rumorAt = state.time + TALE.rumorRetry;
}

function roulette(tale, list) {
  let r = rand(tale) * list.reduce((a, [, w]) => a + w, 0);
  for (let i = 0; i < list.length; i++) { r -= list[i][1]; if (r <= 0) return i; }
  return list.length - 1;
}

// ---------- Rivalen kommentieren ----------

export const SAY_GROUPS = ['drohung', 'niederlage', 'pakt', 'neid', 'triumph', 'erhebung'];
const ATTACKS = ['zorn', 'wegbruch', 'verrat', 'abwerbung', 'abgewehrt'];
const SUCCESS = ['tempel', 'aufstieg', 'heilung', 'fest', 'weihe', 'freibrief', 'beruhigt', 'sieg', 'fund'];
const SETBACK = ['gescheitert', 'skandal', 'spaltung', 'aufgegeben', 'niederlage', 'ueberlaufen', 'abgewehrt'];

// Wer sagt etwas zu dieser Tat, und in welcher Stimmung? { cid, group } oder null
export function reaction(state, d, tale = taleOf(state)) {
  const can = (cid) => cid !== null && cid !== 0 && state.cults[cid]?.alive;
  const say = (cid, group) => (can(cid) ? { cid, group } : null);
  const others = state.cults.filter((c) => can(c.id) && c.leader.dead <= 0);
  const anyone = (group) => (others.length ? { cid: pick(tale, others).id, group } : null);
  if (d.what === 'pakt') return d.who === 0 ? say(d.wen, 'pakt') : null;
  if (d.who === 0) {
    if (d.what === 'sieg' && can(d.wen)) return say(d.wen, 'niederlage');
    if (d.what === 'niederlage' || d.what === 'gekniffen') return say(d.wen, 'triumph');
    if (ATTACKS.includes(d.what)) return say(d.wen, 'drohung');
    if (d.what === 'erhebung' || d.what === 'thron') return anyone('drohung');
    if (d.what === 'gescheitert' || d.what === 'skandal') return anyone('triumph');
    return SUCCESS.includes(d.what) ? anyone('neid') : null;
  }
  if (d.what === 'erhebung') return say(d.who, 'erhebung');
  if (d.wen === 0 && ATTACKS.includes(d.what)) return say(d.who, 'drohung');
  if (SETBACK.includes(d.what)) return say(d.who, 'niederlage');
  return SUCCESS.includes(d.what) || d.what === 'thron' ? say(d.who, 'triumph') : null;
}

const HOSTILE = ['abwerben', 'stoeren', 'duell', 'angriff'];

function tickSay(state, tale) {
  // Das Gewichtigste der neuen Taten wartet auf seinen Auftritt
  for (const d of state.deeds) {
    if (d.id <= tale.heard) continue;
    const r = reaction(state, d, tale), w = DEEDS[d.what] * (d.who === 0 || d.wen === 0 ? 2 : 1);
    if (r && (!tale.speak || w >= tale.speak.w)) tale.speak = { ...r, w, until: state.time + TALE.sayKeep };
  }
  tale.heard = tale.n;
  if (tale.speak && state.time > tale.speak.until) tale.speak = null;
  if (state.time < tale.sayAt) return;
  if (!tale.speak && state.time - tale.spoke > TALE.sayIdle) {
    const c = state.cults.find((o) => o.alive && o.ai && o.leader.dead <= 0 && o.ai.intent?.cid === 0 && HOSTILE.includes(o.ai.intent.kind));
    if (c) tale.speak = { cid: c.id, group: 'drohung', w: 0, until: state.time };
  }
  if (!tale.speak) return;
  const { cid, group } = tale.speak, c = state.cults[cid];
  tale.speak = null;
  if (!c.alive || !SAY[c.personality]) return;
  const line = pickFresh(state, SAY[c.personality][group].map((text, i) => ({ text, id: `${c.personality}.${group}.${i}` })), (o) => o.id);
  if (!line) return;
  state.fx.push({ type: 'say', cid, group, text: line.text });
  tale.spoke = state.time;
  tale.sayAt = state.time + TALE.sayGap;
}

// ---------- Fassungen ----------

// Eine Fassung der Meldung kind, nie zweimal dieselbe hintereinander.
// params: { s: Ortsname, n: Zahl, wer: Name, was: Wort }, je nach Meldung. Alle Arten: VARIANT_KINDS in data/stories.js
export function variants(kind, state, params = {}) {
  const tale = taleOf(state), given = EVENT_TEXT[state.epoch][kind];
  const list = [...(given ? [typeof given === 'function' ? given('{s}') : given] : []), ...(VARIANTS[state.epoch][kind] || VARIANTS.alle[kind] || [])];
  if (!list.length) return '';
  const last = tale.last[kind] ?? -1;
  let i = Math.floor(rand(tale) * (list.length - (last >= 0 && list.length > 1 ? 1 : 0)));
  if (last >= 0 && list.length > 1 && i >= last) i++;
  tale.last[kind] = i;
  return fill(list[i], params);
}

// Wie EVENT_TEXT[epoch], aber mit wechselnden Fassungen
export function eventTexts(state) {
  const tx = {};
  for (const kind in EVENT_TEXT[state.epoch]) {
    if (typeof EVENT_TEXT[state.epoch][kind] === 'function') tx[kind] = (s) => variants(kind, state, { s });
    else Object.defineProperty(tx, kind, { get: () => variants(kind, state) });
  }
  return tx;
}
