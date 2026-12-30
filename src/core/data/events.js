// Texte der Ereignisse je Epoche. (s) => Ortsname eingesetzt.

export const EVENT_TEXT = {
  stamm: {
    plague: (s) => `Fieber geht um in ${s}! Ein Wolkenruf könnte heilen.`,
    fest: (s) => `In ${s} wird das Erntefeuer entzündet. Die Herzen sind offen.`,
    pilger: 'Eine Sippe auf Wanderschaft zieht durchs Land.',
    komet: 'Ein Feuerstern zieht über den Himmel!',
    duerre: 'Dürre! Die Vorräte schrumpfen.',
    finsternis: 'Die Sonne wird gefressen! Solange es dunkel ist, kosten Wunder die Hälfte.',
    fund: 'Zwischen den Felsen glitzert etwas. Wer zuerst da ist, dem gehört es.',
    aufstand: (s) => `In ${s} rufen sie: „Wo ist euer Prophet, wenn man ihn braucht?"`,
    wolfswinter: 'Wolfswinter! Die Nächte werden lang. Haltet die Feuer am Brennen.',
  },
  mittel: {
    plague: (s) => `Die Seuche wütet in ${s}! Eine Heilquelle könnte helfen.`,
    fest: (s) => `Markttag in ${s}. Die Leute sind gesellig und neugierig.`,
    pilger: 'Ein Pilgerzug kommt über die Pässe.',
    komet: 'Ein Komet steht am Himmel! Man flüstert von Zeichen.',
    duerre: 'Missernte! Die Vorräte schrumpfen.',
    finsternis: 'Sonnenfinsternis! Solange es dunkel ist, kosten Wunder die Hälfte.',
    fund: 'Ein Köhler hat eine alte Truhe gesehen. Wer zuerst da ist, dem gehört sie.',
    aufstand: (s) => `Mistgabeln in ${s}! Die Menge will jemanden sprechen. Sofort.`,
    turnier: 'Großes Turnier! Die Herren vergeben ihre Gunst neu.',
  },
  neu: {
    plague: (s) => `Grippewelle in ${s}! Eine Heilungsshow käme gut an.`,
    fest: (s) => `Stadtfest in ${s}. Alle sind draußen.`,
    pilger: 'Ein Bus voller Sinnsucher ist angekommen.',
    komet: 'Ein Komet in allen Nachrichten! Die Leute suchen Antworten.',
    duerre: 'Wirtschaftskrise! Die Opfergaben brechen ein.',
    finsternis: 'Sonnenfinsternis, live auf allen Kanälen! Solange kosten Wunder die Hälfte.',
    fund: 'Ein herrenloser Geldkoffer geht viral. Wer zuerst da ist, dem gehört er.',
    aufstand: (s) => `Protest in ${s}! Man fordert ein Gespräch mit der Leitung.`,
    trend: 'Erleuchtung liegt im Trend! Eine Minute lang zählt jede Sendung doppelt, und Skandal prallt ab.',
  },
};

// Kurznamen für Vorhersage und Protokoll
export const EVENT_NAME = {
  plague: 'Seuche', fest: 'Fest', pilger: 'Pilgerzug', komet: 'Komet', duerre: 'Dürre', finsternis: 'Finsternis', fund: 'Fundort',
  aufstand: 'Aufstand', wolfswinter: 'Wolfswinter', turnier: 'Turnier', trend: 'Trend',
  findelkind: 'Findelkind', streit: 'Streit', falscher: 'Falscher Prophet', fluechtlinge: 'Flüchtlinge', ueberlaeufer: 'Überläufer', traum: 'Traum',
  stammesrat: 'Stammesrat', ratsherr: 'Ratsherr', talkshow: 'Talkshow',
};

// Szenen der Entscheidungen; {s} = Ort, {r} = Rivale. Die Möglichkeiten mit ihren
// Folgen stehen in core/events.js, damit Text und Zahl nie auseinanderlaufen.
export const DECISION_TEXT = {
  findelkind: {
    stamm: 'Vor deinem Feuer in {s} liegt ein Fellbündel. Es schreit. Es hat deine Nase, sagen alle.',
    mittel: 'Auf den Stufen in {s} steht ein Korb. Darin: ein Kind, ein Löffel und keine Erklärung.',
    neu: 'Vor dem Eingang in {s} steht ein Pizzakarton mit Luftlöchern. Der Inhalt gluckst.',
  },
  streit: {
    stamm: 'In {s} streiten zwei Sippen um eine Ziege. Die Ziege hat sich bereits entschieden.',
    mittel: 'In {s} streiten Müller und Bäcker, wessen Mehl gesegneter ist.',
    neu: 'In {s} streiten zwei Hausverwaltungen vor laufender Kamera um einen Parkplatz.',
  },
  falscher: {
    stamm: 'In {s} spricht jemand in deinem Namen. Er trägt sogar deinen Hut.',
    mittel: 'In {s} predigt ein Fremder, er sei du. Nur größer.',
    neu: 'In {s} hat jemand deinen Account kopiert. Mit mehr Followern.',
  },
  fluechtlinge: {
    stamm: 'Eine Sippe ohne Feuer steht vor {s}. Der Fluss hat ihre Hütten geholt.',
    mittel: 'Vor {s} stehen Familien mit Karren. Ihr Dorf gibt es nicht mehr.',
    neu: 'Nach dem Hochwasser stehen drei Busse vor {s}. Niemand fühlt sich zuständig.',
  },
  ueberlaeufer: {
    stamm: 'Nachts kriecht jemand unter deine Felldecke und flüstert: „Ich kenne die Pläne von {r}."',
    mittel: 'Ein Bote von {r} bittet um Asyl, ein Bett und etwas Warmes zu essen.',
    neu: 'Eine Mail ohne Betreff: „Ich war Pressesprecher bei {r}. Interesse?"',
  },
  traum: {
    stamm: 'Du träumst von einem Hirsch, der deinen Namen kennt. Alle wollen wissen, was das heißt.',
    mittel: 'Du träumst von einer Treppe ohne Ende. Beim Frühstück fragen alle nach.',
    neu: 'Du träumst, dass alle Bildschirme zugleich blinzeln. Leider hast du es schon gepostet.',
  },
  stammesrat: { stamm: 'Der Stammesrat hat drei Tage geschwiegen. Jetzt möchte er wissen, was er davon hat.' },
  ratsherr: { mittel: 'Ein Ratsherr hüstelt. Die Genehmigung sei ja fast fertig. Fast.' },
  talkshow: { neu: '„Heute bei uns: Prophet oder Betrüger?" Der Platz auf dem Sofa ist noch frei.' },
};
