// Gebäude: Freischaltung, Platzierung, Bauzeit, Ausstattung, Wirkung auf Siedlungen, Ruinen.
import { BUILD, POWERS, TIERS, DISCIPLE, COMMANDMENT } from './config.js';
import { terrainAt, T } from './world.js';
import { logMsg, dist } from './state.js';
import { mult, hasCommandment, buildingName } from './doctrine.js';
import { hasBlessing } from './meta.js';
import { builderPower } from './disciples.js';
import { buildThrone, canBuildThrone } from './rise.js';

// Baumenü in der Reihenfolge der Freischaltung; der Thron hat eigene Regeln (rise.js).
export const BUILDING_TYPES = ['altar', 'tempel', 'statue', 'warte', 'speicher', 'herberge', 'heilhaus', 'schule'];

// ---------- Freischaltung (Gebäude und Wunder) ----------

// Maßgeblich sind die Anhänger; eine erreichte Stufe zählt mindestens wie ihre Schwelle.
export const unlockLevel = (cult) => Math.max(cult.followers, TIERS[cult.tier].at);
const thresholdOf = (kind, id) => (kind === 'buildings' ? BUILD[id].at : POWERS[id].at) ?? 0;

// kind: 'buildings' | 'powers'. Einmal frei bleibt frei.
export const isUnlocked = (cult, kind, id) => cult.unlocked[kind].includes(id) || unlockLevel(cult) >= thresholdOf(kind, id);

export function checkUnlocks(state, cult, powerIds) {
  for (const [kind, ids] of [['buildings', BUILDING_TYPES], ['powers', powerIds]]) {
    for (const id of ids) {
      if (cult.unlocked[kind].includes(id) || unlockLevel(cult) < thresholdOf(kind, id)) continue;
      cult.unlocked[kind].push(id);
      state.fx.push({ type: 'unlock', cid: cult.id, kind, id });
    }
  }
}

// ---------- Zustand und Werte ----------

export const isDone = (state, b) => (b.done ?? 0) <= state.time;
export const hasDone = (state, cid, type) => state.buildings.some((b) => b.cid === cid && b.type === type && isDone(state, b));

// Mit state zählt auch ein Baumeister in der Nähe.
export function buildingStats(b, state = null) {
  const cfg = BUILD[b.type];
  const helper = state ? 1 + DISCIPLE.baumeister.effect * builderPower(state, b.cid, b.x, b.y) : 1;
  return {
    radius: cfg.radius * BUILD.levelRadius[b.level] * (b.hill ? BUILD.hillRadius : 1),
    mult: BUILD.levelMult[b.level] * (b.kraft ? BUILD.kraftortMult : 1) * helper,
  };
}

// ---------- Bauen ----------

// Was ein Bauplatz brächte und ob er erlaubt ist (auch für die Vorschau).
export function siteInfo(state, x, y, cid = 0) {
  const t = terrainAt(state.seed, x, y);
  const kraft = state.kraftorte.some((k) => Math.hypot(k.x - x, k.y - y) <= BUILD.kraftortRange);
  let reason = null;
  if (t === T.WATER) reason = 'Nicht auf Wasser';
  else if (state.buildings.some((b) => Math.hypot(b.x - x, b.y - y) < BUILD.minDist)) reason = 'Zu nah an einem Gebäude';
  else if (state.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < 45)) reason = 'Mitten im Ort';
  else if (!state.settlements.some((s) => (s.f[cid] || 0) >= 1 && Math.hypot(s.x - x, s.y - y) <= BUILD.supportRange)) {
    reason = 'Keine eigenen Anhänger in der Nähe';
  }
  return { ok: !reason, reason, kraft, hill: t === T.HILL };
}

const ownRuin = (state, cid, type, x, y) => state.scars.find((r) => r.kind === 'ruin' && r.cid === cid && r.type === type
  && r.until > state.time && Math.hypot(r.x - x, r.y - y) <= BUILD.rebuildRange);

const builderDiscount = (state, cid, x, y) => 1 - DISCIPLE.baumeister.cost * builderPower(state, cid, x, y);

