// Neuer Spielstand und Hilfsfunktionen zum Lesen des Zustands. Aufbau: PLAN.md, Abschnitt 4.
//
// Effekte in state.fx (Ton, Partikel, Meldungen; nicht gespeichert), alle mit {type, …}:
//   toast text kind · preach x y cid · convert x y cid n · ascend cid tier · build x y cid · destroy x y cid · ruin x y cid
//   power id x y cid radius gained boosted · guard x y cid · event kind x? y? · death cid by x y · respawn cid x y
//   schism x y cid · betray cid target · holy/unholy cid sid x y · netlink cid sid x y · cut rid x y cid until
//   unlock cid kind id · decision kind · commandment cid id · disciple cid did kind('neu'|'los'|'da') x y · defect cid to did x y
//   gift cid sid x y · charter cid|null sid x y · broadcast cid sid x y · scandal cid x y · feast cid sid x y · fire cid sid x y
//   spot kind x y · spotTaken cid kind n x y · eclipse until · rise cid bid x y · riseAct cid act · riseHit cid x y loss by
//   riseEnd cid won reason x y · victory · defeat reason cid?
//   rumor text cid? sid? · say cid group text · epithet cid text name · wonder/wonderEnd kind x y text (good) · path rid x y sid sid2 until · pathEnd rid x y
import { WORLD, START, FAITH, TIERS, DUEL, META, OMEN, HERESY } from './config.js';
import { generateWorld, makeRoads } from './world.js';
import { rand, int, pick, shuffle, seedFromString } from './rng.js';
import { EPOCHS, PLAYER_CULT } from './data/epochs.js';
import { DOCTRINES } from './data/doctrines.js';
import { PERSONALITIES, PERSONALITY_IDS, DIFFICULTY } from './data/personalities.js';
import { applyBlessings } from './meta.js';
import { OMENS } from './data/trials.js';
import { setupEpoch } from './epochrules.js';

export const STATE_VERSION = 2;
export const PLAYER = 0;
export const CULT_COLORS = ['#ffcf4a', '#e2474b', '#3fc1c9', '#a46bf5', '#6fcf5b', '#ff8a3d', '#f06bb4'];

function settlementName(st, epoch, used) {
  const parts = EPOCHS[epoch].settlementParts;
  for (let i = 0; i < 50; i++) {
    const n = parts.map((p) => pick(st, p)).join('').replace(/-$/, '');
    if (!used.has(n) && n.length > 2) { used.add(n); return n; }
  }
  return `Ort ${used.size + 1}`;
}

function makeSigil(st) {
  return { rays: int(st, 0, 7), shape: int(st, 0, 3), rot: rand(st) * Math.PI, ring: rand(st) < 0.6 };
}

export function makeCult(st, id, opts) {
  return {
    id,
    name: opts.name,
    god: opts.god,
    godGen: opts.godGen,
    leaderName: opts.leaderName,
    color: opts.color,
    sigil: { ...makeSigil(st), ...opts.sigil },
    isPlayer: !!opts.isPlayer,
    personality: opts.personality || null,
    doctrine: opts.doctrine,
    commandments: [],
    commandmentsOffered: 0,   // so oft durfte schon ein Gebot gewählt werden (Prophet, Halbgott)
    blessings: [],
    incomeMult: opts.incomeMult ?? 1,
    offeringMult: 1,
    ai: opts.isPlayer ? null : { think: 0, pactOffer: 0, intent: { kind: 'predigen' } },
    alive: true,
    tier: 0,
    offerings: START.offerings,
    influence: START.influence,
    followers: 0,
    cd: {},
    lives: opts.lives ?? 0,
    duelReady: 0,         // Zeitpunkt, ab dem wieder Duelle möglich sind
    pacts: {},
    heart: opts.heart ?? null,
    heartReady: 0,        // ab dann darf der Herzort wieder wandern
    net: [],
    unlocked: { buildings: ['altar', 'tempel'], powers: [] },
    scandal: 0,
    disciples: [],
    extraSlots: 0,
    recruitAt: 0,
    rise: null,
    pilgrimT: 0,          // Gebot „wandern"
    // Zähler für Prüfungen und Rückblick
    stats: { converted: 0, stolen: 0, gods: 0, duels: 0, peak: 0, deaths: 0, built: 0, pacts: 0, broken: 0, stopped: 0, maxNet: 0, maxDisciples: 0, feasts: 0, broadcasts: 0, gifts: 0, powers: {} },
    leader: { x: opts.x, y: opts.y, task: null, channel: 0, dead: 0, face: 1 },
  };
}

const cleanName = (v, fallback) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 40) : fallback);

