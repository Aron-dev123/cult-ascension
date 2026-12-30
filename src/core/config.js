// Alle Spielzahlen an einem Ort. Erklärung und Herleitung: PLAN.md.
// Texte und Namen liegen in data/, hier stehen nur Zahlen.

// ---------- Welt ----------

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

export const ROADS = {
  neighbours: 2,        // jeder Ort sucht Anschluss an so viele nächste Nachbarn
  maxLen: 700,          // längere Wege entstehen nur, wenn sonst ein Ort abgeschnitten wäre
  bend: 0.35,           // Krümmung als Anteil der Länge
  bridgeRange: 70,      // so nah an einer Brücke bremst Wasser nicht
};

export const TOWN_RADIUS = [34, 46, 62];   // Radius eines Orts je Größe

export const SIM = {
  dt: 1 / 30,          // Logik-Schritt in Sekunden
  econInterval: 0.5,   // Wirtschaft/Glaube alle 0,5 s
  popGrowthPerMin: 0.01,
  waterSlow: 0.4,
};

// Uhr: Phase 0 = Morgen, 0.25 Mittag, 0.5 Abend, 0.75 Mitternacht
export const CLOCK = {
  dayLength: 360,       // Spielsekunden je Tag
  nightFrom: 0.5, nightTo: 1,
  omenNight: 0.5,       // Omen „naechte": die Uhr läuft nachts halb so schnell
  winterNight: 0.6,     // Wolfswinter: nachts 60 % Tempo
  fade: 5,              // Sekunden, in denen Finsternis und lange Nacht heraufziehen
};

// ---------- Anführer, Predigt, Glaube ----------

export const LEADER = {
  speed: 170,
  preachRange: 130,
  preachTime: 3,
  wandererRange: 60,
};

export const PREACH = {
  unaffiliatedRate: 0.022,
  stealRate: 0.04,
  atLeast: 1,           // so viele bekehrt eine Predigt vor ausgeruhten Zuhörern mindestens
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
  net: 8,               // Orte im Pilgernetz glauben fester
};

export const SPREAD = {
  wordOfMouth: 0.0006,   // Mundpropaganda je Sekunde
};

export const INCOME = {
  offeringsPerFollower: 0.007,  // je Sekunde bei Glaube 100
  influencePerFollower: 0.0022,
  baseInfluence: 0.3,
  netOfferings: 1.25,           // Opfergaben aus Orten im Pilgernetz
};

export const START = {
  offerings: 30,
  influence: 10,
  followers: 3,
};

// Gott hat keine Schwelle mehr: Die letzte Stufe gibt es nur durch die Erhebung (RISE).
export const TIERS = [
  { id: 'prediger', name: 'Prediger', at: 0, preach: 1.0, power: 1.0 },
  { id: 'prophet', name: 'Prophet', at: 40, preach: 1.25, power: 1.5 },
  { id: 'halbgott', name: 'Halbgott', at: 260, preach: 1.5, power: 2.2 },
  { id: 'gott', name: 'Gott', at: Infinity, preach: 1.8, power: 3.2 },
];

// ---------- Weihe und Pilgernetz ----------

export const HOLY = {
  share: 0.5, faith: 45, time: 20,      // so wird ein Ort geweiht
  loseShare: 0.4, loseFaith: 30,        // darunter verliert er die Weihe
  heartCooldown: 60,
  aiHeartLead: 1.2,                     // KI verlegt ihr Herz erst bei 20 % größerem Ort
};

// ---------- Gebäude ----------
// at = Anhänger, ab denen der Typ freigeschaltet ist; time = Bauzeit in Sekunden

export const BUILD = {
  altar: { at: 0, cost: 25, time: 8, radius: 170, faith: 20, wordOfMouth: 1.5 },
  tempel: { at: 0, cost: 80, time: 12, radius: 250, convert: 0.0007, faith: 25, offerings: 0.1 },
  statue: { at: 20, cost: 60, time: 10, radius: 220, influence: 0.18, perFollower: 0.003, shield: 0.5 },
  herberge: { at: 60, cost: 70, time: 12, radius: 420, capBonus: 0.2 },
  heilhaus: { at: 60, cost: 65, time: 12, radius: 260, fatigue: 2 },
  warte: { at: 40, cost: 75, time: 14, radius: 300, sight: 1000, cooldown: 120 },
  speicher: { at: 40, cost: 60, time: 10, radius: 150, perPlace: 0.12, next: 0.5 },   // next: jeder weitere Speicher bringt die Hälfte
  schule: { at: 180, cost: 110, time: 20, radius: 260, aide: 1.5 },
  thron: { cost: 150, costInfluence: 120, time: 20, radius: 160, supportRange: 600, minDist: 40, repair: 20 },
  upgradeCost: [60, 120],
  costGrowth: 0.3,    // jedes weitere eigene Gebäude desselben Typs kostet so viel mehr (Anteil des Grundpreises)
  levelMult: [1, 1.5, 2],
  levelRadius: [1, 1.15, 1.3],
  faithBonusMax: 45,
  kraftortRange: 70,
  kraftortMult: 1.5,
  hillRadius: 1.2,
  minDist: 60,
  supportRange: 350,  // Bauen nur in dieser Nähe eigener Anhänger
  ruinTime: 180,      // so lange bleibt eine Ruine sichtbar
  ruinMult: 0.5,      // Gebot „erinnern": Ruinen wirken halb weiter
  rebuildRange: 45,   // Segen „narben": gleicher Typ auf der eigenen Ruine …
  rebuildCost: 0.5,   // … kostet die Hälfte
};

