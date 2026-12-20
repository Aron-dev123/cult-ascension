// Alle Spielzahlen an einem Ort. Erklärung und Herleitung: PLAN.md.

export const WORLD = {
  size: 3000,
  settlements: 24,
  settlementMinDist: 280,
  edgeMargin: 180,
  kraftorte: 6,
  wanderers: 14,
};

export const SETTLEMENT_SIZES = [
  { min: 15, max: 40, weight: 0.45 },  // Weiler
  { min: 40, max: 90, weight: 0.4 },   // Dorf
  { min: 90, max: 150, weight: 0.15 }, // Stadt
];

export const SIM = {
  dt: 1 / 30,          // Logik-Schritt in Sekunden
  econInterval: 0.5,   // Wirtschaft/Glaube alle 0,5 s
  popGrowthPerMin: 0.01,
  waterSlow: 0.4,
};

export const LEADER = {
  speed: 170,
  preachRange: 130,
  preachTime: 3,
  wandererRange: 60,
};

export const PREACH = {
  unaffiliatedRate: 0.04,
  stealRate: 0.04,
  faithGain: 15,
  fatigueDecayPerSec: 1 / 60,
};

export const FAITH = {
  start: 50,
  base: 35,
  drift: 0.4,           // Punkte pro Sekunde Richtung Zielwert
  rivalPressureMax: 15,
  defectBelow: 25,
  defectRate: 0.01,     // Anteil pro Sekunde bei Glaube 0
};

export const SPREAD = {
  wordOfMouth: 0.001,   // Mundpropaganda je Sekunde
};

export const INCOME = {
  offeringsPerFollower: 0.011,  // je Sekunde bei Glaube 100
  influencePerFollower: 0.008,
  baseInfluence: 0.3,
};

export const START = {
  offerings: 30,
  influence: 10,
  followers: 3,
};

export const TIERS = [
  { id: 'prediger', name: 'Prediger', at: 0, preach: 1.0, power: 1.0 },
  { id: 'prophet', name: 'Prophet', at: 40, preach: 1.25, power: 1.5 },
  { id: 'halbgott', name: 'Halbgott', at: 260, preach: 1.5, power: 2.2 },
  { id: 'gott', name: 'Gott', at: 750, preach: 1.8, power: 3.2 },
];

export const BUILD = {
  altar: { cost: 25, radius: 170, faith: 20, wordOfMouth: 1.5 },
  tempel: { cost: 80, radius: 250, convert: 0.0015, faith: 25, offerings: 0.15 },
  statue: { cost: 60, radius: 220, influence: 0.6, perFollower: 0.025, shield: 0.5 },
  upgradeCost: [60, 120],
  levelMult: [1, 1.5, 2],
  levelRadius: [1, 1.15, 1.3],
  faithBonusMax: 45,
  kraftortRange: 70,
  kraftortMult: 1.5,
  hillRadius: 1.2,
  minDist: 60,
  supportRange: 350,  // Bauen nur in dieser Nähe eigener Anhänger
};

// Fähigkeiten je Stufe (Namen je Epoche in data/epochs.js)
export const POWERS = {
  vision: { tier: 1, cost: 30, cd: 30, radius: 240, faith: 25, convert: 0.06 },
  zeichen: { tier: 2, cost: 80, cd: 45, range: 450, radius: 200, convert: 0.1, steal: 0.05, faith: 15 },
  zorn: { tier: 2, cost: 180, cd: 60, range: 600, radius: 110, steal: 0.25 },
  spectatorRange: 320,
  spectatorMin: 10,     // so viele eigene Anhänger müssen zuschauen …
  spectatorMult: 1.5,   // … dann wirkt das Wunder stärker
  worshipFaith: 5,      // Glaube für alle Zuschauer
};

export const EVENTS = {
  minGap: 60,
  maxGap: 120,
  plagueDuration: 90,
  plagueLoss: 0.0015,   // Bevölkerungsverlust je Sekunde
};

export const DIPLO = {
  pactCost: 40,
  pactDuration: 180,
  betrayChance: 0.3,    // Intrigant plant beim Paktschluss mit dieser Chance Verrat
  offerGap: 150,
  breakFaith: 10,       // Glaubensverlust bei eigenem Paktbruch        // KI bietet frühestens nach so vielen Sekunden erneut einen Pakt an
};

export const HERESY = {
  minFollowers: 30,
  faithBelow: 32,
  time: 25,
};

export const DUEL = {
  range: 300,
  hp: 100,
  hit: 24,
  tie: 8,
  maxRounds: 10,
  takeover: 0.35,       // Anteil der Anhänger, die der Sieger übernimmt (Rest wird ungebunden)
  tellTruth: 0.42,      // so oft hält sich die KI an ihre angedeutete Haltung
  minTier: 2,           // Duelle erst, wenn beide Halbgott sind
  cooldown: 300,        // Erschöpfung nach einem Duell (Sekunden)
  challengeGap: 120,    // KI fordert dich höchstens so oft heraus
  declineFaith: 15,     // Glaubensverlust bei abgelehnter Herausforderung
  challengeTimeout: 15,
  aiFrom: 420,          // KI fordert erst nach 7 Minuten heraus
  // Tod des Spielers
  deathTaken: 0.5, deathLost: 0.15, martyrFaith: 20, respawn: 20,
  lives: 2,
};