// cult: { name, god, godGen, leaderName, sigil: {shape, rays, ring, rot}, color }, alles freiwillig.
// blessings: angelegte Segen. startSid: Startort (Segen „wahl", siehe startChoices).
export function newGame({ seed = Date.now() >>> 0, epoch = 'stamm', difficulty = 'normal', blessings = [], cult = {}, doctrine = 'wurzel', omens = [], daily = false, startSid = null } = {}) {
  if (typeof seed === 'string') seed = seedFromString(seed);
  if (!EPOCHS[epoch]) epoch = 'stamm';
  if (!DIFFICULTY[difficulty]) difficulty = 'normal';
  if (!DOCTRINES[doctrine]) doctrine = 'wurzel';
  const st = { rng: seed | 0 };
  const gen = generateWorld(st, seed);
  const used = new Set();
  const settlements = gen.settlements.map((s, i) => ({
    id: i, name: settlementName(st, epoch, used),
    x: s.x, y: s.y, size: s.size, pop: s.pop, cap: s.cap,
    f: {}, faith: {}, fatigue: {}, plague: 0, heresy: {},
    holy: null, holyT: {},
    veil: null, bounty: 0, bountyBy: null, feast: 0, feastBy: null, lit: 0, riot: 0, riotCid: null,
    lord: null,
  }));

  const state = {
    version: STATE_VERSION,
    seed,
    epoch,
    difficulty,
    omens: [...new Set(omens)].filter((id) => OMENS[id]).slice(0, META.omenMax),
    daily: !!daily,
    time: 0,
    phase: 0,            // Tageszeit, siehe clock.js
    dark: 0,             // wie weit die lange Nacht heraufgezogen ist, 0..1
    econT: 0,
    rng: st.rng,
    nextId: 1000,        // Kennungen ab 1000, damit sie nie mit Ortsnummern verwechselt werden
    kraftorte: gen.kraftorte,
    settlements,
    roads: makeRoads(seed, settlements),
    cults: [],
    buildings: [],
    scars: [],
    wanderers: [],
    spot: null,
    decision: null,
    queue: [],           // wartende Entscheidungen
    next: null,          // nächstes Ereignis, schon ausgewürfelt
    forecast: null,
    eclipse: 0, eclipseFrom: 0,
    winter: 0,
    drought: null,       // { from, until }: das Land ist dürr (nur Anblick, die Gaben sind schon weg)
    wet: 0,              // bis dahin regnet es nach einem Regenwunder
    trend: 0,
    duel: null, challenge: null, pactOffer: null,
    deeds: [], rumors: [],   // Taten und Gerüchte, siehe legend.js und rumors.js
    wonder: null,        // Überraschung auf der Karte, siehe surprises.js
    tale: null,          // Notizen der Geschichten, legt legend.js an
    log: [],
    fx: [],
    outcome: null,
    won: false,
  };

  const start = startSpot(state, startSid);
  const tpl = PLAYER_CULT[epoch];
  const god = cleanName(cult.god, tpl.god);
  // Ohne mitgelieferten Genitiv ist die Schreibweise in Anführungszeichen immer richtig
  const godGen = cleanName(cult.godGen, god === tpl.god ? tpl.godGen : `„${god}"`);
  const player = makeCult(state, PLAYER, {
    name: cleanName(cult.name, `Kult ${godGen}`),
    god, godGen, leaderName: cleanName(cult.leaderName, tpl.leader), color: cult.color || CULT_COLORS[0], sigil: cult.sigil,
    isPlayer: true, lives: DUEL.lives, doctrine, heart: start.id, x: start.x + 40, y: start.y + 30,
  });
  applyBlessings(player, blessings.slice(0, META.equipMax));
  if (state.omens.includes('karg')) player.offeringMult *= OMEN.offerings;
  state.cults.push(player);
  addFollowers(start, PLAYER, START.followers);
  state.startSettlement = start.id;
  addRivals(state, start);
  setupEpoch(state);
  for (const c of state.cults) c.followers = followersOf(state, c.id);
  return state;
}

// Kleine oder mittlere Orte möglichst nah an der Kartenmitte zuerst.
function startOrder(state) {
  const mid = { x: WORLD.size / 2, y: WORLD.size / 2 }, d = (s) => dist(s, mid);
  return [...state.settlements].sort((a, b) => (a.size === 2) - (b.size === 2) || d(a) - d(b));
}

function startSpot(state, sid) {
  const order = startOrder(state);
  return order.slice(0, META.startChoices).find((s) => s.id === sid) || order[0];
}

// Segen „wahl": die drei möglichen Startorte dieser Karte, der erste ist die Vorgabe.
export function startChoices({ seed, epoch = 'stamm' }) {
  const state = newGame({ seed, epoch });
  return startOrder(state).slice(0, META.startChoices).map((s) => ({
    sid: s.id, name: s.name, x: s.x, y: s.y, size: s.size, pop: s.pop,
    roads: state.roads.filter((r) => r.a === s.id || r.b === s.id).length,
    kraftort: Math.round(minDist(s, state.kraftorte)),
  }));
}

const freeColor = (state) => {
  const used = new Set(state.cults.filter((c) => c.alive).map((c) => c.color.toLowerCase()));
  return CULT_COLORS.find((c) => !used.has(c));
};

