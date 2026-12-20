// Persönlichkeiten der KI-Kulte. Gewichte steuern die Nutzwert-Entscheidungen in ai.js.
export const PERSONALITIES = {
  eiferer: {
    name: 'Eiferer',
    desc: 'Predigt in fremden Hochburgen und sucht den Kampf.',
    free: 1.0, steal: 2.2, build: 0.6, power: 1.3, duel: 0.9, peace: 0.15, treachery: 0,
    duelStyle: [0.5, 0.2, 0.3],   // Vorliebe Schlag / Schild / Zeichen
  },
  baumeister: {
    name: 'Baumeister',
    desc: 'Baut viele Heiligtümer und verteidigt seine Orte.',
    free: 1.0, steal: 0.8, build: 1.7, power: 0.8, duel: 0.35, peace: 0.6, treachery: 0,
    duelStyle: [0.2, 0.5, 0.3],
  },
  wanderer: {
    name: 'Wanderprediger',
    desc: 'Sucht Ungebundene und Wanderer, meidet Streit.',
    free: 1.7, steal: 0.3, build: 0.8, power: 1.0, duel: 0.2, peace: 0.9, treachery: 0,
    duelStyle: [0.3, 0.3, 0.4],
  },
  intrigant: {
    name: 'Intrigant',
    desc: 'Schließt Pakte und bricht sie, wenn es sich lohnt.',
    free: 1.0, steal: 1.3, build: 1.0, power: 1.0, duel: 0.55, peace: 0.75, treachery: 0.6,
    duelStyle: [0.33, 0.33, 0.34],
  },
};

export const PERSONALITY_IDS = Object.keys(PERSONALITIES);

export const DIFFICULTY = {
  leicht: { name: 'Leicht', rivals: 2, income: 0.8, think: 2.2, aiLives: 0 },
  normal: { name: 'Normal', rivals: 3, income: 1.0, think: 1.5, aiLives: 1 },
  schwer: { name: 'Schwer', rivals: 4, income: 1.25, think: 1.0, aiLives: 1 },
};
