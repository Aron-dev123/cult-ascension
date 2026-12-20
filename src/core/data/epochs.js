// Epochen: Namen, Gebäude, Wunder und Namensbausteine. Alles frei erfunden.

export const EPOCHS = {
  stamm: {
    id: 'stamm',
    name: 'Stammeszeit',
    desc: 'Feuer, Trommeln und Ahnengeister. Sippen in Hütten am Fluss.',
    buildings: {
      altar: { name: 'Feuerstelle', desc: 'Hält den Glauben warm.' },
      tempel: { name: 'Steinkreis', desc: 'Zieht Ungebundene an, bringt Opfergaben.' },
      statue: { name: 'Totem', desc: 'Bringt Einfluss und hält Rivalen fern.' },
    },
    upgrades: ['Knochenschmuck', 'Ahnenschädel'],
    powers: {
      vision: { name: 'Ahnenruf', desc: 'Die Ahnen sprechen durch dich.' },
      zeichen: { name: 'Regenzauber', desc: 'Regen fällt, wo du es befiehlst. Heilt Seuchen.' },
      zorn: { name: 'Blitz der Ahnen', desc: 'Zerschmettert ein fremdes Heiligtum.' },
    },
    settlementParts: [
      ['Ka', 'Mo', 'Ur', 'Ta', 'Ngo', 'Ri', 'Wa', 'Zu', 'Ha', 'Ob', 'Ki', 'Lu'],
      ['ra', 'ko', 'mba', 'tu', 'shi', 'go', 'li', 'wa', 'ndu', 'ri'],
      ['', '', 'k', 'n', 'm', 'h'],
    ],
    leaders: ['Orun', 'Kesha', 'Brakk', 'Ilumbe', 'Taro', 'Vesh', 'Mungai', 'Ysra', 'Dorru'],
    // [Name, Genitiv]
    gods: [['der Grollvater', 'des Grollvaters'], ['die Aschemutter', 'der Aschemutter'], ['der Gehörnte Mond', 'des Gehörnten Mondes'],
      ['die Rauchschlange', 'der Rauchschlange'], ['der Erste Bär', 'des Ersten Bären'], ['das Flussauge', 'des Flussauges']],
    cultForms: ['Sippe {g}', 'Kinder {g}', 'Feuer {g}', 'Pfad {g}'],
  },
  mittel: {
    id: 'mittel',
    name: 'Mittelalter',
    desc: 'Dörfer, Burgen, Pilgerwege. Gerüchte reisen mit den Händlern.',
    buildings: {
      altar: { name: 'Schrein', desc: 'Hält den Glauben wach.' },
      tempel: { name: 'Tempel', desc: 'Zieht Ungebundene an, bringt Opfergaben.' },
      statue: { name: 'Standbild', desc: 'Bringt Einfluss und hält Rivalen fern.' },
    },
    upgrades: ['Vergoldung', 'Reliquienschrein'],
    powers: {
      vision: { name: 'Lichtvision', desc: 'Ein Leuchten umgibt dich.' },
      zeichen: { name: 'Heilquelle', desc: 'Wasser, das Kranke heilt.' },
      zorn: { name: 'Himmelsfeuer', desc: 'Feuer fällt auf ein fremdes Heiligtum.' },
    },
    settlementParts: [
      ['Wald', 'Eber', 'Hohen', 'Grau', 'Mühl', 'Lind', 'Rabe', 'Stein', 'Kalt', 'Fels', 'Bruch', 'Wolfs'],
      ['', 'en', 'er'],
      ['dorf', 'au', 'heim', 'bach', 'feld', 'hausen', 'burg', 'tal', 'stedt', 'brück'],
    ],
    leaders: ['Bruder Gisbert', 'Mechtild', 'Gerwin', 'Schwester Odila', 'Ludger', 'Hadwig', 'Meister Ulrich', 'Irmgard'],
    gods: [['der Stille Hirte', 'des Stillen Hirten'], ['die Silberne Waage', 'der Silbernen Waage'], ['der Siebenfache', 'des Siebenfachen'],
      ['die Nachtrose', 'der Nachtrose'], ['der Glockenträger', 'des Glockenträgers'], ['die Lichtweberin', 'der Lichtweberin']],
    cultForms: ['Orden {g}', 'Bund {g}', 'Hüter {g}', 'Licht {g}'],
  },
  neu: {
    id: 'neu',
    name: 'Neuzeit',
    desc: 'Leuchtreklamen, Sender, Großstadtnächte. Wer sendet, wird gehört.',
    buildings: {
      altar: { name: 'Kiosk', desc: 'Flyer, Kaffee, offene Ohren.' },
      tempel: { name: 'Versammlungshalle', desc: 'Zieht Ungebundene an, bringt Spenden.' },
      statue: { name: 'Leuchtsäule', desc: 'Bringt Einfluss und übertönt Rivalen.' },
    },
    upgrades: ['Lichtshow', 'Sendemast'],
    powers: {
      vision: { name: 'Massenvision', desc: 'Alle sehen dasselbe Bild.' },
      zeichen: { name: 'Heilungsshow', desc: 'Live vor Publikum. Heilt Seuchen.' },
      zorn: { name: 'Blackout', desc: 'Legt ein fremdes Heiligtum lahm.' },
    },
    settlementParts: [
      ['Neu', 'Port', 'Nord', 'Süd', 'Ost', 'West', 'Hoch', 'Alt', 'Hafen', 'Stahl', 'Glas', 'Funk'],
      ['-'],
      ['City', 'Viertel', 'Park', 'Hafen', 'Stadt', 'Ring', 'Kreuzung', 'Werk', 'Siedlung', 'Platz'],
    ],
    leaders: ['Dr. Vance', 'Mira Solberg', 'Tomasz K.', 'Jade Okoro', 'Lenny Fox', 'Prof. Haldane', 'Nova', 'Rico Brandt'],
    gods: [['das Signal', 'des Signals'], ['die Große Frequenz', 'der Großen Frequenz'], ['der Neunte Stern', 'des Neunten Sterns'],
      ['die Mutter Neon', 'der Mutter Neon'], ['das Auge im Netz', 'des Auges im Netz'], ['der Stille Strom', 'des Stillen Stroms']],
    cultForms: ['Gemeinschaft {g}', 'Bewegung {g}', 'Netzwerk {g}', 'Stiftung {g}'],
  },
};

export const EPOCH_IDS = ['stamm', 'mittel', 'neu'];

// Spielerkult-Vorlage je Epoche
export const PLAYER_CULT = {
  stamm: { leader: 'Du', god: 'der Namenlose Funke', godGen: 'des Namenlosen Funkens' },
  mittel: { leader: 'Du', god: 'das Ungesagte Licht', godGen: 'des Ungesagten Lichts' },
  neu: { leader: 'Du', god: 'die Stimme', godGen: 'der Stimme' },
};
