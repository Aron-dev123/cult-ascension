// Epochen: Namen, Gebäude, Wunder, Eigenregel und Namensbausteine. Alles frei erfunden.
// rule: desc = die ganze Regel, short = in einem Satz, risk = was dabei schiefgehen kann
import { EPOCH_RULES as R } from '../config.js';

const share = (v) => `${Math.round(v * 100)} %`;

export const EPOCHS = {
  stamm: {
    id: 'stamm',
    name: 'Stammeszeit',
    desc: 'Feuer, Trommeln und Ahnengeister. Sippen in Hütten am Fluss.',
    rule: {
      name: 'Feuer und Nacht',
      short: 'Nachts sinkt der Glaube in dunklen Orten, Feuerstellen halten sie hell.',
      desc: `Nachts sinkt der Glaube in dunklen Orten. Deine Feuerstellen machen Orte in ihrem Umkreis hell; dort wirken Predigten nachts ×${String(R.litPreach).replace('.', ',')}.`,
      action: { name: 'Nachtfeuer', desc: 'Macht einen Ort bis zum Morgen hell.' },
      risk: 'Im Wolfswinter dauern die Nächte länger, und dunkle Orte verlieren Bewohner.',
    },
    buildings: {
      altar: { name: 'Feuerstelle', desc: 'Hält den Glauben warm und die Nacht fern.' },
      tempel: { name: 'Steinkreis', plural: 'Steinkreise', desc: 'Zieht Freie an, bringt Opfergaben.' },
      statue: { name: 'Klangmast', plural: 'Klangmasten', desc: 'Summt im Wind, bringt Einfluss und hält Rivalen fern.' },
      herberge: { name: 'Langhaus', desc: 'Wo es nach Suppe riecht, bleiben Wanderer sitzen und hören zu.' },
      heilhaus: { name: 'Kräuterzelt', desc: 'Hält Seuchen fern. Der Geruch hält auch alles andere fern.' },
      warte: { name: 'Ausguck', desc: 'Sieht, was Rivalen vorhaben, und fängt Blitze ab.' },
      speicher: { name: 'Vorratsgrube', desc: 'Sammelt Opfergaben aus dem ganzen Pilgernetz und trotzt der Dürre.' },
      schule: { name: 'Geschichtenkreis', desc: 'Wer hier zuhört, will bald selbst erzählen: Platz für einen Jünger mehr.' },
      thron: { name: 'Himmelsstein', desc: 'Hier beginnt deine Erhebung. Bitte nicht wackeln.' },
    },
    upgrades: ['Muschelschmuck', 'Ahnensteine'],
    powers: {
      vision: { name: 'Ahnenruf', desc: 'Die Ahnen sprechen durch dich.' },
      fuelle: { name: 'Herdensegen', desc: 'Jede Ziege wirft Zwillinge. Man dankt es dir.' },
      schleier: { name: 'Rauchwand', desc: 'Dichter Rauch: Fremde Prediger finden den Ort nicht.' },
      zeichen: { name: 'Wolkenruf', desc: 'Regen fällt, wo du es befiehlst. Heilt Seuchen.' },
      zorn: { name: 'Blitz der Ahnen', akk: 'den Blitz der Ahnen', desc: 'Zerschmettert ein fremdes Heiligtum.' },
      ruf: { name: 'Großes Trommeln', desc: 'Wer es hört, packt sein Bündel und kommt.' },
      zwietracht: { name: 'Flüstergeister', desc: 'Nachts flüstert es: „Und wenn das alles gar nicht stimmt?"' },
      wegbruch: { name: 'Erdriss', desc: 'Der Boden tut sich auf. Ein Weg weniger.' },
    },
    settlementParts: [
      // Frei erfundene Silben. Anzahl je Liste nicht ändern: Sie bestimmt den Zufallsverlauf einer Karte.
      ['Omm', 'Threl', 'Quen', 'Ustr', 'Velk', 'Hadd', 'Brim', 'Skar', 'Ond', 'Fael', 'Grum', 'Ith'],
      ['en', 'or', 'ul', 'im', 'esk', 'und', 'ar', 'il', 'ost', 'ath'],
      ['', '', 'a', 'e', 'o', 'is'],
    ],
    leaders: ['Orvenn', 'Kessra', 'Brakk', 'Ilmur', 'Tarrok', 'Vesh', 'Murgen', 'Ysra', 'Dorru'],
    disciples: ['Tikk', 'Emsa', 'Hurn', 'Lellu', 'Barrok', 'Sefi', 'Nedd', 'Wirrin', 'Oshk', 'Pellva', 'Jarrul', 'Milla Zweizahn', 'Der Lange Uk', 'Runa'],
    lords: [],
    // [Name, Genitiv]
    gods: [['der Grollvater', 'des Grollvaters'], ['die Aschemutter', 'der Aschemutter'], ['der Schlafende Hügel', 'des Schlafenden Hügels'],
      ['die Rauchschlange', 'der Rauchschlange'], ['der Erste Bär', 'des Ersten Bären'], ['das Flussauge', 'des Flussauges']],
    cultForms: ['Sippe {g}', 'Kinder {g}', 'Feuer {g}', 'Pfad {g}'],
  },
  mittel: {
    id: 'mittel',
    name: 'Mittelalter',
    desc: 'Dörfer, Burgen, Pilgerwege. Gerüchte reisen mit den Händlern.',
    rule: {
      name: 'Gunst der Herren',
      short: 'In den größten Orten herrschen Adlige: Wer ihre Gunst gewinnt, darf dort als Einziger predigen.',
      desc: `Die ${R.lords} größten Orte haben eine Herrin oder einen Herrn. Wer dort mindestens ${R.charterAt} Gunst und am meisten von allen hat, besitzt den Freibrief: Rivalen dürfen dort nicht predigen, und die Opfergaben steigen um ${share(R.charterOfferings - 1)}.`,
      action: { name: 'Geschenk', desc: 'Hebt deine Gunst vor Ort um 25 und senkt die der anderen um 5.' },
      risk: 'Gunst schwindet langsam, andere können dich überbieten, und ein Turnier mischt alles neu.',
    },
    buildings: {
      altar: { name: 'Schrein', desc: 'Hält den Glauben wach.' },
      tempel: { name: 'Tempel', plural: 'Tempel', desc: 'Zieht Freie an, bringt Opfergaben.' },
      statue: { name: 'Standbild', plural: 'Standbilder', desc: 'Bringt Einfluss und hält Rivalen fern.' },
      herberge: { name: 'Pilgerherberge', desc: 'Strohsack, Eintopf, Erbauung. Zieht Wanderer an und bekehrt sie.' },
      heilhaus: { name: 'Spital', desc: 'Hält Seuchen fern. Meistens hilft schon das Händewaschen.' },
      warte: { name: 'Glockenturm', desc: 'Sieht, was Rivalen vorhaben, und läutet Himmelsfeuer davon.' },
      speicher: { name: 'Zehntscheune', desc: 'Sammelt Opfergaben aus dem ganzen Pilgernetz und trotzt der Missernte.' },
      schule: { name: 'Skriptorium', desc: 'Lesen, Schreiben, Jünger werden: Platz für einen mehr.' },
      thron: { name: 'Hoher Stuhl', desc: 'Hier beginnt deine Erhebung. Schwindelfreiheit ist von Vorteil.' },
    },
    upgrades: ['Vergoldung', 'Glockenstuhl'],
    powers: {
      vision: { name: 'Lichtvision', desc: 'Ein Leuchten umgibt dich.' },
      fuelle: { name: 'Volle Scheunen', desc: 'Das Korn steht mannshoch. Zufall? Du schweigst vielsagend.' },
      schleier: { name: 'Nebelschleier', desc: 'Nebel, so dick, dass fremde Prediger im Moor landen.' },
      zeichen: { name: 'Heilquelle', desc: 'Wasser, das Kranke heilt.' },
      zorn: { name: 'Himmelsfeuer', akk: 'das Himmelsfeuer', desc: 'Feuer fällt auf ein fremdes Heiligtum.' },
      ruf: { name: 'Glockenruf', desc: 'Alle Glocken zugleich. Wer da nicht kommt, ist taub.' },
      zwietracht: { name: 'Zerrspiegel', desc: 'Sie sehen ihren Propheten, wie er wirklich aussieht.' },
      wegbruch: { name: 'Brückensturz', desc: 'Leider, leider war die Brücke morsch.' },
    },
    settlementParts: [
      ['Wald', 'Eber', 'Hohen', 'Grau', 'Mühl', 'Lind', 'Rabe', 'Stein', 'Kalt', 'Fels', 'Bruch', 'Wolfs'],
      ['', 'en', 'er'],
      ['dorf', 'au', 'heim', 'bach', 'feld', 'hausen', 'burg', 'tal', 'stedt', 'brück'],
    ],
    leaders: ['Gisbert', 'Mechtild', 'Gerwin', 'Odila', 'Ludger', 'Hadwig', 'Meister Ulrich', 'Irmgard'],
    disciples: ['Balduin', 'Kunigunde', 'Till der Leise', 'Notburga', 'Wenzel', 'Grete Ohnesorg', 'Ruprecht', 'Hedwig vom Hang', 'Konrad Krumm', 'Adelheid', 'Veit', 'Walburga', 'Fridolin', 'Jost'],
    lords: ['Gräfin Adelgund', 'Vogt Reimar', 'Herzog Wendel der Müde', 'Freifrau Sieglind', 'Ritter Kunz vom Stein', 'Markgräfin Oda', 'Burgherr Baldram', 'Witwe Truchseß'],
    gods: [['der Stille Brunnen', 'des Stillen Brunnens'], ['die Silberne Waage', 'der Silbernen Waage'], ['der Siebenfache', 'des Siebenfachen'],
      ['die Nachtrose', 'der Nachtrose'], ['der Glockenträger', 'des Glockenträgers'], ['die Lichtweberin', 'der Lichtweberin']],
    cultForms: ['Zunft {g}', 'Bund {g}', 'Hüter {g}', 'Licht {g}'],
  },
  neu: {
    id: 'neu',
    name: 'Neuzeit',
    desc: 'Leuchtreklamen, Sender, Großstadtnächte. Wer sendet, wird gehört.',
    rule: {
      name: 'Sendung und Skandal',
      short: 'Rund um Leuchtsäulen und Sendemasten predigst du aus der Ferne, das nährt aber den Skandal.',
      desc: 'Orte im Umkreis deiner Leuchtsäulen und Sendemasten bespielst du aus der Ferne. Jede Sendung, jedes Abwerben und jeder Angriff nährt aber den Skandal.',
      action: { name: 'Senden', desc: 'Predigt ohne Anreise mit 60 % Wirkung.' },
      risk: `Bei 100 Skandal kommt die Enthüllung: überall Glaube −${R.exposeFaith}, und ${share(R.exposeLoss)} deiner Anhänger gehen.`,
    },
    buildings: {
      altar: { name: 'Kiosk', desc: 'Flyer, Kaffee, offene Ohren.' },
      tempel: { name: 'Versammlungshalle', plural: 'Versammlungshallen', desc: 'Zieht Freie an, bringt Opfergaben.' },
      statue: { name: 'Leuchtsäule', plural: 'Leuchtsäulen', desc: 'Bringt Einfluss, übertönt Rivalen und ist dein Sendegebiet.' },
      herberge: { name: 'Gästehaus', desc: 'WLAN, Yoga, Erleuchtung. Zieht Wanderer an und bekehrt sie.' },
      heilhaus: { name: 'Klinik', desc: 'Hält Seuchen fern. Kassenpatienten willkommen.' },
      warte: { name: 'Sendemast', desc: 'Hört Rivalen ab, fängt Blackouts ab und erweitert dein Sendegebiet.' },
      speicher: { name: 'Stiftung', desc: 'Sammelt Opfergaben aus dem ganzen Netz, steuerfrei und krisenfest.' },
      schule: { name: 'Akademie', desc: 'Zertifikat in drei Wochenenden: Platz für einen Jünger mehr.' },
      thron: { name: 'Weltbühne', desc: 'Hier beginnt deine Erhebung. Ton läuft, Kamera läuft.' },
    },
    upgrades: ['Lichtshow', 'Laserkrone'],
    powers: {
      vision: { name: 'Massenvision', desc: 'Alle sehen dasselbe Bild.' },
      fuelle: { name: 'Gratisproben', desc: 'Nichts öffnet Herzen so sehr wie „kostenlos".' },
      schleier: { name: 'Funkstille', desc: 'Kein Empfang. Nur deiner.' },
      zeichen: { name: 'Heilungsshow', desc: 'Live vor Publikum. Heilt Seuchen.' },
      zorn: { name: 'Blackout', akk: 'den Blackout', desc: 'Legt ein fremdes Heiligtum lahm.' },
      ruf: { name: 'Eilmeldung', desc: 'Auf allen Kanälen: Es passiert hier, und zwar jetzt.' },
      zwietracht: { name: 'Gerüchtewelle', desc: 'Ein Bekannter von einem Bekannten hat gehört …' },
      wegbruch: { name: 'Straßensperre', desc: 'Baustelle bis auf Weiteres. Niemand arbeitet.' },
    },
    settlementParts: [
      ['Neu', 'Port', 'Nord', 'Süd', 'Ost', 'West', 'Hoch', 'Alt', 'Hafen', 'Stahl', 'Glas', 'Funk'],
      ['-'],
      ['City', 'Viertel', 'Park', 'Hafen', 'Stadt', 'Ring', 'Kreuzung', 'Werk', 'Siedlung', 'Platz'],
    ],
    leaders: ['Dr. Vance', 'Mira Solberg', 'Tomasz K.', 'Jade Okoro', 'Lenny Fox', 'Prof. Haldane', 'Nova', 'Rico Brandt'],
    disciples: ['Kim', 'Sven-Ole', 'Yasemin', 'DJ Lotte', 'Coach Benno', 'Priya', 'Marcel M.', 'Tante Gitta', 'Ximena', 'Praktikant Uwe', 'Aylin', 'Bo', 'Frau Dr. Lind', 'Malik'],
    lords: [],
    gods: [['das Signal', 'des Signals'], ['die Große Frequenz', 'der Großen Frequenz'], ['der Neunte Stern', 'des Neunten Sterns'],
      ['die Mutter Neon', 'der Mutter Neon'], ['das Auge im Netz', 'des Auges im Netz'], ['der Stille Strom', 'des Stillen Stroms']],
    cultForms: ['Gemeinschaft {g}', 'Bewegung {g}', 'Netzwerk {g}', 'Stiftung {g}'],
  },
};

