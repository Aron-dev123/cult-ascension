// Persönlichkeiten der KI-Kulte. Gewichte steuern die Nutzwert-Entscheidungen in ai.js.
//
// free/steal/build/power/duel/peace/treachery/duelStyle   wie bisher
// spread    0..1  viele kleine Orte (1) oder wenige große (0)
// care      0..2  wie wichtig fester Glaube in eigenen Orten ist
// rise      0.8..1.2  Eifer für die Erhebung (teilt die Mindestzeit)
// disrupt   0..2  wie gern fremde Erhebungen gestört werden
// generous  0..2  Neigung zu Festen, Fülle und Geschenken
// copy      true: ahmt den führenden Kult nach (nur der Spiegel)
// mood      Vorliebe bei Entscheidungen: 'mild' | 'hart' | 'schlau'
// Listen sind nach Vorliebe geordnet: vorn = am liebsten.
export const PERSONALITIES = {
  eiferer: {
    name: 'Eiferer',
    desc: 'Predigt in fremden Hochburgen und sucht den Kampf.',
    free: 1.0, steal: 2.2, build: 0.6, power: 1.3, duel: 0.9, peace: 0.15, treachery: 0,
    duelStyle: [0.5, 0.2, 0.3],   // Vorliebe Schlag / Schild / Zeichen
    spread: 0.6, care: 0.6, rise: 1.12, disrupt: 1.6, generous: 0.3, mood: 'hart',
    doctrine: 'glut',
    commandments: ['fuerchten', 'zaehlen', 'erinnern', 'teilen', 'wandern'],
    buildings: ['altar', 'statue', 'warte', 'tempel'],
    powers: ['zorn', 'zwietracht', 'vision', 'wegbruch', 'zeichen'],
    traits: ['verfuehrer', 'redner', 'spaeher', 'waechter'],
    sayings: {
      start: 'Ich bin nicht laut. Ihr seid nur leise.',
      drohung: 'Deine Leute hören dir zu? Noch.',
      duell: 'Reden können wir hinterher. Also ich.',
      pakt: 'Frieden? Meinetwegen. Ich zähle rückwärts.',
      erhebung: 'Jetzt brennt der Himmel, und ich halte die Fackel!',
      verlust: 'Das war kein Rückschlag. Das war Anlauf.',
    },
  },
  baumeister: {
    name: 'Baumeister',
    desc: 'Baut viele Heiligtümer und verteidigt seine Orte.',
    free: 1.0, steal: 0.8, build: 1.7, power: 0.8, duel: 0.35, peace: 0.6, treachery: 0,
    duelStyle: [0.2, 0.5, 0.3],
    spread: 0.3, care: 1.4, rise: 0.92, disrupt: 0.8, generous: 0.6, mood: 'mild',
    doctrine: 'wurzel',
    commandments: ['bauen', 'wachen', 'erinnern', 'zaehlen', 'heilen'],
    buildings: ['tempel', 'altar', 'schule', 'speicher', 'heilhaus', 'warte', 'statue', 'herberge'],
    powers: ['fuelle', 'schleier', 'zeichen', 'vision', 'zorn'],
    traits: ['baumeister', 'waechter', 'heiler', 'haendler'],
    sayings: {
      start: 'Erst das Fundament. Dann die Ewigkeit.',
      drohung: 'Schöner Schrein. Statisch ein Albtraum.',
      duell: 'Eine Mauer schlägt man nicht. Man bereut sie.',
      pakt: 'Gute Zäune, gute Nachbarn.',
      erhebung: 'Der Bau ist fertig. Fehlt nur noch der Gott oben drauf.',
      verlust: 'Steine kann man wieder aufeinanderlegen.',
    },
  },
  wanderer: {
    name: 'Wanderprediger',
    desc: 'Sucht Ungebundene und Wanderer, meidet Streit.',
    free: 1.7, steal: 0.3, build: 0.8, power: 1.0, duel: 0.2, peace: 0.9, treachery: 0,
    duelStyle: [0.3, 0.3, 0.4],
    spread: 1.0, care: 0.8, rise: 0.95, disrupt: 0.6, generous: 0.8, mood: 'mild',
    doctrine: 'weg',
    commandments: ['wandern', 'teilen', 'heilen', 'zaehlen', 'schweigen'],
    buildings: ['herberge', 'altar', 'tempel', 'heilhaus', 'speicher', 'statue'],
    powers: ['vision', 'ruf', 'zeichen', 'fuelle', 'schleier'],
    traits: ['redner', 'spaeher', 'heiler', 'haendler'],
    sayings: {
      start: 'Ich bleibe nicht lange. Meine Botschaft schon.',
      drohung: 'Kein Streit. Ich war nur zufällig zuerst da.',
      duell: 'Muss das sein? Ich habe neue Sandalen.',
      pakt: 'Ein Weg ist breit genug für zwei.',
      erhebung: 'Alle Wege führen hierher. Ich habe nachgezählt.',
      verlust: 'Dann eben andersherum.',
    },
  },
  intrigant: {
    name: 'Intrigant',
    desc: 'Schließt Pakte und bricht sie, wenn es sich lohnt.',
    free: 1.0, steal: 1.3, build: 1.0, power: 1.0, duel: 0.55, peace: 0.75, treachery: 0.6,
    duelStyle: [0.33, 0.33, 0.34],
    spread: 0.6, care: 0.8, rise: 1.0, disrupt: 1.2, generous: 0.7, mood: 'schlau',
    doctrine: 'waage',
    commandments: ['zweifeln', 'schweigen', 'teilen', 'fuerchten', 'zaehlen'],
    buildings: ['statue', 'warte', 'tempel', 'altar', 'speicher', 'schule'],
    powers: ['zwietracht', 'wegbruch', 'schleier', 'vision', 'zeichen'],
    traits: ['verfuehrer', 'spaeher', 'haendler', 'redner'],
    sayings: {
      start: 'Freunde! Ich darf euch doch so nennen?',
      drohung: 'Dein engster Vertrauter lässt schön grüßen.',
      duell: 'Schau mal, hinter dir!',
      pakt: 'Auf ewig. Oder bis Dienstag.',
      erhebung: 'Ihr habt alle geholfen. Ihr wusstet es nur nicht.',
      verlust: 'Genau so war es geplant. Fast.',
    },
  },
  asket: {
    name: 'Asket',
    desc: 'Wenige Orte, eiserner Glaube. Im Duell gefürchtet.',
    free: 0.8, steal: 0.5, build: 0.9, power: 0.9, duel: 0.75, peace: 0.4, treachery: 0,
    duelStyle: [0.25, 0.4, 0.35],
    tellTruth: 0.28,              // verrät im Duell kaum etwas
    spread: 0.1, care: 2.0, rise: 0.95, disrupt: 1.0, generous: 0.1, mood: 'hart',
    doctrine: 'schleier',
    commandments: ['schweigen', 'zaehlen', 'wachen', 'erinnern', 'heilen'],
    buildings: ['altar', 'tempel', 'schule', 'statue', 'warte'],
    powers: ['schleier', 'vision', 'zorn', 'zeichen', 'zwietracht'],
    traits: ['waechter', 'heiler', 'redner', 'spaeher'],
    sayings: {
      start: 'Ich besitze nichts. Bald besitze ich alles davon.',
      drohung: 'Du hast viele Anhänger. Ich habe überzeugte.',
      duell: 'Ich faste seit neun Tagen. Mir ist alles egal.',
      pakt: 'Ich verspreche nichts. Das aber fest.',
      erhebung: 'Leicht genug zum Schweben bin ich schon lange.',
      verlust: 'Weniger ist mehr. Heute sehr viel mehr.',
    },
  },
  prasser: {
    name: 'Prasser',
    desc: 'Kauft Gunst und Gefolgschaft mit Festen und Geschenken. In der Dürre schwach.',
    free: 1.3, steal: 0.9, build: 1.1, power: 1.2, duel: 0.3, peace: 0.7, treachery: 0.15,
    duelStyle: [0.4, 0.2, 0.4],
    spread: 0.7, care: 1.0, rise: 1.06, disrupt: 0.8, generous: 2.0, mood: 'mild',
    doctrine: 'fest',
    commandments: ['teilen', 'heilen', 'bauen', 'wandern', 'zaehlen'],
    buildings: ['tempel', 'speicher', 'herberge', 'statue', 'altar', 'schule'],
    powers: ['fuelle', 'ruf', 'vision', 'zeichen', 'zorn'],
    traits: ['haendler', 'redner', 'verfuehrer', 'baumeister'],
    sayings: {
      start: 'Es gibt Kuchen. Der Rest erklärt sich von selbst.',
      drohung: 'Bei dir ist das Buffet ja eher symbolisch.',
      duell: 'Nach dem Nachtisch? Nein? Schade.',
      pakt: 'Darauf stoßen wir an. Du zahlst.',
      erhebung: 'Der größte Tisch der Welt, und oben sitze ich!',
      verlust: 'Dann gibt es eben morgen Reste.',
    },
  },
  spiegel: {
    name: 'Spiegel',
    desc: 'Ahmt nach, was der führende Kult tut. Nur etwas frecher.',
    free: 1.1, steal: 1.1, build: 1.0, power: 1.0, duel: 0.5, peace: 0.5, treachery: 0.1,
    duelStyle: [0.34, 0.33, 0.33],
    spread: 0.6, care: 1.0, rise: 1.0, disrupt: 1.1, generous: 0.8, copy: true, mood: 'schlau',
    doctrine: 'schleier',
    commandments: ['teilen', 'zaehlen', 'bauen', 'schweigen', 'erinnern'],
    buildings: ['altar', 'tempel', 'statue', 'speicher', 'warte', 'schule'],
    powers: ['vision', 'zeichen', 'fuelle', 'zorn', 'zwietracht'],
    traits: ['spaeher', 'redner', 'verfuehrer', 'waechter'],
    sayings: {
      start: 'Ich bin ganz anders als ihr. Also genauso.',
      drohung: 'Nette Predigt. Die halte ich morgen auch.',
      duell: 'Schlag du zuerst. Ich merke es mir.',
      pakt: 'Das wollte ich gerade sagen.',
      erhebung: 'Deine Idee, meine Himmelfahrt.',
      verlust: 'Das hätte dir auch passieren können.',
    },
  },
};

export const PERSONALITY_IDS = Object.keys(PERSONALITIES);

// think: Sekunden zwischen zwei Gedanken; riseFrom: ab dieser Spielsekunde streben KI-Kulte die Erhebung an
// gang: so viele Rivalen haben es höchstens zugleich auf dich abgesehen; disturbers: so viele stören zugleich eine Erhebung
export const DIFFICULTY = {
  leicht: { name: 'Leicht', rivals: 2, income: 0.6, think: 3.5, aiLives: 0, riseFrom: 28 * 60, gang: 1, disturbers: 1 },
  normal: { name: 'Normal', rivals: 3, income: 0.7, think: 3.2, aiLives: 1, riseFrom: 28 * 60, gang: 2, disturbers: 2 },
  schwer: { name: 'Schwer', rivals: 4, income: 1.25, think: 1.5, aiLives: 1, riseFrom: 18 * 60, gang: 3, disturbers: 2 },
};
