// Gebäude: Platzierung, Ausstattung und Wirkung auf Siedlungen.
import { BUILD } from './config.js';
import { terrainAt, T } from './world.js';
import { logMsg } from './state.js';

export const BUILDING_TYPES = ['altar', 'tempel', 'statue'];

export function buildingStats(b) {
  const cfg = BUILD[b.type];
  return {
    radius: cfg.radius * BUILD.levelRadius[b.level] * (b.hill ? BUILD.hillRadius : 1),
    mult: BUILD.levelMult[b.level] * (b.kraft ? BUILD.kraftortMult : 1),
  };
}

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

export function canBuild(state, cid, type, x, y) {
  const site = siteInfo(state, x, y, cid);
  if (!site.ok) return site;
  if (state.cults[cid].offerings < BUILD[type].cost) return { ...site, ok: false, reason: 'Zu wenig Opfergaben' };
  return site;
}

export function build(state, cid, type, x, y) {
  const check = canBuild(state, cid, type, x, y);
  if (!check.ok) return null;
  state.cults[cid].offerings -= BUILD[type].cost;
  const b = { id: state.nextId++, cid, type, x, y, level: 0, kraft: check.kraft, hill: check.hill };
  state.buildings.push(b);
  state.fx.push({ type: 'build', x, y, cid });
  return b;
}

export const upgradeCost = (b) => (b.level < 2 ? BUILD.upgradeCost[b.level] : null);

export function upgrade(state, cid, b) {
  const cost = upgradeCost(b);
  const cult = state.cults[cid];
  if (b.cid !== cid || cost === null || cult.offerings < cost) return false;
  cult.offerings -= cost;
  b.level++;
  state.fx.push({ type: 'build', x: b.x, y: b.y, cid });
  return true;
}

export function destroyBuilding(state, b, byCid) {
  state.buildings = state.buildings.filter((o) => o !== b);
  state.fx.push({ type: 'destroy', x: b.x, y: b.y, cid: byCid });
  if (b.cid === 0) logMsg(state, 'Eines deiner Heiligtümer wurde zerstört!', 'bad');
}

// Welche Orte ein Gebäude an (x, y) erreichen würde, mit Gewicht 0..1+.
export function reach(state, b) {
  const { radius, mult } = buildingStats(b);
  const out = [];
  for (const s of state.settlements) {
    const d = Math.hypot(s.x - b.x, s.y - b.y);
    if (d < radius) out.push({ s, w: (1 - d / radius) * mult });
  }
  return out.sort((a, b2) => b2.w - a.w);
}

// Summe der gewichteten Gebäude-Wirkung je Siedlung und Kult:
// cov[sid][cid] = { altar, tempel, statue }  (1 = ein Grundgebäude direkt am Ort)
export function coverage(state) {
  const cov = state.settlements.map(() => ({}));
  for (const b of state.buildings) {
    const { radius, mult } = buildingStats(b);
    for (const s of state.settlements) {
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      if (d >= radius) continue;
      const w = (1 - d / radius) * mult;
      const c = (cov[s.id][b.cid] ||= { altar: 0, tempel: 0, statue: 0 });
      c[b.type] += w;
    }
  }
  return cov;
}
