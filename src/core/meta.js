// Meta-Fortschritt über Durchläufe: Reliquien, Segen, Prüfungen, Lehren, Buch der Götter.
//
// meta = { relics, owned: [id], equipped: [id], tipsOff, trials: [id], wins: {epoche: n}, hall: [{…}], daily: 'JJJJ-MM-TT'|null }
import { META } from './config.js';
import { hash2, seedFromString } from './rng.js';
import { BLESSINGS, OMENS, TRIALS } from './data/trials.js';
import { DOCTRINE_IDS, FREE_DOCTRINES } from './data/doctrines.js';
import { EPOCH_IDS } from './data/epochs.js';
import { legendLines } from './legend.js';

export { BLESSINGS, OMENS, TRIALS };

const KEY = 'cult-ascension-meta';

export const emptyMeta = () => ({ relics: 0, owned: [], equipped: [], tipsOff: false, trials: [], wins: {}, hall: [], daily: null });

export function relicsFor(cult) {
  return Math.floor(cult.followers / 20 + cult.tier * 10 + cult.stats.gods * 15);
}

export const omenFactor = (omens) => 1 + META.omenRelics * omens.length;

// ---------- Segen ----------

export const hasBlessing = (cult, id) => cult.blessings.includes(id);

// Segen auf den Spieler-Kult eines neuen Spiels anwenden. Alle übrigen Segen wirken dort,
// wo sie gebraucht werden, über hasBlessing.
export function applyBlessings(cult, ids) {
  cult.blessings = ids.filter((id) => BLESSINGS[id]);
  if (hasBlessing(cult, 'funke')) cult.lives++;
  if (hasBlessing(cult, 'gaben')) cult.offerings += 30;
  if (hasBlessing(cult, 'stimme')) cult.preachMult = 1.1;
  if (hasBlessing(cult, 'ruf')) cult.influenceMult = 1.15;
  if (hasBlessing(cult, 'gefaehrte')) cult.extraSlots = 1;
}

export function buyBlessing(meta, id) {
  const b = BLESSINGS[id];
  if (!b || meta.owned.includes(id) || meta.relics < b.cost) return false;
  meta.relics -= b.cost;
  meta.owned.push(id);
  equipBlessing(meta, id);   // gleich anlegen, solange Platz ist
  return true;
}

export function equipBlessing(meta, id) {
  meta.equipped ||= [];
  if (!meta.owned.includes(id)) return { ok: false, reason: 'Diesen Segen besitzt du nicht' };
  if (meta.equipped.includes(id)) return { ok: true };
  if (meta.equipped.length >= META.equipMax) return { ok: false, reason: `Höchstens ${META.equipMax} Segen zugleich` };
  meta.equipped.push(id);
  return { ok: true };
}

export function unequipBlessing(meta, id) {
  meta.equipped = (meta.equipped || []).filter((o) => o !== id);
  return { ok: true };
}

// ---------- Lehren und Prüfungen ----------

export function unlockedDoctrines(meta) {
  const extra = (meta.trials || []).map((id) => TRIALS[id]?.unlocks).filter(Boolean);
  return DOCTRINE_IDS.filter((id) => FREE_DOCTRINES.includes(id) || extra.includes(id));
}

// Welche Prüfung schaltet diese Lehre frei? (null = von Anfang an frei)
export const doctrineTrial = (id) => Object.keys(TRIALS).find((t) => TRIALS[t].unlocks === id) || null;

// Neu bestandene Prüfungen gutschreiben. Darf jederzeit aufgerufen werden, jede zählt nur einmal.
export function checkTrials(state, meta) {
  const me = state.cults[0];
  const done = [];
  for (const id in TRIALS) {
    if (meta.trials.includes(id) || !TRIALS[id].check(me, state, meta)) continue;
    meta.trials.push(id);
    meta.relics += TRIALS[id].relics;
    done.push({ id, name: TRIALS[id].name, relics: TRIALS[id].relics, unlocks: TRIALS[id].unlocks || null });
  }
  return done;
}