// Baukosten dieses Kults: Jedes weitere Gebäude desselben Typs wird teurer. Mit Ort auch inklusive Baumeister und Ruine
export function buildCost(state, cid, type, x = null, y = null) {
  const cult = state.cults[cid];
  if (type === 'tempel' && hasBlessing(cult, 'grundstein') && !cult.freeTempleUsed) return 0;
  const have = state.buildings.reduce((n, b) => n + (b.cid === cid && b.type === type ? 1 : 0), 0);
  let cost = BUILD[type].cost * mult(cult, 'buildCost') * (1 + BUILD.costGrowth * have);
  if (x !== null) {
    cost *= builderDiscount(state, cid, x, y);
    if (hasBlessing(cult, 'narben') && ownRuin(state, cid, type, x, y)) cost *= BUILD.rebuildCost;
  }
  return Math.round(cost);
}

// Günstigster Platz mit Nachlass: { x, y, cost } oder null. Ohne Nachlass gilt überall der Listenpreis.
export function dealFor(state, cid, type) {
  const list = buildCost(state, cid, type), cult = state.cults[cid];
  const spots = [...state.scars.filter((r) => r.kind === 'ruin' && r.cid === cid && r.type === type && r.until > state.time)];
  for (const d of cult.disciples) if (d.trait === 'baumeister' && d.sid !== null && !d.moving) for (let a = 0; a < 6.2; a += 0.52) for (const r of [84, 130, 190]) spots.push({ x: d.x + Math.cos(a) * r, y: d.y + Math.sin(a) * r });
  let best = null;
  for (const p of spots) { const cost = buildCost(state, cid, type, p.x, p.y); if (cost < list && (!best || cost < best.cost) && siteInfo(state, p.x, p.y, cid).ok) best = { x: p.x, y: p.y, cost }; }
  return best;
}

export function canBuild(state, cid, type, x, y) {
  if (type === 'thron') return canBuildThrone(state, cid, x, y);
  const site = siteInfo(state, x, y, cid);
  const cost = buildCost(state, cid, type, x, y);
  if (!isUnlocked(state.cults[cid], 'buildings', type)) return { ...site, ok: false, cost, reason: `Erst ab ${BUILD[type].at} Anhängern` };
  if (!site.ok) return { ...site, cost };
  if (state.cults[cid].offerings < cost) return { ...site, ok: false, cost, reason: 'Zu wenig Opfergaben' };
  return { ...site, cost };
}

// Rückgabe: das neue Gebäude oder null. Es wirkt erst, wenn done erreicht ist.
export function build(state, cid, type, x, y) {
  if (type === 'thron') return buildThrone(state, cid, x, y).building ?? null;
  const check = canBuild(state, cid, type, x, y);
  if (!check.ok) return null;
  const cult = state.cults[cid];
  cult.offerings -= check.cost;
  if (check.cost === 0 && type === 'tempel') cult.freeTempleUsed = true;
  cult.stats.built++;
  const ruin = ownRuin(state, cid, type, x, y);
  if (ruin) state.scars.splice(state.scars.indexOf(ruin), 1);
  return addBuilding(state, cid, type, x, y, check);
}

export function addBuilding(state, cid, type, x, y, site) {
  const time = BUILD[type].time * mult(state.cults[cid], 'buildTime');
  const b = { id: state.nextId++, cid, type, x, y, level: 0, kraft: site.kraft, hill: site.hill, born: state.time, done: state.time + time, guard: 0, warded: false };
  state.buildings.push(b);
  state.fx.push({ type: 'build', x, y, cid });
  return b;
}

// Ohne state der Listenpreis, mit state der Preis für den Besitzer (Gebot, Baumeister).
export function upgradeCost(b, state = null) {
  if (b.type === 'thron' || b.level >= 2) return null;
  const base = BUILD.upgradeCost[b.level];
  return state ? Math.round(base * mult(state.cults[b.cid], 'upgradeCost') * builderDiscount(state, b.cid, b.x, b.y)) : base;
}

export function canUpgrade(state, cid, b) {
  const cost = b ? upgradeCost(b, state) : null;
  if (!b || b.cid !== cid) return { ok: false, reason: 'Das gehört dir nicht', cost };
  if (cost === null) return { ok: false, reason: 'Schöner wird es nicht', cost };
  if (!isDone(state, b)) return { ok: false, reason: 'Hier wird noch gebaut', cost };
  if (state.cults[cid].offerings < cost) return { ok: false, reason: 'Zu wenig Opfergaben', cost };
  return { ok: true, cost };
}

export function upgrade(state, cid, b) {
  const check = canUpgrade(state, cid, b);
  if (!check.ok) return false;
  state.cults[cid].offerings -= check.cost;
  b.level++;
  delete b.was;   // frisch ausgebaut: die Fetzen des alten Kults sind weg
  state.fx.push({ type: 'build', x: b.x, y: b.y, cid });
  return true;
}