// ---------- Wunder ----------
// at = Anhänger-Schwelle; tier = Stufe, in der diese Schwelle liegt (nur für die Anzeige)

export const POWERS = {
  vision: { at: 40, tier: 1, cost: 30, cd: 30, radius: 240, faith: 25, convert: 0.06 },
  fuelle: { at: 90, tier: 1, cost: 45, cd: 60, range: 600, radius: 110, time: 60, offerings: 3, pop: 0.08, popMax: 1.35 },
  schleier: { at: 150, tier: 1, cost: 50, cd: 75, range: 700, radius: 110, time: 60 },
  zeichen: { at: 260, tier: 2, cost: 80, cd: 45, range: 450, radius: 200, convert: 0.1, steal: 0.05, faith: 15 },
  zorn: { at: 260, tier: 2, cost: 180, cd: 60, range: 600, radius: 110, steal: 0.25 },
  ruf: { at: 330, tier: 2, cost: 70, cd: 90, range: 700, radius: 110, area: 700, move: 0.1 },
  zwietracht: { at: 390, tier: 2, cost: 120, cd: 75, range: 600, radius: 110, faith: 35, heresyFrom: 60 },
  wegbruch: { at: 450, tier: 2, cost: 100, cd: 75, range: 800, radius: 130, time: 90, slow: 0.45, slowRange: 160 },
  spectatorRange: 320,
  spectatorMin: 10,     // so viele eigene Anhänger müssen zuschauen …
  spectatorMult: 1.5,   // … dann wirkt das Wunder stärker
  worshipFaith: 5,      // Glaube für alle Zuschauer
  darkCost: 0.5,        // Finsternis und lange Nacht: Wunder kosten die Hälfte
};

// ---------- Lehre und Gebote ----------
// Faktoren, die mult(cult, key) in doctrine.js zusammenrechnet. Fehlender Schlüssel = 1.

export const DOCTRINE_MODS = {
  wurzel: { buildCost: 0.8, leaderSpeed: 0.88 },
  glut: { preach: 1.1, preachSteal: 2, zornCost: 0.7, faithLoss: 1.15 },
  weg: { leaderSpeed: 1.2, templeConvert: 0.4 },
  fest: { offerings: 0.95 },
  schleier: { wordOfMouth: 0.5 },
  waage: { preachSteal: 0.5, pactCost: 0.5, pactTime: 2 },
};

export const DOCTRINE = {
  rootShield: 0.5,       // Wurzel: geweihte Orte halbieren Abwerbung
  doubt: 8,              // Glut: so viel Glauben nimmt jede Predigt den Rivalen am Ort
  veilFaith: 65,         // Schleier: ab diesem Glauben wirbt dir niemand jemanden ab
  feast: { cost: 25, faith: 25, time: 60, wordOfMouth: 4 },
  companion: 0.5,        // Weg: Chance, dass ein bekehrter Wanderer jemanden mitbringt
  pactOfferings: 0.5,    // Waage: Opfergaben/s für beide Partner
};

export const COMMANDMENT_MODS = {
  teilen: { wordOfMouth: 1.6, offerings: 0.9 },
  schweigen: { preach: 0.82 },
  bauen: { upgradeCost: 0.65, buildTime: 0.5 },
  fuerchten: { dreadCost: 0.65 },
  erinnern: { deathLoss: 0.5 },
  zweifeln: { heresyTime: 2 },
  zaehlen: { claim: 0.88 },
};

export const COMMANDMENT = {
  choices: 3,
  guardFaith: 60,        // wachen: Glaube, ab dem ein Gebäude den ersten Zorn übersteht
  pilgrimEvery: 40,      // wandern: Sekunden zwischen zwei Pilgern
  silence: 0.5,          // schweigen: Abwerbung gegen dich
  dreadFaith: 4,         // fürchten: Glaube, den jeder Einsatz überall kostet
  healPop: 0.08,         // heilen: neue Bewohner nach überstandener Seuche
  healTime: 2,           // heilen: Seuche läuft doppelt so schnell ab
};

