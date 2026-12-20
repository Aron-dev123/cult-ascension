// Meta-Fortschritt über Durchläufe: Reliquien verdienen, dauerhafte Segen kaufen.
const KEY = 'cult-ascension-meta';

export const BLESSINGS = {
  funke: { name: 'Zweiter Atem', desc: '+1 Seelenfunke', cost: 60 },
  gaben: { name: 'Volle Opferschale', desc: '+30 Opfergaben zu Beginn', cost: 30 },
  stimme: { name: 'Goldene Stimme', desc: '+10 % Predigtkraft', cost: 80 },
  ruf: { name: 'Weiter Ruf', desc: '+15 % Einfluss', cost: 50 },
};

export const emptyMeta = () => ({ relics: 0, owned: [] });

export function relicsFor(cult) {
  return Math.floor(cult.followers / 20 + cult.tier * 10 + cult.stats.gods * 15);
}

// Segen auf den Spieler-Kult eines neuen Spiels anwenden
export function applyBlessings(cult, owned) {
  if (owned.includes('funke')) cult.lives++;
  if (owned.includes('gaben')) cult.offerings += 30;
  if (owned.includes('stimme')) cult.preachMult = 1.1;
  if (owned.includes('ruf')) cult.influenceMult = 1.15;
}

export function buyBlessing(meta, id) {
  const b = BLESSINGS[id];
  if (!b || meta.owned.includes(id) || meta.relics < b.cost) return false;
  meta.relics -= b.cost;
  meta.owned.push(id);
  return true;
}

// Durchlauf beenden: einmal Reliquien gutschreiben
// Durchlauf beenden: Reliquien gutschreiben. Nach Sieg und Weiterspielen zählt nur,
// was seitdem dazugekommen ist.
export function awardRelics(state, meta) {
  const n = Math.max(0, relicsFor(state.cults[0]) - (state.relicsAwarded || 0));
  state.relicsAwarded = (state.relicsAwarded || 0) + n;
  meta.relics += n;
  return n;
}

export function loadMeta(storage = globalThis.localStorage) {
  try {
    const m = JSON.parse(storage.getItem(KEY));
    if (m && Number.isFinite(m.relics) && Array.isArray(m.owned)) {
      return { relics: Math.max(0, Math.floor(m.relics)), owned: m.owned.filter((id) => id in BLESSINGS), tipsOff: !!m.tipsOff };
    }
  } catch { /* fällt auf leeren Stand zurück */ }
  return emptyMeta();
}

export function saveMeta(meta, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(meta)); return true; } catch { return false; }
}