// ---------- Zerstörung und Schutz ----------

export function leaveRuin(state, b) {
  state.scars.push({ kind: 'ruin', x: b.x, y: b.y, type: b.type, cid: b.cid, level: b.level, kraft: b.kraft, hill: b.hill, t: state.time, until: state.time + BUILD.ruinTime });
  state.fx.push({ type: 'ruin', x: b.x, y: b.y, cid: b.cid });
}

export function destroyBuilding(state, b, byCid) {
  state.buildings = state.buildings.filter((o) => o !== b);
  state.fx.push({ type: 'destroy', x: b.x, y: b.y, cid: byCid });
  leaveRuin(state, b);
  if (b.cid === 0) logMsg(state, `${buildingName(state, b.type)} zerstört! Eine Ruine bleibt.`, 'bad');
}

// Gebot „wachen": Steht das Gebäude an einem gläubigen Ort, übersteht es den ersten Zorn.
export function wardedByFaith(state, b) {
  if (b.warded || !hasCommandment(state.cults[b.cid], 'wachen')) return false;
  let near = null;
  for (const s of state.settlements) if ((s.f[b.cid] || 0) >= 1 && dist(s, b) <= BUILD.supportRange && (!near || dist(s, b) < dist(near, b))) near = s;
  return !!near && near.faith[b.cid] >= COMMANDMENT.guardFaith;
}

// Warte: fängt alle 120 s einen Zorn oder Wegbruch ab, der in ihrer Reichweite ein Ziel
// ihres Kults trifft. Rückgabe: die Warte, die ihn abgefangen hat, sonst null.
export function intercept(state, victims, x, y) {
  const w = state.buildings.find((b) => b.type === 'warte' && victims.includes(b.cid) && isDone(state, b) && b.guard <= state.time
    && Math.hypot(b.x - x, b.y - y) <= buildingStats(b).radius);
  if (!w) return null;
  w.guard = state.time + BUILD.warte.cooldown / buildingStats(w, state).mult;
  state.fx.push({ type: 'guard', x: w.x, y: w.y, cid: w.cid });
  if (w.cid === 0) logMsg(state, `${buildingName(state, 'warte')} hat einen Angriff abgefangen!`, 'good');
  return w;
}

// ---------- Wirkung auf Orte ----------

// Welche Orte ein Gebäude an (x, y) erreichen würde, mit Gewicht 0..1+.
export function reach(state, b) {
  const { radius, mult: m } = buildingStats(b);
  const out = [];
  for (const s of state.settlements) {
    const d = Math.hypot(s.x - b.x, s.y - b.y);
    if (d < radius) out.push({ s, w: (1 - d / radius) * m });
  }
  return out.sort((a, b2) => b2.w - a.w);
}

const NOTHING = { altar: 0, tempel: 0, statue: 0, herberge: 0, heilhaus: 0, warte: 0, speicher: 0, schule: 0, thron: 0 };
export const noCover = () => ({ ...NOTHING });

function cover(cov, settlements, b, m, radius) {
  for (const s of settlements) {
    const d = Math.hypot(s.x - b.x, s.y - b.y);
    if (d >= radius) continue;
    (cov[s.id][b.cid] ||= noCover())[b.type] += (1 - d / radius) * m;
  }
}

// Summe der gewichteten Gebäude-Wirkung je Siedlung und Kult:
// cov[sid][cid] = { altar, tempel, statue, … }  (1 = ein Grundgebäude direkt am Ort)
// Nur fertige Gebäude; beim Gebot „erinnern" wirken Ruinen halb mit. only: nur dieser Ort.
export function coverage(state, only = null) {
  const cov = state.settlements.map(() => ({}));
  const places = only ? [only] : state.settlements;
  for (const b of state.buildings) {
    if (!isDone(state, b)) continue;
    const st = buildingStats(b, state);
    cover(cov, places, b, st.mult, st.radius);
  }
  for (const r of state.scars) {
    if (r.kind !== 'ruin' || r.until <= state.time || !hasCommandment(state.cults[r.cid], 'erinnern') || !BUILDING_TYPES.includes(r.type)) continue;
    const st = buildingStats(r);
    cover(cov, places, r, st.mult * BUILD.ruinMult, st.radius);
  }
  return cov;
}