// ---------- Jünger ----------

export const DISCIPLE = {
  slots: [0, 1, 2, 2],   // Plätze je Stufe
  max: 4,
  candidates: 3,
  speed: 120,
  doubtBelow: 25, doubtTime: 20,
  recruitPause: 45,      // Sekunden zwischen zwei Berufungen
  redner: { every: 12, power: 0.5 },
  heiler: { faith: 10 },
  waechter: { block: 0.6, hold: 0.8 },
  hold: 0.5,             // jeder andere Jünger hält den Thron mit halbem Tempo
  baumeister: { radius: 300, cost: 0.3, effect: 0.25 },
  spaeher: { radius: 700, tell: 0.25 },
  haendler: { offerings: 0.5, early: 20 },
  verfuehrer: { rate: 0.0025 },
};

// ---------- Erhebung ----------

export const RISE = {
  followers: 420, places: 4,
  easeFrom: 30 * 60, ease: 0.03, easeFloor: 0.5,   // ab dann sinkt der Anspruch je Minute um 3 %, höchstens auf die Hälfte
  range: 160,
  time: 330,             // Sekunden von 0 auf 100 beim Grundtempo
  devotion: [0.6, 1.4],  // Tempo bei niedriger und hoher Hingabe im Netz …
  devotionFaith: [40, 90], // … gemessen am mittleren Glauben dort
  disturb: 0.4,          // Bremse je fremdem Anführer am Thron (0,6 · 0,6 · …: steht nie ganz still)
  sink: 0.12,            // Punkte/s, wenn niemand den Thron hält
  stallShare: 0.6,       // unter diesem Anteil des Anspruchs steht alles still
  zorn: 10, duel: 35,
  zornFade: 0.8,         // jeder weitere Treffer derselben Erhebung wirkt nur noch so stark
  zornPause: 80,         // danach bebt der Thron nach: So lange prallt weiterer Zorn ab
  acts: [0, 33, 66],
  standAt: 90,           // Letztes Aufbegehren
  standTime: 25,         // Bedenkzeit für das Letzte Aufbegehren
  standDecline: 20,      // wer sich dem Duell am Thron entzieht, verliert so viel Fortschritt
  callRange: 900, callEvery: 5,  // Der Ruf: Wanderer strömen zum Thron
  bundTime: 30,          // Pakte im Bund laufen nach Ende der Erhebung so lange nach
  rest: 120,             // Pause, bevor eine KI nach dem Scheitern neu anfängt
};

// ---------- Regeln je Epoche ----------

export const EPOCH_RULES = {
  // Stammeszeit: Feuer und Nacht
  darkFaith: 12,         // so viel tiefer liegt das Glaubensziel nachts im Dunkeln
  litPreach: 1.6,
  fireCost: 8,
  // Mittelalter: Gunst der Herren
  lords: 4,
  giftCost: 30, giftFavour: 25, giftOthers: 5,
  charterAt: 60, charterOfferings: 1.3,
  favourLoss: 0.06,      // Gunst je Sekunde
  // Neuzeit: Sendung und Skandal
  broadcastPower: 0.6, broadcastCd: 12,
  scandalBroadcast: 5,
  scandalPerSteal: 0.6, scandalStealMax: 4,   // je abgeworbenem Anhänger, höchstens so viel je Predigt
  scandalAttack: 12,
  scandalLoss: 0.15,     // sinkt je Sekunde
  exposeFaith: 15, exposeLoss: 0.06, exposeRest: 35,
};

// ---------- Ereignisse ----------

export const EVENTS = {
  first: 75,
  minGap: 60,
  maxGap: 120,
  unrest: 0.5,          // Omen „unruhe": halbe Abstände
  warn: 10,             // Schaden kündigt sich so viele Sekunden vorher an
  deuter: 15,           // Segen „deuter": alles so viel früher sichtbar
  decisionFrom: 120,    // Entscheidungen erst nach zwei Minuten …
  decisionFollowers: 12, // … und mit einer kleinen Gemeinde
  decisionTime: 30,
  choiceTime: 90,       // Gebote und Jünger: mehr Bedenkzeit
  plagueDuration: 90,
  plagueLoss: 0.0015,   // Bevölkerungsverlust je Sekunde
  plagueFaith: 0.3,
  festTime: 45,                         // so lange hängt nach dem Ereignis Fest der Schmuck
  drought: 0.2, droughtTime: 150,       // Anteil der Opfergaben, Sekunden mit dürrem Land
  spell: 14, spellEnds: 12,             // so lange regnet ein Regenwunder, so schnell endet damit die Dürre
  eclipse: 45,
  spotTime: 60, spotRange: 60, spotOfferings: 60, spotInfluence: 50,
  riotFaith: 40, riotTime: 40, riotLoss: 0.2, riotCalm: 10,
  winterTime: 240, winterLoss: 0.0008,
  trendTime: 60, trendMult: 2,
};