// Rivalen starten möglichst weit von dir und voneinander entfernt.
function addRivals(state, start) {
  const diff = DIFFICULTY[state.difficulty];
  const ep = EPOCHS[state.epoch];
  const personalities = shuffle(state, [...PERSONALITY_IDS]);
  const leaders = shuffle(state, [...ep.leaders]);
  const gods = shuffle(state, [...ep.gods]);
  const taken = [start];
  for (let i = 0; i < diff.rivals; i++) {
    const home = state.settlements
      .filter((s) => !taken.includes(s) && s.size < 2)
      .sort((a, b) => minDist(b, taken) - minDist(a, taken))[0];
    taken.push(home);
    const [god, godGen] = gods[i % gods.length];
    const personality = personalities[i % personalities.length];
    const cult = makeCult(state, state.cults.length, {
      name: pick(state, ep.cultForms).replace('{g}', godGen),
      god, godGen, leaderName: leaders[i % leaders.length], color: freeColor(state),
      personality, doctrine: PERSONALITIES[personality].doctrine, incomeMult: diff.income, lives: diff.aiLives,
      heart: home.id, x: home.x + 40, y: home.y - 30,
    });
    state.cults.push(cult);
    addFollowers(home, cult.id, START.followers);
  }
}

const minDist = (s, list) => Math.min(...list.map((o) => dist(o, s)));

// Ketzerei: ein Teil der Anhänger spaltet sich als eigener KI-Kult ab.
export function createSplinter(state, parent, s) {
  const color = freeColor(state);
  if (!color || state.cults.filter((c) => c.alive && c.splinter).length >= HERESY.maxSplinters) return null;
  const ep = EPOCHS[state.epoch];
  const leaderName = pick(state, ep.leaders.filter((n) => !state.cults.some((c) => c.leaderName === n))) || 'Abtrünniger';
  const personality = pick(state, ['eiferer', 'intrigant', 'spiegel']);
  const cult = makeCult(state, state.cults.length, {
    name: `Abtrünnige ${parent.isPlayer ? 'deines Kults' : parent.godGen}`,
    god: `${parent.god} (wahre Lehre)`, godGen: parent.godGen,
    leaderName, color, personality, doctrine: PERSONALITIES[personality].doctrine,
    incomeMult: DIFFICULTY[state.difficulty].income, heart: s.id, x: s.x + 30, y: s.y + 30,
  });
  cult.splinter = true;
  state.cults.push(cult);
  const moved = s.f[parent.id] * 0.5;
  s.f[parent.id] -= moved;
  addFollowers(s, cult.id, moved);
  s.faith[cult.id] = 70;
  cult.followers = moved;
  return cult;
}

// ---------- Lesen und kleine Änderungen ----------

export function addFollowers(s, cid, n) {
  s.f[cid] = (s.f[cid] || 0) + n;
  if (s.faith[cid] === undefined) s.faith[cid] = FAITH.start;
}

export function addFaith(s, cid, d) {
  if (s.faith[cid] !== undefined) s.faith[cid] = Math.max(0, Math.min(100, s.faith[cid] + d));
}

export function addFaithEverywhere(state, cid, d) {
  for (const s of state.settlements) if (s.f[cid] > 0) addFaith(s, cid, d);
}

export function unaffiliated(s) {
  let sum = 0;
  for (const k in s.f) sum += s.f[k];
  return Math.max(0, s.pop - sum);
}

export function followersOf(state, cid) {
  let n = 0;
  for (const s of state.settlements) n += s.f[cid] || 0;
  return n;
}

// Kult mit den meisten Anhängern am Ort (null, wenn niemand dort glaubt)
export function dominantCult(s) {
  let best = null, bn = 0;
  for (const k in s.f) if (s.f[k] > bn) { bn = s.f[k]; best = +k; }
  return best;
}

// Verlust eines Orts, der alle Gruppen anteilig trifft
export function shrink(s, k) {
  for (const c in s.f) s.f[c] *= 1 - k;
  s.pop *= 1 - k;
}

export const tierOf = (cult) => TIERS[cult.tier];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Was aus der Liste am nächsten an p liegt, null bei leerer Liste
export function nearest(list, p) {
  let best = null, bd = Infinity;
  for (const o of list) { const d = dist(o, p); if (d < bd) { bd = d; best = o; } }
  return best;
}

// Jemand macht sich auf den Weg zu Ort target. cid = null: ungebunden, n = Köpfe der Gruppe,
// inn = Herberge oder Thron, der ihn anzieht, settle = bleibt sicher am Ziel
export function addWanderer(state, x, y, target, kind, { cid = null, face = 1, n = 1, inn = null, ...more } = {}) {
  state.wanderers.push({ id: state.nextId++, x, y, cid, target, face, kind, n, inn, ...more });
}

// Spur auf der Karte, die nach time Sekunden verschwindet (Ruinen: leaveRuin in buildings.js)
export function addScar(state, kind, { x, y }, cid, time) {
  state.scars.push({ kind, x, y, cid, t: state.time, until: state.time + time });
}

export function logMsg(state, text, kind = 'info') {
  state.log.push({ t: state.time, text, kind });
  if (state.log.length > 40) state.log.shift();
  state.fx.push({ type: 'toast', text, kind });
}
