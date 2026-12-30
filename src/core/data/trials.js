// Rahmen über die Runde hinaus: Segen, Omen und Prüfungen.
// check(cult, state) prüft den Spielerkult; stats siehe makeCult in state.js.
import { anyName } from './epochs.js';

export const BLESSINGS = {
  funke: { name: 'Zweiter Atem', desc: '+1 Seelenfunke', cost: 60 },
  gaben: { name: 'Volle Opferschale', desc: '+30 Opfergaben zu Beginn', cost: 30 },
  stimme: { name: 'Goldene Stimme', desc: '+10 % Predigtkraft', cost: 80 },
  ruf: { name: 'Weiter Ruf', desc: '+15 % Einfluss', cost: 50 },
  gefaehrte: { name: 'Treuer Gefährte', desc: 'Ein Jünger von Anfang an, zusätzlich zu den Plätzen', cost: 90 },
  zunge: { name: 'Silberzunge', desc: 'Pakte: +20 Punkte Annahme, doppelte Dauer', cost: 50 },
  unscheinbar: { name: 'Unscheinbar', desc: 'Rivalen greifen dich 6 Minuten lang nicht an', cost: 60 },
  grundstein: { name: 'Grundstein', desc: `Einmal gratis bauen: ${anyName('tempel')}`, cost: 70 },
  narben: { name: 'Heilende Narben', desc: 'Auf eigenen Ruinen kostet der gleiche Bau die Hälfte', cost: 40 },
  viertes: { name: 'Viertes Gebot', desc: 'Vier statt drei Gebote zur Wahl', cost: 70 },
  nachtauge: { name: 'Nachtauge', desc: 'Bei Nacht und Finsternis wirken Predigten ×1,3', cost: 60 },
  wiederkehr: { name: 'Sanfte Wiederkehr', desc: 'Beim Tod sinkt dein Rang nicht', cost: 80 },
  deuter: { name: 'Zeichendeuter', desc: 'Ereignisse sind 15 s vorher sichtbar', cost: 40 },
  wahl: { name: 'Gute Ankunft', desc: 'Wähle deinen Startort aus drei Orten', cost: 50 },
};

export const OMENS = {
  karg: { name: 'Karge Schalen', desc: 'Deine Opfergaben −25 %' },
  eifer: { name: 'Wacher Neid', desc: 'Rivalen denken und handeln schneller' },
  naechte: { name: 'Lange Schatten', desc: 'Die Nächte dauern doppelt so lang' },
  unruhe: { name: 'Unruhige Zeiten', desc: 'Doppelt so viele Ereignisse' },
  kalt: { name: 'Kalte Herzen', desc: 'Dein Glaubensziel sinkt überall um 5' },
};

const won = (test) => (c, st) => st.won && test(c, st);

export const TRIALS = {
  erste: { name: 'Aller Anfang ist göttlich', desc: 'Vollende deine erste Erhebung.', relics: 40, check: (c, st) => st.won },
  pfade: { name: 'Drei Zeitalter', desc: 'Siege in jeder Epoche.', relics: 100, check: (c, st, meta) => ['stamm', 'mittel', 'neu'].every((e) => meta.wins[e] > 0) },
  sanft: { name: 'Sanftes Joch', desc: `Siege, ohne ${anyName('zorn')} zu wirken.`, relics: 60, check: won((c) => !c.stats.powers.zorn) },
  wehr: { name: 'Nicht mit mir', desc: 'Wehre die Erhebung eines Rivalen ab, die schon über 66 stand.', relics: 50, unlocks: 'schleier', check: (c) => c.stats.stopped >= 1 },
  karg: { name: 'Kleines Besteck', desc: 'Siege mit höchstens 5 Bauten (der Thron zählt nicht).', relics: 70, check: won((c) => c.stats.built <= 5) },
  handschlag: { name: 'Handschlagqualität', desc: 'Schließe 3 Pakte in einer Runde, ohne einen zu brechen.', relics: 30, unlocks: 'waage', check: (c) => c.stats.pacts >= 3 && c.stats.broken === 0 },
  eile: { name: 'Gott in Eile', desc: 'Siege in unter 28 Minuten.', relics: 60, check: won((c, st) => st.wonAt < 28 * 60) },
  heil: { name: 'Ohne einen Kratzer', desc: 'Siege, ohne ein einziges Mal zu fallen.', relics: 40, check: won((c) => c.stats.deaths === 0) },
  faust: { name: 'Schlagende Argumente', desc: 'Besiege 3 Götter in einer Runde.', relics: 40, check: (c) => (c.stats.duels || 0) >= 3 },
  netz: { name: 'Weit gesponnen', desc: 'Verbinde 8 Orte in deinem Pilgernetz.', relics: 40, unlocks: 'fest', check: (c) => c.stats.maxNet >= 8 },
  runde: { name: 'Volle Tafel', desc: 'Habe 4 Jünger zugleich.', relics: 40, check: (c) => c.stats.maxDisciples >= 4 },
  repertoire: { name: 'Volles Programm', desc: 'Wirke alle acht Wunder in einer Runde.', relics: 50, check: (c) => Object.keys(c.stats.powers).length >= 8 },
  schwer: { name: 'Gegen alle', desc: 'Siege auf Schwer.', relics: 80, check: won((c, st) => st.difficulty === 'schwer') },
  omen: { name: 'Schlechte Vorzeichen', desc: 'Siege mit zwei Omen.', relics: 80, check: won((c, st) => st.omens.length >= 2) },
  heute: { name: 'Prophet des Tages', desc: 'Siege in einer Tagesweissagung.', relics: 50, check: won((c, st) => st.daily) },
};