// Wie oft welches Ereignis gezogen wird; epoche = wolfswinter/turnier/trend, wahl = eine Entscheidung
export const EVENT_WEIGHTS = { plague: 3, fest: 2, pilger: 2, komet: 1, duerre: 1, finsternis: 1.5, fund: 2.5, aufstand: 2, epoche: 2, wahl: 9 };

// Folgen der Entscheidungen. Glaube in Punkten, win = Anteil der Ungebundenen am Ort.
// Der letzte Block ist jeweils der dritte Weg der Lehre der Waage.
export const SCENE = {
  findelkind: { offerings: 20, faith: 18, refuse: 5, waage: { offerings: 10, faith: 10, influence: 10 } },
  streit: { influence: 15, faith: 14, win: 0.08, lose: 8, waage: { win: 0.04, faith: 5 } },
  falscher: { influence: 25, faith: 8, win: 0.08, lose: 10, dulden: 0.05, waage: { offerings: 20, win: 0.08 } },
  fluechtlinge: { offerings: 25, people: 10, refuse: 6, waage: { offerings: 12, people: 6 } },
  ueberlaeufer: { take: 0.06, influence: 25, waage: { influence: 10, spy: 180 } },
  traum: { influence: 35, doubt: 4, faith: 8, waage: { influence: 15, faith: 4 } },
  rat: { offerings: 25, win: 0.06, places: 3, refuse: 5, waage: { offerings: 12, win: 0.04 } },
  ratsherr: { offerings: 30, favour: 22, refuse: 8, waage: { influence: 15, favour: 12 } },
  talkshow: { win: 0.08, places: 3, scandal: 18, calm: 15, waage: { win: 0.04, scandal: 4 } },
};

// ---------- Diplomatie, Ketzerei, Duell ----------

export const DIPLO = {
  pactCost: 40,
  pactDuration: 180,
  betrayChance: 0.3,    // Intrigant plant beim Paktschluss mit dieser Chance Verrat
  offerGap: 150,        // KI bietet frühestens nach so vielen Sekunden erneut einen Pakt an
  offerTime: 25,
  breakFaith: 10,       // Glaubensverlust bei eigenem Paktbruch
};

export const HERESY = {
  minFollowers: 30,
  faithBelow: 32,
  time: 25,
  maxSplinters: 2,      // so viele Abtrünnige gibt es höchstens zugleich
};

export const DUEL = {
  range: 300,
  hp: 100,
  hit: 24,
  tie: 8,
  maxRounds: 10,
  takeover: 0.35,       // Anteil der Anhänger, die der Sieger übernimmt (Rest wird ungebunden)
  tellTruth: 0.42,      // so oft hält sich die KI an ihre angedeutete Haltung
  aiDivine: 0.3,        // Chance je Runde, dass die KI ihren göttlichen Zug nutzt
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

// ---------- KI der Rivalen ----------
// Persönlichkeit und Schwierigkeit stehen in data/personalities.js.

export const AI = {
  grace: 240,           // so lange greift dich niemand gezielt an
  reach: 700,           // Neuland weiter weg vom Herzort reizt deutlich weniger
  camp: 25,             // Sekunden, die ein Anführer einem Ort treu bleibt
  unloved: 0.5,         // Vorliebe für Bauten und Wunder, die nicht auf der Liste einer Persönlichkeit stehen
  plotTime: 5,          // Angriffe mit Wundern stehen vorher so lange als Absicht fest
  warnGap: 150, warnPause: 40,   // Drohungen: je Rivale, und Pause nach der eines anderen
  feastEvery: 18000,    // geteilt durch Anhänger und Freigiebigkeit: Sekunden zwischen zwei Festen
  offerPause: 60,       // Pause zwischen zwei Paktangeboten an dich
  saveFrom: 0.85,       // ab diesem Anteil des Anspruchs wird für den Thron gespart
  disturbChance: 0.1, disturbTime: 50, disturbRest: 60,
};

// ---------- Rahmen: Segen, Omen, Reliquien ----------

export const META = {
  equipMax: 4,
  omenMax: 2,
  omenRelics: 0.25,      // je Omen mehr Reliquien
  shyTime: 360,          // Segen „unscheinbar"
  nightPreach: 1.3,      // Segen „nachtauge"
  pactBonus: 0.2,        // Segen „zunge"
  startChoices: 3,
  hallMax: 30,
};

export const OMEN = { offerings: 0.75, think: 0.7, faith: 5 };