export const EPOCH_IDS = ['stamm', 'mittel', 'neu'];

// Gebäude und Wunder heißen je Epoche anders, Regeltexte nennen sie deshalb als Platzhalter:
// {zorn} → „Himmelsfeuer", {zorn.akk} → „das Himmelsfeuer", {statue.plural} → „Standbilder".
// Artikel davor nur, wo das Geschlecht in allen Epochen gleich ist (warte: der, speicher: die).
// Ohne Epoche stehen alle drei Namen da.
export const named = (text, epoch) => text.replace(/\{(\w+)(?:\.(\w+))?\}/g, (all, id, form = 'name') => (epoch ? (EPOCHS[epoch].buildings[id] ?? EPOCHS[epoch].powers[id])?.[form] : anyName(id, form)) ?? all);
// Solange die Epoche offen ist: „Steinkreis, Tempel oder Versammlungshalle"
export const anyName = (id, form = 'name') => { const n = EPOCH_IDS.map((e) => named(`{${id}.${form}}`, e)); return `${n.slice(0, -1).join(', ')} oder ${n.at(-1)}`; };

// Spielerkult-Vorlage je Epoche
export const PLAYER_CULT = {
  stamm: { leader: 'Du', god: 'der Namenlose Funke', godGen: 'des Namenlosen Funkens' },
  mittel: { leader: 'Du', god: 'das Ungesagte Licht', godGen: 'des Ungesagten Lichts' },
  neu: { leader: 'Du', god: 'die Stimme', godGen: 'der Stimme' },
};