// ---------- Rundenende ----------

// Durchlauf beenden: Reliquien gutschreiben. Nach Sieg und Weiterspielen zählt nur,
// was seitdem dazugekommen ist.
export function awardRelics(state, meta) {
  const n = Math.max(0, Math.floor(relicsFor(state.cults[0]) * omenFactor(state.omens)) - (state.relicsAwarded || 0));
  state.relicsAwarded = (state.relicsAwarded || 0) + n;
  meta.relics += n;
  return n;
}

// Alles zum Rundenende auf einmal: Reliquien, Sieg zählen, Buch der Götter, Prüfungen.
// Rückgabe: { relics, trials: [{id, name, relics, unlocks}], total }
export function finishRun(state, meta, date = new Date()) {
  const relics = awardRelics(state, meta);
  if (state.won && !state.inHall) {
    state.inHall = true;
    const me = state.cults[0];
    meta.wins[state.epoch] = (meta.wins[state.epoch] || 0) + 1;
    if (state.daily) meta.daily = dayKey(date);
    meta.hall.unshift({
      name: me.name, god: me.god, leaderName: me.leaderName, sigil: me.sigil, color: me.color, doctrine: me.doctrine,
      commandments: me.commandments, epoch: state.epoch, difficulty: state.difficulty, omens: state.omens,
      tale: legendLines(state), time: Math.round(state.wonAt), followers: Math.floor(me.followers), date: dayKey(date),
    });
    meta.hall.length = Math.min(meta.hall.length, META.hallMax);
  }
  const trials = checkTrials(state, meta);
  return { relics, trials, total: relics + trials.reduce((a, t) => a + t.relics, 0) };
}

// ---------- Tagesweissagung ----------

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Ein Seed pro Tag mit fester Epoche und einem oder zwei Omen: { key, seed, epoch, omens, daily: true }
export function dailyProphecy(date = new Date()) {
  const key = dayKey(date);
  const seed = seedFromString(`weissagung ${key}`);
  const ids = Object.keys(OMENS);
  const first = Math.floor(hash2(seed, 1, 0) * ids.length);
  const omens = [ids[first]];
  if (hash2(seed, 2, 0) < 0.5) omens.push(ids[(first + 1 + Math.floor(hash2(seed, 3, 0) * (ids.length - 1))) % ids.length]);
  return { key, seed, epoch: EPOCH_IDS[Math.floor(hash2(seed, 4, 0) * EPOCH_IDS.length)], omens, daily: true };
}

// ---------- Speichern ----------

const list = (v, ok) => (Array.isArray(v) ? [...new Set(v)].filter(ok) : null);

// Nimmt auch den alten Stand { relics, owned, tipsOff } an und legt vorhandene Segen gleich an.
export function loadMeta(storage = globalThis.localStorage) {
  try {
    const m = JSON.parse(storage.getItem(KEY));
    if (m && Number.isFinite(m.relics) && Array.isArray(m.owned)) {
      const owned = list(m.owned, (id) => id in BLESSINGS);
      const equipped = list(m.equipped, (id) => owned.includes(id)) ?? owned;
      const wins = {};
      for (const e of EPOCH_IDS) if (m.wins?.[e] > 0) wins[e] = Math.floor(m.wins[e]);
      return {
        relics: Math.max(0, Math.floor(m.relics)), owned, equipped: equipped.slice(0, META.equipMax), tipsOff: !!m.tipsOff,
        trials: list(m.trials, (id) => id in TRIALS) ?? [], wins,
        hall: (Array.isArray(m.hall) ? m.hall : []).filter((h) => h && typeof h.name === 'string').slice(0, META.hallMax),
        daily: typeof m.daily === 'string' ? m.daily : null,
      };
    }
  } catch { /* fällt auf leeren Stand zurück */ }
  return emptyMeta();
}

export function saveMeta(meta, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(meta)); return true; } catch { return false; }
}
